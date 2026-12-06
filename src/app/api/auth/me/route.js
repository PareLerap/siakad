import { getSession } from "@/lib/auth";
import { fail, handleError, ok } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return fail("Belum login", 401);
    return ok(session, "OK");
  } catch (e) {
    return handleError(e, "me");
  }
}
