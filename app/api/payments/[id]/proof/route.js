import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { assertResourceOwner, requireApiAuth } from "@/lib/auth/rbac";
import { readPrivatePaymentProof } from "@/lib/storage/payment-proof-storage";

export async function GET(_request, { params }) {
  const guard = await requireApiAuth(["CUSTOMER", "RECEPTIONIST", "ADMIN"]);
  if (!guard.ok) return guard.response;

  const { id } = await params;
  const paymentId = Number(id);
  if (!Number.isInteger(paymentId) || paymentId <= 0) {
    return NextResponse.json(
      { success: false, message: "ID pembayaran tidak valid." },
      { status: 400 }
    );
  }

  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    select: {
      id: true,
      proofImageUrl: true,
      reservation: {
        select: { userId: true },
      },
    },
  });

  if (!payment || !payment.proofImageUrl) {
    return NextResponse.json(
      { success: false, message: "Bukti pembayaran tidak ditemukan." },
      { status: 404 }
    );
  }

  // Anti-IDOR: Customer hanya dapat melihat bukti pembayaran miliknya sendiri
  if (
    !assertResourceOwner(guard.auth.user, payment.reservation?.userId, [
      "RECEPTIONIST",
      "ADMIN",
    ])
  ) {
    return NextResponse.json(
      {
        success: false,
        message: "Anda tidak memiliki izin mengakses bukti pembayaran ini.",
      },
      { status: 403 }
    );
  }

  const file = await readPrivatePaymentProof(payment.proofImageUrl);
  if (!file) {
    return NextResponse.json(
      { success: false, message: "Berkas bukti pembayaran tidak tersedia di penyimpanan." },
      { status: 404 }
    );
  }

  return new NextResponse(file.buffer, {
    status: 200,
    headers: {
      "Content-Type": file.contentType,
      "Content-Disposition": `inline; filename="${file.fileName}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
