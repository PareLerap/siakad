import pool from "@/lib/db";
import { HttpError, email, guard, ok, readJson, str } from "@/lib/http";

export const dynamic = "force-dynamic";

export const GET = guard(null, async (_request, { params }, s) => {
  const { nidn } = await params;
  if (s.role !== "admin" && s.nidn !== nidn) throw new HttpError(403, "Anda tidak memiliki akses ke fitur ini.");
  const r = await pool.query("SELECT nidn, id_user, nama, email FROM dosen WHERE nidn = $1", [nidn]);
  if (!r.rows[0]) throw new HttpError(404, "Dosen tidak ditemukan");
  return ok(r.rows[0]);
}, "GET dosen/[nidn]");

export const PUT = guard(["admin"], async (request, { params }) => {
  const { nidn } = await params;
  const b = await readJson(request);
  const r = await pool.query("UPDATE dosen SET nama = $1, email = $2 WHERE nidn = $3 RETURNING nidn, id_user, nama, email", [
    str(b.nama, "Nama dosen"),
    email(b.email),
    nidn,
  ]);
  if (!r.rows[0]) throw new HttpError(404, "Dosen tidak ditemukan");
  return ok(r.rows[0], "Data dosen berhasil diperbarui");
}, "PUT dosen");

export const DELETE = guard(["admin"], async (_request, { params }) => {
  const { nidn } = await params;
  const r = await pool.query("DELETE FROM dosen WHERE nidn = $1 RETURNING nidn", [nidn]);
  if (!r.rows[0]) throw new HttpError(404, "Dosen tidak ditemukan");
  return ok(null, "Data dosen berhasil dihapus");
}, "DELETE dosen");
