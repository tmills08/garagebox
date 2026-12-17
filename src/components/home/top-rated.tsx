import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { buttonClasses } from "@/components/ui/button";
import { VehicleCard } from "@/components/vehicle-card";
import { MIN_RATINGS_FOR_RANKING } from "@/lib/constants";
import { getTopRatedVehicles } from "@/lib/data/rankings";
import { pluralize } from "@/lib/format";
import { routes } from "@/lib/routes";

/** Two full rows of four on desktop. */
const TOP_RATED_SHOWN = 8;

/**
 * "Highest rated": model-years ranked by their weighted score (cached, tagged `logs`). It's an
 * ordered list, so screen readers announce each car's position; the "#1" badges are the visual
 * version of the same thing.
 */
export async function TopRated() {
  const vehicles = await getTopRatedVehicles(TOP_RATED_SHOWN);

  if (vehicles.length === 0) {
    return (
      <EmptyState
        title="Nothing ranked yet"
        action={
          <Link href={routes.logNew()} className={buttonClasses({ variant: "secondary" })}>
            Rate a car
          </Link>
        }
      >
        A model-year joins this chart once it has {pluralize(MIN_RATINGS_FOR_RANKING, "rating")}.
        Know a car inside out? Rate it.
      </EmptyState>
    );
  }

  return (
    <ol className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-4">
      {vehicles.map((vehicle, index) => (
        <li key={vehicle.modelYearId} className="relative">
          <VehicleCard vehicle={vehicle} />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2 right-2 rounded-full bg-ink-950/85 px-2 py-0.5 font-display text-sm font-semibold text-accent-strong tabular-nums ring-1 ring-white/10"
          >
            #{index + 1}
          </span>
        </li>
      ))}
    </ol>
  );
}

export function TopRatedSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="grid animate-pulse grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-4"
    >
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i}>
          <div className="aspect-[4/3] rounded-lg bg-ink-800" />
          <div className="mt-3 h-3 w-1/3 rounded bg-ink-800" />
          <div className="mt-2 h-5 w-3/4 rounded bg-ink-800" />
          <div className="mt-2 h-3 w-1/2 rounded bg-ink-850" />
        </div>
      ))}
    </div>
  );
}
