import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { getStaffOperationalOverview } from "@/lib/dashboard/queries";
import { PageHeader } from "@/components/dashboard/UiPrimitives";
import { OperationalCalendar } from "@/components/dashboard/Charts";

export const metadata = {
  title: "Kalender Monitoring — Admin InapKu",
};

async function AdminCalendarContent() {
  const { allowed } = await requirePageAuth(["ADMIN"], "/admin/calendar");
  if (!allowed) return null;

  const data = await getStaffOperationalOverview();

  return (
    <div>
      <PageHeader
        eyebrow="Monitoring Jadwal"
        title="Kalender Reservasi"
        subtitle="Pantau seluruh jadwal check-in dan check-out lintas kanal secara menyeluruh."
      />
      <div className="max-w-xl">
        <OperationalCalendar events={data.calendarEvents} />
      </div>
    </div>
  );
}

export default function AdminCalendarPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat kalender...</div>}>
      <AdminCalendarContent />
    </Suspense>
  );
}
