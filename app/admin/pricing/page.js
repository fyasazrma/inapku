import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { serializeDecimal } from "@/lib/dashboard/queries";
import { PageHeader } from "@/components/dashboard/UiPrimitives";
import { AdminRoomTypesClient } from "@/components/dashboard/admin/AdminRoomTypesClient";

export const metadata = {
  title: "Harga Kamar — Admin InapKu",
};

async function AdminPricingContent() {
  const { allowed } = await requirePageAuth(["ADMIN"], "/admin/pricing");
  if (!allowed) return null;

  const [roomTypesRaw, facilitiesRaw] = await Promise.all([
    prisma.roomType.findMany({
      orderBy: { pricePerNight: "asc" },
      include: {
        facilities: { select: { facilityId: true } },
        _count: { select: { rooms: true } },
      },
    }),
    prisma.facility.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  const roomTypes = roomTypesRaw.map((rt) => ({
    id: rt.id,
    name: rt.name,
    description: rt.description,
    pricePerNight: serializeDecimal(rt.pricePerNight),
    capacity: rt.capacity,
    isActive: rt.isActive,
    roomsCount: rt._count.rooms,
    facilityIds: rt.facilities.map((f) => f.facilityId),
  }));

  return (
    <div>
      <PageHeader
        eyebrow="Kebijakan Tarif"
        title="Pengelolaan Harga Kamar"
        subtitle="Perbarui harga dasar per malam (nett). Reservasi yang sudah terbentuk tetap menggunakan snapshot harga awal."
      />
      <AdminRoomTypesClient
        initialRoomTypes={roomTypes}
        allFacilities={facilitiesRaw}
      />
    </div>
  );
}

export default function AdminPricingPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat daftar harga kamar...</div>}>
      <AdminPricingContent />
    </Suspense>
  );
}
