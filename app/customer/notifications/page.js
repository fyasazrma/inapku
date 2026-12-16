import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/dashboard/UiPrimitives";
import { NotificationsClient } from "@/components/dashboard/NotificationsClient";

export const metadata = {
  title: "Notifikasi — InapKu",
};

async function CustomerNotificationsContent() {
  const { allowed, auth } = await requirePageAuth(
    ["CUSTOMER"],
    "/customer/notifications"
  );
  if (!allowed) return null;

  const list = await prisma.notification.findMany({
    where: { userId: auth.user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  const serialized = list.map((n) => ({
    id: n.id,
    title: n.title,
    message: n.message,
    type: n.type,
    isRead: n.isRead,
    createdAt: n.createdAt.toISOString(),
  }));

  return (
    <div>
      <PageHeader
        eyebrow="Pemberitahuan"
        title="Notifikasi Akun"
        subtitle="Seluruh pembaruan status reservasi dan verifikasi pembayaran Anda."
      />
      <NotificationsClient initialNotifications={serialized} />
    </div>
  );
}

export default function CustomerNotificationsPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat notifikasi...</div>}>
      <CustomerNotificationsContent />
    </Suspense>
  );
}
