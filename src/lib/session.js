// Token sesi bertanda tangan HMAC-SHA256 (tanpa dependensi tambahan). Hanya memakai node:crypto,
// sehingga aman dipakai dari proxy.js maupun Route Handler.
import crypto from "node:crypto";

export const COOKIE_NAME = "siakad_session";
export const SESSION_SECONDS = 60 * 60 * 8; // 8 jam

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) {
    throw new Error("AUTH_SECRET wajib diisi (minimal 32 karakter). Buat dengan: openssl rand -base64 48");
  }
  return s;
}

const b64 = (buf) => Buffer.from(buf).toString("base64url");

export function signSession(payload) {
  const body = b64(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS }));
  const sig = crypto.createHmac("sha256", secret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifySession(token) {
  if (typeof token !== "string") return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  let expected;
  try {
    expected = crypto.createHmac("sha256", secret()).update(body).digest();
  } catch {
    return null;
  }
  const given = Buffer.from(sig, "base64url");
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (!payload?.uid || !payload?.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function cookieOptions(maxAge = SESSION_SECONDS) {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "false",
    path: "/",
    maxAge,
  };
}
