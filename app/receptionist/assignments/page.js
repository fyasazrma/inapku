import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { serializeReservation } from "@/lib/dashboard/queries";
import { getAssignableRoomsByReservationMap } from "@/lib/reservations/operations";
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

  const reservationsRaw = await prisma.reservation.findMany({
    where: {
      OR: [
        { status: "CONFIRMED" },
        { status: "PENDING", paymentStatus: "DP_PAID" },
      ],
    },
    orderBy: { checkInDate: "asc" },
    include: { roomType: true, roomUnit: true },
  });

  const assignableRoomsByResId =
    await getAssignableRoomsByReservationMap(reservationsRaw);

  return (
    <div>
      <PageHeader
        eyebrow="Alokasi Unit"
        title="Penempatan Unit Kamar"
        subtitle="Tetapkan maksimal satu unit kamar fisik bebas bentrok jadwal sesuai tipe kamar untuk reservasi dengan DP terverifikasi."
      />
      <ReceptionistAssignmentsClient
        reservations={reservationsRaw.map(serializeReservation)}
        assignableRoomsByResId={assignableRoomsByResId}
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
