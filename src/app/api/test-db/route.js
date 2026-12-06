import pool from "@/lib/db";
import { guard, ok } from "@/lib/http";

export const dynamic = "force-dynamic";

export const GET = guard(["admin"], async () => {
  const result = await pool.query("SELECT NOW() AS waktu");
  return ok(result.rows[0], "Database berhasil terhubung");
}, "test-db");
