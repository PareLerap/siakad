"use client";
import CrudPage from "@/components/forms/CrudPage";
import { dosenApi, mataKuliahApi } from "@/lib/api";
import { byKey, uniqueSorted } from "@/lib/format";

const loader = async () => {
  const [rows, dosens] = await Promise.all([mataKuliahApi.list(), dosenApi.list()]);
  return { rows, ctx: { dosens, dsMap: byKey(dosens, "nidn") } };
};
const dosenName = (ctx, nidn) => ctx.dsMap[String(nidn)]?.nama ?? "-";

const fields = (ctx) => [
  { name: "kode_mk", label: "Kode MK", createOnly: true, upper: true, maxLength: 15, help: "Contoh: SI201" },
  { name: "nama_mk", label: "Nama Mata Kuliah", maxLength: 100 },
  { name: "sks", label: "SKS", type: "number", min: 1, max: 6, help: "1 sampai 6 SKS", validate: (v) => (Number.isInteger(Number(v)) && Number(v) >= 1 && Number(v) <= 6 ? "" : "SKS harus bilangan bulat 1 sampai 6") },
  { name: "nidn", label: "Dosen Pengampu", options: ctx.dosens.map((d) => ({ value: String(d.nidn), label: `${d.nama} (${d.nidn})` })) },
];

const columns = (ctx) => [
  { key: "kode_mk", label: "Kode", className: "font-mono text-xs" },
  { key: "nama_mk", label: "Mata Kuliah", className: "font-medium text-slate-900" },
  { key: "sks", label: "SKS" },
  { key: "dosen", label: "Dosen Pengampu", render: (r) => dosenName(ctx, r.nidn) },
];

const filters = (_c, rows) => [
  { name: "sks", label: "SKS", options: uniqueSorted(rows.map((r) => r.sks)).map((v) => ({ value: v, label: `${v} SKS` })), match: (r, v) => String(r.sks) === v },
];

export default function MataKuliahPage() {
  return (
    <CrudPage
      title="Mata Kuliah" subtitle="Daftar mata kuliah dan dosen pengampu." singular="Mata Kuliah" idKey="kode_mk"
      loader={loader} api={mataKuliahApi} columns={columns} fields={fields} filters={filters}
      searchKeys={["kode_mk", "nama_mk"]} searchPlaceholder="Cari kode atau nama..."
      detail={(r, ctx) => [["Kode MK", r.kode_mk], ["Nama", r.nama_mk], ["SKS", r.sks], ["NIDN Pengampu", r.nidn], ["Dosen Pengampu", dosenName(ctx, r.nidn)]]}
    />
  );
}
