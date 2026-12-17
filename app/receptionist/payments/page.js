import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { serializePayment, serializeReservation } from "@/lib/dashboard/queries";
import { PageHeader } from "@/components/dashboard/UiPrimitives";
import { ReceptionistPaymentsClient } from "@/components/dashboard/receptionist/ReceptionistPaymentsClient";

export const metadata = {
  title: "Verifikasi Pembayaran — Resepsionis InapKu",
};

async function ReceptionistPaymentsContent() {
  const { allowed } = await requirePageAuth(
    ["RECEPTIONIST"],
    "/receptionist/payments"
  );
  if (!allowed) return null;

  const [paymentsRaw, availableRoomsRaw, settlementCandidatesRaw] =
    await Promise.all([
      prisma.payment.findMany({
        orderBy: { createdAt: "desc" },
        take: 150,
        include: {
          reservation: {
            include: { roomType: true, roomUnit: true },
          },
          verifier: { select: { name: true } },
        },
      }),
      prisma.room.findMany({
        where: { status: { in: ["AVAILABLE", "CLEANING"] } },
        orderBy: { roomNumber: "asc" },
        include: { roomType: { select: { name: true } } },
      }),
      prisma.reservation.findMany({
        where: {
          status: { in: ["CONFIRMED", "CHECKED_IN"] },
          paymentStatus: "DP_PAID",
        },
        orderBy: { checkInDate: "asc" },
        include: { roomType: true, roomUnit: true },
      }),
    ]);

  const availableRoomsByType = {};
  for (const rm of availableRoomsRaw) {
    const key = rm.roomType?.name || "Lainnya";
    if (!availableRoomsByType[key]) availableRoomsByType[key] = [];
    availableRoomsByType[key].push({
      id: rm.id,
      roomNumber: rm.roomNumber,
      status: rm.status,
    });
  }

  return (
    <div>
      <PageHeader
        eyebrow="Verifikasi Manual & Pelunasan"
        title="Manajemen Pembayaran DP 30% & Pelunasan 70%"
        subtitle="Periksa bukti pembayaran transfer bank / QRIS, verifikasi atau tolak dengan alasan tercatat, serta catat pelunasan sisa 70%."
      />
      <ReceptionistPaymentsClient
        initialPayments={paymentsRaw.map(serializePayment)}
        availableRoomsByType={availableRoomsByType}
        settlementCandidates={settlementCandidatesRaw.map(serializeReservation)}
      />
    </div>
  );
}

export default function ReceptionistPaymentsPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat antrean pembayaran...</div>}>
      <ReceptionistPaymentsContent />
    </Suspense>
  );
}
