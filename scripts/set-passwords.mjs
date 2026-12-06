// Menyetel password akun yang masih memakai hash placeholder dari seed.
// Pemakaian:  SEED_PASSWORD='KataSandiKuat123' npm run db:passwords
// Opsi: SEED_ALL=true  => timpa password SEMUA akun.
import crypto from "node:crypto";
import pg from "pg";

const url = process.env.DATABASE_URL;
const pw = process.env.SEED_PASSWORD;
if (!url) throw new Error("DATABASE_URL belum diatur (gunakan: node --env-file=.env.local ...).");
if (!pw || pw.length < 8 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) {
  throw new Error("SEED_PASSWORD wajib diisi: minimal 8 karakter, mengandung huruf dan angka.");
}

const hash = async (password) => {
  const salt = crypto.randomBytes(16);
  const key = await new Promise((res, rej) =>
    crypto.scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }, (e, k) => (e ? rej(e) : res(k)))
  );
  return `scrypt$${salt.toString("base64url")}$${key.toString("base64url")}`;
};

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  const where = process.env.SEED_ALL === "true" ? "TRUE" : "password_hash NOT LIKE 'scrypt$%'";
  const { rows } = await client.query(`SELECT id_user FROM users WHERE ${where}`);
  for (const r of rows) {
    await client.query("UPDATE users SET password_hash = $1 WHERE id_user = $2", [await hash(pw), r.id_user]);
  }
  console.log(`Password diperbarui untuk ${rows.length} akun.`);
} finally {
  await client.end();
}
