"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ModalDialog, EmptyState } from "../UiPrimitives";
import { StatusBadge } from "../StatusBadge";
import { DashIcon } from "../Icons";

export function AdminRoomsClient({ initialRooms = [], roomTypes = [] }) {
  const router = useRouter();
  const [rooms, setRooms] = useState(initialRooms);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [roomNumber, setRoomNumber] = useState("");
  const [roomTypeId, setRoomTypeId] = useState(
    roomTypes[0]?.id ? String(roomTypes[0].id) : ""
  );
  const [status, setStatus] = useState("AVAILABLE");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  function openCreate() {
    setEditing(null);
    setRoomNumber("");
    setRoomTypeId(roomTypes[0]?.id ? String(roomTypes[0].id) : "");
    setStatus("AVAILABLE");
    setNotes("");
    setModalOpen(true);
  }

  function openEdit(r) {
    setEditing(r);
    setRoomNumber(r.roomNumber);
    setRoomTypeId(String(r.roomTypeId));
    setStatus(r.status);
    setNotes(r.maintenanceNotes || "");
    setModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setFeedback({ type: "", text: "" });

    const url = editing ? `/api/admin/rooms/${editing.id}` : "/api/admin/rooms";
    const method = editing ? "PATCH" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          roomNumber: roomNumber.trim(),
          roomTypeId: Number(roomTypeId),
          status,
          maintenanceNotes: notes.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({
          type: "error",
          text: data.message || "Gagal menyimpan unit kamar.",
        });
        return;
      }
      if (editing) {
        setRooms((prev) => prev.map((x) => (x.id === editing.id ? data.room : x)));
      } else {
        setRooms((prev) => [...prev, data.room]);
      }
      setModalOpen(false);
      setFeedback({
        type: "success",
        text: editing
          ? `Unit ${data.room.roomNumber} diperbarui.`
          : `Unit ${data.room.roomNumber} berhasil ditambahkan.`,
      });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: "Koneksi terganggu." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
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

      <div className="flex justify-end">
        <button type="button" onClick={openCreate} className="dash-btn-primary">
          <DashIcon name="plus" size={16} />
          Tambah Unit Kamar
        </button>
      </div>

      {rooms.length === 0 ? (
        <EmptyState
          icon="bed"
          title="Belum ada unit kamar"
          description="Tambahkan unit kamar fisik baru agar dapat ditetapkan ke reservasi."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rooms.map((room) => (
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
                  <p className="mt-3 text-xs" style={{ color: "var(--dash-muted)" }}>
                    {room.maintenanceNotes}
                  </p>
                ) : null}
              </div>
              <div className="mt-4 border-t pt-3" style={{ borderColor: "var(--dash-border)" }}>
                <button
                  type="button"
                  onClick={() => openEdit(room)}
                  className="dash-btn-secondary w-full !min-h-[38px] !text-xs"
                >
                  <DashIcon name="edit" size={14} />
                  Kelola Unit
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ModalDialog
        open={modalOpen}
        title={editing ? `Kelola Unit ${editing.roomNumber}` : "Tambah Unit Kamar"}
        onClose={busy ? undefined : () => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="rm-num" className="block text-xs font-semibold">
              Nomor Unit Kamar
            </label>
            <input
              id="rm-num"
              type="text"
              required
              value={roomNumber}
              onChange={(e) => setRoomNumber(e.target.value)}
              placeholder="Contoh: 104"
              className="dash-input mt-1"
            />
          </div>
          <div>
            <label htmlFor="rm-type" className="block text-xs font-semibold">
              Tipe Kamar
            </label>
            <select
              id="rm-type"
              value={roomTypeId}
              onChange={(e) => setRoomTypeId(e.target.value)}
              className="dash-input mt-1"
            >
              {roomTypes.map((rt) => (
                <option key={rt.id} value={rt.id}>
                  {rt.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="rm-status" className="block text-xs font-semibold">
              Status Fisik
            </label>
            <select
              id="rm-status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="dash-input mt-1"
            >
              <option value="AVAILABLE">Tersedia (AVAILABLE)</option>
              <option value="OCCUPIED">Terisi (OCCUPIED)</option>
              <option value="CLEANING">Pembersihan (CLEANING)</option>
              <option value="MAINTENANCE">Perawatan (MAINTENANCE)</option>
              <option value="INACTIVE">Nonaktif (INACTIVE)</option>
            </select>
          </div>
          <div>
            <label htmlFor="rm-notes" className="block text-xs font-semibold">
              Catatan Perawatan (Opsional)
            </label>
            <textarea
              id="rm-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="dash-input mt-1 !min-h-[70px]"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              disabled={busy}
              className="dash-btn-secondary"
            >
              Batal
            </button>
            <button type="submit" disabled={busy} className="dash-btn-primary">
              {busy ? "Menyimpan..." : "Simpan Unit"}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
