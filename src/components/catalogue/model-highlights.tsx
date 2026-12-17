import Link from "next/link";
import type { ReactNode } from "react";
import { CarPoster } from "@/components/car-poster";
import { StarRating } from "@/components/star-rating";
import { cn } from "@/lib/cn";
import { MIN_RATINGS_FOR_RANKING } from "@/lib/constants";
import { formatRating, pluralize } from "@/lib/format";
import { routes } from "@/lib/routes";
import type { VehicleSummary } from "@/lib/types";

/**
 * The same weighted score the database uses for "highest rated" (model_years.rating_score):
 * every year is treated as if it started with two extra 3-star ratings, so one lone 5-star
 * review can't beat twenty 4.5-star ones.
 */
function weightedScore(vehicle: VehicleSummary): number {
  return ((vehicle.ratingAvg ?? 0) * vehicle.ratingCount + 6) / (vehicle.ratingCount + 2);
}

function pickTopRated(years: VehicleSummary[]): VehicleSummary | null {
  let best: VehicleSummary | null = null;
  for (const year of years) {
    if (year.ratingAvg === null || year.ratingCount < MIN_RATINGS_FOR_RANKING) continue;
    if (!best || weightedScore(year) > weightedScore(best)) best = year;
  }
  return best;
}

function pickMostLogged(years: VehicleSummary[]): VehicleSummary | null {
  let best: VehicleSummary | null = null;
  for (const year of years) {
    if (year.ownerCount === 0) continue;
    if (!best || year.ownerCount > best.ownerCount) best = year;
  }
  return best;
}

/**
 * "Which year should I buy?" in two cards: the best-rated year and the most-logged year.
 * Renders nothing until there are enough ratings or logs to say anything.
 */
export function ModelHighlights({
  years,
  className,
}: {
  years: VehicleSummary[];
  className?: string;
}) {
  const topRated = pickTopRated(years);
  const mostLogged = pickMostLogged(years);
  // If they're the same year, one card says it all.
  const showMostLogged = mostLogged && mostLogged.modelYearId !== topRated?.modelYearId;
  if (!topRated && !showMostLogged) return null;

  return (
    <div className={cn("grid gap-3 sm:grid-cols-2", className)}>
      {topRated && (
        <HighlightCard
          label="Top rated year"
          vehicle={topRated}
          detail={
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <StarRating rating={topRated.ratingAvg} size="sm" />
              <span>
                <span aria-hidden="true">{formatRating(topRated.ratingAvg)} · </span>
                from {pluralize(topRated.ratingCount, "rating")}
              </span>
            </span>
          }
        />
      )}
      {showMostLogged && mostLogged && (
        <HighlightCard
          label="Most logged year"
          vehicle={mostLogged}
          detail={<span>{pluralize(mostLogged.ownerCount, "owner")} so far</span>}
        />
      )}
    </div>
  );
}

function HighlightCard({
  label,
  vehicle,
  detail,
}: {
  label: string;
  vehicle: VehicleSummary;
  detail: ReactNode;
}) {
  return (
    <Link
      href={routes.vehicle(vehicle)}
      className="group flex items-center gap-4 rounded-xl bg-ink-900 p-3 ring-1 ring-ink-800 transition ring-inset hover:ring-accent/60 sm:gap-5"
    >
      <CarPoster
        variant="thumb"
        makeName={vehicle.makeName}
        modelName={vehicle.modelName}
        year={vehicle.year}
        vehicleType={vehicle.vehicleType}
        imageUrl={vehicle.imageUrl}
        className="w-24 shrink-0 sm:w-28"
      />
      <span className="min-w-0">
        <span className="block text-[11px] font-semibold tracking-[0.16em] text-accent uppercase">
          {label}
        </span>
        <span className="mt-1 block font-display text-2xl leading-none font-semibold text-ink-50 group-hover:text-accent-strong">
          {vehicle.year}
        </span>
        <span className="mt-2 block text-sm text-ink-300">{detail}</span>
      </span>
    </Link>
  );
}
