import type { ReactNode } from "react";
import { StarRating } from "@/components/star-rating";
import { formatNumber, formatRating, milesDriven } from "@/lib/format";
import type { OwnershipLog } from "@/lib/types";

export type GarageSummary = {
  carsLogged: number;
  ownedNow: number;
  /** The average of the ratings this person gave, or null with no logs. */
  averageRating: number | null;
  /** Miles covered across every log with both odometer readings, or null if none have them. */
  milesDriven: number | null;
};

/** Works the garage's numbers out from its logs (no extra database query needed). */
export function summarizeGarage(logs: OwnershipLog[]): GarageSummary {
  let ratingTotal = 0;
  let ownedNow = 0;
  let miles: number | null = null;

  for (const log of logs) {
    ratingTotal += log.rating;
    if (log.ownedUntil === null) ownedNow += 1;
    const driven = milesDriven(log.mileageStart, log.mileageEnd);
    if (driven !== null) miles = (miles ?? 0) + driven;
  }

  return {
    carsLogged: logs.length,
    ownedNow,
    averageRating: logs.length > 0 ? ratingTotal / logs.length : null,
    milesDriven: miles,
  };
}

/** The row of big numbers under a garage's header. */
export function GarageStats({ logs }: { logs: OwnershipLog[] }) {
  const summary = summarizeGarage(logs);

  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-ink-800 ring-1 ring-ink-800 sm:grid-cols-4">
      <Stat label="Cars logged">{formatNumber(summary.carsLogged)}</Stat>
      <Stat label="Owned now">{formatNumber(summary.ownedNow)}</Stat>
      <Stat label="Average rating given">
        <span>{formatRating(summary.averageRating)}</span>
        <StarRating rating={summary.averageRating} size="sm" />
      </Stat>
      <Stat label="Miles logged">
        {summary.milesDriven === null ? "–" : formatNumber(summary.milesDriven)}
      </Stat>
    </dl>
  );
}

function Stat({ label, children }: { label: string; children: ReactNode }) {
  // The label comes first in the HTML (a <dt> must precede its <dd>), but flex-col-reverse shows
  // the number on top.
  return (
    <div className="flex flex-col-reverse justify-end gap-1.5 bg-ink-900 px-4 py-4 sm:px-6 sm:py-5">
      <dt className="text-[11px] font-semibold tracking-[0.16em] text-ink-400 uppercase">
        {label}
      </dt>
      <dd className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-display text-3xl leading-none text-ink-50 tabular-nums">
        {children}
      </dd>
    </div>
  );
}
