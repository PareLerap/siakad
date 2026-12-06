import pool from "@/lib/db";
import { HttpError, email, guard, int, ok, readJson, str } from "@/lib/http";

export const dynamic = "force-dynamic";
const COLS = "nim, id_user, nama, program_studi, angkatan, email";
const COLS_PUBLIC = "nim, nama, program_studi, angkatan, email";

// Admin: semua. Dosen: mahasiswa yang mengambil mata kuliahnya. Mahasiswa: dirinya sendiri.
export const GET = guard(null, async (_request, _ctx, s) => {
  let result;
  if (s.role === "admin") {
    result = await pool.query(`SELECT ${COLS} FROM mahasiswa ORDER BY nim ASC`);
  } else if (s.role === "dosen") {
    result = await pool.query(
      `SELECT ${COLS_PUBLIC} FROM mahasiswa WHERE nim IN (
         SELECT k.nim FROM krs k JOIN mata_kuliah mk ON mk.kode_mk = k.kode_mk WHERE mk.nidn = $1)
       ORDER BY nim ASC`,
      [s.nidn ?? ""]
    );
  } else {
    result = await pool.query(`SELECT ${COLS_PUBLIC} FROM mahasiswa WHERE nim = $1`, [s.nim ?? ""]);
  }
  return ok(result.rows, "Data mahasiswa berhasil diambil");
}, "GET mahasiswa");

export const POST = guard(["admin"], async (request) => {
  const b = await readJson(request);
  const nim = str(b.nim, "NIM", { max: 15 }).toUpperCase();
  if (!/^[A-Z0-9]+$/.test(nim)) throw new HttpError(400, "NIM hanya boleh huruf dan angka.");
  const id_user = int(b.id_user, "Akun user", { min: 1 });
  const nama = str(b.nama, "Nama");
  const program_studi = str(b.program_studi, "Program studi");
  const angkatan = int(b.angkatan, "Angkatan", { min: 2000, max: 2100 });
  const mail = email(b.email);
  const u = await pool.query("SELECT role FROM users WHERE id_user = $1", [id_user]);
  if (!u.rows[0]) throw new HttpError(400, "Akun user tidak ditemukan.");
  if (u.rows[0].role !== "mahasiswa") throw new HttpError(400, "Akun user harus ber-role mahasiswa.");
  const r = await pool.query(
    `INSERT INTO mahasiswa (nim, id_user, nama, program_studi, angkatan, email) VALUES ($1,$2,$3,$4,$5,$6) RETURNING ${COLS}`,
    [nim, id_user, nama, program_studi, angkatan, mail]
  );
  return ok(r.rows[0], "Mahasiswa berhasil ditambahkan", 201);
}, "POST mahasiswa");
