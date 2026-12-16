import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { serializeDecimal } from "@/lib/dashboard/queries";
import { PageHeader } from "@/components/dashboard/UiPrimitives";
import { AdminRoomTypesClient } from "@/components/dashboard/admin/AdminRoomTypesClient";

export const metadata = {
  title: "Tipe Kamar — Admin InapKu",
};

async function AdminRoomTypesContent() {
  const { allowed } = await requirePageAuth(["ADMIN"], "/admin/room-types");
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
        eyebrow="Master Properti"
        title="Manajemen Tipe Kamar"
        subtitle="Kelola tipe kamar, kapasitas tamu, harga dasar per malam, dan fasilitas terkait."
      />
      <AdminRoomTypesClient
        initialRoomTypes={roomTypes}
        allFacilities={facilitiesRaw}
      />
    </div>
  );
}

export default function AdminRoomTypesPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat tipe kamar...</div>}>
      <AdminRoomTypesContent />
    </Suspense>
  );
}
