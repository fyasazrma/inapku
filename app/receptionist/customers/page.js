import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { PageHeader, EmptyState } from "@/components/dashboard/UiPrimitives";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { formatDate } from "@/components/dashboard/Formatters";

export const metadata = {
  title: "Data Pelanggan — Resepsionis InapKu",
};

async function ReceptionistCustomersContent() {
  const { allowed } = await requirePageAuth(
    ["RECEPTIONIST"],
    "/receptionist/customers"
  );
  if (!allowed) return null;

  const customers = await prisma.user.findMany({
    where: { role: "CUSTOMER" },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      isActive: true,
      createdAt: true,
      _count: { select: { reservations: true } },
    },
  });

  return (
    <div>
      <PageHeader
        eyebrow="Direktori Tamu"
        title="Data Pelanggan (Baca Saja)"
        subtitle="Daftar akun pelanggan terdaftar untuk kebutuhan operasional front desk. Pembuatan dan penonaktifan akun hanya dilakukan oleh Administrator."
      />

      {customers.length === 0 ? (
        <EmptyState
          icon="users"
          title="Belum ada pelanggan terdaftar"
          description="Akun pelanggan yang dibuat oleh Administrator akan muncul di sini."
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
                    Nama
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase" style={{ color: "var(--dash-muted)" }}>
                    Email & Telepon
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase" style={{ color: "var(--dash-muted)" }}>
                    Total Reservasi
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase" style={{ color: "var(--dash-muted)" }}>
                    Status
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase" style={{ color: "var(--dash-muted)" }}>
                    Terdaftar
                  </th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr
                    key={c.id}
                    style={{ borderBottom: "1px solid var(--dash-border)" }}
                  >
                    <td className="px-4 py-3.5 font-semibold">{c.name}</td>
                    <td className="px-4 py-3.5">
                      <div>{c.email}</div>
                      <div className="text-xs" style={{ color: "var(--dash-muted)" }}>
                        {c.phone || "—"}
                      </div>
                    </td>
                    <td className="dash-tabular px-4 py-3.5 font-semibold">
                      {c._count.reservations}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge type="active" value={String(c.isActive)} />
                    </td>
                    <td className="dash-tabular px-4 py-3.5 text-xs" style={{ color: "var(--dash-muted)" }}>
                      {formatDate(c.createdAt)}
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

export default function ReceptionistCustomersPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat data pelanggan...</div>}>
      <ReceptionistCustomersContent />
    </Suspense>
  );
}
