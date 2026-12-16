import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Tiny client for the NHTSA vPIC API (https://vpic.nhtsa.dot.gov/api/): free, public domain,
 * no API key. Every response is cached in scripts/.cache/vpic so re-running the seed is fast and
 * doesn't hammer the API. Pass `refresh: true` to ignore the cache.
 */
const BASE_URL = "https://vpic.nhtsa.dot.gov/api/vehicles";
const CACHE_DIR = path.join("scripts", ".cache", "vpic");

export type VpicMake = { Make_ID: number; Make_Name: string };
export type VpicModel = {
  Make_ID: number;
  Make_Name: string;
  Model_ID: number;
  Model_Name: string;
  VehicleTypeId?: number;
  VehicleTypeName?: string;
};

type VpicResponse<T> = { Count: number; Message: string; Results: T[] };

class NonRetryableError extends Error {}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function vpicGet<T>(
  endpoint: string,
  options: { refresh?: boolean } = {},
): Promise<T[]> {
  const cacheFile = path.join(
    CACHE_DIR,
    `${endpoint.replace(/[^a-z0-9]+/gi, "_")}.json`,
  );
  if (!options.refresh) {
    try {
      return JSON.parse(await readFile(cacheFile, "utf8")) as T[];
    } catch {
      // not cached yet
    }
  }

  const url = `${BASE_URL}/${endpoint}?format=json`;
  let lastError: unknown;
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      const response = await fetch(url, {
        headers: {
          Accept: "application/json",
          "User-Agent": "garagebox-seed/1.0",
        },
        signal: AbortSignal.timeout(45_000),
      });
      if (response.status === 429 || response.status >= 500) {
        throw new Error(`HTTP ${response.status}`);
      }
      if (!response.ok) {
        throw new NonRetryableError(`HTTP ${response.status}`);
      }
      const body = (await response.json()) as VpicResponse<T>;
      await mkdir(CACHE_DIR, { recursive: true });
      await writeFile(cacheFile, JSON.stringify(body.Results));
      return body.Results;
    } catch (error) {
      lastError = error;
      if (error instanceof NonRetryableError) break;
      await sleep(750 * 2 ** (attempt - 1)); // 0.75s, 1.5s, 3s, 6s…
    }
  }
  const reason =
    lastError instanceof Error ? lastError.message : String(lastError);
  throw new Error(`${url} failed: ${reason}`);
}

/** Runs `fn` over `items` with at most `limit` calls in flight at once. */
export async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next++;
      results[index] = await fn(items[index], index);
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, worker),
  );
  return results;
}
