"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ModalDialog, EmptyState } from "../UiPrimitives";
import { StatusBadge } from "../StatusBadge";
import { DashIcon } from "../Icons";
import { formatRupiah } from "../Formatters";

export function AdminRoomTypesClient({
  initialRoomTypes = [],
  allFacilities = [],
}) {
  const router = useRouter();
  const [items, setItems] = useState(initialRoomTypes);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [pricePerNight, setPricePerNight] = useState("");
  const [capacity, setCapacity] = useState("2");
  const [isActive, setIsActive] = useState(true);
  const [facilityIds, setFacilityIds] = useState([]);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  function openCreate() {
    setEditing(null);
    setName("");
    setDescription("");
    setPricePerNight("300000");
    setCapacity("2");
    setIsActive(true);
    setFacilityIds([]);
    setModalOpen(true);
  }

  function openEdit(rt) {
    setEditing(rt);
    setName(rt.name);
    setDescription(rt.description || "");
    setPricePerNight(String(rt.pricePerNight));
    setCapacity(String(rt.capacity));
    setIsActive(rt.isActive);
    setFacilityIds(rt.facilityIds || []);
    setModalOpen(true);
  }

  function toggleFac(id) {
    setFacilityIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setFeedback({ type: "", text: "" });
    const url = editing
      ? `/api/admin/room-types/${editing.id}`
      : "/api/admin/room-types";
    const method = editing ? "PATCH" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || null,
          pricePerNight: Number(pricePerNight),
          capacity: Number(capacity),
          isActive,
          facilityIds,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({
          type: "error",
          text: data.message || "Gagal menyimpan tipe kamar.",
        });
        return;
      }
      if (editing) {
        setItems((prev) =>
          prev.map((x) => (x.id === editing.id ? data.roomType : x))
        );
      } else {
        setItems((prev) => [...prev, data.roomType]);
      }
      setModalOpen(false);
      setFeedback({
        type: "success",
        text: editing
          ? `Tipe kamar ${data.roomType.name} diperbarui.`
          : `Tipe kamar ${data.roomType.name} ditambahkan.`,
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
      <div
        className="rounded-2xl border p-4 text-xs leading-relaxed"
        style={{
          borderColor: "var(--dash-border-strong)",
          backgroundColor: "var(--dash-surface)",
          color: "var(--dash-muted)",
        }}
      >
        <strong style={{ color: "var(--dash-ink)" }}>
          Snapshot Harga Aman:
        </strong>{" "}
        Mengubah harga per malam tipe kamar hanya berlaku untuk reservasi baru dan tidak akan mengubah snapshot harga pada reservasi yang sudah dibuat.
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

      <div className="flex justify-end">
        <button type="button" onClick={openCreate} className="dash-btn-primary">
          <DashIcon name="plus" size={16} />
          Tambah Tipe Kamar
        </button>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon="building"
          title="Belum ada tipe kamar"
          description="Tambahkan tipe kamar baru untuk mulai mengelola katalog kamar."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {items.map((rt) => (
            <div key={rt.id} className="dash-card flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-lg font-bold">{rt.name}</h3>
                  <StatusBadge type="active" value={String(rt.isActive)} />
                </div>
                <p
                  className="dash-tabular mt-2 text-xl font-bold"
                  style={{ color: "var(--dash-accent)" }}
                >
                  {formatRupiah(rt.pricePerNight)}
                  <span className="text-xs font-normal" style={{ color: "var(--dash-muted)" }}>
                    {" "}/ malam
                  </span>
                </p>
                <p className="mt-1 text-xs" style={{ color: "var(--dash-muted)" }}>
                  Kapasitas {rt.capacity} tamu · {rt.roomsCount} unit kamar
                </p>
                <p className="mt-3 text-sm leading-relaxed" style={{ color: "var(--dash-muted)" }}>
                  {rt.description || "Tanpa deskripsi."}
                </p>
              </div>
              <div className="mt-5 pt-3 border-t" style={{ borderColor: "var(--dash-border)" }}>
                <button
                  type="button"
                  onClick={() => openEdit(rt)}
                  className="dash-btn-secondary w-full !min-h-[38px] !text-xs"
                >
                  <DashIcon name="edit" size={14} />
                  Ubah Tipe & Fasilitas
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ModalDialog
        open={modalOpen}
        title={editing ? `Ubah Tipe Kamar: ${editing.name}` : "Tambah Tipe Kamar"}
        onClose={busy ? undefined : () => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="rt-name" className="block text-xs font-semibold">
              Nama Tipe Kamar
            </label>
            <input
              id="rt-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="dash-input mt-1"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="rt-price" className="block text-xs font-semibold">
                Harga / Malam (IDR)
              </label>
              <input
                id="rt-price"
                type="number"
                required
                min={1000}
                step={1000}
                value={pricePerNight}
                onChange={(e) => setPricePerNight(e.target.value)}
                className="dash-input mt-1"
              />
            </div>
            <div>
              <label htmlFor="rt-cap" className="block text-xs font-semibold">
                Kapasitas Tamu
              </label>
              <input
                id="rt-cap"
                type="number"
                required
                min={1}
                max={20}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="dash-input mt-1"
              />
            </div>
          </div>
          <div>
            <label htmlFor="rt-desc" className="block text-xs font-semibold">
              Deskripsi
            </label>
            <textarea
              id="rt-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="dash-input mt-1 !min-h-[80px]"
            />
          </div>
          <div>
            <p className="text-xs font-semibold">Fasilitas Terkait</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {allFacilities.map((f) => {
                const checked = facilityIds.includes(f.id);
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => toggleFac(f.id)}
                    className="rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: checked
                        ? "var(--dash-accent-soft)"
                        : "var(--dash-surface-2)",
                      borderColor: checked
                        ? "var(--dash-accent)"
                        : "var(--dash-border-strong)",
                      color: checked ? "var(--dash-accent)" : "var(--dash-ink)",
                    }}
                  >
                    {checked ? "✓ " : "+ "}
                    {f.name}
                  </button>
                );
              })}
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
            Tipe kamar aktif dan dapat dipesan
          </label>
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
              {busy ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
