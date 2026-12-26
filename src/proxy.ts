import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const SAFE_REQUEST_ID = /^[a-zA-Z0-9._:-]{1,128}$/;

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const rawReqId = request.headers.get("x-request-id");
  const requestId =
    rawReqId && SAFE_REQUEST_ID.test(rawReqId) ? rawReqId : globalThis.crypto.randomUUID();

  const forwardedHeaders = new Headers(request.headers);
  forwardedHeaders.set("x-request-id", requestId);

  // Allow public routes and static assets
  if (
    pathname.startsWith("/login") ||
    pathname.startsWith("/api/health") ||
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico"
  ) {
    const res = NextResponse.next({
      request: { headers: forwardedHeaders },
    });
    res.headers.set("x-request-id", requestId);
    return res;
  }

  // Check for session cookie (handles both dev and prod secure cookie names)
  const sessionToken =
    request.cookies.get("authjs.session-token") ||
    request.cookies.get("__Secure-authjs.session-token") ||
    request.cookies.get("next-auth.session-token") ||
    request.cookies.get("__Secure-next-auth.session-token");

  if (!sessionToken) {
    const loginUrl = new URL("/login", request.url);
    if (pathname !== "/") {
      loginUrl.searchParams.set("callbackUrl", pathname);
    }
    const res = NextResponse.redirect(loginUrl);
    res.headers.set("x-request-id", requestId);
    return res;
  }

  const res = NextResponse.next({
    request: { headers: forwardedHeaders },
  });
  res.headers.set("x-request-id", requestId);
  return res;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
