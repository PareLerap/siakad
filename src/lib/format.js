// Helper format & normalisasi. View database dibaca dengan nama kolom toleran
// karena skema view (v_krs_lengkap, v_khs_mahasiswa, ...) tidak disertakan di repositori.
export const pick = (row, keys, fallback = "") => {
  if (!row) return fallback;
  for (const k of keys) if (row[k] !== undefined && row[k] !== null) return row[k];
  return fallback;
};
export const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
export const fmtDate = (v) => {
  if (!v) return "-";
  const d = new Date(v);
  return Number.isNaN(d.getTime())
    ? String(v)
    : d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
};
export const fmtDec = (v, d = 2) => (v === "" || v === null || v === undefined || Number.isNaN(Number(v)) ? "-" : Number(v).toFixed(d));
export const uniqueSorted = (arr) =>
  [...new Set(arr.filter((x) => x !== "" && x !== null && x !== undefined).map(String))].sort((a, b) =>
    a.localeCompare(b, "id", { numeric: true })
  );
export const byKey = (rows, key) => Object.fromEntries(rows.map((r) => [String(r[key]), r]));
export const MAX_SKS = 24;

// Normalisasi baris v_krs_lengkap + pelengkap dari tabel master.
export function enrichKrs(rows, { mks = [], dosens = [], mhs = [] }) {
  const mkMap = byKey(mks, "kode_mk");
  const dsMap = byKey(dosens, "nidn");
  const mhMap = byKey(mhs, "nim");
  return rows.map((r) => {
    const kode_mk = pick(r, ["kode_mk"]);
    const mk = mkMap[String(kode_mk)];
    const nim = pick(r, ["nim"]);
    return {
      id_krs: pick(r, ["id_krs"]),
      nim,
      nama: pick(r, ["nama_mahasiswa", "nama_mhs", "nama"], mhMap[String(nim)]?.nama ?? ""),
      kode_mk,
      nama_mk: pick(r, ["nama_mk", "mata_kuliah", "nama_mata_kuliah"], mk?.nama_mk ?? ""),
      sks: num(pick(r, ["sks"], mk?.sks ?? 0)),
      dosen: pick(r, ["nama_dosen", "dosen_pengampu", "dosen", "nama_dosen_pengampu"], dsMap[String(mk?.nidn)]?.nama ?? ""),
      semester: String(pick(r, ["semester"])),
      tanggal: pick(r, ["tanggal_pengisian", "created_at"]),
    };
  });
}
