"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ModalDialog, EmptyState } from "../UiPrimitives";
import { StatusBadge } from "../StatusBadge";
import { DashIcon } from "../Icons";

export function AdminFacilitiesClient({ initialFacilities = [] }) {
  const router = useRouter();
  const [items, setItems] = useState(initialFacilities);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  function openCreate() {
    setEditing(null);
    setName("");
    setDescription("");
    setIsActive(true);
    setModalOpen(true);
  }

  function openEdit(f) {
    setEditing(f);
    setName(f.name);
    setDescription(f.description || "");
    setIsActive(f.isActive);
    setModalOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setFeedback({ type: "", text: "" });
    const url = editing
      ? `/api/admin/facilities/${editing.id}`
      : "/api/admin/facilities";
    const method = editing ? "PATCH" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || null,
          isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({
          type: "error",
          text: data.message || "Gagal menyimpan fasilitas.",
        });
        return;
      }
      if (editing) {
        setItems((prev) =>
          prev.map((x) => (x.id === editing.id ? data.facility : x))
        );
      } else {
        setItems((prev) => [...prev, data.facility]);
      }
      setModalOpen(false);
      setFeedback({
        type: "success",
        text: editing
          ? `Fasilitas ${data.facility.name} diperbarui.`
          : `Fasilitas ${data.facility.name} ditambahkan.`,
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
          Tambah Fasilitas
        </button>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon="sparkle"
          title="Belum ada master fasilitas"
          description="Tambahkan fasilitas seperti Wi-Fi, AC, atau Sarapan untuk ditautkan ke tipe kamar."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((f) => (
            <div key={f.id} className="dash-card flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-bold">{f.name}</h3>
                  <StatusBadge type="active" value={String(f.isActive)} />
                </div>
                <p className="mt-2 text-xs leading-relaxed" style={{ color: "var(--dash-muted)" }}>
                  {f.description || "Tanpa deskripsi tambahan."}
                </p>
              </div>
              <div className="mt-4 border-t pt-3" style={{ borderColor: "var(--dash-border)" }}>
                <button
                  type="button"
                  onClick={() => openEdit(f)}
                  className="dash-btn-secondary w-full !min-h-[36px] !text-xs"
                >
                  Ubah Fasilitas
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ModalDialog
        open={modalOpen}
        title={editing ? `Ubah Fasilitas: ${editing.name}` : "Tambah Fasilitas"}
        onClose={busy ? undefined : () => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="fac-name" className="block text-xs font-semibold">
              Nama Fasilitas
            </label>
            <input
              id="fac-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="dash-input mt-1"
            />
          </div>
          <div>
            <label htmlFor="fac-desc" className="block text-xs font-semibold">
              Deskripsi
            </label>
            <textarea
              id="fac-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="dash-input mt-1 !min-h-[70px]"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
            Fasilitas aktif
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
