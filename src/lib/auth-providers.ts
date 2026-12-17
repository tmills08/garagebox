import "server-only";
import { cacheLife } from "next/cache";
import { getSupabaseEnv } from "@/lib/supabase/env";

/**
 * Is "Continue with Google" switched on in Supabase?
 *
 * Google sign-in is configured in Supabase (supabase/config.jsonc locally, the dashboard for the
 * hosted project), not in this app. Rather than keep a second on/off switch here that could
 * disagree, we ask Supabase's public settings endpoint. When Google is off, clicking the button
 * would only show the visitor a raw error from Supabase, so the login page hides it instead.
 *
 * The answer rarely changes, so it's cached for an hour (only a few minutes if Supabase couldn't
 * be reached, so a hiccup doesn't hide the button for long). After switching Google on locally,
 * restart `npm run dev` to see the button straight away.
 */
export async function isGoogleAuthEnabled(): Promise<boolean> {
  "use cache";

  const enabled = await readGoogleSetting();
  if (enabled === null) {
    cacheLife("minutes");
    return false;
  }
  cacheLife("hours");
  return enabled;
}

/** `true`/`false` from Supabase's settings, or `null` if we couldn't find out. */
async function readGoogleSetting(): Promise<boolean | null> {
  try {
    const { url, key } = getSupabaseEnv();
    const response = await fetch(`${url}/auth/v1/settings`, {
      headers: { apikey: key },
      // Don't let a slow or unreachable Supabase hold up the login page.
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;
    // The response lists every sign-in provider: { external: { email: true, google: false, … } }
    const settings = (await response.json()) as { external?: { google?: unknown } };
    return settings.external?.google === true;
  } catch {
    return null;
  }
}
