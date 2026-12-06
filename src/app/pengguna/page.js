"use client";
import CrudPage from "@/components/forms/CrudPage";
import { Badge } from "@/components/ui/Primitives";
import { usersApi } from "@/lib/api";
import { fmtDate } from "@/lib/format";

const loader = async () => ({ rows: await usersApi.list(), ctx: {} });
const ROLE_OPTS = [{ value: "admin", label: "Administrator" }, { value: "dosen", label: "Dosen" }, { value: "mahasiswa", label: "Mahasiswa" }];

const fields = () => [
  { name: "username", label: "Username", createOnly: true, maxLength: 50, help: "Huruf kecil, angka, titik, garis bawah, strip", validate: (v) => (/^[a-z0-9._-]+$/.test(v) ? "" : "Gunakan huruf kecil, angka, titik, garis bawah, atau strip") },
  { name: "email", label: "Email", type: "email", maxLength: 100, validate: (v) => (/^\S+@\S+\.\S+$/.test(v) ? "" : "Format email tidak valid") },
  { name: "role", label: "Role", options: ROLE_OPTS },
  { name: "password", label: "Kata sandi", type: "password", required: false, maxLength: 128, help: "Wajib saat membuat akun. Saat edit, isi hanya jika ingin mengganti (min. 8 karakter, huruf dan angka).", initial: "", validate: (v) => (v.length >= 8 && /[A-Za-z]/.test(v) && /\d/.test(v) ? "" : "Minimal 8 karakter dengan huruf dan angka") },
];

const columns = () => [
  { key: "id_user", label: "ID", className: "font-mono text-xs" },
  { key: "username", label: "Username", className: "font-medium text-slate-900" },
  { key: "email", label: "Email" },
  { key: "role", label: "Role", render: (r) => <Badge tone={r.role === "admin" ? "red" : r.role === "dosen" ? "blue" : "green"}>{r.role}</Badge> },
  { key: "terpakai", label: "Terhubung", render: (r) => (r.terpakai ? "Ya" : "Belum") },
];

export default function PenggunaPage() {
  return (
    <CrudPage
      title="Akun Pengguna" subtitle="Kelola akun login. Tautkan akun ke data mahasiswa/dosen melalui menu Data Mahasiswa atau Data Dosen." singular="Akun" idKey="id_user"
      loader={loader} api={usersApi} columns={columns} fields={fields}
      searchKeys={["username", "email", "role"]} searchPlaceholder="Cari username atau email..."
      detail={(r) => [["ID", r.id_user], ["Username", r.username], ["Email", r.email], ["Role", r.role], ["Terhubung ke data", r.terpakai ? "Ya" : "Belum"], ["Dibuat", fmtDate(r.created_at)]]}
    />
  );
}
