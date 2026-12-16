"use server";

import { createSessionClient } from "@/lib/supabase/server";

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
