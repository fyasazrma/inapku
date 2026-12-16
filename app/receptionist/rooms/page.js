import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/dashboard/UiPrimitives";
import { ReceptionistRoomsClient } from "@/components/dashboard/receptionist/ReceptionistRoomsClient";

export const metadata = {
  title: "Status Fisik Kamar — Resepsionis InapKu",
};

async function ReceptionistRoomsContent() {
  const { allowed } = await requirePageAuth(
    ["RECEPTIONIST"],
    "/receptionist/rooms"
  );
  if (!allowed) return null;

  const roomsRaw = await prisma.room.findMany({
    orderBy: [{ roomTypeId: "asc" }, { roomNumber: "asc" }],
    include: { roomType: { select: { name: true } } },
  });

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
        eyebrow="Housekeeping & Operasional"
        title="Status Fisik Unit Kamar"
        subtitle="Pantau dan perbarui status operasional unit (AVAILABLE, CLEANING, MAINTENANCE)."
      />
      <ReceptionistRoomsClient initialRooms={rooms} />
    </div>
  );
}

export default function ReceptionistRoomsPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat daftar unit kamar...</div>}>
      <ReceptionistRoomsContent />
    </Suspense>
  );
}
