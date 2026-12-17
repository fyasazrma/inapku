import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { serializePayment } from "@/lib/dashboard/queries";
import { PageHeader, EmptyState } from "@/components/dashboard/UiPrimitives";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { formatDateTime, formatRupiah } from "@/components/dashboard/Formatters";

export const metadata = {
  title: "Monitoring Pembayaran — Admin InapKu",
};

async function AdminPaymentsContent() {
  const { allowed } = await requirePageAuth(["ADMIN"], "/admin/payments");
  if (!allowed) return null;

  const paymentsRaw = await prisma.payment.findMany({
    orderBy: { createdAt: "desc" },
    take: 150,
    include: {
      reservation: { include: { roomType: true, roomUnit: true } },
      verifier: { select: { name: true } },
      refundApprover: { select: { name: true } },
    },
  });

  const payments = paymentsRaw.map(serializePayment);

  return (
    <div>
      <PageHeader
        eyebrow="Ledger Keuangan"
        title="Monitoring Seluruh Pembayaran"
        subtitle="Pantau transaksi DP 30%, pelunasan 70%, dan refund dalam ledger immutable InapKu."
      />

      {payments.length === 0 ? (
        <EmptyState
          icon="creditCard"
          title="Belum ada transaksi pembayaran"
          description="Seluruh transaksi DP, pelunasan check-in, dan refund yang tercatat akan muncul di tabel ini."
        />
      ) : (
        <div className="dash-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr
                  style={{
                    borderBottom: "1px solid var(--dash-border)",
                    backgroundColor: "var(--dash-surface-2)",
                  }}
                >
                  <th className="px-4 py-3 text-xs font-semibold uppercase" style={{ color: "var(--dash-muted)" }}>
                    Reservasi
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase" style={{ color: "var(--dash-muted)" }}>
                    Jenis & Status
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase" style={{ color: "var(--dash-muted)" }}>
                    Metode / Ref
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase" style={{ color: "var(--dash-muted)" }}>
                    Nominal
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase" style={{ color: "var(--dash-muted)" }}>
                    Waktu
                  </th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id} style={{ borderBottom: "1px solid var(--dash-border)" }}>
                    <td className="px-4 py-3.5">
                      <p className="dash-tabular font-bold">
                        {p.reservation?.reservationCode || `#${p.reservationId}`}
                      </p>
                      <p className="text-xs" style={{ color: "var(--dash-muted)" }}>
                        {p.reservation?.guestName || "—"}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1.5">
                        <StatusBadge type="payment_type" value={p.transactionType} />
                        <StatusBadge type="payment_tx" value={p.verificationStatus} />
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <div>{p.paymentMethod || "—"}</div>
                      <div style={{ color: "var(--dash-muted)" }}>
                        {p.referenceNumber || "—"}
                      </div>
                      {p.proofViewUrl ? (
                        <a
                          href={p.proofViewUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-block font-semibold hover:underline"
                          style={{ color: "var(--dash-accent)" }}
                        >
                          Lihat Bukti
                        </a>
                      ) : null}
                    </td>
                    <td className="dash-tabular px-4 py-3.5 font-bold">
                      {formatRupiah(p.amount)}
                    </td>
                    <td className="dash-tabular px-4 py-3.5 text-xs" style={{ color: "var(--dash-muted)" }}>
                      {formatDateTime(p.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminPaymentsPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat data pembayaran...</div>}>
      <AdminPaymentsContent />
    </Suspense>
  );
}
