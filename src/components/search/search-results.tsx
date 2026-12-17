import Link from "next/link";
import type { ReactNode } from "react";
import { CarPoster } from "@/components/car-poster";
import { EmptyState } from "@/components/empty-state";
import { MakeMonogram } from "@/components/search/make-monogram";
import {
  MAX_SEARCH_RESULTS,
  MIN_QUERY_LENGTH,
  modelResultDetails,
  searchPageHref,
  searchResultHref,
} from "@/components/search/search-result";
import { SectionHeading } from "@/components/section-heading";
import { StarRating } from "@/components/star-rating";
import { buttonClasses } from "@/components/ui/button";
import type { MakeResult, ModelResult, ModelYearResult, SearchResult } from "@/lib/data/search";
import { formatRating, pluralize } from "@/lib/format";
import { routes } from "@/lib/routes";

/** Queries worth trying, shown when someone opens /search without one. */
const EXAMPLES = ["miata", "2012 civic", "f150", "outback", "range rover"];

/** The body of /search: results grouped into makes, models and model-years. */
export function SearchResults({ query, results }: { query: string; results: SearchResult[] }) {
  if (!query) return <SearchPrompt />;

  if (query.length < MIN_QUERY_LENGTH) {
    return (
      <EmptyState title="Keep typing" className="mt-10">
        Searches need at least two characters, or the whole catalogue would match.
      </EmptyState>
    );
  }

  if (results.length === 0) return <NoMatches query={query} />;

  const makes = results.filter((result): result is MakeResult => result.kind === "make");
  const models = results.filter((result): result is ModelResult => result.kind === "model");
  const modelYears = results.filter(
    (result): result is ModelYearResult => result.kind === "model_year",
  );

  return (
    <div className="mt-8 space-y-12">
      <p className="text-sm text-ink-400">
        {pluralize(results.length, "result")} for{" "}
        <span className="font-medium text-ink-100">“{query}”</span>
        {/* The list stops at the cap, so there may be more matches than these. */}
        {results.length >= MAX_SEARCH_RESULTS &&
          ". That's as many as we show: add a model name or a year to narrow it down."}
      </p>

      {makes.length > 0 && (
        <ResultGroup id="results-makes" title="Makes">
          <ul className="flex flex-wrap gap-3">
            {makes.map((make) => (
              <li key={make.id}>
                <Link
                  href={searchResultHref(make)}
                  className="group flex items-center gap-3 rounded-xl bg-ink-900 py-2 pr-5 pl-2 ring-1 ring-ink-800 transition ring-inset hover:ring-accent/60"
                >
                  <MakeMonogram name={make.makeName} className="w-14 text-2xl" />
                  <span>
                    <span className="block font-display text-xl leading-tight text-ink-50 group-hover:text-accent-strong">
                      {make.makeName}
                    </span>
                    <span className="block text-xs text-ink-400">Every model</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </ResultGroup>
      )}

      {models.length > 0 && (
        <ResultGroup id="results-models" title="Models">
          <ResultList>
            {models.map((model) => (
              <ResultRow
                key={model.id}
                result={model}
                details={
                  <span className="text-sm text-ink-400">
                    {modelResultDetails(model) || "No years listed"}
                  </span>
                }
              />
            ))}
          </ResultList>
        </ResultGroup>
      )}

      {modelYears.length > 0 && (
        <ResultGroup id="results-model-years" title="Model years">
          <ResultList>
            {modelYears.map((vehicle) => (
              <ResultRow
                key={vehicle.id}
                result={vehicle}
                details={<ModelYearDetails vehicle={vehicle} />}
              />
            ))}
          </ResultList>
        </ResultGroup>
      )}
    </div>
  );
}

function ResultGroup({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <SectionHeading id={id} title={title} />
      {children}
    </section>
  );
}

function ResultList({ children }: { children: ReactNode }) {
  return <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2">{children}</ul>;
}

/** A model or model-year: small poster, make, name (with the year for a model-year), details. */
function ResultRow({
  result,
  details,
}: {
  result: ModelResult | ModelYearResult;
  details: ReactNode;
}) {
  const year = result.kind === "model_year" ? result.year : undefined;
  return (
    <li>
      <Link
        href={searchResultHref(result)}
        className="group flex items-center gap-4 rounded-xl p-2 transition-colors hover:bg-ink-900"
      >
        <CarPoster
          variant="thumb"
          makeName={result.makeName}
          modelName={result.modelName}
          year={year}
          vehicleType={result.vehicleType}
          className="w-24 shrink-0 transition group-hover:ring-2 group-hover:ring-accent/70 sm:w-28"
        />
        <span className="min-w-0">
          <span className="block text-[11px] font-semibold tracking-[0.16em] text-ink-400 uppercase">
            {result.makeName}
          </span>
          <span className="block font-display text-xl leading-snug wrap-break-word text-ink-50 group-hover:text-accent-strong">
            {result.modelName}
            {year !== undefined && <span className="text-ink-400"> {year}</span>}
          </span>
          <span className="mt-1 block">{details}</span>
        </span>
      </Link>
    </li>
  );
}

function ModelYearDetails({ vehicle }: { vehicle: ModelYearResult }) {
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
      {vehicle.ratingAvg === null ? (
        <span className="text-ink-400">No ratings yet</span>
      ) : (
        <>
          <StarRating rating={vehicle.ratingAvg} size="sm" />
          <span aria-hidden="true" className="font-medium text-ink-100 tabular-nums">
            {formatRating(vehicle.ratingAvg)}
          </span>
        </>
      )}
      <span aria-hidden="true" className="text-ink-600">
        ·
      </span>
      <span className="text-ink-400">{pluralize(vehicle.ownerCount, "owner")}</span>
    </span>
  );
}

/** /search with no query yet: a nudge and a few examples. */
function SearchPrompt() {
  return (
    <div className="mt-10 max-w-2xl">
      <p className="text-lg text-ink-300">Search by make, model, nickname or year. A few to try:</p>
      <ul className="mt-5 flex flex-wrap gap-2">
        {EXAMPLES.map((example) => (
          <li key={example}>
            <Link
              href={searchPageHref(example)}
              className="inline-flex h-9 items-center rounded-full bg-ink-800 px-4 text-sm text-ink-100 ring-1 ring-ink-700 transition-colors ring-inset hover:bg-ink-700 hover:text-ink-50"
            >
              {example}
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-10 text-sm text-ink-400">
        Rather wander?{" "}
        <Link href={routes.browse()} className="font-medium text-accent hover:text-accent-strong">
          Browse every make
        </Link>
        .
      </p>
    </div>
  );
}

function NoMatches({ query }: { query: string }) {
  // A year on its own ("2014") matches nothing: search_vehicles needs a make or model too.
  const yearOnly = /^(19|20)\d{2}$/.test(query);
  return (
    <EmptyState
      title={`No cars match “${query}”`}
      className="mt-10"
      action={
        <Link href={routes.browse()} className={buttonClasses({ variant: "secondary" })}>
          Browse all makes
        </Link>
      }
    >
      {yearOnly ? (
        <>A year on its own would match half the catalogue. Add a make or model: “{query} civic”.</>
      ) : (
        <>
          Check the spelling, try a nickname (“miata”) or add a year (“2014 civic”). Garagebox lists
          US-market cars from 2000 on, so some UK and European models aren&apos;t here.
        </>
      )}
    </EmptyState>
  );
}

/**
 * Shown while /search works out its results: the big search box (it needs the query, so it
 * loads with them) and a few result rows.
 */
export function SearchResultsSkeleton() {
  return (
    <div>
      <p role="status" className="sr-only">
        Searching…
      </p>
      <div aria-hidden="true" className="animate-pulse">
        <div className="mt-6 h-12 max-w-2xl rounded-full bg-ink-800" />
        <div className="mt-8 h-4 w-40 rounded bg-ink-800" />
        <div className="mt-10 h-3 w-24 rounded bg-ink-800" />
        <div className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="flex items-center gap-4 p-2">
              <div className="aspect-[4/3] w-24 shrink-0 rounded-md bg-ink-800 sm:w-28" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-16 rounded bg-ink-800" />
                <div className="h-5 w-32 rounded bg-ink-800" />
                <div className="h-3 w-24 rounded bg-ink-800" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
