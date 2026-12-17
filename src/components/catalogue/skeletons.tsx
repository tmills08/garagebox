import type { ReactNode } from "react";
import { VehicleGridPlaceholder } from "@/components/catalogue/vehicle-grid";

/**
 * Placeholders shown while catalogue pages load (their <Suspense> fallbacks). They're the same for
 * every make and model, so Next.js prerenders them into the page's shell and can show them the
 * moment someone clicks a link. Each one tells screen readers what's loading.
 */

/** /cars/[make] while it loads: header, then a list of models. */
export function MakePageSkeleton() {
  return (
    <Loading label="Loading models…">
      <HeaderPlaceholder />
      <div className="mt-14 sm:mt-16">
        <HeadingPlaceholder />
        <ModelListPlaceholder rows={9} />
      </div>
    </Loading>
  );
}

/** /cars/[make]/[model] while it loads: header, then a grid of years. */
export function ModelPageSkeleton() {
  return (
    <Loading label="Loading model years…">
      <HeaderPlaceholder eyebrow subtitle />
      <div className="mt-14 sm:mt-16">
        <HeadingPlaceholder />
        <VehicleGridPlaceholder count={8} />
      </div>
    </Loading>
  );
}

/** The "Most logged" row on /cars while it loads. */
export function MostLoggedSkeleton() {
  return (
    <Loading label="Loading the most logged cars…">
      <HeadingPlaceholder />
      <VehicleGridPlaceholder count={4} layout="row" />
    </Loading>
  );
}

/** The A–Z of makes on /cars (heading included) while it loads. */
export function MakeIndexSkeleton() {
  return (
    <Loading label="Loading makes…">
      <HeadingPlaceholder />
      <div className="space-y-8 sm:space-y-6">
        {[4, 3, 2].map((tiles, group) => (
          <div key={group} className="grid gap-3 sm:grid-cols-[3.5rem_minmax(0,1fr)] sm:gap-x-6">
            <div className="h-8 w-7 rounded bg-ink-800 sm:mt-2" />
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: tiles }, (_, index) => (
                <div
                  key={index}
                  className="h-[4.25rem] rounded-lg bg-ink-900 ring-1 ring-ink-800"
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </Loading>
  );
}

function Loading({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p role="status" className="sr-only">
        {label}
      </p>
      <div aria-hidden="true" className="animate-pulse">
        {children}
      </div>
    </div>
  );
}

/** Breadcrumbs, the big title and a row of stats, sized like PageHeader + StatList. */
function HeaderPlaceholder({
  eyebrow = false,
  subtitle = false,
}: {
  eyebrow?: boolean;
  subtitle?: boolean;
}) {
  return (
    <div>
      <div className="mb-8 h-3 w-40 rounded bg-ink-800" />
      {eyebrow && <div className="mb-3 h-3 w-20 rounded bg-ink-800" />}
      <div className="h-10 w-2/3 max-w-sm rounded bg-ink-800 sm:h-16" />
      {subtitle && <div className="mt-5 h-5 w-72 max-w-full rounded bg-ink-850" />}
      <div className="mt-8 flex flex-wrap gap-x-8 gap-y-5 sm:gap-x-10">
        {[0, 1, 2].map((index) => (
          <div key={index}>
            <div className="h-7 w-20 rounded bg-ink-800 sm:h-8" />
            <div className="mt-2 h-2.5 w-14 rounded bg-ink-850" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** A SectionHeading: small label over a rule. */
function HeadingPlaceholder() {
  return (
    <div className="mb-5 border-b border-ink-700 pb-2">
      <div className="h-3 w-24 rounded bg-ink-800" />
    </div>
  );
}

/** Rows shaped like ModelList's. */
function ModelListPlaceholder({ rows }: { rows: number }) {
  return (
    <div className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          className="flex items-start justify-between gap-4 border-b border-ink-800 py-3"
        >
          <div className="flex-1">
            <div className="h-5 w-32 rounded bg-ink-800" />
            <div className="mt-2 h-3 w-20 rounded bg-ink-850" />
          </div>
          <div className="h-4 w-20 rounded bg-ink-850" />
        </div>
      ))}
    </div>
  );
}
