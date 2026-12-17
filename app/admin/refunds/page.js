import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { serializePayment } from "@/lib/dashboard/queries";
import {
  calculateVerifiedPaidTotal,
  evaluateRefundEligibility,
} from "@/lib/reservations/cancellation";
import { PageHeader } from "@/components/dashboard/UiPrimitives";
import { AdminRefundsClient } from "@/components/dashboard/admin/AdminRefundsClient";

export const metadata = {
  title: "Persetujuan Refund — Admin InapKu",
};

async function loadAdminRefunds() {
  const refundsRaw = await prisma.payment.findMany({
    where: { transactionType: "REFUND" },
    orderBy: { createdAt: "desc" },
    include: {
      reservation: {
        include: {
          roomType: true,
          roomUnit: true,
          payments: {
            select: {
              id: true,
              transactionType: true,
              verificationStatus: true,
              amount: true,
            },
          },
        },
      },
      refundRequester: { select: { name: true } },
      refundApprover: { select: { name: true } },
    },
  });

  return refundsRaw.map((p) => {
    const base = serializePayment(p);
    const resv = p.reservation;
    const resPayments = resv?.payments || [];
    const verifiedPaidTotal = calculateVerifiedPaidTotal(resPayments);
    const rawEligibility = resv
      ? evaluateRefundEligibility({
          status: resv.status,
          cancellationSource: resv.cancellationSource,
          checkInDate: resv.checkInDate,
          cancelledAt: resv.cancelledAt,
          payments: resPayments,
        })
      : null;

    return {
      ...base,
      verifiedPaidTotal,
      eligibility: rawEligibility
        ? {
            eligible: rawEligibility.eligible,
            code: rawEligibility.code,
            refundableAmount: rawEligibility.refundableAmount,
            refundDeadlineAt: rawEligibility.refundDeadlineAt
              ? rawEligibility.refundDeadlineAt.toISOString()
              : null,
            reason: rawEligibility.reason,
          }
        : null,
      reservation: resv
        ? {
            ...base.reservation,
            guestPhone: resv.guestPhone,
            guestEmail: resv.guestEmail,
            checkInDate: resv.checkInDate ? resv.checkInDate.toISOString() : null,
            checkOutDate: resv.checkOutDate ? resv.checkOutDate.toISOString() : null,
            cancellationSource: resv.cancellationSource,
            cancelledAt: resv.cancelledAt ? resv.cancelledAt.toISOString() : null,
            cancellationReason: resv.cancellationReason,
          }
        : null,
    };
  });
}

async function AdminRefundsContent() {
  const { allowed } = await requirePageAuth(["ADMIN"], "/admin/refunds");
  if (!allowed) return null;

  const refunds = await loadAdminRefunds();

  return (
    <div>
      <PageHeader
        eyebrow="Otorisasi Keuangan"
        title="Persetujuan Refund 2-Tahap"
        subtitle="Tinjau kelayakan kebijakan 24 jam, sumber pembatalan, nominal pembayaran terverifikasi, lalu setujui atau tolak permohonan refund dari Resepsionis."
      />
      <AdminRefundsClient initialRefunds={refunds} />
    </div>
  );
}

export default function AdminRefundsPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat antrean refund...</div>}>
      <AdminRefundsContent />
    </Suspense>
  );
}
