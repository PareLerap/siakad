import pool from "@/lib/db";
import { SEMESTER_RE, HttpError, guard, idParam, ok, readJson, str } from "@/lib/http";
import { krsScope } from "@/lib/scope";

export const dynamic = "force-dynamic";

export const GET = guard(null, async (_request, { params }, s) => {
  const id = idParam((await params).id_krs, "ID KRS");
  const vals = [id];
  const where = krsScope(s, vals);
  const r = await pool.query(`SELECT * FROM v_krs_lengkap WHERE id_krs = $1 AND ${where}`, vals);
  if (!r.rows[0]) throw new HttpError(404, "Data KRS tidak ditemukan");
  return ok(r.rows[0]);
}, "GET krs/[id]");

export const PUT = guard(["admin"], async (request, { params }) => {
  const id = idParam((await params).id_krs, "ID KRS");
  const b = await readJson(request);
  const semester = str(b.semester, "Semester", { max: 20 });
  if (!SEMESTER_RE.test(semester)) throw new HttpError(400, "Format semester harus seperti 2026/2027 Ganjil atau 2026/2027 Genap.");
  const r = await pool.query("UPDATE krs SET nim = $1, kode_mk = $2, semester = $3 WHERE id_krs = $4 RETURNING *", [
    str(b.nim, "NIM", { max: 15 }),
    str(b.kode_mk, "Kode mata kuliah", { max: 15 }),
    semester,
    id,
  ]);
  if (!r.rows[0]) throw new HttpError(404, "Data KRS tidak ditemukan");
  return ok(r.rows[0], "Data KRS berhasil diperbarui");
}, "PUT krs");

// Admin: bebas. Mahasiswa: hanya KRS miliknya yang belum bernilai.
export const DELETE = guard(["admin", "mahasiswa"], async (_request, { params }, s) => {
  const id = idParam((await params).id_krs, "ID KRS");
  if (s.role === "mahasiswa") {
    const own = await pool.query(
      "SELECT 1 FROM krs k WHERE k.id_krs = $1 AND k.nim = $2 AND NOT EXISTS (SELECT 1 FROM nilai n WHERE n.id_krs = k.id_krs)",
      [id, s.nim ?? ""]
    );
    if (!own.rowCount) throw new HttpError(403, "KRS tidak dapat dihapus (bukan milik Anda atau sudah memiliki nilai).");
  }
  const r = await pool.query("DELETE FROM krs WHERE id_krs = $1 RETURNING id_krs", [id]);
  if (!r.rows[0]) throw new HttpError(404, "Data KRS tidak ditemukan");
  return ok(null, "Data KRS berhasil dihapus");
}, "DELETE krs");
