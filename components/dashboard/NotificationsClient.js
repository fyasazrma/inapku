"use client";

import { useState } from "react";
import { DashIcon } from "./Icons";
import { EmptyState } from "./UiPrimitives";
import { formatDateTime } from "./Formatters";

export function NotificationsClient({ initialNotifications = [] }) {
  const [items, setItems] = useState(initialNotifications);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  const unreadCount = items.filter((n) => !n.isRead).length;

  async function markRead(id = null) {
    setBusyId(id ?? "all");
    setError("");
    try {
      const res = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(id ? { notificationId: id } : { markAll: true }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.message || "Gagal memperbarui status notifikasi.");
        return;
      }
      const nowIso = new Date().toISOString();
      setItems((prev) =>
        prev.map((item) =>
          id === null || item.id === id
            ? { ...item, isRead: true, readAt: nowIso }
            : item
        )
      );
    } catch {
      setError("Koneksi terganggu. Coba lagi.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      {error ? (
        <div
          className="rounded-xl border px-4 py-3 text-sm"
          style={{
            backgroundColor: "var(--dash-danger-soft)",
            borderColor: "var(--dash-danger)",
            color: "var(--dash-danger)",
          }}
        >
          {error}
        </div>
      ) : null}

      {items.length > 0 && unreadCount > 0 ? (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => markRead(null)}
            disabled={busyId !== null}
            className="dash-btn-secondary !min-h-[38px] !text-xs"
          >
            <DashIcon name="checkCircle" size={15} />
            {busyId === "all"
              ? "Memproses..."
              : `Tandai Semua Dibaca (${unreadCount})`}
          </button>
        </div>
      ) : null}

      {items.length === 0 ? (
        <EmptyState
          icon="bell"
          title="Belum ada notifikasi"
          description="Seluruh pembaruan status reservasi, verifikasi DP, dan pemberitahuan penting akan muncul di sini."
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="dash-card flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between sm:p-5"
              style={{
                borderLeft: item.isRead
                  ? undefined
                  : "4px solid var(--dash-accent)",
              }}
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-bold">{item.title}</h3>
                  {!item.isRead ? (
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase"
                      style={{
                        backgroundColor: "var(--dash-accent-soft)",
                        color: "var(--dash-accent)",
                      }}
                    >
                      Baru
                    </span>
                  ) : null}
                </div>
                <p
                  className="mt-1 text-sm leading-relaxed"
                  style={{ color: "var(--dash-muted)" }}
                >
                  {item.message}
                </p>
                <p
                  className="mt-2 text-xs"
                  style={{ color: "var(--dash-muted)" }}
                >
                  {formatDateTime(item.createdAt)}
                </p>
              </div>
              {!item.isRead ? (
                <button
                  type="button"
                  onClick={() => markRead(item.id)}
                  disabled={busyId !== null}
                  className="dash-btn-secondary shrink-0 !min-h-[36px] !px-3.5 !text-xs"
                >
                  {busyId === item.id ? "Menyimpan..." : "Tandai Dibaca"}
                </button>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
