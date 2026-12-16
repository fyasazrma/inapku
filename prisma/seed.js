import "dotenv/config";
import { prisma } from "../lib/prisma.js";

/**
 * Seeder Data Master DUMMY & Konfigurasi CONFIRMED — InapKu (Development)
 *
 * Aturan ketat:
 * - Idempotent: aman dijalankan berulang tanpa menggandakan data dan tanpa menghapus isi database.
 * - Hanya mengisi data master DUMMY (room_types, rooms, facilities, room_type_facilities, room_images)
 *   dan property_settings yang nilainya sudah CONFIRMED.
 * - TIDAK membuat akun user/password plaintext, TIDAK membuat reservasi/pembayaran palsu,
 *   dan TIDAK mengarang nilai PROPOSED/TBD (jam check-in/out 14.00/12.00, Asia/Jakarta,
 *   no-show cutoff 23.00, SLA 2 jam, grace window 2 jam, maupun data kontak/rekening properti).
 */

const DUMMY_ROOM_TYPES = [
  {
    name: "Standard",
    description:
      "[DUMMY] Tipe kamar Standard untuk 2 tamu. Harga Rp250.000/malam dan deskripsi ini adalah data contoh pengembangan, belum menjadi tarif resmi InapKu.",
    pricePerNight: "250000",
    capacity: 2,
    isActive: true,
    rooms: ["DUMMY-STD-101", "DUMMY-STD-102", "DUMMY-STD-103"],
    facilities: [
      "Wi-Fi (DUMMY)",
      "AC (DUMMY)",
      "Kamar Mandi Dalam (DUMMY)",
      "Air Panas (DUMMY)",
    ],
    images: [
      {
        imageUrl: "/img/kamar-standard.jpg",
        altText:
          "[DUMMY] Foto ilustratif sementara kamar tipe Standard bernuansa kayu minimalis",
        sortOrder: 1,
      },
    ],
  },
  {
    name: "Deluxe",
    description:
      "[DUMMY] Tipe kamar Deluxe untuk 2 tamu dengan ruang lebih lega. Harga Rp400.000/malam dan deskripsi ini adalah data contoh pengembangan, belum menjadi tarif resmi InapKu.",
    pricePerNight: "400000",
    capacity: 2,
    isActive: true,
    rooms: ["DUMMY-DLX-201", "DUMMY-DLX-202", "DUMMY-DLX-203"],
    facilities: [
      "Wi-Fi (DUMMY)",
      "AC (DUMMY)",
      "Kamar Mandi Dalam (DUMMY)",
      "Air Panas (DUMMY)",
      "Meja Kerja (DUMMY)",
    ],
    images: [
      {
        imageUrl: "/img/kamar-deluxe.jpg",
        altText:
          "[DUMMY] Foto ilustratif sementara kamar tipe Deluxe dengan jendela tinggi",
        sortOrder: 1,
      },
    ],
  },
  {
    name: "Family",
    description:
      "[DUMMY] Tipe kamar Family untuk 4 tamu dengan ruang lapang. Harga Rp600.000/malam dan deskripsi ini adalah data contoh pengembangan, belum menjadi tarif resmi InapKu.",
    pricePerNight: "600000",
    capacity: 4,
    isActive: true,
    rooms: ["DUMMY-FAM-301", "DUMMY-FAM-302", "DUMMY-FAM-303"],
    facilities: [
      "Wi-Fi (DUMMY)",
      "AC (DUMMY)",
      "Kamar Mandi Dalam (DUMMY)",
      "Air Panas (DUMMY)",
      "Meja Kerja (DUMMY)",
      "Area Duduk Keluarga (DUMMY)",
    ],
    images: [
      {
        imageUrl: "/img/kamar-family.jpg",
        altText:
          "[DUMMY] Foto ilustratif sementara kamar tipe Family yang luas menuju taman",
        sortOrder: 1,
      },
    ],
  },
];

const DUMMY_FACILITIES = [
  {
    name: "Wi-Fi (DUMMY)",
    description: "[DUMMY] Akses internet nirkabel — data contoh pengembangan.",
  },
  {
    name: "AC (DUMMY)",
    description: "[DUMMY] Pendingin ruangan — data contoh pengembangan.",
  },
  {
    name: "Kamar Mandi Dalam (DUMMY)",
    description: "[DUMMY] Kamar mandi pribadi di dalam unit — data contoh pengembangan.",
  },
  {
    name: "Air Panas (DUMMY)",
    description: "[DUMMY] Fasilitas pemanas air mandi — data contoh pengembangan.",
  },
  {
    name: "Meja Kerja (DUMMY)",
    description: "[DUMMY] Area meja kerja ringkas — data contoh pengembangan.",
  },
  {
    name: "Area Duduk Keluarga (DUMMY)",
    description: "[DUMMY] Area duduk bersama untuk keluarga — data contoh pengembangan.",
  },
];

// Hanya property_settings dengan keputusan bisnis berstatus CONFIRMED (v1.7).
// Nilai PROPOSED (check_in_time 14:00, check_out_time 12:00, timezone Asia/Jakarta,
// no_show_cutoff_time 23:00, dp_verification_sla_hours 2, dp_rejection_grace_hours 2)
// serta data kontak/rekening TBD sengaja TIDAK di-seed sebagai nilai final.
const CONFIRMED_PROPERTY_SETTINGS = [
  { key: "dp_percentage", value: "30" },
  { key: "dp_deadline_hours", value: "6" },
  { key: "refund_cancellation_cutoff_hours", value: "24" },
  { key: "currency", value: "IDR" },
  { key: "pricing_mode", value: "NETT" },
];

async function seed() {
  console.log("Memulai seeder data master DUMMY & konfigurasi CONFIRMED InapKu...");

  // 1. Seed Facilities (idempotent via unique name)
  const facilityMap = new Map();
  for (const fac of DUMMY_FACILITIES) {
    const saved = await prisma.facility.upsert({
      where: { name: fac.name },
      update: {
        description: fac.description,
        isActive: true,
      },
      create: {
        name: fac.name,
        description: fac.description,
        isActive: true,
      },
    });
    facilityMap.set(saved.name, saved.id);
  }

  // 2. Seed Room Types, Rooms, RoomTypeFacilities, & RoomImages (idempotent)
  for (const rt of DUMMY_ROOM_TYPES) {
    const savedType = await prisma.roomType.upsert({
      where: { name: rt.name },
      update: {
        description: rt.description,
        pricePerNight: rt.pricePerNight,
        capacity: rt.capacity,
        isActive: rt.isActive,
      },
      create: {
        name: rt.name,
        description: rt.description,
        pricePerNight: rt.pricePerNight,
        capacity: rt.capacity,
        isActive: rt.isActive,
      },
    });

    // 2a. Rooms (idempotent via unique roomNumber; tidak menimpa status operasional jika sudah ada)
    for (const roomNumber of rt.rooms) {
      await prisma.room.upsert({
        where: { roomNumber },
        update: {},
        create: {
          roomTypeId: savedType.id,
          roomNumber,
          status: "AVAILABLE",
        },
      });
    }

    // 2b. RoomTypeFacility pivot (idempotent via composite unique roomTypeId_facilityId)
    for (const facName of rt.facilities) {
      const facilityId = facilityMap.get(facName);
      if (!facilityId) continue;
      await prisma.roomTypeFacility.upsert({
        where: {
          roomTypeId_facilityId: {
            roomTypeId: savedType.id,
            facilityId,
          },
        },
        update: {},
        create: {
          roomTypeId: savedType.id,
          facilityId,
        },
      });
    }

    // 2c. RoomImages (idempotent berdasarkan roomTypeId + sortOrder)
    for (const img of rt.images) {
      const existingImg = await prisma.roomImage.findFirst({
        where: {
          roomTypeId: savedType.id,
          sortOrder: img.sortOrder,
        },
      });

      if (existingImg) {
        await prisma.roomImage.update({
          where: { id: existingImg.id },
          data: {
            imageUrl: img.imageUrl,
            altText: img.altText,
          },
        });
      } else {
        await prisma.roomImage.create({
          data: {
            roomTypeId: savedType.id,
            imageUrl: img.imageUrl,
            altText: img.altText,
            sortOrder: img.sortOrder,
          },
        });
      }
    }
  }

  // 3. Seed Property Settings (CONFIRMED only; idempotent via PK key)
  for (const setting of CONFIRMED_PROPERTY_SETTINGS) {
    await prisma.propertySetting.upsert({
      where: { key: setting.key },
      update: { value: setting.value },
      create: {
        key: setting.key,
        value: setting.value,
      },
    });
  }

  const [
    roomTypeCount,
    roomCount,
    facilityCount,
    pivotCount,
    imageCount,
    settingCount,
    userCount,
    reservationCount,
    paymentCount,
  ] = await Promise.all([
    prisma.roomType.count(),
    prisma.room.count(),
    prisma.facility.count(),
    prisma.roomTypeFacility.count(),
    prisma.roomImage.count(),
    prisma.propertySetting.count(),
    prisma.user.count(),
    prisma.reservation.count(),
    prisma.payment.count(),
  ]);

  console.log("Seeder selesai. Ringkasan jumlah baris di database Development:");
  console.log(
    JSON.stringify(
      {
        room_types: roomTypeCount,
        rooms: roomCount,
        facilities: facilityCount,
        room_type_facilities: pivotCount,
        room_images: imageCount,
        property_settings: settingCount,
        users: userCount,
        reservations: reservationCount,
        payments: paymentCount,
      },
      null,
      2
    )
  );
}

seed()
  .catch((err) => {
    console.error("Seeder gagal:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
