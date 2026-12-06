import pool from "@/lib/db";
import { hashPassword, validatePasswordStrength, verifyPassword } from "@/lib/password";
import { HttpError, guard, ok, readJson, str } from "@/lib/http";

export const dynamic = "force-dynamic";

// Ubah kata sandi milik sendiri.
export const PUT = guard(null, async (request, _ctx, session) => {
  const body = await readJson(request);
  const lama = str(body.password_lama, "Kata sandi lama", { max: 128 });
  const baru = str(body.password_baru, "Kata sandi baru", { max: 128 });
  const weak = validatePasswordStrength(baru);
  if (weak) throw new HttpError(400, weak);
  const { rows } = await pool.query("SELECT password_hash FROM users WHERE id_user = $1", [session.id_user]);
  if (!rows[0] || !(await verifyPassword(lama, rows[0].password_hash))) throw new HttpError(400, "Kata sandi lama salah.");
  await pool.query("UPDATE users SET password_hash = $1 WHERE id_user = $2", [await hashPassword(baru), session.id_user]);
  return ok(null, "Kata sandi berhasil diubah");
}, "password");
