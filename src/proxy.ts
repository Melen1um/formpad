import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic check only: no session cookie means no access to creator pages.
 * The real session check happens in every page and server action.
 */
export function proxy(request: NextRequest) {
  // Server actions answer for themselves: the editor keeps unsaved edits and says "signed out",
  // while a redirect here would look like a lost connection.
  if (getSessionCookie(request) || request.headers.has("next-action")) return NextResponse.next();
  const { pathname, search } = request.nextUrl;
  const url = new URL("/login", request.url);
  url.searchParams.set("next", pathname + search);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/forms/:path*", "/forms", "/preview/:path*"],
};
