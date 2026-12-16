import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/rbac";

export async function GET() {
  const guard = await requireApiAuth(["RECEPTIONIST"]);
  if (!guard.ok) return guard.response;

  const [roomTypesCount, roomsCount, availableRoomsCount] = await Promise.all([
    prisma.roomType.count({ where: { isActive: true } }),
    prisma.room.count(),
    prisma.room.count({ where: { status: "AVAILABLE" } }),
  ]);

  return NextResponse.json(
    {
      success: true,
      role: guard.auth.user.role,
      user: guard.auth.user,
      summary: {
        roomTypesCount,
        roomsCount,
        availableRoomsCount,
      },
    },
    { status: 200 }
  );
}
