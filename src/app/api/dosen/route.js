import pool from "@/lib/db";
import { HttpError, email, guard, int, ok, readJson, str } from "@/lib/http";

export const dynamic = "force-dynamic";

// Semua pengguna login boleh melihat nama dosen (dibutuhkan untuk KRS/mata kuliah); kontak & akun hanya untuk admin.
export const GET = guard(null, async (_request, _ctx, s) => {
  const result =
    s.role === "admin"
      ? await pool.query("SELECT nidn, id_user, nama, email FROM dosen ORDER BY nidn ASC")
      : await pool.query("SELECT nidn, nama FROM dosen ORDER BY nidn ASC");
  return ok(result.rows, "Data dosen berhasil diambil");
}, "GET dosen");

export const POST = guard(["admin"], async (request) => {
  const b = await readJson(request);
  const nidn = str(b.nidn, "NIDN", { max: 20 });
  if (!/^[0-9A-Za-z]+$/.test(nidn)) throw new HttpError(400, "NIDN hanya boleh huruf dan angka.");
  const id_user = int(b.id_user, "Akun user", { min: 1 });
  const u = await pool.query("SELECT role FROM users WHERE id_user = $1", [id_user]);
  if (!u.rows[0]) throw new HttpError(400, "Akun user tidak ditemukan.");
  if (u.rows[0].role !== "dosen") throw new HttpError(400, "Akun user harus ber-role dosen.");
  const r = await pool.query(
    "INSERT INTO dosen (nidn, id_user, nama, email) VALUES ($1,$2,$3,$4) RETURNING nidn, id_user, nama, email",
    [nidn, id_user, str(b.nama, "Nama dosen"), email(b.email)]
  );
  return ok(r.rows[0], "Data dosen berhasil ditambahkan", 201);
}, "POST dosen");
