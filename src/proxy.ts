import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, decrypt } from "@/lib/session";

const PUBLIC_ROUTES = new Set(["/login", "/signup"]);

/**
 * Optimistic auth redirects only — this reads the signed cookie and never hits
 * the database, because Proxy runs on every request including prefetches.
 * Real authorization lives in src/lib/dal.ts, next to the data.
 */
export default async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const isPublicRoute = PUBLIC_ROUTES.has(path);

  const session = await decrypt(req.cookies.get(SESSION_COOKIE)?.value);

  if (!session && !isPublicRoute) {
    return NextResponse.redirect(new URL("/login", req.nextUrl));
  }

  if (session && isPublicRoute) {
    return NextResponse.redirect(new URL("/", req.nextUrl));
  }

  return NextResponse.next();
}

export const config = {
  // API routes are excluded: they enforce auth themselves and return 401
  // rather than redirecting a fetch() to an HTML login page.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
