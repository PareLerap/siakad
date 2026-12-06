import { NextResponse } from "next/server";
import { COOKIE_NAME, verifySession } from "@/lib/session";

// Lapisan pertama: halaman (bukan API) hanya dapat dibuka bila token sesi valid.
// Otorisasi per peran yang sebenarnya tetap ditegakkan di setiap Route Handler (src/lib/http.js -> guard).
export function proxy(request) {
  const { pathname, search } = request.nextUrl;
  const valid = verifySession(request.cookies.get(COOKIE_NAME)?.value);
  if (pathname === "/login") {
    return valid ? NextResponse.redirect(new URL("/dashboard", request.url)) : NextResponse.next();
  }
  if (!valid) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
