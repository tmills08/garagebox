import { existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../../src/lib/supabase/database.types";

/** Loads .env.local (the same file Next.js uses) so scripts see the same settings as the app. */
export function loadEnv() {
  for (const file of [".env.local", ".env"]) {
    if (existsSync(file)) process.loadEnvFile(file);
  }
}

function required(name: string, ...fallbacks: string[]): string {
  for (const key of [name, ...fallbacks]) {
    const value = process.env[key];
    if (value) return value;
  }
  const names = [name, ...fallbacks].join(" or ");
  console.error(`\n✖ Missing ${names}. Add it to .env.local (see .env.example and the README).\n`);
  process.exit(1);
}

/**
 * A Supabase client that uses the SECRET key. It bypasses row-level security, so it must only
 * ever run in scripts on your machine, never in code that's sent to the browser.
 */
export function createAdminClient() {
  loadEnv();
  const url = required("NEXT_PUBLIC_SUPABASE_URL");
  const secretKey = required("SUPABASE_SECRET_KEY", "SUPABASE_SERVICE_ROLE_KEY");
  return createClient<Database>(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** True when the URL points at the local Supabase stack rather than a hosted project. */
export function isLocalSupabase(): boolean {
  // Compare the whole host name: a pattern match would also accept "localhost.example.com".
  try {
    const { hostname } = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "");
    return ["localhost", "127.0.0.1", "[::1]"].includes(hostname);
  } catch {
    return false;
  }
}

/** Parses `--name value` and `--flag` style command-line arguments. */
export function parseArgs(argv = process.argv.slice(2)) {
  const args: Record<string, string | true> = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith("--")) continue;
    const [key, inlineValue] = arg.slice(2).split("=", 2);
    if (inlineValue !== undefined) {
      args[key] = inlineValue;
    } else if (argv[i + 1] && !argv[i + 1].startsWith("--")) {
      args[key] = argv[++i];
    } else {
      args[key] = true;
    }
  }
  return args;
}

/** "Town & Country" -> "town-and-country", "MX-5" -> "mx-5". */
export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/\+/g, " plus ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Splits an array into chunks, e.g. to insert 1,000 rows per request. */
export function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
