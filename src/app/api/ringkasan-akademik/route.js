import pool from "@/lib/db";
import { guard, ok } from "@/lib/http";
import { nimScope } from "@/lib/scope";

export const dynamic = "force-dynamic";

export const GET = guard(null, async (request, _ctx, s) => {
  const nim = new URL(request.url).searchParams.get("nim");
  const params = [];
  let where = nimScope(s, params);
  if (nim) {
    params.push(nim);
    where += ` AND nim = $${params.length}`;
  }
  const r = await pool.query(`SELECT * FROM v_ringkasan_akademik WHERE ${where} ORDER BY nim, semester`, params);
  return ok(r.rows, "Ringkasan akademik berhasil diambil");
}, "GET ringkasan");
