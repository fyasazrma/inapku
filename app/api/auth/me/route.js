import { NextResponse } from "next/server";
import { getRoleHomePath, requireApiAuth } from "@/lib/auth/rbac";

export async function GET() {
  const guard = await requireApiAuth();
  if (!guard.ok) return guard.response;

  const { user, session } = guard.auth;
  return NextResponse.json(
    {
      success: true,
      user,
      session: {
        id: session.id,
        expiresAt: session.expiresAt,
      },
      redirectTo: getRoleHomePath(user.role),
    },
    { status: 200 }
  );
}
