import "server-only";
import { cache } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createSessionClient } from "@/lib/supabase/server";
import type { Viewer } from "@/lib/types";

/**
 * The ONE place that works out who is signed in (Next.js calls this a "data access layer").
 *
 * These read the login cookie, so only call them:
 *   - inside a component wrapped in <Suspense> (cookies are per-request, so that part of the
 *     page renders at request time while the rest can be prerendered), or
 *   - in Server Actions and Route Handlers.
 * React's cache() means several calls during one request share a single lookup.
 */

export type SessionUser = { id: string; email: string | null };

export type { Viewer };

export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  // Supabase checks the token's expiry against the clock; io() tells Next.js that this work
  // belongs to the request, not to a prerender.
  await io();
  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.getClaims();
  const sub = data?.claims?.sub;
  if (error || !sub) return null;
  return { id: sub, email: typeof data.claims.email === "string" ? data.claims.email : null };
});

/** The signed-in user's public profile (for the header, "my garage" links…), or null. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const user = await getSessionUser();
  if (!user) return null;
  const supabase = await createSessionClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, username, display_name, avatar_url")
    .eq("id", user.id)
    .maybeSingle();
  if (!data) return null;
  return {
    id: data.id,
    username: data.username,
    displayName: data.display_name ?? data.username,
    avatarUrl: data.avatar_url,
  };
});

/**
 * For pages and actions that need an account: returns the user, or sends them to /login and
 * back to `returnTo` afterwards.
 */
export async function requireUser(returnTo: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  return user;
}
