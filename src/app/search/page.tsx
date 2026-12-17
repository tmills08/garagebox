import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/catalogue/page-header";
import { Container } from "@/components/layout/container";
import { SearchBox } from "@/components/search/search-box";
import {
  cleanSearchQuery,
  MAX_SEARCH_RESULTS,
  MIN_QUERY_LENGTH,
} from "@/components/search/search-result";
import { SearchResults, SearchResultsSkeleton } from "@/components/search/search-results";
import { searchVehicles } from "@/lib/data/search";
import { firstParam } from "@/lib/url";

export const metadata: Metadata = {
  title: "Search",
  description: "Find any make, model or model year in Garagebox, and what owners make of it.",
};

/**
 * The full search results page: /search?q=2014+miata.
 *
 * The query string is request-time data, so the page doesn't await `searchParams` at the top:
 * the heading is part of the prerendered shell, and <Search> reads the query inside <Suspense>.
 * The results come from searchVehicles(), which is cached (tagged `catalogue` and `logs`), so a
 * popular query rarely reaches the database.
 */
export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <Container className="py-10 sm:py-14">
      <PageHeader eyebrow="Search" title="Find a car" />
      <Suspense fallback={<SearchResultsSkeleton />}>
        <Search searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function Search({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // ?q=a&q=b arrives as an array: use the first.
  const query = cleanSearchQuery(firstParam((await searchParams).q) ?? "");
  const results =
    query.length >= MIN_QUERY_LENGTH ? await searchVehicles(query, MAX_SEARCH_RESULTS) : [];

  return (
    <>
      {/* Keyed by the query so the box starts afresh when a new search loads (it keeps what
          you typed in its own state otherwise). */}
      <SearchBox key={query} size="lg" defaultValue={query} className="mt-6 max-w-2xl" />
      <SearchResults query={query} results={results} />
    </>
  );
}
