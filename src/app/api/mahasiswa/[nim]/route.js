import pool from "@/lib/db";
import { HttpError, email, guard, int, ok, readJson, str } from "@/lib/http";

export const dynamic = "force-dynamic";
const COLS = "nim, id_user, nama, program_studi, angkatan, email";

async function canView(s, nim) {
  if (s.role === "admin") return true;
  if (s.role === "mahasiswa") return s.nim === nim;
  const r = await pool.query(
    `SELECT 1 FROM krs k JOIN mata_kuliah mk ON mk.kode_mk = k.kode_mk WHERE k.nim = $1 AND mk.nidn = $2 LIMIT 1`,
    [nim, s.nidn ?? ""]
  );
  return r.rowCount > 0;
}

export const GET = guard(null, async (_request, { params }, s) => {
  const { nim } = await params;
  if (!(await canView(s, nim))) throw new HttpError(404, "Mahasiswa tidak ditemukan");
  const r = await pool.query(`SELECT ${COLS} FROM mahasiswa WHERE nim = $1`, [nim]);
  if (!r.rows[0]) throw new HttpError(404, "Mahasiswa tidak ditemukan");
  const row = r.rows[0];
  if (s.role !== "admin") delete row.id_user;
  return ok(row);
}, "GET mahasiswa/[nim]");

export const PUT = guard(["admin"], async (request, { params }) => {
  const { nim } = await params;
  const b = await readJson(request);
  const r = await pool.query(
    `UPDATE mahasiswa SET nama = $1, program_studi = $2, angkatan = $3, email = $4 WHERE nim = $5 RETURNING ${COLS}`,
    [str(b.nama, "Nama"), str(b.program_studi, "Program studi"), int(b.angkatan, "Angkatan", { min: 2000, max: 2100 }), email(b.email), nim]
  );
  if (!r.rows[0]) throw new HttpError(404, "Mahasiswa tidak ditemukan");
  return ok(r.rows[0], "Data mahasiswa berhasil diperbarui");
}, "PUT mahasiswa");

export const DELETE = guard(["admin"], async (_request, { params }) => {
  const { nim } = await params;
  const r = await pool.query("DELETE FROM mahasiswa WHERE nim = $1 RETURNING nim", [nim]);
  if (!r.rows[0]) throw new HttpError(404, "Mahasiswa tidak ditemukan");
  return ok(null, "Mahasiswa berhasil dihapus");
}, "DELETE mahasiswa");
