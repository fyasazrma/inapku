import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { PageHeader, EmptyState } from "@/components/dashboard/UiPrimitives";
import { formatDateTime } from "@/components/dashboard/Formatters";

export const metadata = {
  title: "Audit Log — Admin InapKu",
};

async function AdminAuditLogsContent() {
  const { allowed } = await requirePageAuth(["ADMIN"], "/admin/audit-logs");
  if (!allowed) return null;

  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      actor: { select: { name: true, email: true, role: true } },
    },
  });

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Kepatuhan & Keamanan"
        title="Audit Log Sistem (Baca Saja)"
        subtitle="Tabel audit_logs bersifat append-only di tingkat PostgreSQL. Tidak tersedia aksi ubah maupun hapus."
      />

      {logs.length === 0 ? (
        <EmptyState
          icon="fileText"
          title="Belum ada entri audit log"
          description="Seluruh aktivitas autentikasi, perubahan master data, pembayaran, dan refund tercatat otomatis."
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
                    Waktu
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase" style={{ color: "var(--dash-muted)" }}>
                    Aktor
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase" style={{ color: "var(--dash-muted)" }}>
                    Entitas & ID
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase" style={{ color: "var(--dash-muted)" }}>
                    Aksi
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase" style={{ color: "var(--dash-muted)" }}>
                    Alasan / Ringkasan
                  </th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id} style={{ borderBottom: "1px solid var(--dash-border)" }}>
                    <td className="dash-tabular px-4 py-3 text-xs whitespace-nowrap" style={{ color: "var(--dash-muted)" }}>
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-semibold">
                        {log.actor?.name || log.actorType}
                      </div>
                      <div style={{ color: "var(--dash-muted)" }}>
                        {log.actor?.email || "—"}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs font-mono">
                      {log.entityType} #{log.entityId}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold">
                      {log.action}
                    </td>
                    <td className="px-4 py-3 text-xs" style={{ color: "var(--dash-muted)" }}>
                      {log.reason || "—"}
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

export default function AdminAuditLogsPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat audit log...</div>}>
      <AdminAuditLogsContent />
    </Suspense>
  );
}
