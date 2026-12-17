import Link from "next/link";
import type { ReactNode } from "react";
import { CarPoster } from "@/components/car-poster";
import { StarRating } from "@/components/star-rating";
import { cn } from "@/lib/cn";
import {
  formatMiles,
  formatMonths,
  formatOwnershipPeriod,
  milesDriven,
  monthsBetween,
  vehicleName,
} from "@/lib/format";
import { routes } from "@/lib/routes";
import type { OwnershipLog } from "@/lib/types";

/**
 * One car in someone's garage: its poster, its name (linking to the car's page), when they owned
 * it and the stars they gave it.
 *
 * `featured` draws it bigger, for the cars they own now. `actions` is a slot for owner-only
 * controls (the "Edit log" button), so this card never needs to know who is signed in and the
 * garage page stays cacheable.
 */
export function GarageCarCard({
  log,
  featured = false,
  actions,
}: {
  log: OwnershipLog;
  featured?: boolean;
  actions?: ReactNode;
}) {
  const { vehicle } = log;
  const href = routes.vehicle(vehicle);
  const months = log.ownedUntil ? monthsBetween(log.ownedFrom, log.ownedUntil) : null;
  const driven = milesDriven(log.mileageStart, log.mileageEnd);

  return (
    <article className="group">
      {/* The poster repeats the title link, so keyboard and screen reader users skip it. */}
      <Link href={href} tabIndex={-1} aria-hidden="true" className="block">
        <CarPoster
          makeName={vehicle.makeName}
          modelName={vehicle.modelName}
          year={vehicle.year}
          vehicleType={vehicle.vehicleType}
          imageUrl={vehicle.imageUrl}
          variant={featured ? "wide" : "card"}
          className="transition duration-200 group-hover:ring-2 group-hover:ring-accent/70"
        />
      </Link>

      <div className="mt-3">
        <p className="text-[11px] font-semibold tracking-[0.16em] text-ink-400 uppercase">
          {vehicle.makeName}
        </p>
        <h3
          className={cn(
            "mt-0.5 font-display leading-snug text-ink-50",
            featured ? "text-2xl" : "text-lg",
          )}
        >
          <Link href={href} className="hover:text-accent-strong">
            <span className="sr-only">{vehicle.makeName} </span>
            {vehicle.modelName} <span className="text-ink-400">{vehicle.year}</span>
          </Link>
        </h3>

        <div className="mt-2">
          <StarRating rating={log.rating} size={featured ? "md" : "sm"} />
        </div>

        <p className="mt-1.5 text-sm text-ink-400">
          {formatOwnershipPeriod(log.ownedFrom, log.ownedUntil)}
          {months !== null && months > 0 && (
            <span className="text-ink-500"> · {formatMonths(months)}</span>
          )}
        </p>
        {driven !== null && driven > 0 && (
          <p className="mt-0.5 text-sm text-ink-500">{formatMiles(driven)} driven</p>
        )}

        {/* Hidden when empty, e.g. no review and the visitor isn't the owner. */}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 empty:hidden">
          {log.review && (
            <a
              href={`#log-${log.id}`}
              className="text-sm font-medium text-ink-300 underline-offset-4 hover:text-accent hover:underline"
            >
              Read review<span className="sr-only"> of the {vehicleName(vehicle)}</span>
            </a>
          )}
          {actions}
        </div>
      </div>
    </article>
  );
}
