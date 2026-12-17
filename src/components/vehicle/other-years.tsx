import Link from "next/link";
import { SectionHeading } from "@/components/section-heading";
import { StarIcon } from "@/components/star-rating";
import { cn } from "@/lib/cn";
import { getModelYears } from "@/lib/data/catalogue";
import { formatRating } from "@/lib/format";
import { routes } from "@/lib/routes";
import type { VehicleSummary } from "@/lib/types";

/**
 * Every year of this model as a compact strip, oldest first, each with its average rating, and
 * this page's year highlighted. Cached data tagged model:<id>, so a new log for any year of the
 * model refreshes it. A model sold for a single year has nothing to show, so this renders nothing
 * (and the page gives it an empty <Suspense> fallback, so nothing flashes up either).
 */
export async function OtherYears({
  vehicle,
  className,
}: {
  vehicle: VehicleSummary;
  className?: string;
}) {
  const years = await getModelYears(vehicle.modelId);
  if (years.length < 2) return null;

  // getModelYears lists newest first; a strip reads better left to right, oldest first.
  const timeline = [...years].reverse();

  return (
    <section aria-labelledby="vehicle-other-years" className={className}>
      <SectionHeading id="vehicle-other-years" title="Other years" />
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(4.25rem,1fr))] gap-1.5">
        {timeline.map((year) => (
          <li key={year.modelYearId}>
            <YearChip year={year} current={year.modelYearId === vehicle.modelYearId} />
          </li>
        ))}
      </ul>
    </section>
  );
}

const CHIP = "block rounded-md px-1 py-2 text-center ring-1 ring-inset transition-colors";

/** "2014 ★4.2" as a link, or highlighted (and not a link) for the year you're looking at. */
function YearChip({ year, current }: { year: VehicleSummary; current: boolean }) {
  const content = (
    <>
      <span className="block font-display text-[15px] leading-tight font-semibold tabular-nums">
        {year.year}
      </span>
      <span
        aria-hidden="true"
        className="mt-1 flex items-center justify-center gap-1 text-[11px] leading-none text-ink-400 tabular-nums"
      >
        {year.ratingAvg === null ? (
          "–"
        ) : (
          <>
            <StarIcon className="size-2.5 text-accent" />
            {formatRating(year.ratingAvg)}
          </>
        )}
      </span>
      <span className="sr-only">
        {year.ratingAvg === null
          ? ", no ratings yet"
          : `, rated ${formatRating(year.ratingAvg)} out of 5`}
      </span>
    </>
  );

  if (current) {
    return (
      <span
        aria-current="page"
        className={cn(CHIP, "bg-accent/10 text-accent-strong ring-accent/60")}
      >
        {content}
      </span>
    );
  }

  return (
    <Link
      href={routes.vehicle(year)}
      className={cn(
        CHIP,
        "bg-ink-900 text-ink-100 ring-ink-800 hover:text-accent-strong hover:ring-accent/50",
      )}
    >
      {content}
    </Link>
  );
}
