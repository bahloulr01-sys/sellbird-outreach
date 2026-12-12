import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NAME, verifyToken } from "@/lib/auth";

// Protects every page and API route except the login page and the auth API.
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Always allow the auth endpoints themselves
  if (pathname.startsWith("/api/auth/")) return NextResponse.next();

  const authed = await verifyToken(req.cookies.get(COOKIE_NAME)?.value);

  if (!authed) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }

  // Already logged in — skip the login page
  if (pathname === "/login") {
    const url = req.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
