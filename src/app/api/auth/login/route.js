import { cookies } from "next/headers";
import pool from "@/lib/db";
import { COOKIE_NAME, cookieOptions, signSession } from "@/lib/session";
import { hashPassword, verifyPassword } from "@/lib/password";
import { fail, handleError, ok, readJson, str } from "@/lib/http";

export const dynamic = "force-dynamic";

// Pembatasan percobaan login (per username + IP, di memori proses): 5 gagal => kunci 15 menit.
const attempts = globalThis.__siakadLoginAttempts ?? (globalThis.__siakadLoginAttempts = new Map());
const MAX_FAIL = 5;
const LOCK_MS = 15 * 60 * 1000;
const DUMMY = hashPassword("dummy-password-untuk-menyamakan-waktu");

export async function POST(request) {
  try {
    const body = await readJson(request);
    const login = str(body.username, "Username atau email", { max: 100 }).toLowerCase();
    const password = str(body.password, "Kata sandi", { max: 128 });
    const ip = (request.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
    const key = `${login}|${ip}`;
    const rec = attempts.get(key);
    if (rec && rec.until > Date.now()) {
      return fail("Terlalu banyak percobaan login. Coba lagi dalam beberapa menit.", 429);
    }

    const { rows } = await pool.query(
      `SELECT id_user, role, password_hash FROM users WHERE lower(username) = $1 OR lower(email) = $1 LIMIT 1`,
      [login]
    );
    const user = rows[0];
    const valid = await verifyPassword(password, user ? user.password_hash : await DUMMY);
    if (!user || !valid) {
      const n = (rec && rec.until <= Date.now() ? 0 : rec?.n ?? 0) + 1;
      attempts.set(key, { n, until: n >= MAX_FAIL ? Date.now() + LOCK_MS : 0 });
      if (attempts.size > 5000) attempts.clear();
      return fail("Username/email atau kata sandi salah.", 401);
    }
    attempts.delete(key);

    const jar = await cookies();
    jar.set(COOKIE_NAME, signSession({ uid: user.id_user, role: user.role }), cookieOptions());
    return ok({ role: user.role }, "Login berhasil");
  } catch (e) {
    return handleError(e, "login");
  }
}
