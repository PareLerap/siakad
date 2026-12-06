import pool from "@/lib/db";
import { HttpError, guard, int, ok, readJson, str } from "@/lib/http";

export const dynamic = "force-dynamic";

export const GET = guard(null, async () => {
  const result = await pool.query(
    `SELECT mk.kode_mk, mk.nama_mk, mk.sks, mk.nidn, d.nama AS nama_dosen
       FROM mata_kuliah mk JOIN dosen d ON d.nidn = mk.nidn ORDER BY mk.kode_mk ASC`
  );
  return ok(result.rows, "Data mata kuliah berhasil diambil");
}, "GET mata-kuliah");

export const POST = guard(["admin"], async (request) => {
  const b = await readJson(request);
  const kode_mk = str(b.kode_mk, "Kode mata kuliah", { max: 15 }).toUpperCase();
  if (!/^[A-Z0-9]+$/.test(kode_mk)) throw new HttpError(400, "Kode mata kuliah hanya boleh huruf dan angka.");
  const r = await pool.query(
    "INSERT INTO mata_kuliah (kode_mk, nama_mk, sks, nidn) VALUES ($1,$2,$3,$4) RETURNING kode_mk, nama_mk, sks, nidn",
    [kode_mk, str(b.nama_mk, "Nama mata kuliah"), int(b.sks, "SKS", { min: 1, max: 6 }), str(b.nidn, "Dosen pengampu", { max: 20 })]
  );
  return ok(r.rows[0], "Mata kuliah berhasil ditambahkan", 201);
}, "POST mata-kuliah");
