import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/session-token";

/** Committee codes that were renamed: old links and bookmarks keep working. */
const RENAMED: Record<string, string> = { "JA A": "JC A", "JA B": "JC B" };
const RENAMABLE = /^\/(delegate|chair|api\/scores)\/([^/]+)(.*)$/;

export async function middleware(req: NextRequest) {
  const m = RENAMABLE.exec(req.nextUrl.pathname);
  if (m) {
    let code = m[2];
    try {
      code = decodeURIComponent(code);
    } catch {
      /* leave malformed codes alone */
    }
    const renamed = RENAMED[code.toUpperCase().replace(/[\s-]+/g, " ")];
    if (renamed) {
      const url = req.nextUrl.clone();
      url.pathname = `/${m[1]}/${encodeURIComponent(renamed)}${m[3]}`;
      return NextResponse.redirect(url, 308);
    }
  }
  if (req.nextUrl.pathname.startsWith("/delegate")) return NextResponse.next();
  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  const isSecretariatArea = req.nextUrl.pathname.startsWith("/secretariat");
  if (!session) {
    const url = req.nextUrl.clone();
    url.pathname = isSecretariatArea ? "/login/secretariat" : "/login/chair";
    url.search = `?next=${encodeURIComponent(req.nextUrl.pathname)}`;
    return NextResponse.redirect(url);
  }
  if (isSecretariatArea && session.role !== "SECRETARIAT") {
    const url = req.nextUrl.clone();
    url.pathname = "/login/secretariat";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/delegate/:path*", "/chair/:path*", "/secretariat/:path*", "/api/scores/:path*"],
};
