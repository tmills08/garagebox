import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@/lib/supabase/database.types";
import { getSupabaseEnv } from "@/lib/supabase/env";

/**
 * Runs before every page request (Next.js 16 renamed "middleware" to "proxy").
 *
 * 1. Keeps the Supabase login session fresh. Login tokens expire after an hour; when that
 *    happens, getClaims() swaps in a new one and we pass the updated cookies on to both the
 *    page being rendered and the browser.
 * 2. Sends signed-out visitors to /login before they reach pages that need an account.
 *    (This is a convenience, not the real security: every action and RLS policy checks again.)
 * 3. Rescues sign-ins that come back to the wrong address (see below).
 */
const SIGNED_IN_ONLY = ["/log", "/settings"];
const SIGNED_OUT_ONLY = ["/login", "/signup"];

function matches(pathname: string, prefixes: string[]) {
  return prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export async function proxy(request: NextRequest) {
  const { pathname, search, searchParams } = request.nextUrl;

  // If Supabase doesn't recognise the address it was asked to send someone back to (it isn't in
  // the project's Redirect URLs), it sends them to the Site URL, our home page, with the sign-in
  // code (or error) attached. Hand that on to /auth/callback so the sign-in still finishes.
  if (pathname === "/" && (searchParams.has("code") || searchParams.has("error_description"))) {
    const callback = request.nextUrl.clone();
    callback.pathname = "/auth/callback";
    return NextResponse.redirect(callback);
  }

  let response = NextResponse.next({ request });
  const { url, key } = getSupabaseEnv();

  const supabase = createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        // For the page about to render…
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        // …and for the browser. The headers stop CDNs from caching a response that carries a
        // login cookie (which could otherwise leak one user's session to another).
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        for (const [header, value] of Object.entries(headers)) response.headers.set(header, value);
      },
    },
  });

  // Don't put code between createServerClient and getClaims: this call is what refreshes.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);

  if (!signedIn && matches(pathname, SIGNED_IN_ONLY)) {
    return redirectKeepingCookies(request, response, "/login", { next: pathname + search });
  }
  if (signedIn && matches(pathname, SIGNED_OUT_ONLY)) {
    return redirectKeepingCookies(request, response, "/");
  }

  return response;
}

/** A redirect that still carries any refreshed session cookies. */
function redirectKeepingCookies(
  request: NextRequest,
  response: NextResponse,
  pathname: string,
  params: Record<string, string> = {},
) {
  const target = request.nextUrl.clone();
  target.pathname = pathname;
  target.search = new URLSearchParams(params).toString();
  const redirect = NextResponse.redirect(target);
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}

export const config = {
  // Skip static files, images and the JSON search API (none of them need the session).
  matcher: [
    "/((?!_next/static|_next/image|api/|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)",
  ],
};
