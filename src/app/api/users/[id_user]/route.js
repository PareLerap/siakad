import pool from "@/lib/db";
import { hashPassword, validatePasswordStrength } from "@/lib/password";
import { HttpError, email, guard, idParam, ok, readJson, str } from "@/lib/http";

export const dynamic = "force-dynamic";
const ROLES = ["admin", "dosen", "mahasiswa"];

export const PUT = guard(["admin"], async (request, { params }, session) => {
  const id = idParam((await params).id_user, "ID user");
  const b = await readJson(request);
  const mail = email(b.email);
  const role = str(b.role, "Role", { max: 20 });
  if (!ROLES.includes(role)) throw new HttpError(400, "Role tidak valid.");
  if (id === session.id_user && role !== session.role) throw new HttpError(400, "Anda tidak dapat mengubah role akun sendiri.");
  const sets = ["email = $1", "role = $2"];
  const vals = [mail, role];
  if (typeof b.password === "string" && b.password !== "") {
    const weak = validatePasswordStrength(b.password);
    if (weak) throw new HttpError(400, weak);
    vals.push(await hashPassword(b.password));
    sets.push(`password_hash = $${vals.length}`);
  }
  vals.push(id);
  const { rows } = await pool.query(
    `UPDATE users SET ${sets.join(", ")} WHERE id_user = $${vals.length} RETURNING id_user, username, email, role, created_at`,
    vals
  );
  if (!rows[0]) throw new HttpError(404, "Akun tidak ditemukan.");
  return ok(rows[0], "Akun berhasil diperbarui");
}, "PUT users");

export const DELETE = guard(["admin"], async (_request, { params }, session) => {
  const id = idParam((await params).id_user, "ID user");
  if (id === session.id_user) throw new HttpError(400, "Anda tidak dapat menghapus akun sendiri.");
  const { rowCount } = await pool.query("DELETE FROM users WHERE id_user = $1", [id]);
  if (!rowCount) throw new HttpError(404, "Akun tidak ditemukan.");
  return ok(null, "Akun berhasil dihapus");
}, "DELETE users");
