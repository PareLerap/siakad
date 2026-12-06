import pool from "@/lib/db";
import { HttpError } from "@/lib/http-error";

export function nilaiAngka(v) {
  const n = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
  if (typeof n !== "number" || !Number.isFinite(n) || n < 0 || n > 100) {
    throw new HttpError(400, "Nilai angka harus berada pada rentang 0 sampai 100");
  }
  return Math.round(n * 100) / 100;
}

// Admin boleh semua; dosen hanya untuk KRS pada mata kuliah yang diampunya.
export async function ownsKrs(s, id_krs) {
  if (s.role === "admin") {
    const r = await pool.query("SELECT 1 FROM krs WHERE id_krs = $1", [id_krs]);
    if (!r.rowCount) throw new HttpError(404, "Data KRS tidak ditemukan");
    return true;
  }
  const r = await pool.query(
    "SELECT 1 FROM krs k JOIN mata_kuliah mk ON mk.kode_mk = k.kode_mk WHERE k.id_krs = $1 AND mk.nidn = $2",
    [id_krs, s.nidn ?? ""]
  );
  return r.rowCount > 0;
}
