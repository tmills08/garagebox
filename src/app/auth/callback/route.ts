import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { routes } from "@/lib/routes";
import { createSessionClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/url";

/**
 * GET /auth/callback: where Supabase sends people back to after
 *   - Google sign-in, with `?code=…`: swapped for a session using the one-time secret (PKCE
 *     "code verifier") that signInWithGoogle saved in a cookie when the sign-in started;
 *   - an email confirmation link: `?code=…` with Supabase's default email template, or
 *     `?token_hash=…&type=email` with a customised one (see docs/Features/Auth.md).
 *
 * createSessionClient() writes the new session cookies, and Next.js sends cookies set in a Route
 * Handler with its response, so the browser arrives at `next` signed in. Because it's a normal
 * redirect, that arrival is a full page load. Anything that fails goes to /login?error=link.
 */

/** The `type=` values Supabase puts in email links. */
const EMAIL_LINK_TYPES: readonly EmailOtpType[] = [
  "email",
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
];

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const next = sameSitePath(params.get("next"));

  if (await finishSignIn(params)) {
    return redirectTo(new URL(next, request.url));
  }

  const login = new URL(routes.login(), request.url);
  login.searchParams.set("error", "link");
  if (next !== routes.home()) login.searchParams.set("next", next);
  return redirectTo(login);
}

/** Turns the code or token in the link into a session. True if that worked. */
async function finishSignIn(params: URLSearchParams): Promise<boolean> {
  // Sent instead of a code when the sign-in was cancelled or refused, or the link has expired.
  const problem = params.get("error_description") ?? params.get("error");
  if (problem) {
    console.error("Sign-in callback:", problem);
    return false;
  }

  const supabase = await createSessionClient();

  const code = params.get("code");
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) console.error("Couldn't exchange the sign-in code:", error.code, error.message);
    return !error;
  }

  const tokenHash = params.get("token_hash");
  const type = EMAIL_LINK_TYPES.find((known) => known === params.get("type"));
  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (error) console.error("Couldn't verify the email link:", error.code, error.message);
    return !error;
  }

  return false;
}

/**
 * `next` if it's a path on this site, otherwise the home page. safeNextPath blocks
 * "//evil.com"; browsers also drop tabs and newlines inside URLs, so "/\t/evil.com" would still
 * leave the site. Resolve the path the way a browser would and check where it really points.
 */
function sameSitePath(value: string | null): string {
  const base = "http://garagebox.invalid";
  try {
    const url = new URL(safeNextPath(value, routes.home()), base);
    if (url.origin === base) return url.pathname + url.search + url.hash;
  } catch {
    // Not a usable URL: go home.
  }
  return routes.home();
}

function redirectTo(url: URL): NextResponse {
  const response = NextResponse.redirect(url);
  // This response carries a login cookie: make sure no CDN keeps a copy to hand to someone else.
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
