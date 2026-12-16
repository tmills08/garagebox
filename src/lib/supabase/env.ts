/**
 * Supabase connection settings. NEXT_PUBLIC_ variables are inlined into the browser bundle at
 * build time, which is fine: the URL and publishable key are designed to be public. Security
 * comes from row-level security in the database (see docs/Architecture/Security.md).
 */
export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  // Newer Supabase projects call it the "publishable" key; older ones the "anon" key. Either works.
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error(
      "Supabase isn't configured. Set NEXT_PUBLIC_SUPABASE_URL and " +
        "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local (see README → Environment variables).",
    );
  }
  return { url, key };
}

/** The site's public URL, used to build sign-in redirect links. */
export function getSiteUrl() {
  const url = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return url.replace(/\/+$/, "");
}
