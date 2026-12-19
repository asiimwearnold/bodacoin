import { NextResponse } from "next/server";
import { getRequestUserId, isAdminAccessConfigured, isBodaAdmin } from "./lib/server/privy-auth";

export async function proxy(request) {
  const { pathname } = request.nextUrl;
  if (pathname === "/api/health") return NextResponse.next();
  if (pathname === "/login") return NextResponse.next();
  if (pathname === "/access") return NextResponse.redirect(new URL("/login", request.url));

  if (!process.env.NEXT_PUBLIC_PRIVY_APP_ID) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Account sign-in is not configured." }, { status: 503 });
    }
    return NextResponse.redirect(new URL("/login?setup=required", request.url));
  }

  const userId = await getRequestUserId(request);
  if (!userId) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Sign in to continue." }, { status: 401 });
    }
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname === "/admin" || pathname.startsWith("/admin/") || pathname.startsWith("/api/admin/")) {
    if (!isAdminAccessConfigured()) {
      return new NextResponse("Admin access is not configured.", { status: 503 });
    }
    if (!isBodaAdmin(userId)) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
      }
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt|manifest.webmanifest|icons/).*)"],
};
