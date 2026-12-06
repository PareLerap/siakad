import pool from "@/lib/db";
import { hashPassword, validatePasswordStrength } from "@/lib/password";
import { HttpError, email, guard, ok, readJson, str } from "@/lib/http";

export const dynamic = "force-dynamic";
const ROLES = ["admin", "dosen", "mahasiswa"];

export const GET = guard(["admin"], async () => {
  const result = await pool.query(
    `SELECT u.id_user, u.username, u.email, u.role, u.created_at,
            (EXISTS (SELECT 1 FROM mahasiswa m WHERE m.id_user = u.id_user)
             OR EXISTS (SELECT 1 FROM dosen d WHERE d.id_user = u.id_user)) AS terpakai
       FROM users u ORDER BY u.id_user ASC`
  );
  return ok(result.rows, "Data user berhasil diambil");
}, "GET users");

export const POST = guard(["admin"], async (request) => {
  const b = await readJson(request);
  const username = str(b.username, "Username", { max: 50 }).toLowerCase();
  if (!/^[a-z0-9._-]+$/.test(username)) throw new HttpError(400, "Username hanya boleh huruf kecil, angka, titik, garis bawah, dan strip.");
  const mail = email(b.email);
  const role = str(b.role, "Role", { max: 20 });
  if (!ROLES.includes(role)) throw new HttpError(400, "Role tidak valid.");
  const password = str(b.password, "Kata sandi", { max: 128 });
  const weak = validatePasswordStrength(password);
  if (weak) throw new HttpError(400, weak);
  const { rows } = await pool.query(
    `INSERT INTO users (username, email, password_hash, role) VALUES ($1,$2,$3,$4)
     RETURNING id_user, username, email, role, created_at`,
    [username, mail, await hashPassword(password), role]
  );
  return ok(rows[0], "Akun berhasil ditambahkan", 201);
}, "POST users");
