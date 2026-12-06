"use client";
import CrudPage from "@/components/forms/CrudPage";
import { mahasiswaApi, usersApi } from "@/lib/api";
import { uniqueSorted } from "@/lib/format";

const loader = async () => {
  const [rows, users] = await Promise.all([mahasiswaApi.list(), usersApi.list().catch(() => [])]);
  return { rows, ctx: { users } };
};
const thisYear = new Date().getFullYear();

const fields = (ctx, rows) => [
  { name: "nim", label: "NIM", createOnly: true, upper: true, maxLength: 15, help: "Contoh: H071251001", validate: (v) => (/^[A-Za-z0-9]+$/.test(v) ? "" : "NIM hanya boleh huruf dan angka") },
  { name: "id_user", label: "Akun User", createOnly: true, help: "Hanya akun role mahasiswa yang belum terpakai", options: ctx.users.filter((u) => u.role === "mahasiswa").map((u) => ({ value: String(u.id_user), label: `${u.username} (ID ${u.id_user})${u.terpakai ? " - terpakai" : ""}`, disabled: u.terpakai })) },
  { name: "nama", label: "Nama", maxLength: 100 },
  { name: "program_studi", label: "Program Studi", maxLength: 100, suggestions: uniqueSorted(rows.map((r) => r.program_studi)) },
  { name: "angkatan", label: "Angkatan", type: "number", validate: (v) => (Number(v) >= 2000 && Number(v) <= thisYear + 1 ? "" : `Angkatan harus antara 2000 dan ${thisYear + 1}`) },
  { name: "email", label: "Email", type: "email", maxLength: 100, validate: (v) => (/^\S+@\S+\.\S+$/.test(v) ? "" : "Format email tidak valid") },
];

const columns = () => [
  { key: "nim", label: "NIM", className: "font-mono text-xs" },
  { key: "nama", label: "Nama", className: "font-medium text-slate-900" },
  { key: "program_studi", label: "Program Studi" },
  { key: "angkatan", label: "Angkatan" },
  { key: "email", label: "Email" },
];

const filters = (_c, rows) => [
  { name: "prodi", label: "Prodi", options: uniqueSorted(rows.map((r) => r.program_studi)).map((v) => ({ value: v, label: v })), match: (r, v) => String(r.program_studi) === v },
  { name: "angkatan", label: "Angkatan", options: uniqueSorted(rows.map((r) => r.angkatan)).map((v) => ({ value: v, label: v })), match: (r, v) => String(r.angkatan) === v },
];

export default function MahasiswaPage() {
  return (
    <CrudPage
      title="Data Mahasiswa" subtitle="Kelola data mahasiswa terdaftar." singular="Mahasiswa" idKey="nim"
      loader={loader} api={mahasiswaApi} columns={columns} fields={fields} filters={filters}
      searchKeys={["nim", "nama"]} searchPlaceholder="Cari NIM atau nama..."
      detail={(r) => [["NIM", r.nim], ["ID User", r.id_user], ["Nama", r.nama], ["Program Studi", r.program_studi], ["Angkatan", r.angkatan], ["Email", r.email]]}
    />
  );
}
