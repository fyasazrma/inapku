import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { serializePayment } from "@/lib/dashboard/queries";
import { getAssignableRoomsByReservationMap } from "@/lib/reservations/operations";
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

  const paymentsRaw = await prisma.payment.findMany({
    orderBy: { createdAt: "desc" },
    take: 150,
    include: {
      reservation: {
        include: { roomType: true, roomUnit: true },
      },
      verifier: { select: { name: true } },
    },
  });

  const pendingDpReservations = paymentsRaw
    .filter(
      (p) =>
        p.transactionType === "DP" &&
        p.verificationStatus === "PENDING_VERIFICATION" &&
        p.reservation
    )
    .map((p) => p.reservation);

  const assignableRoomsByResId = await getAssignableRoomsByReservationMap(
    pendingDpReservations
  );

  return (
    <div>
      <PageHeader
        eyebrow="Verifikasi Manual DP 30%"
        title="Verifikasi Pembayaran DP & Riwayat Transaksi"
        subtitle="Periksa bukti pembayaran transfer bank / QRIS, verifikasi atau tolak dengan alasan tercatat. Pelunasan sisa 70% diproses saat tamu check-in."
      />
      <ReceptionistPaymentsClient
        initialPayments={paymentsRaw.map(serializePayment)}
        assignableRoomsByResId={assignableRoomsByResId}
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
