import Link from "next/link";
import { CarPoster } from "@/components/car-poster";
import { StarRating } from "@/components/star-rating";
import { cn } from "@/lib/cn";
import { formatRating, pluralize } from "@/lib/format";
import { routes } from "@/lib/routes";
import type { VehicleSummary } from "@/lib/types";

/** A model-year in a grid: artwork, name, average rating and how many owners logged it. */
export function VehicleCard({
  vehicle,
  className,
}: {
  vehicle: VehicleSummary;
  className?: string;
}) {
  return (
    <Link href={routes.vehicle(vehicle)} className={cn("group block", className)}>
      <CarPoster
        makeName={vehicle.makeName}
        modelName={vehicle.modelName}
        year={vehicle.year}
        vehicleType={vehicle.vehicleType}
        imageUrl={vehicle.imageUrl}
        className="transition duration-200 group-hover:ring-2 group-hover:ring-accent/70"
      />
      <div className="mt-3">
        <p className="text-[11px] font-semibold tracking-[0.16em] text-ink-400 uppercase">
          {vehicle.makeName}
        </p>
        <h3 className="mt-0.5 font-display text-lg leading-snug text-ink-50 group-hover:text-accent-strong">
          {vehicle.modelName} <span className="text-ink-400">{vehicle.year}</span>
        </h3>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <StarRating rating={vehicle.ratingAvg} size="sm" />
          <span className="font-medium text-ink-100 tabular-nums">
            {formatRating(vehicle.ratingAvg)}
          </span>
          <span className="text-ink-600" aria-hidden="true">
            ·
          </span>
          <span className="text-ink-400">{pluralize(vehicle.ownerCount, "owner")}</span>
        </div>
      </div>
    </Link>
  );
}
