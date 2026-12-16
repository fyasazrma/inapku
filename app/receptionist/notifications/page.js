import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/dashboard/UiPrimitives";
import { NotificationsClient } from "@/components/dashboard/NotificationsClient";

export const metadata = {
  title: "Notifikasi — Resepsionis InapKu",
};

async function ReceptionistNotificationsContent() {
  const { allowed, auth } = await requirePageAuth(
    ["RECEPTIONIST"],
    "/receptionist/notifications"
  );
  if (!allowed) return null;

  const list = await prisma.notification.findMany({
    where: { userId: auth.user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <div>
      <PageHeader
        eyebrow="Pemberitahuan"
        title="Notifikasi Resepsionis"
        subtitle="Pemberitahuan operasional yang ditujukan ke akun Anda."
      />
      <NotificationsClient
        initialNotifications={list.map((n) => ({
          id: n.id,
          title: n.title,
          message: n.message,
          type: n.type,
          isRead: n.isRead,
          createdAt: n.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}

export default function ReceptionistNotificationsPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat notifikasi...</div>}>
      <ReceptionistNotificationsContent />
    </Suspense>
  );
}
