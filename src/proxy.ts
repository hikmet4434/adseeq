import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isGuestLanding, landingCsp, permissionPolicy, supportHeader } from "./lib/public-voice-support";

const LEGACY_HOSTS = new Set(["kazananavci.seymata.com", "www.kazananavci.seymata.com"]);

export function proxy(request: NextRequest) {
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = (forwardedHost || request.headers.get("host") || "").split(":")[0].toLowerCase();

  if (!LEGACY_HOSTS.has(host) && host !== "www.adseeq.com") {
    const requestHeaders = new Headers(request.headers);
    requestHeaders.delete(supportHeader);
    const show = isGuestLanding({
      host: request.headers.get("host"),
      pathname: request.nextUrl.pathname,
      method: request.method,
      signedIn: request.cookies.has(process.env.AUTH_COOKIE_NAME || "wh_session"),
      headers: request.headers
    });
    if (show) requestHeaders.set(supportHeader, "1");
    const response = NextResponse.next({ request: {headers:requestHeaders} });
    if (show) {
      response.headers.set("Content-Security-Policy", landingCsp);
      response.headers.set("Permissions-Policy", permissionPolicy);
      response.headers.set("Cache-Control", "private, no-store");
    }
    return response;
  }

  const destination = new URL("https://adseeq.com");
  destination.pathname = request.nextUrl.pathname;
  destination.search = request.nextUrl.search;
  return NextResponse.redirect(destination, 301);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"]
};
