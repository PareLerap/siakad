"use client";
import CrudPage from "@/components/forms/CrudPage";
import { dosenApi, mataKuliahApi, usersApi } from "@/lib/api";

const loader = async () => {
  const [rows, mks, users] = await Promise.all([dosenApi.list(), mataKuliahApi.list(), usersApi.list().catch(() => [])]);
  return { rows, ctx: { mks, users } };
};
const mkOf = (ctx, nidn) => ctx.mks.filter((m) => String(m.nidn) === String(nidn));

const fields = (ctx) => [
  { name: "nidn", label: "NIDN", createOnly: true, maxLength: 20, help: "Contoh: 0012058801" },
  { name: "id_user", label: "Akun User", createOnly: true, help: "Hanya akun role dosen yang belum terpakai", options: ctx.users.filter((u) => u.role === "dosen").map((u) => ({ value: String(u.id_user), label: `${u.username} (ID ${u.id_user})${u.terpakai ? " - terpakai" : ""}`, disabled: u.terpakai })) },
  { name: "nama", label: "Nama Dosen", maxLength: 100 },
  { name: "email", label: "Email", type: "email", maxLength: 100, validate: (v) => (/^\S+@\S+\.\S+$/.test(v) ? "" : "Format email tidak valid") },
];

const columns = (ctx) => [
  { key: "nidn", label: "NIDN", className: "font-mono text-xs" },
  { key: "nama", label: "Nama Dosen", className: "font-medium text-slate-900" },
  { key: "email", label: "Email" },
  { key: "id_user", label: "ID User" },
  { key: "jml", label: "Mata Kuliah", render: (r) => mkOf(ctx, r.nidn).length },
];

export default function DosenPage() {
  return (
    <CrudPage
      title="Data Dosen" subtitle="Kelola data dosen dan mata kuliah yang diampu." singular="Dosen" idKey="nidn"
      loader={loader} api={dosenApi} columns={columns} fields={fields}
      searchKeys={["nidn", "nama", "email"]} searchPlaceholder="Cari NIDN, nama, atau email..."
      detail={(r, ctx) => [
        ["NIDN", r.nidn], ["ID User", r.id_user], ["Nama", r.nama], ["Email", r.email],
        ["Mata kuliah diampu", mkOf(ctx, r.nidn).map((m) => `${m.kode_mk} - ${m.nama_mk}`).join(", ") || "Belum mengampu mata kuliah"],
      ]}
    />
  );
}
