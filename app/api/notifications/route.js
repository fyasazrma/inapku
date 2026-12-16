import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/rbac";
import { verifySameOrigin } from "@/lib/auth/csrf";

export async function GET() {
  const guard = await requireApiAuth(["CUSTOMER", "RECEPTIONIST", "ADMIN"]);
  if (!guard.ok) return guard.response;

  const notifications = await prisma.notification.findMany({
    where: { userId: guard.auth.user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return NextResponse.json({ success: true, notifications }, { status: 200 });
}

export async function PATCH(request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { success: false, message: "Permintaan lintas asal ditolak." },
      { status: 403 }
    );
  }

  const guard = await requireApiAuth(["CUSTOMER", "RECEPTIONIST", "ADMIN"]);
  if (!guard.ok) return guard.response;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Body JSON tidak valid." },
      { status: 400 }
    );
  }

  const now = new Date();
  if (body.markAll) {
    await prisma.notification.updateMany({
      where: { userId: guard.auth.user.id, isRead: false },
      data: { isRead: true, readAt: now },
    });
    return NextResponse.json({ success: true }, { status: 200 });
  }

  const notificationId = Number(body.notificationId);
  if (!Number.isInteger(notificationId) || notificationId <= 0) {
    return NextResponse.json(
      { success: false, message: "ID notifikasi tidak valid." },
      { status: 400 }
    );
  }

  // Scoped strictly ke userId sendiri (anti-IDOR)
  const result = await prisma.notification.updateMany({
    where: { id: notificationId, userId: guard.auth.user.id },
    data: { isRead: true, readAt: now },
  });

  if (result.count === 0) {
    return NextResponse.json(
      { success: false, message: "Notifikasi tidak ditemukan." },
      { status: 404 }
    );
  }

  return NextResponse.json({ success: true }, { status: 200 });
}
