import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/rbac";
import { serializePayment } from "@/lib/dashboard/queries";

export async function GET() {
  const guard = await requireApiAuth(["CUSTOMER"]);
  if (!guard.ok) return guard.response;

  const payments = await prisma.payment.findMany({
    where: { reservation: { userId: guard.auth.user.id } },
    orderBy: { createdAt: "desc" },
    include: {
      reservation: {
        include: { roomType: true, roomUnit: true },
      },
    },
  });

  return NextResponse.json(
    {
      success: true,
      payments: payments.map(serializePayment),
    },
    { status: 200 }
  );
}
