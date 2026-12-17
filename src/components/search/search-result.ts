import { formatYearRange } from "@/components/catalogue/labels";
import type { ModelResult, SearchResult } from "@/lib/data/search";
import { pluralize } from "@/lib/format";
import { routes } from "@/lib/routes";

/**
 * Search helpers shared by the browser (the search box) and the server (the API route, the
 * /search page and searchVehicles). Nothing here touches the database, so it's safe in both.
 * (The `import type` above disappears when compiled, so no server code reaches the browser.)
 */

/** Shorter queries match too much to be useful: "a" is in most model names. */
export const MIN_QUERY_LENGTH = 2;

/** Room for "2014 Mercedes-Benz GLE-Class Coupe", short enough to keep cache keys small. */
export const MAX_QUERY_LENGTH = 80;

/** The database function never returns more than this many results. */
export const MAX_SEARCH_RESULTS = 25;

/** Tidies what someone typed: squashes runs of spaces, trims, caps the length. */
export function cleanSearchQuery(value: string): string {
  return value.replace(/\s+/g, " ").trim().slice(0, MAX_QUERY_LENGTH).trim();
}

/** The full results page for a query ("/search?q=2014%20mx5"). */
export function searchPageHref(query: string): string {
  return query ? `/search?q=${encodeURIComponent(query)}` : "/search";
}

/** Where a result leads: the make's, the model's or the model-year's page. */
export function searchResultHref(result: SearchResult): string {
  switch (result.kind) {
    case "make":
      return routes.make(result.makeSlug);
    case "model":
      return routes.model(result.makeSlug, result.modelSlug);
    case "model_year":
      return routes.vehicle(result);
  }
}

/** "Mazda", "Mazda MX-5" or "2014 Mazda MX-5". */
export function searchResultName(result: SearchResult): string {
  switch (result.kind) {
    case "make":
      return result.makeName;
    case "model":
      return `${result.makeName} ${result.modelName}`;
    case "model_year":
      return `${result.year} ${result.makeName} ${result.modelName}`;
  }
}

/** "2004–2025 · 3 owners" (owners left out while nobody has logged one). */
export function modelResultDetails(result: ModelResult): string {
  const parts = [formatYearRange(result.firstYear, result.lastYear)];
  if (result.ownerCount > 0) parts.push(pluralize(result.ownerCount, "owner"));
  return parts.filter((part): part is string => Boolean(part)).join(" · ");
}
