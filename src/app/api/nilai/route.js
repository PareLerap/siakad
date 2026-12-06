import pool from "@/lib/db";
import { HttpError, guard, idParam, ok, readJson } from "@/lib/http";
import { nilaiAngka, ownsKrs } from "@/lib/nilai-helpers";

export const dynamic = "force-dynamic";

export const GET = guard(null, async (_request, _ctx, s) => {
  const params = [];
  let sql = "SELECT n.* FROM nilai n";
  if (s.role === "dosen") {
    params.push(s.nidn ?? "");
    sql += " JOIN krs k ON k.id_krs = n.id_krs JOIN mata_kuliah mk ON mk.kode_mk = k.kode_mk WHERE mk.nidn = $1";
  } else if (s.role === "mahasiswa") {
    params.push(s.nim ?? "");
    sql += " JOIN krs k ON k.id_krs = n.id_krs WHERE k.nim = $1";
  }
  const r = await pool.query(`${sql} ORDER BY n.id_nilai ASC`, params);
  return ok(r.rows, "Data nilai berhasil diambil");
}, "GET nilai");

// Admin atau dosen pengampu mata kuliah tersebut. nilai_huruf ditentukan trigger database.
export const POST = guard(["admin", "dosen"], async (request, _ctx, s) => {
  const b = await readJson(request);
  const id_krs = idParam(b.id_krs, "ID KRS");
  const angka = nilaiAngka(b.nilai_angka);
  if (!(await ownsKrs(s, id_krs))) throw new HttpError(403, "Anda hanya dapat menilai mata kuliah yang Anda ampu.");
  const r = await pool.query("INSERT INTO nilai (id_krs, nilai_angka) VALUES ($1,$2) RETURNING *", [id_krs, angka]);
  return ok(r.rows[0], "Nilai berhasil ditambahkan", 201);
}, "POST nilai");
