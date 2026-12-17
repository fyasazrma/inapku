import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/rbac";
import {
  getReservationPolicyConfig,
  validateStayDates,
} from "@/lib/reservations/pricing";
import { searchAvailableRoomTypes } from "@/lib/reservations/availability";

export async function GET(request) {
  const guard = await requireApiAuth(["CUSTOMER", "RECEPTIONIST", "ADMIN"]);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const checkIn = searchParams.get("checkIn") || "";
  const checkOut = searchParams.get("checkOut") || "";
  const guestsParam = searchParams.get("guests");
  const guestCount = guestsParam ? Number(guestsParam) : 1;

  if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 20) {
    return NextResponse.json(
      { success: false, message: "Jumlah tamu harus berupa angka antara 1 sampai 20." },
      { status: 400 }
    );
  }

  const policy = await getReservationPolicyConfig();
  const dateCheck = validateStayDates(checkIn, checkOut, policy.timeZone);
  if (!dateCheck.ok) {
    return NextResponse.json(
      { success: false, message: dateCheck.message },
      { status: 400 }
    );
  }

  try {
    const data = await searchAvailableRoomTypes({
      checkInDate: dateCheck.checkInDate,
      checkOutDate: dateCheck.checkOutDate,
      nights: dateCheck.nights,
      guestCount,
    });

    return NextResponse.json(
      {
        success: true,
        query: {
          checkIn: dateCheck.checkInIso,
          checkOut: dateCheck.checkOutIso,
          nights: dateCheck.nights,
          guests: guestCount,
        },
        policy: data.policy,
        roomTypes: data.roomTypes,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[Room Availability Error]", err?.message || err);
    return NextResponse.json(
      {
        success: false,
        message: "Gagal memeriksa ketersediaan kamar. Silakan coba lagi.",
      },
      { status: 500 }
    );
  }
}
