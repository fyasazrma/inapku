import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/dashboard/UiPrimitives";
import { AdminRoomsClient } from "@/components/dashboard/admin/AdminRoomsClient";

export const metadata = {
  title: "Manajemen Unit Kamar — Admin InapKu",
};

async function AdminRoomsContent() {
  const { allowed } = await requirePageAuth(["ADMIN"], "/admin/rooms");
  if (!allowed) return null;

  const [roomsRaw, roomTypesRaw] = await Promise.all([
    prisma.room.findMany({
      orderBy: [{ roomTypeId: "asc" }, { roomNumber: "asc" }],
      include: { roomType: { select: { name: true } } },
    }),
    prisma.roomType.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  const rooms = roomsRaw.map((r) => ({
    id: r.id,
    roomNumber: r.roomNumber,
    roomTypeId: r.roomTypeId,
    roomTypeName: r.roomType?.name || "—",
    status: r.status,
    maintenanceNotes: r.maintenanceNotes,
  }));

  return (
    <div>
      <PageHeader
        eyebrow="Master Properti"
        title="Manajemen Unit Kamar"
        subtitle="Tambah unit fisik baru atau atur status termasuk perawatan dan penonaktifan (INACTIVE)."
      />
      <AdminRoomsClient initialRooms={rooms} roomTypes={roomTypesRaw} />
    </div>
  );
}

export default function AdminRoomsPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat unit kamar...</div>}>
      <AdminRoomsContent />
    </Suspense>
  );
}
