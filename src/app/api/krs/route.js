import pool from "@/lib/db";
import { SEMESTER_RE, HttpError, guard, ok, readJson, str } from "@/lib/http";
import { krsScope } from "@/lib/scope";

export const dynamic = "force-dynamic";

export const GET = guard(null, async (_request, _ctx, s) => {
  const params = [];
  const where = krsScope(s, params);
  const r = await pool.query(`SELECT * FROM v_krs_lengkap WHERE ${where} ORDER BY tanggal_pengisian DESC, id_krs DESC`, params);
  return ok(r.rows, "Data KRS berhasil diambil");
}, "GET krs");

// Admin: untuk mahasiswa mana pun. Mahasiswa: hanya untuk dirinya sendiri. Dosen: tidak diizinkan.
export const POST = guard(["admin", "mahasiswa"], async (request, _ctx, s) => {
  const b = await readJson(request);
  const nim = s.role === "mahasiswa" ? s.nim : str(b.nim, "NIM", { max: 15 });
  if (!nim) throw new HttpError(400, "Akun Anda belum terhubung dengan data mahasiswa. Hubungi administrator.");
  const kode_mk = str(b.kode_mk, "Kode mata kuliah", { max: 15 });
  const semester = str(b.semester, "Semester", { max: 20 });
  if (!SEMESTER_RE.test(semester)) throw new HttpError(400, "Format semester harus seperti 2026/2027 Ganjil atau 2026/2027 Genap.");
  const r = await pool.query("INSERT INTO krs (nim, kode_mk, semester) VALUES ($1,$2,$3) RETURNING *", [nim, kode_mk, semester]);
  return ok(r.rows[0], "KRS berhasil ditambahkan", 201);
}, "POST krs");
