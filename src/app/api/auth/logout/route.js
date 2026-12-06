import { cookies } from "next/headers";
import { COOKIE_NAME, cookieOptions } from "@/lib/session";
import { ok } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST() {
  const jar = await cookies();
  jar.set(COOKIE_NAME, "", cookieOptions(0));
  return ok(null, "Logout berhasil");
}
