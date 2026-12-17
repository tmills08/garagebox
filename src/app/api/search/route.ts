import { unstable_rethrow } from "next/navigation";
import type { NextRequest } from "next/server";
import { cleanSearchQuery, MIN_QUERY_LENGTH } from "@/components/search/search-result";
import { searchVehicles, type SearchResponse } from "@/lib/data/search";

/** How many suggestions the search box shows. */
const SUGGESTION_COUNT = 8;

/**
 * GET /api/search?q=mx5 → { results: [...] }, the suggestions under the search box.
 *
 * Reading the query string makes this run on every request. The database work is cached inside
 * searchVehicles(), because `'use cache'` isn't allowed directly in a route handler's body.
 */
export async function GET(request: NextRequest): Promise<Response> {
  // Tidy the query before it becomes part of a cache key, so "mx5" and " mx5  " share an entry.
  const query = cleanSearchQuery(request.nextUrl.searchParams.get("q") ?? "");
  if (query.length < MIN_QUERY_LENGTH) {
    return Response.json({ results: [] } satisfies SearchResponse);
  }

  try {
    const results = await searchVehicles(query, SUGGESTION_COUNT);
    return Response.json({ results } satisfies SearchResponse);
  } catch (error) {
    // Let Next.js's own control-flow errors through; only real failures become a 500.
    unstable_rethrow(error);
    console.error(error);
    return Response.json(
      { results: [], error: "Search isn't working right now." } satisfies SearchResponse,
      { status: 500 },
    );
  }
}
