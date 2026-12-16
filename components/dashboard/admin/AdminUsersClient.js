"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  DataTable,
  EmptyState,
  ModalDialog,
  Pagination,
  SearchFilterBar,
} from "../UiPrimitives";
import { StatusBadge } from "../StatusBadge";
import { DashIcon } from "../Icons";
import { formatDate } from "../Formatters";

const PAGE_SIZE = 10;

export function AdminUsersClient({
  initialUsers = [],
  currentAdminId,
  lockedRole = null,
}) {
  const router = useRouter();
  const [users, setUsers] = useState(initialUsers);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState(lockedRole || "ALL");
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formRole, setFormRole] = useState(lockedRole || "CUSTOMER");
  const [formPassword, setFormPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "ALL" && u.role !== roleFilter) return false;
      if (q) {
        const hay = `${u.name} ${u.email} ${u.phone || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [users, search, roleFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  async function handleCreateUser(e) {
    e.preventDefault();
    setBusy(true);
    setFeedback({ type: "", text: "" });
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          name: formName.trim(),
          email: formEmail.trim(),
          phone: formPhone.trim() || null,
          role: lockedRole || formRole,
          password: formPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({
          type: "error",
          text: data.message || "Gagal membuat akun pengguna.",
        });
        return;
      }
      setUsers((prev) => [data.user, ...prev]);
      setCreateOpen(false);
      setFormName("");
      setFormEmail("");
      setFormPhone("");
      setFormPassword("");
      setFeedback({
        type: "success",
        text: `Akun ${data.user.email} (${data.user.role}) berhasil dibuat.`,
      });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: "Koneksi terganggu. Coba lagi." });
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(user) {
    if (user.id === currentAdminId) {
      setFeedback({
        type: "error",
        text: "Administrator tidak dapat menonaktifkan akunnya sendiri.",
      });
      return;
    }
    setBusy(true);
    setFeedback({ type: "", text: "" });
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ isActive: !user.isActive }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFeedback({
          type: "error",
          text: data.message || "Gagal mengubah status akun.",
        });
        return;
      }
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, isActive: data.user.isActive } : u))
      );
      setFeedback({
        type: "success",
        text: `Akun ${user.email} kini berstatus ${data.user.isActive ? "Aktif" : "Nonaktif"}.`,
      });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: "Koneksi terganggu." });
    } finally {
      setBusy(false);
    }
  }

  const columns = [
    {
      key: "name",
      label: "Pengguna",
      render: (u) => (
        <div>
          <Link
            href={`/admin/users/${u.id}`}
            className="font-bold hover:underline"
            style={{ color: "var(--dash-accent)" }}
          >
            {u.name}
          </Link>
          <p className="text-xs" style={{ color: "var(--dash-muted)" }}>
            {u.email}
          </p>
        </div>
      ),
    },
    {
      key: "phone",
      label: "Telepon",
      render: (u) => <span className="text-xs">{u.phone || "—"}</span>,
    },
    {
      key: "role",
      label: "Role",
      render: (u) => <StatusBadge type="role" value={u.role} />,
    },
    {
      key: "status",
      label: "Status",
      render: (u) => <StatusBadge type="active" value={String(u.isActive)} />,
    },
    {
      key: "createdAt",
      label: "Terdaftar",
      render: (u) => (
        <span className="dash-tabular text-xs" style={{ color: "var(--dash-muted)" }}>
          {formatDate(u.createdAt)}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Aksi",
      render: (u) => (
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/admin/users/${u.id}`}
            className="dash-btn-secondary !min-h-[34px] !px-3 !text-xs"
          >
            Detail
          </Link>
          {u.id !== currentAdminId ? (
            <button
              type="button"
              onClick={() => toggleActive(u)}
              disabled={busy}
              className="dash-btn-secondary !min-h-[34px] !px-3 !text-xs"
            >
              {u.isActive ? "Nonaktifkan" : "Aktifkan"}
            </button>
          ) : null}
        </div>
      ),
    },
  ];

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

      <SearchFilterBar
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        placeholder="Cari nama, email, atau telepon..."
      >
        {!lockedRole ? (
          <select
            aria-label="Filter role pengguna"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="dash-input !w-auto min-w-[150px]"
          >
            <option value="ALL">Semua Role</option>
            <option value="CUSTOMER">Pelanggan</option>
            <option value="RECEPTIONIST">Resepsionis</option>
            <option value="ADMIN">Administrator</option>
          </select>
        ) : null}

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="dash-btn-primary !min-h-[42px]"
        >
          <DashIcon name="plus" size={16} />
          Tambah Akun {lockedRole === "RECEPTIONIST" ? "Resepsionis" : lockedRole === "CUSTOMER" ? "Pelanggan" : "Baru"}
        </button>
      </SearchFilterBar>

      <DataTable
        columns={columns}
        rows={pageRows}
        rowKey={(u) => u.id}
        emptyState={
          <EmptyState
            icon="users"
            title="Tidak ada pengguna ditemukan"
            description="Sesuaikan filter atau tambahkan akun baru melalui tombol di atas."
          />
        }
      />

      <Pagination
        page={safePage}
        totalPages={totalPages}
        totalItems={filtered.length}
        onPageChange={setPage}
      />

      <ModalDialog
        open={createOpen}
        title="Buat Akun Pengguna Baru"
        description="Akun dibuat langsung oleh Administrator dengan hashing bcrypt. Tidak ada pendaftaran publik."
        onClose={busy ? undefined : () => setCreateOpen(false)}
      >
        <form onSubmit={handleCreateUser} className="space-y-4">
          <div>
            <label htmlFor="u-name" className="block text-xs font-semibold">
              Nama Lengkap
            </label>
            <input
              id="u-name"
              type="text"
              required
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              className="dash-input mt-1"
            />
          </div>
          <div>
            <label htmlFor="u-email" className="block text-xs font-semibold">
              Email
            </label>
            <input
              id="u-email"
              type="email"
              required
              value={formEmail}
              onChange={(e) => setFormEmail(e.target.value)}
              className="dash-input mt-1"
            />
          </div>
          <div>
            <label htmlFor="u-phone" className="block text-xs font-semibold">
              Nomor Telepon (Opsional)
            </label>
            <input
              id="u-phone"
              type="tel"
              value={formPhone}
              onChange={(e) => setFormPhone(e.target.value)}
              className="dash-input mt-1"
            />
          </div>
          {!lockedRole ? (
            <div>
              <label htmlFor="u-role" className="block text-xs font-semibold">
                Role Akun
              </label>
              <select
                id="u-role"
                value={formRole}
                onChange={(e) => setFormRole(e.target.value)}
                className="dash-input mt-1"
              >
                <option value="CUSTOMER">Pelanggan (CUSTOMER)</option>
                <option value="RECEPTIONIST">Resepsionis (RECEPTIONIST)</option>
              </select>
            </div>
          ) : null}
          <div>
            <label htmlFor="u-pass" className="block text-xs font-semibold">
              Kata Sandi Awal (min. 8 karakter)
            </label>
            <input
              id="u-pass"
              type="password"
              required
              minLength={8}
              value={formPassword}
              onChange={(e) => setFormPassword(e.target.value)}
              className="dash-input mt-1"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              disabled={busy}
              className="dash-btn-secondary"
            >
              Batal
            </button>
            <button type="submit" disabled={busy} className="dash-btn-primary">
              {busy ? "Membuat..." : "Simpan Akun"}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
