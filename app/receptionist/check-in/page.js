import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { serializeReservation } from "@/lib/dashboard/queries";
import { PageHeader } from "@/components/dashboard/UiPrimitives";
import { ReceptionistCheckInOutClient } from "@/components/dashboard/receptionist/ReceptionistCheckInOutClient";

export const metadata = {
  title: "Daftar Check-in — Resepsionis InapKu",
};

async function CheckInContent() {
  const { allowed } = await requirePageAuth(
    ["RECEPTIONIST"],
    "/receptionist/check-in"
  );
  if (!allowed) return null;

  const rowsRaw = await prisma.reservation.findMany({
    where: { status: "CONFIRMED" },
    orderBy: { checkInDate: "asc" },
    include: { roomType: true, roomUnit: true },
  });

  return (
    <div>
      <PageHeader
        eyebrow="Kedatangan Tamu"
        title="Daftar Check-in & Pelunasan 70%"
        subtitle="Proses kedatangan tamu terkonfirmasi beserta pencatatan pelunasan sisa 70%."
      />
      <ReceptionistCheckInOutClient
        mode="check-in"
        reservations={rowsRaw.map(serializeReservation)}
      />
    </div>
  );
}

export default function ReceptionistCheckInPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat daftar check-in...</div>}>
      <CheckInContent />
    </Suspense>
  );
}
