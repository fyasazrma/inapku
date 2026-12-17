import { getTodayIsoInTimezone } from "./pricing";
import { toUtcDateIso } from "./operations";

export const CANCELLABLE_RESERVATION_STATUSES = Object.freeze([
  "PENDING",
  "CONFIRMED",
]);

export const REFUND_CUTOFF_HOURS = 24;
const MS_PER_HOUR = 60 * 60 * 1000;
const JAKARTA_UTC_OFFSET = "+07:00";

/**
 * Mengonversi nilai Nominal Rupiah (Decimal/string/number) ke BigInt bulat
 * tanpa floating-point error.
 */
function toExactRupiahBigInt(value) {
  if (value === null || value === undefined) return 0n;
  const str = String(value).trim();
  if (!str) return 0n;
  const [intPart] = str.split(".");
  if (!/^-?\d+$/.test(intPart)) return 0n;
  return BigInt(intPart);
}

/**
 * Mengembalikan timestamp acuan check-in: pukul 00:00:00 Asia/Jakarta (UTC+07:00)
 * pada tanggal `check_in_date` (PostgreSQL DATE).
 * Tidak bergantung pada timezone host/server dan tidak mengasumsikan jam 14:00 (PROPOSED).
 */
export function getCheckInReferenceMidnightJakarta(checkInDateValue) {
  const iso = toUtcDateIso(checkInDateValue);
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const dt = new Date(`${iso}T00:00:00${JAKARTA_UTC_OFFSET}`);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

/**
 * Menghitung batas akhir pembatalan Customer yang berhak refund 100%:
 * tepat 24 jam sebelum pukul 00:00:00 Asia/Jakarta pada tanggal check_in_date.
 */
export function getCustomerRefundDeadline(checkInDateValue) {
  const referenceCheckInAt = getCheckInReferenceMidnightJakarta(checkInDateValue);
  if (!referenceCheckInAt) return null;
  return new Date(referenceCheckInAt.getTime() - REFUND_CUTOFF_HOURS * MS_PER_HOUR);
}

/**
 * Mengevaluasi apakah waktu pembatalan Customer memenuhi syarat >= 24 jam sebelum acuan check-in.
 * Tepat 24 jam sebelum batas (cancellationTime <= refundDeadlineAt) MASIH eligible.
 * 1 detik setelah batas (cancellationTime > refundDeadlineAt) TIDAK eligible.
 */
export function isCustomerCancellationWithinRefundWindow(
  checkInDateValue,
  cancellationTime = new Date()
) {
  const referenceCheckInAt = getCheckInReferenceMidnightJakarta(checkInDateValue);
  const refundDeadlineAt = getCustomerRefundDeadline(checkInDateValue);
  const cancelDate =
    cancellationTime instanceof Date
      ? cancellationTime
      : new Date(cancellationTime);

  if (
    !referenceCheckInAt ||
    !refundDeadlineAt ||
    Number.isNaN(cancelDate.getTime())
  ) {
    return {
      withinWindow: false,
      referenceCheckInAt: null,
      refundDeadlineAt: null,
    };
  }

  return {
    withinWindow: cancelDate.getTime() <= refundDeadlineAt.getTime(),
    referenceCheckInAt,
    refundDeadlineAt,
  };
}

/**
 * Menghitung total pembayaran (DP + FINAL_SETTLEMENT) yang benar-benar berstatus VERIFIED
 * menggunakan aritmetika BigInt agar bebas floating-point error.
 */
export function calculateVerifiedPaidTotal(payments = []) {
  let total = 0n;
  for (const p of payments) {
    const type = p.transactionType ?? p.transaction_type;
    const status = p.verificationStatus ?? p.verification_status;
    if (
      (type === "DP" || type === "FINAL_SETTLEMENT") &&
      status === "VERIFIED"
    ) {
      total += toExactRupiahBigInt(p.amount);
    }
  }
  return Number(total);
}

/**
 * Mendeteksi keberadaan transaksi DP yang masih menunggu verifikasi manual (PENDING_VERIFICATION).
 * Pembatalan Customer maupun Property WAJIB ditolak (409) jika bernilai true.
 */
export function hasPendingVerificationDp(payments = []) {
  return payments.some((p) => {
    const type = p.transactionType ?? p.transaction_type;
    const status = p.verificationStatus ?? p.verification_status;
    return type === "DP" && status === "PENDING_VERIFICATION";
  });
}

/**
 * Mendeteksi keberadaan transaksi REFUND aktif (PENDING_APPROVAL atau VERIFIED).
 */
export function hasActiveRefund(payments = []) {
  return payments.some((p) => {
    const type = p.transactionType ?? p.transaction_type;
    const status = p.verificationStatus ?? p.verification_status;
    return (
      type === "REFUND" &&
      (status === "PENDING_APPROVAL" || status === "VERIFIED")
    );
  });
}

/**
 * Evaluasi kelayakan refund secara terpusat (sumber aturan tunggal untuk
 * pembatalan, pengajuan refund Receptionist, dan persetujuan refund Admin).
 */
export function evaluateRefundEligibility({
  status,
  cancellationSource,
  checkInDate,
  cancelledAt,
  payments = [],
}) {
  const verifiedPaidTotal = calculateVerifiedPaidTotal(payments);

  if (status === "NO_SHOW") {
    return {
      eligible: false,
      code: "NO_SHOW_NO_REFUND",
      verifiedPaidTotal,
      refundableAmount: 0,
      referenceCheckInAt: getCheckInReferenceMidnightJakarta(checkInDate),
      refundDeadlineAt: getCustomerRefundDeadline(checkInDate),
      reason:
        "Reservasi berstatus NO_SHOW tidak berhak atas pengembalian dana (DP 30% hangus).",
    };
  }

  if (status !== "CANCELLED") {
    return {
      eligible: false,
      code: "RESERVATION_NOT_CANCELLED",
      verifiedPaidTotal,
      refundableAmount: 0,
      referenceCheckInAt: getCheckInReferenceMidnightJakarta(checkInDate),
      refundDeadlineAt: getCustomerRefundDeadline(checkInDate),
      reason: `Refund hanya dapat diproses untuk reservasi berstatus CANCELLED (status saat ini: ${status}).`,
    };
  }

  if (verifiedPaidTotal <= 0) {
    return {
      eligible: false,
      code: "ZERO_VERIFIED_PAYMENT",
      verifiedPaidTotal: 0,
      refundableAmount: 0,
      referenceCheckInAt: getCheckInReferenceMidnightJakarta(checkInDate),
      refundDeadlineAt: getCustomerRefundDeadline(checkInDate),
      reason:
        "Tidak ada pembayaran DP atau pelunasan terverifikasi (VERIFIED) yang dapat dikembalikan.",
    };
  }

  if (cancellationSource === "RECEPTIONIST_ADMIN") {
    return {
      eligible: true,
      code: "ELIGIBLE_PROPERTY_CANCELLATION",
      verifiedPaidTotal,
      refundableAmount: verifiedPaidTotal,
      referenceCheckInAt: getCheckInReferenceMidnightJakarta(checkInDate),
      refundDeadlineAt: null,
      reason:
        "Pembatalan oleh pihak properti berhak atas pengembalian dana 100% dari seluruh pembayaran terverifikasi.",
    };
  }

  if (cancellationSource === "CUSTOMER") {
    if (!cancelledAt) {
      return {
        eligible: false,
        code: "MISSING_CANCELLED_AT",
        verifiedPaidTotal,
        refundableAmount: 0,
        referenceCheckInAt: getCheckInReferenceMidnightJakarta(checkInDate),
        refundDeadlineAt: getCustomerRefundDeadline(checkInDate),
        reason: "Waktu pembatalan tidak tercatat sehingga kelayakan refund tidak dapat dipastikan.",
      };
    }

    const windowCheck = isCustomerCancellationWithinRefundWindow(
      checkInDate,
      cancelledAt
    );

    if (windowCheck.withinWindow) {
      return {
        eligible: true,
        code: "ELIGIBLE_CUSTOMER_24H",
        verifiedPaidTotal,
        refundableAmount: verifiedPaidTotal,
        referenceCheckInAt: windowCheck.referenceCheckInAt,
        refundDeadlineAt: windowCheck.refundDeadlineAt,
        reason:
          "Pembatalan pelanggan dilakukan minimal 24 jam sebelum tanggal check-in (00:00 WIB), sehingga berhak refund 100% dari pembayaran terverifikasi.",
      };
    }

    return {
      eligible: false,
      code: "CANCELLED_UNDER_24H",
      verifiedPaidTotal,
      refundableAmount: 0,
      referenceCheckInAt: windowCheck.referenceCheckInAt,
      refundDeadlineAt: windowCheck.refundDeadlineAt,
      reason:
        "Pembatalan pelanggan dilakukan kurang dari 24 jam sebelum tanggal check-in (00:00 WIB), sehingga tidak berhak atas pengembalian dana.",
    };
  }

  return {
    eligible: false,
    code: "INVALID_CANCELLATION_SOURCE",
    verifiedPaidTotal,
    refundableAmount: 0,
    referenceCheckInAt: getCheckInReferenceMidnightJakarta(checkInDate),
    refundDeadlineAt: getCustomerRefundDeadline(checkInDate),
    reason: "Sumber pembatalan tidak valid untuk pengajuan refund.",
  };
}

/**
 * Mengevaluasi apakah reservasi CONFIRMED sudah mencapai atau melewati tanggal check-in
 * menurut timezone properti Asia/Jakarta (tanpa mengunci cutoff pukul 23:00 yang masih PROPOSED).
 */
export function canMarkReservationNoShow(
  checkInDateValue,
  timeZone = "Asia/Jakarta"
) {
  const checkInIso = toUtcDateIso(checkInDateValue);
  const todayIso = getTodayIsoInTimezone(timeZone);
  if (!checkInIso) {
    return { allowed: false, checkInIso: "", todayIso };
  }
  return {
    allowed: todayIso >= checkInIso,
    checkInIso,
    todayIso,
  };
}
