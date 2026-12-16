import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { getStaffOperationalOverview } from "@/lib/dashboard/queries";
import { PageHeader } from "@/components/dashboard/UiPrimitives";
import { OperationalCalendar } from "@/components/dashboard/Charts";

export const metadata = {
  title: "Kalender Operasional — Resepsionis InapKu",
};

async function ReceptionistCalendarContent() {
  const { allowed } = await requirePageAuth(
    ["RECEPTIONIST"],
    "/receptionist/calendar"
  );
  if (!allowed) return null;

  const data = await getStaffOperationalOverview();

  return (
    <div>
      <PageHeader
        eyebrow="Jadwal Menginap"
        title="Kalender Reservasi"
        subtitle="Klik tanggal pada kalender untuk melihat jadwal check-in dan check-out."
      />
      <div className="max-w-xl">
        <OperationalCalendar events={data.calendarEvents} />
      </div>
    </div>
  );
}

export default function ReceptionistCalendarPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat kalender...</div>}>
      <ReceptionistCalendarContent />
    </Suspense>
  );
}
