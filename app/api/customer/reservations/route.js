import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/rbac";
import { serializeReservation } from "@/lib/dashboard/queries";

export async function GET(request) {
  const guard = await requireApiAuth(["CUSTOMER"]);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") || 10)));

  const where = { userId: guard.auth.user.id };

  const [total, rows] = await Promise.all([
    prisma.reservation.count({ where }),
    prisma.reservation.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: { roomType: true, roomUnit: true },
    }),
  ]);

  return NextResponse.json(
    {
      success: true,
      reservations: rows.map(serializeReservation),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    },
    { status: 200 }
  );
}
