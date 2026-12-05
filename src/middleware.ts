import { NextRequest, NextResponse } from "next/server";

// Internal QA pages are admin-only: open once with ?admin=<token> to set a cookie.
export function middleware(req: NextRequest) {
  const t = process.env.ADMIN_TOKEN;
  const q = req.nextUrl.searchParams.get("admin");
  if (t && q === t) {
    const res = NextResponse.next();
    res.cookies.set("offset_admin", t, { httpOnly: true, sameSite: "strict", secure: true, path: "/", maxAge: 60 * 60 * 24 * 7 });
    return res;
  }
  if (!t || req.cookies.get("offset_admin")?.value !== t) return NextResponse.redirect(new URL("/", req.url));
  return NextResponse.next();
}
export const config = { matcher: ["/dev/:path*"] };
