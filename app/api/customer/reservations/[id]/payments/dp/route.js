import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { assertResourceOwner, requireApiAuth } from "@/lib/auth/rbac";
import { verifySameOrigin } from "@/lib/auth/csrf";
import { writeDashboardAuditLog } from "@/lib/dashboard/audit";
import { serializePayment } from "@/lib/dashboard/queries";
import {
  deletePrivatePaymentProof,
  getPaymentProofStorageStatus,
  savePrivatePaymentProof,
  validateProofFile,
} from "@/lib/storage/payment-proof-storage";

const ALLOWED_ONLINE_DP_METHODS = ["BANK_TRANSFER", "QRIS"];

export async function POST(request, { params }) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { success: false, message: "Permintaan lintas asal ditolak." },
      { status: 403 }
    );
  }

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

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      {
        success: false,
        message: "Permintaan harus menggunakan multipart/form-data dengan lampiran bukti pembayaran.",
      },
      { status: 400 }
    );
  }

  const paymentMethod = String(formData.get("paymentMethod") || "").trim();
  const referenceNumber =
    String(formData.get("referenceNumber") || "").trim().slice(0, 120) || null;
  const notes =
    String(formData.get("notes") || "").trim().slice(0, 400) || null;
  const file = formData.get("proofFile");

  if (!ALLOWED_ONLINE_DP_METHODS.includes(paymentMethod)) {
    return NextResponse.json(
      {
        success: false,
        message:
          "Metode pembayaran uang muka online hanya mendukung Transfer Bank (BANK_TRANSFER) atau QRIS.",
      },
      { status: 400 }
    );
  }

  if (!file || typeof file === "string" || typeof file.arrayBuffer !== "function") {
    return NextResponse.json(
      { success: false, message: "File bukti pembayaran wajib diunggah." },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const fileCheck = validateProofFile({
    fileName: file.name,
    mimeType: file.type,
    buffer,
  });
  if (!fileCheck.ok) {
    return NextResponse.json(
      { success: false, message: fileCheck.message },
      { status: 400 }
    );
  }

  // Cek kepemilikan reservasi terlebih dahulu (anti-IDOR) sebelum menyimpan file
  const preCheck = await prisma.reservation.findUnique({
    where: { id: reservationId },
    select: {
      id: true,
      userId: true,
      status: true,
      paymentStatus: true,
      dpDueAt: true,
    },
  });

  if (!preCheck) {
    return NextResponse.json(
      { success: false, message: "Reservasi tidak ditemukan." },
      { status: 404 }
    );
  }

  if (!assertResourceOwner(guard.auth.user, preCheck.userId)) {
    return NextResponse.json(
      {
        success: false,
        message: "Anda tidak memiliki izin mengunggah bukti untuk reservasi pengguna lain.",
      },
      { status: 403 }
    );
  }

  let savedProof = null;
  try {
    savedProof = await savePrivatePaymentProof({
      reservationId,
      buffer,
      mimeType: fileCheck.mimeType,
      ext: fileCheck.ext,
    });

    const result = await prisma.$transaction(async (tx) => {
      // Lock baris reservasi induk (urutan lock FR-12)
      const resRows = await tx.$queryRaw`
        SELECT id, reservation_code, user_id, status, payment_status, dp_amount_snapshot, dp_due_at, booking_source
        FROM reservations
        WHERE id = ${reservationId}
        FOR UPDATE
      `;
      const resv = resRows?.[0];
      if (!resv) {
        return { error: "Reservasi tidak ditemukan.", status: 404 };
      }

      if (resv.status !== "PENDING") {
        return {
          error: `Bukti uang muka tidak dapat diunggah pada status reservasi ${resv.status}.`,
          status: 409,
        };
      }

      const now = new Date();
      // Cek apakah sudah melewati tenggat DP 6 jam tanpa hold verifikasi aktif
      if (
        resv.dp_due_at &&
        new Date(resv.dp_due_at).getTime() < now.getTime() &&
        resv.payment_status === "UNPAID"
      ) {
        await tx.reservation.update({
          where: { id: resv.id },
          data: { status: "EXPIRED" },
        });
        await tx.reservationStatusHistory.create({
          data: {
            reservationId: resv.id,
            actorType: "SYSTEM",
            changedBy: null,
            oldStatus: "PENDING",
            newStatus: "EXPIRED",
            notes: "Batas waktu pembayaran DP 6 jam telah berakhir sebelum bukti diunggah.",
          },
        });
        return {
          error:
            "Batas waktu pembayaran uang muka 6 jam telah berakhir. Silakan buat reservasi baru.",
          status: 409,
        };
      }

      // Cek apakah masih ada bukti DP yang sedang menunggu verifikasi
      const existingPending = await tx.payment.findFirst({
        where: {
          reservationId: resv.id,
          transactionType: "DP",
          verificationStatus: { in: ["PENDING_VERIFICATION", "VERIFIED"] },
        },
        select: { id: true, verificationStatus: true },
      });
      if (existingPending) {
        return {
          error:
            existingPending.verificationStatus === "VERIFIED"
              ? "Uang muka 30% untuk reservasi ini sudah terverifikasi."
              : "Bukti pembayaran uang muka Anda sedang menunggu pemeriksaan resepsionis.",
          status: 409,
        };
      }

      // 1. INSERT transaksi DP baru (immutable ledger — tidak pernah menimpa transaksi REJECTED lama)
      const payment = await tx.payment.create({
        data: {
          reservationId: resv.id,
          transactionType: "DP",
          verificationStatus: "PENDING_VERIFICATION",
          amount: resv.dp_amount_snapshot,
          paymentMethod,
          referenceNumber,
          proofImageUrl: savedProof.storageKey,
          submittedAt: now,
          idempotencyKey: `dp-proof-${resv.id}-${crypto.randomUUID()}`,
          notes,
        },
      });

      // 2. Perbarui payment_status agregat & aktifkan verification hold
      await tx.reservation.update({
        where: { id: resv.id },
        data: {
          paymentStatus: "AWAITING_VERIFICATION",
          verificationHoldStartedAt: now,
        },
      });

      await writeDashboardAuditLog(
        {
          actorType: "USER",
          actorUserId: guard.auth.user.id,
          entityType: "PAYMENT",
          entityId: payment.id,
          reservationId: resv.id,
          paymentId: payment.id,
          action: "CUSTOMER_DP_PROOF_SUBMITTED",
          newValues: {
            transactionType: "DP",
            verificationStatus: "PENDING_VERIFICATION",
            paymentMethod,
            storageProvider: savedProof.provider,
          },
        },
        tx
      );

      // Notifikasi ke resepsionis aktif untuk pemeriksaan manual
      const receptionists = await tx.user.findMany({
        where: { role: "RECEPTIONIST", isActive: true },
        select: { id: true },
      });
      if (receptionists.length > 0) {
        await tx.notification.createMany({
          data: receptionists.map((rec) => ({
            userId: rec.id,
            reservationId: resv.id,
            type: "DP_PROOF_SUBMITTED",
            title: "Bukti Pembayaran DP Baru",
            message: `Pelanggan telah mengunggah bukti DP 30% untuk reservasi ${resv.reservation_code}. Menunggu verifikasi manual.`,
          })),
        });
      }

      return { ok: true, payment };
    });

    if (result.error) {
      await deletePrivatePaymentProof(savedProof.storageKey);
      return NextResponse.json(
        { success: false, message: result.error },
        { status: result.status }
      );
    }

    const storageStatus = getPaymentProofStorageStatus();
    return NextResponse.json(
      {
        success: true,
        message:
          "Bukti pembayaran uang muka berhasil diunggah dan sedang menunggu verifikasi manual oleh resepsionis.",
        payment: serializePayment(result.payment),
        storageProvider: storageStatus.provider,
      },
      { status: 201 }
    );
  } catch (err) {
    if (savedProof?.storageKey) {
      await deletePrivatePaymentProof(savedProof.storageKey);
    }
    if (err?.code === "P2002") {
      return NextResponse.json(
        {
          success: false,
          message: "Bukti pembayaran DP sudah sedang diproses untuk reservasi ini.",
        },
        { status: 409 }
      );
    }
    console.error("[Upload DP Proof Error]", err?.message || err);
    return NextResponse.json(
      {
        success: false,
        message: "Gagal mengunggah bukti pembayaran. Silakan coba lagi.",
      },
      { status: 500 }
    );
  }
}
