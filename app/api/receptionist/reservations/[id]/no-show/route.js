import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth/rbac";
import { verifySameOrigin } from "@/lib/auth/csrf";
import { writeDashboardAuditLog } from "@/lib/dashboard/audit";
import { getReservationPolicyConfig } from "@/lib/reservations/pricing";
import { canMarkReservationNoShow } from "@/lib/reservations/cancellation";

/**
 * POST /api/receptionist/reservations/[id]/no-show
 * Menandai reservasi CONFIRMED sebagai NO_SHOW oleh Receptionist.
 * - Hanya berlaku pada status CONFIRMED dan tanggal check-in sudah tiba / terlewati (Asia/Jakarta).
 * - Tidak menggunakan cutoff pukul 23:00 (PROPOSED).
 * - DP 30% hangus dan tidak dikembalikan (tidak membuat REFUND, ledger DP tetap utuh).
 * - Urutan lock FR-12: rooms (jika ada roomUnitId) -> reservations -> audit_logs.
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

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Format body JSON tidak valid." },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { success: false, message: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const rawReason = typeof body.reason === "string" ? body.reason : "";
  const reason = rawReason.trim().slice(0, 500);
  if (reason.length < 5) {
    return NextResponse.json(
      {
        success: false,
        message: "Alasan penandaan NO_SHOW wajib diisi minimal 5 karakter.",
      },
      { status: 400 }
    );
  }

  const policy = await getReservationPolicyConfig();
  const receptionistId = guard.auth.user.id;

  try {
    let result = null;

    for (let attempt = 0; attempt < 2; attempt += 1) {
      const snapshot = await prisma.reservation.findUnique({
        where: { id: reservationId },
        select: { id: true, roomUnitId: true },
      });

      if (!snapshot) {
        return NextResponse.json(
          { success: false, message: "Reservasi tidak ditemukan." },
          { status: 404 }
        );
      }

      result = await prisma.$transaction(async (tx) => {
        // URUTAN LOCK FR-12: rooms (jika ada roomUnitId) -> reservations -> audit_logs
        let lockedRoom = null;
        if (snapshot.roomUnitId) {
          const roomRows = await tx.$queryRaw`
            SELECT id, room_number, status
            FROM rooms
            WHERE id = ${snapshot.roomUnitId}
            FOR UPDATE
          `;
          lockedRoom = roomRows?.[0] || null;
        }

        const resRows = await tx.$queryRaw`
          SELECT r.id, r.reservation_code, r.user_id, r.room_unit_id,
                 r.check_in_date, r.status, r.payment_status,
                 rt.name AS room_type_name
          FROM reservations r
          JOIN room_types rt ON rt.id = r.room_type_id
          WHERE r.id = ${reservationId}
          FOR UPDATE OF r
        `;
        const resv = resRows?.[0];
        if (!resv) {
          return { error: "Reservasi tidak ditemukan.", status: 404 };
        }

        if (Number(resv.room_unit_id || 0) !== Number(lockedRoom?.id || 0)) {
          return { retry: true };
        }

        if (resv.status !== "CONFIRMED") {
          return {
            error: `Penandaan NO_SHOW hanya diizinkan pada reservasi berstatus CONFIRMED (saat ini: ${resv.status}).`,
            code: "INVALID_STATUS_FOR_NO_SHOW",
            status: 409,
          };
        }

        const dateCheck = canMarkReservationNoShow(
          resv.check_in_date,
          policy.timeZone
        );
        if (!dateCheck.allowed) {
          return {
            error: `Penandaan NO_SHOW belum dapat dilakukan sebelum tanggal check-in (${dateCheck.checkInIso}). Hari ini: ${dateCheck.todayIso}.`,
            code: "CHECK_IN_DATE_NOT_REACHED",
            status: 409,
          };
        }

        await tx.reservation.update({
          where: { id: resv.id },
          data: {
            status: "NO_SHOW",
            verificationHoldStartedAt: null,
          },
        });

        await tx.reservationStatusHistory.create({
          data: {
            reservationId: resv.id,
            actorType: "USER",
            changedBy: receptionistId,
            oldStatus: "CONFIRMED",
            newStatus: "NO_SHOW",
            notes: `Tamu ditandai tidak hadir (NO_SHOW); DP 30% hangus. Alasan: ${reason}`,
          },
        });

        await writeDashboardAuditLog(
          {
            actorType: "USER",
            actorUserId: receptionistId,
            entityType: "RESERVATION",
            entityId: resv.id,
            reservationId: resv.id,
            roomUnitId: resv.room_unit_id,
            action: "RESERVATION_MARKED_NO_SHOW",
            oldValues: {
              status: "CONFIRMED",
              paymentStatus: resv.payment_status,
            },
            newValues: {
              status: "NO_SHOW",
              dpForfeited: true,
            },
            reason,
          },
          tx
        );

        return {
          ok: true,
          reservationId: resv.id,
          reservationCode: resv.reservation_code,
          userId: resv.user_id,
          roomTypeName: resv.room_type_name,
        };
      });

      if (!result?.retry) break;
    }

    if (result?.retry) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Data reservasi baru saja berubah oleh proses lain. Silakan coba lagi.",
        },
        { status: 409 }
      );
    }

    if (result?.error) {
      return NextResponse.json(
        {
          success: false,
          ...(result.code ? { code: result.code } : {}),
          message: result.error,
        },
        { status: result.status }
      );
    }

    // Kirim notifikasi ke Customer SETELAH commit (jika reservasi memiliki akun Customer)
    if (result.userId) {
      try {
        await prisma.notification.create({
          data: {
            userId: result.userId,
            reservationId: result.reservationId,
            type: "RESERVATION_NO_SHOW",
            title: "Reservasi Ditandai Tidak Hadir (No-Show)",
            message: `Reservasi ${result.reservationCode} (${result.roomTypeName}) ditandai tidak hadir (NO_SHOW). Sesuai kebijakan InapKu, DP 30% hangus dan tidak dapat dikembalikan.`,
          },
        });
      } catch (notifErr) {
        console.error("[No-Show Notification Error]", notifErr?.message || notifErr);
      }
    }

    return NextResponse.json(
      {
        success: true,
        message: `Reservasi ${result.reservationCode} telah ditandai NO_SHOW. DP 30% hangus dan tidak dikembalikan.`,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[Mark No-Show Error]", err?.message || err);
    return NextResponse.json(
      { success: false, message: "Gagal menandai reservasi sebagai NO_SHOW." },
      { status: 400 }
    );
  }
}
