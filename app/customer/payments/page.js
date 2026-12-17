import Link from "next/link";
import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { serializePayment } from "@/lib/dashboard/queries";
import { PageHeader, EmptyState } from "@/components/dashboard/UiPrimitives";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { formatDateTime, formatRupiah } from "@/components/dashboard/Formatters";

export const metadata = {
  title: "Pembayaran Saya — InapKu",
};

async function CustomerPaymentsContent() {
  const { allowed, auth } = await requirePageAuth(
    ["CUSTOMER"],
    "/customer/payments"
  );
  if (!allowed) return null;

  const paymentsRaw = await prisma.payment.findMany({
    where: { reservation: { userId: auth.user.id } },
    orderBy: { createdAt: "desc" },
    include: {
      reservation: {
        include: { roomType: true, roomUnit: true },
      },
    },
  });

  const payments = paymentsRaw.map(serializePayment);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Keuangan Pelanggan"
        title="Riwayat & Status Pembayaran"
        subtitle="Pantau verifikasi DP 30%, pelunasan sisa 70% saat check-in, dan status refund."
      />

      <div
        className="rounded-2xl border p-4 text-xs leading-relaxed"
        style={{
          borderColor: "var(--dash-border-strong)",
          backgroundColor: "var(--dash-surface)",
          color: "var(--dash-muted)",
        }}
      >
        <strong style={{ color: "var(--dash-ink)" }}>Aturan Verifikasi Manual:</strong>{" "}
        Mengunggah bukti pembayaran DP 30% tidak langsung menjadikan pembayaran berstatus terverifikasi. Seluruh bukti pembayaran non-tunai diperiksa secara manual oleh Resepsionis InapKu.
      </div>

      {payments.length === 0 ? (
        <EmptyState
          icon="creditCard"
          title="Belum ada transaksi pembayaran"
          description="Transaksi DP 30%, pelunasan 70%, maupun refund untuk reservasi Anda akan tampil di sini."
          action={
            <Link href="/customer/explore" className="dash-btn-secondary">
              Lihat Estimasi Biaya Kamar
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {payments.map((p) => (
            <div
              key={p.id}
              className="dash-card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="dash-tabular text-sm font-bold">
                    {p.reservation?.reservationCode || `#${p.reservationId}`}
                  </span>
                  <StatusBadge type="payment_type" value={p.transactionType} />
                  <StatusBadge type="payment_tx" value={p.verificationStatus} />
                </div>
                <p className="text-xs" style={{ color: "var(--dash-muted)" }}>
                  Metode: {p.paymentMethod || "Menunggu penentuan"} ·{" "}
                  {formatDateTime(p.createdAt)}
                </p>
                {p.rejectionReason ? (
                  <p className="text-xs" style={{ color: "var(--dash-danger)" }}>
                    Alasan penolakan: {p.rejectionReason}
                  </p>
                ) : null}
              </div>
              <div className="flex items-center justify-between gap-3 sm:justify-end">
                <span className="dash-tabular text-base font-bold">
                  {formatRupiah(p.amount)}
                </span>
                {p.proofViewUrl ? (
                  <a
                    href={p.proofViewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="dash-btn-secondary !min-h-[36px] !text-xs"
                  >
                    Lihat Bukti
                  </a>
                ) : null}
                <Link
                  href={`/customer/reservations/${p.reservationId}`}
                  className="dash-btn-secondary !min-h-[36px] !text-xs"
                >
                  Lihat Reservasi
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function CustomerPaymentsPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat riwayat pembayaran...</div>}>
      <CustomerPaymentsContent />
    </Suspense>
  );
}
