import pool from "@/lib/db";
import { HttpError, guard, idParam, ok, readJson } from "@/lib/http";
import { nilaiAngka, ownsKrs } from "@/lib/nilai-helpers";

export const dynamic = "force-dynamic";

async function load(s, id_nilai) {
  const r = await pool.query("SELECT * FROM nilai WHERE id_nilai = $1", [id_nilai]);
  const row = r.rows[0];
  if (!row) throw new HttpError(404, "Data nilai tidak ditemukan");
  return row;
}

export const GET = guard(null, async (_request, { params }, s) => {
  const row = await load(s, idParam((await params).id_nilai, "ID nilai"));
  if (s.role === "mahasiswa") {
    const own = await pool.query("SELECT 1 FROM krs WHERE id_krs = $1 AND nim = $2", [row.id_krs, s.nim ?? ""]);
    if (!own.rowCount) throw new HttpError(404, "Data nilai tidak ditemukan");
  } else if (!(await ownsKrs(s, row.id_krs))) {
    throw new HttpError(404, "Data nilai tidak ditemukan");
  }
  return ok(row);
}, "GET nilai/[id]");

export const PUT = guard(["admin", "dosen"], async (request, { params }, s) => {
  const row = await load(s, idParam((await params).id_nilai, "ID nilai"));
  if (!(await ownsKrs(s, row.id_krs))) throw new HttpError(403, "Anda hanya dapat mengubah nilai mata kuliah yang Anda ampu.");
  const b = await readJson(request);
  const r = await pool.query("UPDATE nilai SET nilai_angka = $1 WHERE id_nilai = $2 RETURNING *", [nilaiAngka(b.nilai_angka), row.id_nilai]);
  return ok(r.rows[0], "Nilai berhasil diperbarui");
}, "PUT nilai");

export const DELETE = guard(["admin", "dosen"], async (_request, { params }, s) => {
  const row = await load(s, idParam((await params).id_nilai, "ID nilai"));
  if (!(await ownsKrs(s, row.id_krs))) throw new HttpError(403, "Anda hanya dapat menghapus nilai mata kuliah yang Anda ampu.");
  await pool.query("DELETE FROM nilai WHERE id_nilai = $1", [row.id_nilai]);
  return ok(null, "Nilai berhasil dihapus");
}, "DELETE nilai");
