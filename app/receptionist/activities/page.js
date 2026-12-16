import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { PageHeader, EmptyState } from "@/components/dashboard/UiPrimitives";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { formatDateTime } from "@/components/dashboard/Formatters";

export const metadata = {
  title: "Aktivitas Operasional — Resepsionis InapKu",
};

async function ReceptionistActivitiesContent() {
  const { allowed } = await requirePageAuth(
    ["RECEPTIONIST"],
    "/receptionist/activities"
  );
  if (!allowed) return null;

  const histories = await prisma.reservationStatusHistory.findMany({
    orderBy: { createdAt: "desc" },
    take: 60,
    include: {
      reservation: { select: { reservationCode: true, guestName: true } },
      actor: { select: { name: true, role: true } },
    },
  });

  return (
    <div>
      <PageHeader
        eyebrow="Riwayat Perubahan"
        title="Aktivitas Operasional"
        subtitle="Catatan append-only setiap perubahan status reservasi oleh resepsionis maupun sistem."
      />

      {histories.length === 0 ? (
        <EmptyState
          icon="activity"
          title="Belum ada aktivitas operasional"
          description="Riwayat perubahan status reservasi akan tercatat otomatis di sini."
        />
      ) : (
        <div className="dash-card divide-y p-5" style={{ borderColor: "var(--dash-border)" }}>
          {histories.map((h) => (
            <div
              key={h.id}
              className="flex flex-col gap-2 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="dash-tabular text-sm font-bold">
                    {h.reservation?.reservationCode}
                  </span>
                  {h.oldStatus ? (
                    <>
                      <StatusBadge type="reservation" value={h.oldStatus} />
                      <span className="text-xs">→</span>
                    </>
                  ) : null}
                  <StatusBadge type="reservation" value={h.newStatus} />
                </div>
                <p className="text-xs" style={{ color: "var(--dash-muted)" }}>
                  Tamu: {h.reservation?.guestName} · Pelaku:{" "}
                  {h.actor?.name || h.actorType}
                  {h.notes ? ` · ${h.notes}` : ""}
                </p>
              </div>
              <span className="dash-tabular text-xs" style={{ color: "var(--dash-muted)" }}>
                {formatDateTime(h.createdAt)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ReceptionistActivitiesPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat aktivitas...</div>}>
      <ReceptionistActivitiesContent />
    </Suspense>
  );
}
