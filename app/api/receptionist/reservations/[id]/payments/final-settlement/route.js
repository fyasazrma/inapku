import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/rbac";
import { verifySameOrigin } from "@/lib/auth/csrf";

/**
 * Sesuai BR-10 (CONFIRMED): pelunasan sisa 70% (FINAL_SETTLEMENT) dibayar saat check-in
 * secara atomik melalui endpoint POST /api/receptionist/reservations/[id]/check-in.
 *
 * Endpoint pencatatan pelunasan terpisah sebelum kedatangan dinonaktifkan untuk mencegah
 * ketidaksesuaian dengan aturan bisnis. Riwayat transaksi FINAL_SETTLEMENT yang sudah ada
 * tetap dipertahankan utuh di tabel payments.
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

  return NextResponse.json(
    {
      success: false,
      code: "STANDALONE_SETTLEMENT_DISABLED",
      message:
        "Pelunasan sisa 70% tidak dapat dicatat secara terpisah sebelum kedatangan. Silakan proses pelunasan 70% melalui prosedur check-in pada tanggal check-in tamu.",
    },
    { status: 409 }
  );
}
