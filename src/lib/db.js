import { Pool } from "pg";

// Satu pool untuk seluruh proses (aman terhadap hot-reload saat development).
const globalForPg = globalThis;

function createPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL tidak ditemukan. Salin .env.example menjadi .env.local dan isi nilainya.");
  }
  return new Pool({
    connectionString,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });
}

// Pool dibuat saat pertama kali dipakai (bukan saat modul diimpor) agar `next build` tidak gagal tanpa DB.
const pool = new Proxy(
  {},
  {
    get(_t, prop) {
      globalForPg.__siakadPool ??= createPool();
      const target = globalForPg.__siakadPool;
      const value = target[prop];
      return typeof value === "function" ? value.bind(target) : value;
    },
  }
);

export default pool;
