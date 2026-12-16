import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { serializeReservation } from "@/lib/dashboard/queries";
import { PageHeader } from "@/components/dashboard/UiPrimitives";
import { ReceptionistReservationsClient } from "@/components/dashboard/receptionist/ReceptionistReservationsClient";

export const metadata = {
  title: "Daftar Reservasi — Resepsionis InapKu",
};

async function ReceptionistReservationsContent({ searchParams }) {
  const { allowed } = await requirePageAuth(
    ["RECEPTIONIST"],
    "/receptionist/reservations"
  );
  if (!allowed) return null;

  const params = await searchParams;
  const initialStatus = params?.status || "ALL";

  const rowsRaw = await prisma.reservation.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { roomType: true, roomUnit: true },
  });

  const rows = rowsRaw.map(serializeReservation);

  return (
    <div>
      <PageHeader
        eyebrow="Operasional Reservasi"
        title="Daftar Seluruh Reservasi"
        subtitle="Kelola antrean reservasi dari kanal ONLINE, WALK_IN, dan WHATSAPP."
      />
      <ReceptionistReservationsClient
        initialReservations={rows}
        basePath="/receptionist/reservations"
        initialStatus={initialStatus}
      />
    </div>
  );
}

export default function ReceptionistReservationsPage({ searchParams }) {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat daftar reservasi...</div>}>
      <ReceptionistReservationsContent searchParams={searchParams} />
    </Suspense>
  );
}
