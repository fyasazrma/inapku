import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/rbac";
import { verifySameOrigin } from "@/lib/auth/csrf";
import { writeDashboardAuditLog } from "@/lib/dashboard/audit";
import { serializePayment } from "@/lib/dashboard/queries";
import {
  deletePrivatePaymentProof,
  getPaymentProofStorageStatus,
  savePrivatePaymentProof,
  validateProofFile,
} from "@/lib/storage/payment-proof-storage";

const ALLOWED_WHATSAPP_DP_METHODS = ["BANK_TRANSFER", "QRIS"];
const FORBIDDEN_WA_DP_FIELDS = [
  "amount",
  "transactionType",
  "transaction_type",
  "verificationStatus",
  "verification_status",
  "verifiedBy",
  "verified_by",
  "verifiedAt",
  "verified_at",
  "paidAt",
  "paid_at",
];

/**
 * POST /api/receptionist/reservations/[id]/payments/whatsapp-dp
 *
 * Mencatat bukti/referensi pembayaran DP 30% untuk reservasi kanal WHATSAPP
 * (karena tamu tidak memiliki akun Customer untuk mengunggah bukti sendiri).
 *
 * Aturan Integritas (Migration #1 & BR-10/BR-11/BR-17):
 * - Hanya untuk role RECEPTIONIST dan reservasi berstatus PENDING dengan booking_source = WHATSAPP.
 * - Transaksi DP WAJIB dimulai dari PENDING_VERIFICATION (TIDAK otomatis VERIFIED).
 * - Wajib menyertakan file bukti (multipart/form-data) dan/atau nomor referensi transaksi (>= 4 karakter)
 *   agar tetap dapat diperiksa secara terpisah melalui endpoint verifikasi DP.
 * - Tidak pernah membuat FINAL_SETTLEMENT dan menolak duplikasi DP PENDING_VERIFICATION/VERIFIED.
 */
export async function POST(request, { params }) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { success: false, message: "Permintaan lintas asal ditolak." },
      { status: 403 }
    );
  }

  const guard = await requireApiAuth(["RECEPTIONIST"]);
  if (!guard.ok) return guard.response;

  const { id } = await params;
  const reservationId = Number(id);
  if (!Number.isInteger(reservationId) || reservationId <= 0) {
    return NextResponse.json(
      { success: false, message: "ID reservasi tidak valid." },
      { status: 400 }
    );
  }

  const contentType = request.headers.get("content-type") || "";
  let paymentMethod = "";
  let referenceNumber = null;
  let notes = null;
  let uploadedFile = null;

  if (contentType.includes("multipart/form-data")) {
    let formData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json(
        { success: false, message: "Format multipart/form-data tidak valid." },
        { status: 400 }
      );
    }
    paymentMethod = String(formData.get("paymentMethod") || "").trim().toUpperCase();
    referenceNumber =
      String(formData.get("referenceNumber") || "").trim().slice(0, 120) || null;
    notes = String(formData.get("notes") || "").trim().slice(0, 400) || null;
    const maybeFile = formData.get("proofFile");
    if (maybeFile && typeof maybeFile !== "string" && typeof maybeFile.arrayBuffer === "function" && maybeFile.size > 0) {
      uploadedFile = maybeFile;
    }
  } else {
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          message:
            "Format permintaan harus JSON atau multipart/form-data dengan bukti/referensi pembayaran DP.",
        },
        { status: 400 }
      );
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { success: false, message: "Format body permintaan tidak valid." },
        { status: 400 }
      );
    }
    for (const field of FORBIDDEN_WA_DP_FIELDS) {
      if (Object.prototype.hasOwnProperty.call(body, field)) {
        return NextResponse.json(
          {
            success: false,
            message:
              "Permintaan ditolak: nominal, jenis transaksi, dan status verifikasi ditetapkan oleh server.",
          },
          { status: 400 }
        );
      }
    }
    paymentMethod = String(body.paymentMethod || "").trim().toUpperCase();
    referenceNumber =
      typeof body.referenceNumber === "string"
        ? body.referenceNumber.trim().slice(0, 120) || null
        : null;
    notes =
      typeof body.notes === "string" ? body.notes.trim().slice(0, 400) || null : null;
  }

  if (!ALLOWED_WHATSAPP_DP_METHODS.includes(paymentMethod)) {
    return NextResponse.json(
      {
        success: false,
        message:
          "Metode pembayaran DP WhatsApp hanya mendukung BANK_TRANSFER atau QRIS.",
      },
      { status: 400 }
    );
  }

  // Wajib menyertakan file bukti transfer/QRIS ATAU nomor referensi yang dapat diverifikasi
  if (!uploadedFile && (!referenceNumber || referenceNumber.length < 4)) {
    return NextResponse.json(
      {
        success: false,
        message:
          "Wajib mengunggah bukti pembayaran (gambar/PDF) atau mengisi nomor referensi transaksi minimal 4 karakter.",
      },
      { status: 400 }
    );
  }

  let validatedFile = null;
  let fileBuffer = null;
  if (uploadedFile) {
    fileBuffer = Buffer.from(await uploadedFile.arrayBuffer());
    const fileCheck = validateProofFile({
      fileName: uploadedFile.name,
      mimeType: uploadedFile.type,
      buffer: fileBuffer,
    });
    if (!fileCheck.ok) {
      return NextResponse.json(
        { success: false, message: fileCheck.message },
        { status: 400 }
      );
    }
    validatedFile = fileCheck;
  }

  // Pre-check cepat sebelum menyimpan file ke private storage
  const preCheck = await prisma.reservation.findUnique({
    where: { id: reservationId },
    select: {
      id: true,
      bookingSource: true,
      status: true,
    },
  });
  if (!preCheck) {
    return NextResponse.json(
      { success: false, message: "Reservasi tidak ditemukan." },
      { status: 404 }
    );
  }
  if (preCheck.bookingSource !== "WHATSAPP") {
    return NextResponse.json(
      {
        success: false,
        message: `Endpoint ini hanya berlaku untuk reservasi kanal WHATSAPP (kanal saat ini: ${preCheck.bookingSource}).`,
      },
      { status: 409 }
    );
  }

  let savedProof = null;
  try {
    if (validatedFile && fileBuffer) {
      savedProof = await savePrivatePaymentProof({
        reservationId,
        buffer: fileBuffer,
        mimeType: validatedFile.mimeType,
        ext: validatedFile.ext,
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      // URUTAN LOCK FR-12: reservations FOR UPDATE -> payments -> audit_logs
      const resRows = await tx.$queryRaw`
        SELECT id, reservation_code, booking_source, status, payment_status,
               dp_amount_snapshot, dp_due_at
        FROM reservations
        WHERE id = ${reservationId}
        FOR UPDATE
      `;
      const resv = resRows?.[0];
      if (!resv) {
        return { error: "Reservasi tidak ditemukan.", status: 404 };
      }

      if (resv.booking_source !== "WHATSAPP") {
        return {
          error: `Endpoint ini hanya berlaku untuk reservasi kanal WHATSAPP (kanal saat ini: ${resv.booking_source}).`,
          status: 409,
        };
      }

      if (resv.status !== "PENDING") {
        return {
          error: `Pencatatan bukti DP WhatsApp tidak diizinkan pada status reservasi ${resv.status}.`,
          status: 409,
        };
      }

      const now = new Date();
      // Cek tenggat DP 6 jam bila masih UNPAID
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
            notes: "Batas waktu pembayaran DP 6 jam untuk reservasi WhatsApp telah terlewati.",
          },
        });
        await writeDashboardAuditLog(
          {
            actorType: "SYSTEM",
            actorUserId: null,
            entityType: "RESERVATION",
            entityId: resv.id,
            reservationId: resv.id,
            action: "RESERVATION_AUTO_EXPIRED",
            oldValues: { status: "PENDING" },
            newValues: { status: "EXPIRED" },
            reason: "Melewati batas pembayaran DP 6 jam (dp_due_at).",
          },
          tx
        );
        return {
          error:
            "Batas waktu pembayaran DP 6 jam untuk reservasi WhatsApp ini telah berakhir (EXPIRED).",
          status: 409,
        };
      }

      // Tolak duplikasi DP PENDING_VERIFICATION atau VERIFIED
      const existingDp = await tx.payment.findFirst({
        where: {
          reservationId: resv.id,
          transactionType: "DP",
          verificationStatus: { in: ["PENDING_VERIFICATION", "VERIFIED"] },
        },
        select: { id: true, verificationStatus: true },
      });
      if (existingDp) {
        return {
          error:
            existingDp.verificationStatus === "VERIFIED"
              ? "DP 30% untuk reservasi WhatsApp ini sudah terverifikasi (duplikasi ditolak)."
              : "Bukti DP 30% untuk reservasi WhatsApp ini sudah tercatat dan sedang menunggu verifikasi.",
          status: 409,
        };
      }

      // 1. Insert transaksi DP baru berstatus PENDING_VERIFICATION (tidak otomatis VERIFIED)
      const payment = await tx.payment.create({
        data: {
          reservationId: resv.id,
          transactionType: "DP",
          verificationStatus: "PENDING_VERIFICATION",
          amount: resv.dp_amount_snapshot,
          paymentMethod,
          referenceNumber,
          proofImageUrl: savedProof ? savedProof.storageKey : null,
          submittedAt: now,
          recordedBy: guard.auth.user.id,
          idempotencyKey: `whatsapp-dp-${resv.id}-${crypto.randomUUID()}`,
          notes,
        },
      });

      // 2. Update payment_status agregat -> AWAITING_VERIFICATION + aktifkan verification hold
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
          action: "WHATSAPP_DP_PROOF_RECORDED",
          newValues: {
            transactionType: "DP",
            verificationStatus: "PENDING_VERIFICATION",
            paymentMethod,
            referenceNumber,
            hasProofFile: Boolean(savedProof),
            amount: Number(resv.dp_amount_snapshot),
          },
        },
        tx
      );

      return { ok: true, payment };
    });

    if (result.error) {
      if (savedProof?.storageKey) {
        await deletePrivatePaymentProof(savedProof.storageKey);
      }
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
          "Bukti/referensi DP 30% WhatsApp berhasil dicatat (PENDING_VERIFICATION). Lanjutkan verifikasi DP melalui antrean verifikasi pembayaran.",
        payment: serializePayment(result.payment),
        storageProvider: savedProof ? storageStatus.provider : null,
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
          message:
            "Konflik transaksi: bukti DP untuk reservasi WhatsApp ini sudah sedang menunggu atau telah terverifikasi.",
        },
        { status: 409 }
      );
    }
    console.error("[WhatsApp DP Record Error]", err?.message || err);
    return NextResponse.json(
      {
        success: false,
        message: "Gagal mencatat bukti DP WhatsApp. Silakan coba lagi.",
      },
      { status: 500 }
    );
  }
}
