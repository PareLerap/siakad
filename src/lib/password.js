import crypto from "node:crypto";

const KEYLEN = 64;
const COST = { N: 16384, r: 8, p: 1 };

const scrypt = (password, salt) =>
  new Promise((resolve, reject) =>
    crypto.scrypt(password, salt, KEYLEN, COST, (err, key) => (err ? reject(err) : resolve(key)))
  );

// Format: scrypt$<salt base64url>$<hash base64url>
export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password, salt);
  return `scrypt$${salt.toString("base64url")}$${key.toString("base64url")}`;
}

export async function verifyPassword(password, stored) {
  const parts = String(stored || "").split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false; // hash placeholder/tidak dikenal => selalu ditolak
  const salt = Buffer.from(parts[1], "base64url");
  const expected = Buffer.from(parts[2], "base64url");
  const key = await scrypt(password, salt);
  return key.length === expected.length && crypto.timingSafeEqual(key, expected);
}

export function validatePasswordStrength(pw) {
  if (typeof pw !== "string" || pw.length < 8) return "Kata sandi minimal 8 karakter.";
  if (pw.length > 128) return "Kata sandi maksimal 128 karakter.";
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return "Kata sandi harus mengandung huruf dan angka.";
  return "";
}
