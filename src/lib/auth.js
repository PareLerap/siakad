import { cookies } from "next/headers";
import pool from "@/lib/db";
import { COOKIE_NAME, verifySession } from "@/lib/session";
import { HttpError } from "@/lib/http-error";

// Mengembalikan pengguna saat ini (selalu dibaca ulang dari DB agar perubahan peran/penghapusan akun langsung berlaku).
export async function getSession(request, { mutating = false } = {}) {
  if (mutating && request) assertSameOrigin(request);
  const jar = await cookies();
  const payload = verifySession(jar.get(COOKIE_NAME)?.value);
  if (!payload) return null;
  const { rows } = await pool.query(
    `SELECT u.id_user, u.username, u.email, u.role, m.nim, m.nama AS nama_mhs, d.nidn, d.nama AS nama_dosen
       FROM users u
       LEFT JOIN mahasiswa m ON m.id_user = u.id_user
       LEFT JOIN dosen d ON d.id_user = u.id_user
      WHERE u.id_user = $1`,
    [payload.uid]
  );
  const u = rows[0];
  if (!u || u.role !== payload.role) return null;
  return {
    id_user: u.id_user,
    username: u.username,
    email: u.email,
    role: u.role,
    nim: u.nim ?? null,
    nidn: u.nidn ?? null,
    nama: u.nama_mhs ?? u.nama_dosen ?? (u.role === "admin" ? "Administrator" : u.username),
  };
}

// Perlindungan CSRF tambahan: permintaan yang mengubah data harus berasal dari origin yang sama.
function assertSameOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return; // klien non-browser; cookie SameSite=Lax tetap melindungi permintaan lintas situs
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  let originHost = "";
  try {
    originHost = new URL(origin).host;
  } catch {
    /* origin tidak valid */
  }
  if (!host || originHost !== host) throw new HttpError(403, "Permintaan ditolak (origin tidak cocok).");
}
