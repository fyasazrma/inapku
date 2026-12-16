import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { serializeReservation } from "@/lib/dashboard/queries";
import { PageHeader } from "@/components/dashboard/UiPrimitives";
import { ReceptionistAssignmentsClient } from "@/components/dashboard/receptionist/ReceptionistAssignmentsClient";

export const metadata = {
  title: "Penempatan Unit Kamar — Resepsionis InapKu",
};

async function ReceptionistAssignmentsContent() {
  const { allowed } = await requirePageAuth(
    ["RECEPTIONIST"],
    "/receptionist/assignments"
  );
  if (!allowed) return null;

  const [reservationsRaw, roomsRaw] = await Promise.all([
    prisma.reservation.findMany({
      where: {
        OR: [
          { status: "CONFIRMED" },
          { status: "PENDING", paymentStatus: "DP_PAID" },
        ],
      },
      orderBy: { checkInDate: "asc" },
      include: { roomType: true, roomUnit: true },
    }),
    prisma.room.findMany({
      where: { status: { in: ["AVAILABLE", "CLEANING"] } },
      orderBy: { roomNumber: "asc" },
    }),
  ]);

  const roomsByTypeId = {};
  for (const r of roomsRaw) {
    if (!roomsByTypeId[r.roomTypeId]) roomsByTypeId[r.roomTypeId] = [];
    roomsByTypeId[r.roomTypeId].push({
      id: r.id,
      roomNumber: r.roomNumber,
      status: r.status,
    });
  }

  return (
    <div>
      <PageHeader
        eyebrow="Alokasi Unit"
        title="Penempatan Unit Kamar"
        subtitle="Tetapkan maksimal satu unit kamar fisik sesuai tipe kamar untuk reservasi yang telah terverifikasi DP."
      />
      <ReceptionistAssignmentsClient
        reservations={reservationsRaw.map(serializeReservation)}
        roomsByTypeId={roomsByTypeId}
      />
    </div>
  );
}

export default function ReceptionistAssignmentsPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat antrean penempatan...</div>}>
      <ReceptionistAssignmentsContent />
    </Suspense>
  );
}
