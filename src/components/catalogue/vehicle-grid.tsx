import { VehicleCard } from "@/components/vehicle-card";
import { cn } from "@/lib/cn";
import type { VehicleSummary } from "@/lib/types";

const LAYOUTS = {
  /** A single row of four on desktop (two by two on phones), for a short "best of" list. */
  row: "grid-cols-2 md:grid-cols-4",
  /** As many rows as it takes: two across on phones, three on tablets, four on desktop. */
  grid: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4",
} as const;

/** Model-year poster cards in a list, laid out as a grid. */
export function VehicleGrid({
  vehicles,
  layout = "grid",
  className,
}: {
  vehicles: VehicleSummary[];
  layout?: keyof typeof LAYOUTS;
  className?: string;
}) {
  return (
    <ul className={cn("grid gap-x-4 gap-y-10 sm:gap-x-6", LAYOUTS[layout], className)}>
      {vehicles.map((vehicle) => (
        <li key={vehicle.modelYearId}>
          <VehicleCard vehicle={vehicle} />
        </li>
      ))}
    </ul>
  );
}

/** Grey stand-ins for a VehicleGrid while it loads (no animation of its own: wrap it in one). */
export function VehicleGridPlaceholder({
  count,
  layout = "grid",
}: {
  count: number;
  layout?: keyof typeof LAYOUTS;
}) {
  return (
    <div className={cn("grid gap-x-4 gap-y-10 sm:gap-x-6", LAYOUTS[layout])}>
      {Array.from({ length: count }, (_, index) => (
        <div key={index}>
          <div className="aspect-[4/3] rounded-lg bg-ink-800" />
          <div className="mt-3 h-3 w-1/3 rounded bg-ink-800" />
          <div className="mt-2 h-5 w-3/4 rounded bg-ink-800" />
          <div className="mt-2 h-3 w-1/2 rounded bg-ink-850" />
        </div>
      ))}
    </div>
  );
}
