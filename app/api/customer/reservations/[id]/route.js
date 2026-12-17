import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { assertResourceOwner, requireApiAuth } from "@/lib/auth/rbac";
import { serializeReservation } from "@/lib/dashboard/queries";
import { expireOverduePendingReservations } from "@/lib/reservations/availability";

export async function GET(_request, { params }) {
  const guard = await requireApiAuth(["CUSTOMER"]);
  if (!guard.ok) return guard.response;

  const { id } = await params;
  const reservationId = Number(id);
  if (!Number.isInteger(reservationId) || reservationId <= 0) {
    return NextResponse.json(
      { success: false, message: "ID reservasi tidak valid." },
      { status: 400 }
    );
  }

  await expireOverduePendingReservations({ userId: guard.auth.user.id });

  const reservation = await prisma.reservation.findUnique({
    where: { id: reservationId },
    include: {
      roomType: true,
      roomUnit: true,
      payments: { orderBy: { createdAt: "desc" } },
      statusHistories: {
        orderBy: { createdAt: "desc" },
        include: { actor: { select: { name: true } } },
      },
    },
  });

  if (!reservation) {
    return NextResponse.json(
      { success: false, message: "Reservasi tidak ditemukan." },
      { status: 404 }
    );
  }

  if (!assertResourceOwner(guard.auth.user, reservation.userId)) {
    return NextResponse.json(
      {
        success: false,
        message: "Anda tidak memiliki izin mengakses reservasi milik pengguna lain.",
      },
      { status: 403 }
    );
  }

  return NextResponse.json(
    { success: true, reservation: serializeReservation(reservation) },
    { status: 200 }
  );
}
