import Link from "next/link";
import type { ReactNode } from "react";
import { Avatar } from "@/components/avatar";
import { CarPoster } from "@/components/car-poster";
import { ExampleLabel } from "@/components/example-label";
import { ProblemTagList } from "@/components/problem-tags";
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
 * One owner's log of one car: rating, how long and how far they drove it, the review, and any
 * problems. Used on vehicle pages (hide the car), garages (hide the author) and the home page
 * (show both).
 *
 * `actions` is a slot for extra controls (the owner's "Edit" link), so this component doesn't
 * need to know who is signed in and can stay cacheable.
 */
export function ReviewCard({
  log,
  showVehicle = true,
  showAuthor = true,
  clamp = false,
  actions,
  className,
}: {
  log: OwnershipLog;
  showVehicle?: boolean;
  showAuthor?: boolean;
  clamp?: boolean;
  actions?: ReactNode;
  className?: string;
}) {
  const { vehicle, author } = log;
  const months = log.ownedUntil ? monthsBetween(log.ownedFrom, log.ownedUntil) : null;
  const driven = milesDriven(log.mileageStart, log.mileageEnd);

  return (
    <article id={`log-${log.id}`} className={cn("flex scroll-mt-24 gap-4 sm:gap-5", className)}>
      {showVehicle && (
        <Link
          href={routes.vehicle(vehicle)}
          tabIndex={-1}
          className="w-24 shrink-0 sm:w-36"
          aria-hidden="true"
        >
          <CarPoster
            variant="thumb"
            makeName={vehicle.makeName}
            modelName={vehicle.modelName}
            year={vehicle.year}
            vehicleType={vehicle.vehicleType}
            imageUrl={vehicle.imageUrl}
          />
        </Link>
      )}

      <div className="min-w-0 flex-1">
        {showVehicle && (
          <h3 className="font-display text-xl leading-tight text-ink-50">
            <Link href={routes.vehicle(vehicle)} className="hover:text-accent-strong">
              {vehicle.makeName} {vehicle.modelName}{" "}
              <span className="text-ink-400">{vehicle.year}</span>
            </Link>
          </h3>
        )}

        {showAuthor && (
          <p
            className={cn("flex items-center gap-2 text-sm text-ink-300", showVehicle && "mt-1.5")}
          >
            <Avatar name={author.displayName} src={author.avatarUrl} size="xs" />
            <span>
              {showVehicle ? "Owned by " : ""}
              <Link
                href={routes.garage(author.username)}
                className="font-semibold text-ink-100 hover:text-accent"
              >
                {author.displayName}
              </Link>
            </span>
          </p>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-400">
          <StarRating rating={log.rating} size="md" />
          {/* Shown even when the author isn't, so a demo review is never mistaken for a real one. */}
          {author.isDemo && <ExampleLabel />}
          <span>
            {formatOwnershipPeriod(log.ownedFrom, log.ownedUntil)}
            {months !== null && months > 0 && (
              <span className="text-ink-500"> ({formatMonths(months)})</span>
            )}
          </span>
          {!log.ownedUntil && (
            <span className="rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success ring-1 ring-success/25 ring-inset">
              Current car
            </span>
          )}
          {driven !== null && driven > 0 && <span>{formatMiles(driven)} driven</span>}
        </div>

        {log.review && (
          <div
            className={cn(
              "mt-3 max-w-prose text-[15px] leading-relaxed whitespace-pre-line text-ink-200",
              clamp && "line-clamp-5",
            )}
          >
            {log.review}
          </div>
        )}

        <ProblemTagList problems={log.problems} className="mt-3" />

        {actions && <div className="mt-3 flex items-center gap-2 empty:hidden">{actions}</div>}
      </div>
    </article>
  );
}

/** Accessible name for a log, e.g. for edit/delete buttons: "Mel's 2014 Mazda MX-5". */
export function describeLog(log: OwnershipLog): string {
  return `${log.author.displayName}'s ${vehicleName(log.vehicle)}`;
}
