import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "./database.types";
import { getSupabaseEnv } from "./env";

/**
 * A Supabase client that acts AS THE SIGNED-IN USER, using the session stored in cookies.
 * Use it in Server Actions, Route Handlers, and Server Components that show per-user data.
 * Row-level security then applies to that user (e.g. they can only edit their own logs).
 *
 * Never use it inside `'use cache'`: reading cookies there is an error, and the result would
 * be shared between users. For public data use `createPublicClient()` instead.
 */
export async function createSessionClient() {
  const cookieStore = await cookies();
  const { url, key } = getSupabaseEnv();

  return createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components can't set cookies. That's fine: src/proxy.ts refreshes the session
          // on every request, and Server Actions / Route Handlers (where this works) save it.
        }
      },
    },
  });
}
