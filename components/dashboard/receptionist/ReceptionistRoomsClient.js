"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { StatusBadge } from "../StatusBadge";
import { ModalDialog, EmptyState } from "../UiPrimitives";

const OPERATIONAL_STATUSES = [
  { value: "AVAILABLE", label: "Tersedia (AVAILABLE)" },
  { value: "CLEANING", label: "Pembersihan (CLEANING)" },
  { value: "MAINTENANCE", label: "Perawatan (MAINTENANCE)" },
];

export function ReceptionistRoomsClient({ initialRooms = [] }) {
  const router = useRouter();
  const [rooms, setRooms] = useState(initialRooms);
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [editingRoom, setEditingRoom] = useState(null);
  const [nextStatus, setNextStatus] = useState("AVAILABLE");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const roomTypeNames = Array.from(
    new Set(rooms.map((r) => r.roomTypeName).filter(Boolean))
  );

  const filtered = rooms.filter((r) => {
    if (typeFilter !== "ALL" && r.roomTypeName !== typeFilter) return false;
    if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
    return true;
  });

  function openModal(room) {
    setEditingRoom(room);
    setNextStatus(
      ["AVAILABLE", "CLEANING", "MAINTENANCE"].includes(room.status)
        ? room.status
        : "AVAILABLE"
    );
    setNotes(room.maintenanceNotes || "");
    setFeedback({ type: "", text: "" });
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!editingRoom) return;
    setSaving(true);
    setFeedback({ type: "", text: "" });
    try {
      const res = await fetch(
        `/api/receptionist/rooms/${editingRoom.id}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({
            status: nextStatus,
            maintenanceNotes: notes.trim() || null,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({
          type: "error",
          text: data.message || "Gagal memperbarui status kamar.",
        });
        return;
      }
      setRooms((prev) =>
        prev.map((r) =>
          r.id === editingRoom.id
            ? {
                ...r,
                status: data.room.status,
                maintenanceNotes: data.room.maintenanceNotes,
              }
            : r
        )
      );
      setEditingRoom(null);
      setFeedback({
        type: "success",
        text: `Status Unit ${editingRoom.roomNumber} diperbarui menjadi ${data.room.status}.`,
      });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: "Koneksi terganggu. Coba lagi." });
    } finally {
      setSaving(false);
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
          Status Fisik vs Ketersediaan Tanggal:
        </strong>{" "}
        Status fisik kamar (<code className="font-mono">AVAILABLE / OCCUPIED / CLEANING / MAINTENANCE / INACTIVE</code>) mencerminkan kondisi operasional unit saat ini. Status <code className="font-mono">INACTIVE</code> hanya dapat dikelola oleh Administrator.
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

      <div className="dash-card flex flex-wrap items-center gap-3 p-4">
        <select
          aria-label="Filter tipe kamar"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="dash-input !w-auto min-w-[160px]"
        >
          <option value="ALL">Semua Tipe Kamar</option>
          {roomTypeNames.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter status fisik kamar"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="dash-input !w-auto min-w-[160px]"
        >
          <option value="ALL">Semua Status Fisik</option>
          <option value="AVAILABLE">Tersedia</option>
          <option value="OCCUPIED">Terisi</option>
          <option value="CLEANING">Pembersihan</option>
          <option value="MAINTENANCE">Perawatan</option>
          <option value="INACTIVE">Nonaktif</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon="bed"
          title="Tidak ada unit kamar sesuai filter"
          description="Ubah filter tipe atau status kamar untuk melihat unit lainnya."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((room) => {
            const canUpdate = ["AVAILABLE", "CLEANING", "MAINTENANCE"].includes(
              room.status
            );
            return (
              <div key={room.id} className="dash-card flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold" style={{ color: "var(--dash-muted)" }}>
                        {room.roomTypeName}
                      </p>
                      <h3 className="dash-tabular mt-0.5 text-xl font-bold">
                        Unit {room.roomNumber}
                      </h3>
                    </div>
                    <StatusBadge type="room" value={room.status} />
                  </div>
                  {room.maintenanceNotes ? (
                    <p
                      className="mt-3 rounded-xl p-2.5 text-xs"
                      style={{
                        backgroundColor: "var(--dash-surface-2)",
                        color: "var(--dash-muted)",
                      }}
                    >
                      Catatan: {room.maintenanceNotes}
                    </p>
                  ) : null}
                </div>

                <div className="mt-4 pt-3 border-t" style={{ borderColor: "var(--dash-border)" }}>
                  {canUpdate ? (
                    <button
                      type="button"
                      onClick={() => openModal(room)}
                      className="dash-btn-secondary w-full !min-h-[38px] !text-xs"
                    >
                      Perbarui Status Operasional
                    </button>
                  ) : (
                    <p className="text-center text-xs" style={{ color: "var(--dash-muted)" }}>
                      {room.status === "OCCUPIED"
                        ? "Sedang ditempati tamu (ubah lewat Check-out)"
                        : "Dinonaktifkan oleh Administrator"}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ModalDialog
        open={Boolean(editingRoom)}
        title={
          editingRoom
            ? `Perbarui Status Unit ${editingRoom.roomNumber}`
            : "Perbarui Status Kamar"
        }
        description="Perubahan status operasional akan dicatat pada audit log sistem."
        onClose={saving ? undefined : () => setEditingRoom(null)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="room-op-status" className="block text-xs font-semibold">
              Status Fisik Baru
            </label>
            <select
              id="room-op-status"
              value={nextStatus}
              onChange={(e) => setNextStatus(e.target.value)}
              className="dash-input mt-1.5"
            >
              {OPERATIONAL_STATUSES.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="room-op-notes" className="block text-xs font-semibold">
              Catatan Pembersihan / Perawatan (Opsional)
            </label>
            <textarea
              id="room-op-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: AC sedang diservis atau kamar sudah dibersihkan"
              className="dash-input mt-1.5 !min-h-[80px]"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setEditingRoom(null)}
              disabled={saving}
              className="dash-btn-secondary"
            >
              Batal
            </button>
            <button type="submit" disabled={saving} className="dash-btn-primary">
              {saving ? "Menyimpan..." : "Simpan Status"}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
