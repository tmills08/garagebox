import { NextResponse, type NextRequest } from "next/server";
import { routes } from "@/lib/routes";
import { createSessionClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/url";

/**
 * GET /auth/callback: where Supabase sends people back to, with `?code=…`, after
 *   - Google sign-in, or
 *   - clicking the link in a sign-up confirmation email (Supabase's default email template).
 *
 * The code is swapped for a session using a one-time secret (the PKCE "code verifier") that was
 * saved in a cookie in this browser when the sign-in or sign-up started. That ties the code to
 * this browser, so nobody can send you a link that signs you in to *their* account.
 * The flip side: a confirmation link opened in a different browser can't sign you in there. By
 * then Supabase has already confirmed the email address, so /login?error=link says to log in.
 *
 * createSessionClient() writes the new session cookies, and Next.js sends cookies set in a Route
 * Handler with its response, so the browser arrives at `next` signed in. Because it's a normal
 * redirect, that arrival is a full page load. Anything that fails goes to /login?error=link.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const next = safeNextPath(params.get("next"), routes.home());

  if (await finishSignIn(params)) {
    return redirectTo(new URL(next, request.url));
  }

  const login = new URL(routes.login(), request.url);
  login.searchParams.set("error", "link");
  if (next !== routes.home()) login.searchParams.set("next", next);
  return redirectTo(login);
}

/** Swaps the code in the link for a session. True if that worked. */
async function finishSignIn(params: URLSearchParams): Promise<boolean> {
  // Sent instead of a code when the sign-in was cancelled or refused, or the link has expired.
  const problem = params.get("error_description") ?? params.get("error");
  if (problem) {
    console.error("Sign-in callback:", problem);
    return false;
  }

  const code = params.get("code");
  if (!code) return false;

  const supabase = await createSessionClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) console.error("Couldn't exchange the sign-in code:", error.code, error.message);
  return !error;
}

function redirectTo(url: URL): NextResponse {
  const response = NextResponse.redirect(url);
  // This response carries a login cookie: make sure no CDN keeps a copy to hand to someone else.
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
