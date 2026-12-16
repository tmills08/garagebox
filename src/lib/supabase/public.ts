import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { getSupabaseEnv } from "./env";

/**
 * A Supabase client for PUBLIC data (cars, reviews, profiles): it never reads cookies, so it
 * queries as an anonymous visitor and its results are the same for everyone.
 *
 * That's what makes it safe inside `'use cache'` functions, which Next.js stores and reuses
 * across visitors. Create it inside the cached function (don't pass a client in as an argument).
 */
export function createPublicClient() {
  const { url, key } = getSupabaseEnv();
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
