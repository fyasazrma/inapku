import { Suspense } from "react";
import { requirePageAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/dashboard/UiPrimitives";
import { ExploreRoomsClient } from "@/components/dashboard/customer/ExploreRoomsClient";
import {
  getReservationPolicyConfig,
  getTodayIsoInTimezone,
  parseIsoDateStrict,
} from "@/lib/reservations/pricing";
import { searchAvailableRoomTypes } from "@/lib/reservations/availability";

export const metadata = {
  title: "Cari Kamar — InapKu",
};

function addDaysIso(iso, days) {
  const dt = parseIsoDateStrict(iso);
  if (!dt) return iso;
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

async function ExploreContent({ searchParams }) {
  const { allowed, auth } = await requirePageAuth(["CUSTOMER"], "/customer/explore");
  if (!allowed) return null;

  const params = await searchParams;
  const initialRoomTypeId = params?.roomTypeId ? Number(params.roomTypeId) : null;

  const policy = await getReservationPolicyConfig();
  const todayIso = getTodayIsoInTimezone(policy.timeZone);
  const defaultCheckIn = addDaysIso(todayIso, 1);
  const defaultCheckOut = addDaysIso(todayIso, 2);

  const [availability, dbUser] = await Promise.all([
    searchAvailableRoomTypes({
      checkInDate: parseIsoDateStrict(defaultCheckIn),
      checkOutDate: parseIsoDateStrict(defaultCheckOut),
      nights: 1,
      guestCount: 1,
    }),
    prisma.user.findUnique({
      where: { id: auth.user.id },
      select: { name: true, phone: true, email: true },
    }),
  ]);

  return (
    <div>
      <PageHeader
        eyebrow="Pencarian & Reservasi"
        title="Cari Kamar InapKu"
        subtitle="Pilih tanggal menginap untuk melihat ketersediaan tipe kamar, rincian biaya, dan uang muka 30%."
      />
      <ExploreRoomsClient
        initialRoomTypes={availability.roomTypes}
        initialRoomTypeId={initialRoomTypeId}
        todayIso={todayIso}
        defaultCheckIn={defaultCheckIn}
        defaultCheckOut={defaultCheckOut}
        dpPercentage={availability.policy.dpPercentage}
        dpDeadlineHours={availability.policy.dpDeadlineHours}
        defaultGuest={{
          name: dbUser?.name || auth.user.name || "",
          phone: dbUser?.phone || "",
          email: dbUser?.email || auth.user.email || "",
        }}
      />
    </div>
  );
}

export default function CustomerExplorePage({ searchParams }) {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm">Memuat ketersediaan kamar...</div>}>
      <ExploreContent searchParams={searchParams} />
    </Suspense>
  );
}
