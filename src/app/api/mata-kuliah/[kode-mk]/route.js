import pool from "@/lib/db";
import { HttpError, guard, int, ok, readJson, str } from "@/lib/http";

export const dynamic = "force-dynamic";
const COLS = "kode_mk, nama_mk, sks, nidn";

export const GET = guard(null, async (_request, { params }) => {
  const kode = (await params)["kode-mk"];
  const r = await pool.query(`SELECT ${COLS} FROM mata_kuliah WHERE kode_mk = $1`, [kode]);
  if (!r.rows[0]) throw new HttpError(404, "Mata kuliah tidak ditemukan");
  return ok(r.rows[0]);
}, "GET mata-kuliah/[kode-mk]");

export const PUT = guard(["admin"], async (request, { params }) => {
  const kode = (await params)["kode-mk"];
  const b = await readJson(request);
  const r = await pool.query(
    `UPDATE mata_kuliah SET nama_mk = $1, sks = $2, nidn = $3 WHERE kode_mk = $4 RETURNING ${COLS}`,
    [str(b.nama_mk, "Nama mata kuliah"), int(b.sks, "SKS", { min: 1, max: 6 }), str(b.nidn, "Dosen pengampu", { max: 20 }), kode]
  );
  if (!r.rows[0]) throw new HttpError(404, "Mata kuliah tidak ditemukan");
  return ok(r.rows[0], "Mata kuliah berhasil diperbarui");
}, "PUT mata-kuliah");

export const DELETE = guard(["admin"], async (_request, { params }) => {
  const kode = (await params)["kode-mk"];
  const r = await pool.query("DELETE FROM mata_kuliah WHERE kode_mk = $1 RETURNING kode_mk", [kode]);
  if (!r.rows[0]) throw new HttpError(404, "Mata kuliah tidak ditemukan");
  return ok(null, "Mata kuliah berhasil dihapus");
}, "DELETE mata-kuliah");
