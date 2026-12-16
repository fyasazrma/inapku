"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { StatusBadge } from "../StatusBadge";
import { EmptyState } from "../UiPrimitives";
import { formatDate } from "../Formatters";

export function ReceptionistAssignmentsClient({
  reservations = [],
  roomsByTypeId = {},
}) {
  const router = useRouter();
  const [selectedMap, setSelectedMap] = useState({});
  const [busyId, setBusyId] = useState(null);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  async function handleAssign(reservation) {
    const unitId = Number(selectedMap[reservation.id]);
    if (!unitId) {
      setFeedback({
        type: "error",
        text: "Pilih nomor unit kamar terlebih dahulu.",
      });
      return;
    }
    setBusyId(reservation.id);
    setFeedback({ type: "", text: "" });
    try {
      const res = await fetch(
        `/api/receptionist/reservations/${reservation.id}/assign-room`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ roomUnitId: unitId }),
        }
      );
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({
          type: "error",
          text: data.message || "Gagal menetapkan unit kamar.",
        });
        return;
      }
      setFeedback({
        type: "success",
        text: data.message || "Unit kamar berhasil ditetapkan.",
      });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: "Koneksi terganggu. Coba lagi." });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div
        className="rounded-2xl border p-4 text-xs leading-relaxed"
        style={{
          borderColor: "var(--dash-border-strong)",
          backgroundColor: "var(--dash-surface)",
          color: "var(--dash-muted)",
        }}
      >
        <strong style={{ color: "var(--dash-ink)" }}>
          Aturan Penempatan Kamar (BR-09 & Anti-Double Booking):
        </strong>{" "}
        Satu reservasi ditetapkan ke maksimal satu unit kamar fisik yang cocok dengan tipe kamar dan berstatus fisik siap pakai. Database PostgreSQL menjaga anti-overlap melalui exclusion constraint <code className="font-mono">excl_reservations_room_unit_overlap</code>.
      </div>

      {feedback.text ? (
        <div
          className="rounded-xl border px-4 py-3 text-sm font-medium"
          style={{
            backgroundColor:
              feedback.type === "error"
                ? "var(--dash-danger-soft)"
                : "var(--dash-success-soft)",
            borderColor:
              feedback.type === "error"
                ? "var(--dash-danger)"
                : "var(--dash-success)",
            color:
              feedback.type === "error"
                ? "var(--dash-danger)"
                : "var(--dash-success)",
          }}
        >
          {feedback.text}
        </div>
      ) : null}

      {reservations.length === 0 ? (
        <EmptyState
          icon="key"
          title="Tidak ada antrean penempatan kamar"
          description="Reservasi dengan DP terverifikasi yang menunggu penetapan unit atau reservasi terkonfirmasi akan tampil di sini."
        />
      ) : (
        <div className="space-y-3">
          {reservations.map((r) => {
            const candidateUnits = roomsByTypeId[r.roomTypeId] || [];
            return (
              <div
                key={r.id}
                className="dash-card flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="dash-tabular font-bold">
                      {r.reservationCode}
                    </span>
                    <StatusBadge type="reservation" value={r.status} />
                    <StatusBadge
                      type="payment_aggregate"
                      value={r.paymentStatus}
                    />
                  </div>
                  <p className="text-sm font-semibold">
                    {r.guestName} · {r.roomType?.name}
                  </p>
                  <p className="dash-tabular text-xs" style={{ color: "var(--dash-muted)" }}>
                    {formatDate(r.checkInDate)} — {formatDate(r.checkOutDate)} ·{" "}
                    {r.roomUnit
                      ? `Saat ini: Unit ${r.roomUnit.roomNumber}`
                      : "Belum ada unit ditetapkan"}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    aria-label={`Pilih unit untuk ${r.reservationCode}`}
                    value={selectedMap[r.id] ?? (r.roomUnitId ? String(r.roomUnitId) : "")}
                    onChange={(e) =>
                      setSelectedMap((prev) => ({
                        ...prev,
                        [r.id]: e.target.value,
                      }))
                    }
                    className="dash-input !w-auto min-w-[180px]"
                  >
                    <option value="">Pilih unit {r.roomType?.name}...</option>
                    {candidateUnits.map((u) => (
                      <option key={u.id} value={u.id}>
                        Unit {u.roomNumber} ({u.status})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleAssign(r)}
                    disabled={busyId === r.id}
                    className="dash-btn-primary !min-h-[42px] !text-xs"
                  >
                    {busyId === r.id ? "Menetapkan..." : "Tetapkan Unit"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
