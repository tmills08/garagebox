import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import {
  cleanSearchQuery,
  MAX_SEARCH_RESULTS,
  MIN_QUERY_LENGTH,
} from "@/components/search/search-result";
import { cacheTags } from "@/lib/cache-tags";
import { toVehicleType } from "@/lib/data/catalogue";
import type { Database } from "@/lib/supabase/database.types";
import { createPublicClient } from "@/lib/supabase/public";
import type { VehicleType } from "@/lib/types";

/**
 * Search for the search box and the /search page. The matching happens in Postgres, in the
 * `search_vehicles` function (see docs/Decisions/Search in Postgres.md); this file calls it and
 * turns its rows into typed results.
 */

/** A make ("Mazda"). Only suggested when the query has no year in it. */
export type MakeResult = {
  kind: "make";
  /** Unique across all results, handy as a React key. */
  id: string;
  makeName: string;
  makeSlug: string;
};

/** A model ("Mazda MX-5"), with the years it was sold and its owners across all of them. */
export type ModelResult = {
  kind: "model";
  id: string;
  makeName: string;
  makeSlug: string;
  modelId: number;
  modelName: string;
  modelSlug: string;
  vehicleType: VehicleType;
  firstYear: number | null;
  lastYear: number | null;
  ownerCount: number;
};

/** A model-year ("2014 Mazda MX-5"). Only returned when the query includes a year. */
export type ModelYearResult = {
  kind: "model_year";
  id: string;
  makeName: string;
  makeSlug: string;
  modelId: number;
  modelName: string;
  modelSlug: string;
  vehicleType: VehicleType;
  modelYearId: number;
  year: number;
  ownerCount: number;
  ratingAvg: number | null;
};

export type SearchResult = MakeResult | ModelResult | ModelYearResult;

/** The JSON that GET /api/search returns. */
export type SearchResponse = { results: SearchResult[]; error?: string };

type FunctionRow = Database["public"]["Functions"]["search_vehicles"]["Returns"][number];

/**
 * The generated types say every column is always filled in, but the function leaves the ones
 * that don't apply empty (a make has no model or year; a model has no single year), so treat
 * every column as possibly null.
 */
type SearchRow = { [Column in keyof FunctionRow]: FunctionRow[Column] | null };

function toSearchResult(row: SearchRow): SearchResult | null {
  if (!row.make_name || !row.make_slug) return null;
  const make = { makeName: row.make_name, makeSlug: row.make_slug };

  if (row.kind === "make") {
    return { kind: "make", id: `make:${row.make_slug}`, ...make };
  }

  if (row.model_id === null || !row.model_name || !row.model_slug) return null;
  const model = {
    ...make,
    modelId: row.model_id,
    modelName: row.model_name,
    modelSlug: row.model_slug,
    vehicleType: toVehicleType(row.vehicle_type),
  };
  const ownerCount = row.owner_count ?? 0;

  if (row.kind === "model_year") {
    if (row.model_year_id === null || row.year === null) return null;
    return {
      kind: "model_year",
      id: `model-year:${row.model_year_id}`,
      ...model,
      modelYearId: row.model_year_id,
      year: row.year,
      ownerCount,
      ratingAvg: row.rating_avg === null ? null : Number(row.rating_avg),
    };
  }

  return {
    kind: "model",
    id: `model:${row.model_id}`,
    ...model,
    firstYear: row.first_year,
    lastYear: row.last_year,
    ownerCount,
  };
}

/**
 * Makes, models or model-years matching what someone typed ("mx5", "2014 miata", "f-150"),
 * at most `limit` of them. Results include owner counts and ratings, so they're tagged `logs`
 * as well as `catalogue`. Queries under two characters return nothing without asking the
 * database.
 */
export async function searchVehicles(query: string, limit: number): Promise<SearchResult[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.catalogue, cacheTags.logs);

  const q = cleanSearchQuery(query);
  if (q.length < MIN_QUERY_LENGTH) return [];
  const maxResults = Math.min(Math.max(Math.trunc(limit) || 1, 1), MAX_SEARCH_RESULTS);

  const { data, error } = await createPublicClient().rpc("search_vehicles", {
    query: q,
    max_results: maxResults,
  });
  if (error) throw new Error(`Search failed: ${error.message}`);

  const rows: SearchRow[] = data ?? [];
  const results = rows.flatMap((row) => {
    const result = toSearchResult(row);
    return result ? [result] : [];
  });
  // The function adds up to two makes on top of max_results (they come first), so trim the
  // list here: the search box and /search promise "at most this many".
  return results.slice(0, maxResults);
}
