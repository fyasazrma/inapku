import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import {
  getReservationPolicyConfig,
  getTodayIsoInTimezone,
} from "@/lib/reservations/pricing";
import { PageHeader } from "@/components/dashboard/UiPrimitives";
import { ReceptionistReservationManagerClient } from "@/components/dashboard/receptionist/ReceptionistReservationManagerClient";

export const metadata = {
  title: "Daftar Reservasi — Resepsionis InapKu",
};

function addDaysIso(iso, deltaDays) {
  const d = new Date(`${iso}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

async function ReceptionistReservationsContent({ searchParams }) {
  const { allowed } = await requirePageAuth(
    ["RECEPTIONIST"],
    "/receptionist/reservations"
  );
  if (!allowed) return null;

  const [paramsRaw, policy] = await Promise.all([
    searchParams,
    getReservationPolicyConfig(),
  ]);
  const params = paramsRaw || {};
  const initialStatus = String(params.status || "ALL").toUpperCase();
  const initialSource = String(params.bookingSource || "ALL").toUpperCase();
  const initialQuery = String(params.q || params.search || "");
  const initialSortBy = String(params.sortBy || "createdAt");
  const initialSortOrder = String(params.sortOrder || "desc").toLowerCase();
  const initialPage = Math.max(1, Number.parseInt(String(params.page || "1"), 10) || 1);
  const initialLimit = Number.parseInt(String(params.limit || "20"), 10) || 20;

  const todayIso = getTodayIsoInTimezone(policy.timeZone);
  const tomorrowIso = addDaysIso(todayIso, 1);

  return (
    <div>
      <PageHeader
        eyebrow="Operasional Reservasi"
        title="Daftar Seluruh Reservasi"
        subtitle="Kelola dan pantau antrean reservasi dari kanal ONLINE, WALK_IN, dan WHATSAPP secara real-time."
      />
      <ReceptionistReservationManagerClient
        initialStatus={initialStatus}
        initialSource={initialSource}
        initialQuery={initialQuery}
        initialSortBy={initialSortBy}
        initialSortOrder={initialSortOrder}
        initialPage={initialPage}
        initialLimit={initialLimit}
        todayIso={todayIso}
        tomorrowIso={tomorrowIso}
        dpPercentage={policy.dpPercentage}
        dpDeadlineHours={policy.dpDeadlineHours}
        timeZone={policy.timeZone}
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
