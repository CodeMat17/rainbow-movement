import { NextResponse, type NextRequest } from "next/server"
import { getSessionCookie } from "better-auth/cookies"

/**
 * Fast, optimistic gate for the dashboard: visitors without a session cookie are
 * sent to sign in before any dashboard code loads. This is not the security
 * boundary — every Convex query and mutation re-checks the session and the
 * user's role on the server.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const isPublicAdminPage = pathname === "/admin/login"
  if (isPublicAdminPage) return NextResponse.next()

  if (!getSessionCookie(request)) {
    const url = request.nextUrl.clone()
    url.pathname = "/admin/login"
    url.search = ""
    url.searchParams.set("next", pathname + search)
    return NextResponse.redirect(url)
  }
  return NextResponse.next()
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
}
