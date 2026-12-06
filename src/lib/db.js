
import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL;

console.log("DATABASE_URL tersedia:", !!connectionString);
console.log("DATABASE_URL tipe:", typeof connectionString);

if (!connectionString) {
  throw new Error("DATABASE_URL tidak ditemukan. Periksa file .env.local");
}

const pool = new Pool({
  connectionString: connectionString,
});

export default pool;
