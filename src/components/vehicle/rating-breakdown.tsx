import { StarIcon } from "@/components/star-rating";
import { cn } from "@/lib/cn";
import { getRatingBreakdown, type RatingBucket } from "@/lib/data/catalogue";
import { formatNumber, pluralize } from "@/lib/format";

/** The ratings chart for one model-year (cached data, tagged model-year:<id>). */
export async function RatingBreakdown({ modelYearId }: { modelYearId: number }) {
  const buckets = await getRatingBreakdown(modelYearId);
  return <RatingHistogram buckets={buckets} />;
}

/** 1 → "1 star", 4.5 → "4.5 stars" */
function starsLabel(rating: number): string {
  return rating === 1 ? "1 star" : `${rating} stars`;
}

/**
 * Nine bars, one per rating from 1 to 5 in half stars, with a small star at each end to show
 * which way is up. Each bar's height is its count as a share of the biggest one, so the most
 * common rating always fills the chart. Hovering a bar shows its count; screen readers get each
 * bar as a sentence instead ("3 ratings of 4.5 stars").
 */
export function RatingHistogram({
  buckets,
  className,
}: {
  buckets: RatingBucket[];
  className?: string;
}) {
  const biggest = Math.max(0, ...buckets.map((bucket) => bucket.count));
  if (biggest === 0) {
    return <p className={cn("text-sm text-ink-400", className)}>No ratings yet.</p>;
  }

  return (
    // The top padding leaves room for the hover count above the tallest bar.
    <div className={cn("flex items-end gap-2.5 pt-7", className)}>
      <ScaleEnd stars={1} />
      <ol className="flex h-24 flex-1 items-end gap-[3px]">
        {buckets.map((bucket) => {
          const empty = bucket.count === 0;
          // A hairline for nobody, and never less than a sliver for somebody, so one rating
          // among hundreds is still visible.
          const height = empty ? "2px" : `${Math.max(6, (bucket.count / biggest) * 100)}%`;
          return (
            <li key={bucket.rating} className="group flex h-full flex-1 items-end">
              <span
                aria-hidden="true"
                className={cn(
                  "relative block w-full rounded-t-[3px] transition-colors",
                  empty ? "bg-ink-700" : "bg-ink-400/70 group-hover:bg-accent",
                )}
                style={{ height }}
              >
                {!empty && (
                  <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1.5 -translate-x-1/2 rounded bg-ink-700 px-1.5 py-0.5 text-[11px] leading-none font-semibold whitespace-nowrap text-ink-50 tabular-nums opacity-0 transition-opacity group-hover:opacity-100">
                    {formatNumber(bucket.count)}
                  </span>
                )}
              </span>
              <span className="sr-only">
                {`${pluralize(bucket.count, "rating")} of ${starsLabel(bucket.rating)}`}
              </span>
            </li>
          );
        })}
      </ol>
      <ScaleEnd stars={5} />
    </div>
  );
}

/** "1★" beside the low end of the chart and "5★" beside the high end (decorative). */
function ScaleEnd({ stars }: { stars: number }) {
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center gap-0.5 text-[11px] leading-none font-semibold text-ink-400 tabular-nums"
    >
      {stars}
      <StarIcon className="size-2.5 text-accent" />
    </span>
  );
}

/** Fixed bar heights (in %), so the placeholder looks the same on every load. */
const PLACEHOLDER_BARS = [6, 6, 12, 18, 34, 52, 100, 70, 38];

export function RatingBreakdownSkeleton() {
  return (
    <div aria-hidden="true" className="mt-7 flex h-24 animate-pulse items-end gap-[3px] px-7">
      {PLACEHOLDER_BARS.map((height, index) => (
        <div
          key={index}
          className="flex-1 rounded-t-[3px] bg-ink-800"
          style={{ height: `${height}%` }}
        />
      ))}
    </div>
  );
}
