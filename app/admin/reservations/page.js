import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { serializeReservation } from "@/lib/dashboard/queries";
import { PageHeader } from "@/components/dashboard/UiPrimitives";
import { ReceptionistReservationsClient } from "@/components/dashboard/receptionist/ReceptionistReservationsClient";

export const metadata = {
  title: "Monitoring Reservasi — Admin InapKu",
};

async function AdminReservationsContent({ searchParams }) {
  const { allowed } = await requirePageAuth(["ADMIN"], "/admin/reservations");
  if (!allowed) return null;

  const params = await searchParams;
  const initialStatus = params?.status || "ALL";

  const rowsRaw = await prisma.reservation.findMany({
    orderBy: { createdAt: "desc" },
    take: 250,
    include: { roomType: true, roomUnit: true },
  });

  return (
    <div>
      <PageHeader
        eyebrow="Monitoring Lintas Kanal"
        title="Seluruh Reservasi"
        subtitle="Pantau seluruh reservasi ONLINE, WALK_IN, dan WHATSAPP beserta status verifikasi pembayaran."
      />
      <ReceptionistReservationsClient
        initialReservations={rowsRaw.map(serializeReservation)}
        basePath="/admin/reservations"
        initialStatus={initialStatus}
      />
    </div>
  );
}

export default function AdminReservationsPage({ searchParams }) {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat daftar reservasi...</div>}>
      <AdminReservationsContent searchParams={searchParams} />
    </Suspense>
  );
}
