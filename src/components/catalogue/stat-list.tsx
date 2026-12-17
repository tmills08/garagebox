import type { ReactNode } from "react";
import { StarIcon } from "@/components/star-rating";
import { cn } from "@/lib/cn";
import { formatRating } from "@/lib/format";

export type Stat = { label: string; value: ReactNode };

/**
 * A row of headline numbers ("26 MODEL YEARS · 34 OWNERS · 4.2★ AVERAGE"). Each is a <dt>/<dd>
 * pair; the value is drawn above its label but stays second in the markup, so screen readers
 * hear "Owners: 34".
 */
export function StatList({ stats, className }: { stats: Stat[]; className?: string }) {
  return (
    <dl className={cn("flex flex-wrap gap-x-8 gap-y-5 sm:gap-x-10", className)}>
      {stats.map((stat) => (
        <div key={stat.label} className="flex flex-col-reverse gap-1">
          <dt className="text-[11px] font-semibold tracking-[0.16em] text-ink-400 uppercase">
            {stat.label}
          </dt>
          <dd className="font-display text-2xl leading-none font-semibold text-ink-50 tabular-nums sm:text-3xl">
            {stat.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** An average rating as a stat value: "4.2★" (the star is decorative). */
export function RatingStatValue({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {formatRating(rating)}
      <StarIcon className="size-5 text-accent sm:size-6" />
    </span>
  );
}
