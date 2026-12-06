// Helper respons & penanganan error untuk seluruh Route Handler.
import { getSession } from "@/lib/auth";
import { HttpError } from "@/lib/http-error";

export { HttpError };

export const ok = (data, message = "Berhasil", status = 200) =>
  Response.json({ success: true, message, data }, { status, headers: { "Cache-Control": "no-store" } });

export const fail = (message, status = 400) =>
  Response.json({ success: false, message }, { status, headers: { "Cache-Control": "no-store" } });

// Pesan error database yang aman ditampilkan (tidak membocorkan detail internal).
export function handleError(error, label = "API") {
  if (error instanceof HttpError) return fail(error.message, error.status);
  const code = error?.code;
  const msg = String(error?.message || "");
  if (code === "23505") return fail("Data sudah ada atau duplikat (NIM/NIDN/kode, email, username, atau akun sudah terpakai).", 409);
  if (code === "23503") return fail("Data terkait tidak ditemukan, atau data masih dipakai oleh data lain.", 409);
  if (code === "23514") return fail("Data tidak memenuhi aturan validasi database.", 400);
  if (code === "22001") return fail("Teks terlalu panjang untuk salah satu kolom.", 400);
  if (code === "22P02" || code === "22003") return fail("Format data tidak valid.", 400);
  if (code === "P0001" && /melebihi batas maksimal 24 SKS/i.test(msg)) return fail(msg.replace(/^Gagal:\s*/, ""), 400);
  console.error(`[${label}]`, error);
  return fail("Terjadi kesalahan pada server.", 500);
}

// Membungkus handler: autentikasi + otorisasi peran + penanganan error.
// roles = null => semua pengguna yang sudah login.
export function guard(roles, handler, label = "API") {
  return async (request, ctx) => {
    try {
      const session = await getSession(request, { mutating: request.method !== "GET" && request.method !== "HEAD" });
      if (!session) throw new HttpError(401, "Sesi berakhir. Silakan login kembali.");
      if (roles && !roles.includes(session.role)) throw new HttpError(403, "Anda tidak memiliki akses ke fitur ini.");
      return await handler(request, ctx, session);
    } catch (e) {
      return handleError(e, label);
    }
  };
}

export async function readJson(request) {
  try {
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error();
    return body;
  } catch {
    throw new HttpError(400, "Body permintaan harus berupa JSON yang valid.");
  }
}

export function str(v, label, { max = 100, required = true } = {}) {
  const s = typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "";
  if (!s) {
    if (required) throw new HttpError(400, `${label} wajib diisi.`);
    return "";
  }
  if (s.length > max) throw new HttpError(400, `${label} maksimal ${max} karakter.`);
  return s;
}

export function int(v, label, { min = -Infinity, max = Infinity } = {}) {
  const n = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new HttpError(400, `${label} harus bilangan bulat${Number.isFinite(min) && Number.isFinite(max) ? ` ${min} sampai ${max}` : ""}.`);
  }
  return n;
}

export function email(v) {
  const s = str(v, "Email");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw new HttpError(400, "Format email tidak valid.");
  return s.toLowerCase();
}

export const SEMESTER_RE = /^\d{4}\/\d{4} (Ganjil|Genap)$/;
export const idParam = (v, label = "ID") => int(Number(v), label, { min: 1, max: 2147483647 });
