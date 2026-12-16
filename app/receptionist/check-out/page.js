import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { serializeReservation } from "@/lib/dashboard/queries";
import { PageHeader } from "@/components/dashboard/UiPrimitives";
import { ReceptionistCheckInOutClient } from "@/components/dashboard/receptionist/ReceptionistCheckInOutClient";

export const metadata = {
  title: "Daftar Check-out — Resepsionis InapKu",
};

async function CheckOutContent() {
  const { allowed } = await requirePageAuth(
    ["RECEPTIONIST"],
    "/receptionist/check-out"
  );
  if (!allowed) return null;

  const rowsRaw = await prisma.reservation.findMany({
    where: { status: "CHECKED_IN" },
    orderBy: { checkOutDate: "asc" },
    include: { roomType: true, roomUnit: true },
  });

  return (
    <div>
      <PageHeader
        eyebrow="Kepulangan Tamu"
        title="Daftar Check-out"
        subtitle="Selesaikan masa inap tamu yang sedang menginap dan tandai kamar untuk pembersihan (CLEANING)."
      />
      <ReceptionistCheckInOutClient
        mode="check-out"
        reservations={rowsRaw.map(serializeReservation)}
      />
    </div>
  );
}

export default function ReceptionistCheckOutPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat daftar check-out...</div>}>
      <CheckOutContent />
    </Suspense>
  );
}
