"use server";

import { isAuthWeakPasswordError, type AuthError } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { routes } from "@/lib/routes";
import { getSiteUrl } from "@/lib/supabase/env";
import { createPublicClient } from "@/lib/supabase/public";
import { createSessionClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/url";
import { usernameSchema } from "@/lib/validation/username";

/**
 * Signs the current user out by clearing the session cookies.
 *
 * It doesn't redirect: the caller does a full page load afterwards (window.location), which the
 * Next.js docs recommend for logout, so no page kept in the browser still shows the old account.
 */
export async function signOut(): Promise<void> {
  const supabase = await createSessionClient();
  await supabase.auth.signOut();
}

/*
 * Log in, sign up and Google sign-in.
 *
 * Server Actions are public endpoints (anyone can POST to them), so every input is checked here
 * even though the forms check some of it too. When sign-in works, the actions set the session
 * cookie and return `{ status: "signed-in", redirectTo }`; the form then does a full page load
 * (see components/auth/signed-in.tsx) so no page kept in memory still shows a signed-out view.
 */

export type LogInState =
  | { status: "idle" }
  | {
      status: "error";
      /** About the whole form ("Wrong email or password."). */
      message?: string;
      fieldErrors?: { email?: string[]; password?: string[] };
      /** What they typed (never the password), so the form can fill it back in. */
      values: { email: string };
    }
  | { status: "signed-in"; redirectTo: string };

type SignUpValues = { displayName: string; username: string; email: string };

export type SignUpState =
  | { status: "idle" }
  | {
      status: "error";
      message?: string;
      /** The email already has an account: the form offers a link to log in instead. */
      accountExists?: boolean;
      fieldErrors?: {
        displayName?: string[];
        username?: string[];
        email?: string[];
        password?: string[];
      };
      values: SignUpValues;
    }
  | { status: "signed-in"; redirectTo: string }
  /** Email confirmation is on: nobody is signed in until they click the link we emailed. */
  | { status: "check-email"; email: string };

const logInSchema = z.object({
  email: z.email("Enter the email address you signed up with."),
  password: z.string().min(1, "Enter your password."),
});

const signUpSchema = z.object({
  // Optional: the profile falls back to the username when it's blank.
  displayName: z.string().max(50, "Keep your display name to 50 characters or fewer."),
  username: usernameSchema,
  email: z.email("That doesn't look like an email address."),
  // Supabase hashes passwords with bcrypt, which only reads the first 72 bytes.
  password: z
    .string()
    .min(8, "Use at least 8 characters.")
    .max(72, "Keep it to 72 characters or fewer."),
});

/** Email + password log in, used with useActionState in components/auth/login-form.tsx. */
export async function logIn(_previous: LogInState, formData: FormData): Promise<LogInState> {
  const values = { email: textField(formData, "email").trim() };
  const parsed = logInSchema.safeParse({ ...values, password: textField(formData, "password") });
  if (!parsed.success) {
    return { status: "error", fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }

  const supabase = await createSessionClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    return { status: "error", message: logInErrorMessage(error), values };
  }
  return { status: "signed-in", redirectTo: destinationFrom(formData, routes.home()) };
}

/**
 * Create an account. The username and display name travel as "user metadata"; the
 * handle_new_user database trigger reads them and creates the profile row.
 */
export async function signUp(_previous: SignUpState, formData: FormData): Promise<SignUpState> {
  const values: SignUpValues = {
    displayName: textField(formData, "displayName").trim(),
    username: textField(formData, "username").trim(),
    email: textField(formData, "email").trim(),
  };
  const parsed = signUpSchema.safeParse({ ...values, password: textField(formData, "password") });
  if (!parsed.success) {
    return { status: "error", fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }
  const { displayName, username, email, password } = parsed.data;

  // Checked here so we can say so nicely. (The database keeps usernames unique anyway: if
  // someone grabs this one in the moment before the account is created, the trigger adds a
  // number to it rather than failing the sign-up.)
  const { data: taken } = await createPublicClient()
    .from("profiles")
    .select("id")
    .eq("username", username)
    .maybeSingle();
  if (taken) {
    return {
      status: "error",
      fieldErrors: { username: ["That username is taken. Try another."] },
      values,
    };
  }

  // New accounts go to "log your first car", unless they were on their way somewhere.
  const destination = destinationFrom(formData, routes.logNew());
  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: displayName ? { username, display_name: displayName } : { username },
      // Where the link in the confirmation email leads (only used when confirmation is on).
      emailRedirectTo: callbackUrl(await siteOrigin(), destination),
    },
  });

  if (error) return signUpError(error, values);
  // Email confirmation off (local development): Supabase signs them in straight away.
  if (data.session) return { status: "signed-in", redirectTo: destination };
  // Confirmation on. Supabase gives this same answer for an email that already has an account
  // (so the form can't be used to find out who has one); that person gets no new account.
  return { status: "check-email", email };
}

/**
 * "Continue with Google". Supabase builds the Google sign-in URL and saves a one-time secret
 * (the PKCE "code verifier") in a cookie; we send the browser off to that URL. Google returns to
 * Supabase, Supabase returns to /auth/callback, and that route swaps the code for a session.
 */
export async function signInWithGoogle(formData: FormData): Promise<void> {
  const destination = destinationFrom(formData, routes.home());
  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: callbackUrl(await siteOrigin(), destination) },
  });

  const url = data.url;
  if (error || !url) {
    console.error("Google sign-in didn't start:", error?.message);
    redirect(loginPageWithError("google", destination));
  }
  redirect(url);
}

// Helpers. Not exported: every export of a "use server" file becomes a public endpoint.

/** A text field from the submitted form, or "" if it's missing. */
function textField(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

/**
 * Where to go once signed in: the form's hidden `next` field if it's a path on this site,
 * otherwise `fallback`.
 */
function destinationFrom(formData: FormData, fallback: string): string {
  const path = safeNextPath(textField(formData, "next"), fallback);
  // safeNextPath blocks "//evil.com", but browsers also drop tabs and newlines inside a URL and
  // read "\" as "/", so "/\t/evil.com" would still leave the site. Resolve the path the way a
  // browser would, and keep it only if it stays on this site.
  const base = "http://garagebox.invalid";
  try {
    const url = new URL(path, base);
    if (url.origin === base) return url.pathname + url.search + url.hash;
  } catch {
    // Not a usable URL: use the fallback.
  }
  return fallback;
}

/**
 * This site's address, for the links Supabase sends people back to. Browsers send an Origin
 * header with every form post (Next.js rejects Server Action posts from other sites); if it's
 * missing, use NEXT_PUBLIC_SITE_URL. Supabase only redirects to addresses on its allow list.
 */
async function siteOrigin(): Promise<string> {
  const origin = (await headers()).get("origin");
  return origin && /^https?:\/\//.test(origin) ? origin : getSiteUrl();
}

/** The /auth/callback address that finishes Google and email-link sign-ins. */
function callbackUrl(origin: string, next: string): string {
  return `${origin}/auth/callback?next=${encodeURIComponent(next)}`;
}

/** /login with an `?error=` the page knows how to explain, keeping `next`. */
function loginPageWithError(error: "google", next: string): string {
  const params = new URLSearchParams({ error });
  if (next !== routes.home()) params.set("next", next);
  return `${routes.login()}?${params.toString()}`;
}

function logInErrorMessage(error: AuthError): string {
  switch (error.code) {
    case "invalid_credentials":
      // Supabase doesn't say which one was wrong, so nobody can test which emails have accounts.
      return "Wrong email or password.";
    case "email_not_confirmed":
      return "Confirm your email first: open the link we sent you, then log in here.";
    case "over_request_rate_limit":
      return "Too many attempts. Wait a few minutes, then try again.";
    default:
      console.error("Log in failed:", error.code ?? error.name, error.message);
      return "We couldn't log you in just now. Please try again.";
  }
}

function signUpError(error: AuthError, values: SignUpValues): SignUpState {
  switch (error.code) {
    case "user_already_exists":
    case "email_exists":
      return { status: "error", accountExists: true, values };
    case "weak_password":
      return { status: "error", fieldErrors: { password: [weakPasswordMessage(error)] }, values };
    case "email_address_invalid":
      return {
        status: "error",
        fieldErrors: { email: ["That email address can't be used. Try another one."] },
        values,
      };
    case "over_email_send_rate_limit":
      return {
        status: "error",
        message: "We've sent a lot of emails in the last hour. Try again a little later.",
        values,
      };
    case "over_request_rate_limit":
      return {
        status: "error",
        message: "Too many attempts. Wait a few minutes, then try again.",
        values,
      };
    case "signup_disabled":
      return { status: "error", message: "New sign-ups are switched off right now.", values };
    default:
      console.error("Sign-up failed:", error.code ?? error.name, error.message);
      return {
        status: "error",
        message: "We couldn't create your account just now. Please try again.",
        values,
      };
  }
}

function weakPasswordMessage(error: AuthError): string {
  const reasons: string[] = isAuthWeakPasswordError(error) ? error.reasons : [];
  if (reasons.includes("pwned")) {
    return "That password has turned up in a data breach. Pick a different one.";
  }
  if (reasons.includes("characters")) {
    return "Mix in more kinds of characters: upper and lower case letters, numbers and symbols.";
  }
  return "That password is too easy to guess. Try a longer one.";
}
