import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { serializePayment } from "@/lib/dashboard/queries";
import { PageHeader } from "@/components/dashboard/UiPrimitives";
import { AdminRefundsClient } from "@/components/dashboard/admin/AdminRefundsClient";

export const metadata = {
  title: "Persetujuan Refund — Admin InapKu",
};

async function AdminRefundsContent() {
  const { allowed } = await requirePageAuth(["ADMIN"], "/admin/refunds");
  if (!allowed) return null;

  const refundsRaw = await prisma.payment.findMany({
    where: { transactionType: "REFUND" },
    orderBy: { createdAt: "desc" },
    include: {
      reservation: { include: { roomType: true, roomUnit: true } },
      refundRequester: { select: { name: true } },
      refundApprover: { select: { name: true } },
    },
  });

  return (
    <div>
      <PageHeader
        eyebrow="Otorisasi Keuangan"
        title="Persetujuan Refund 2-Tahap"
        subtitle="Tinjau dan setujui atau tolak permohonan refund yang diajukan oleh Resepsionis."
      />
      <AdminRefundsClient initialRefunds={refundsRaw.map(serializePayment)} />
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
