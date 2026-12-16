import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/rbac";

export async function GET() {
  const guard = await requireApiAuth(["ADMIN"]);
  if (!guard.ok) return guard.response;

  const [usersCount, roomTypesCount, roomsCount, settingsCount] = await Promise.all([
    prisma.user.count(),
    prisma.roomType.count(),
    prisma.room.count(),
    prisma.propertySetting.count(),
  ]);

  return NextResponse.json(
    {
      success: true,
      role: guard.auth.user.role,
      user: guard.auth.user,
      summary: {
        usersCount,
        roomTypesCount,
        roomsCount,
        settingsCount,
      },
    },
    { status: 200 }
  );
}
