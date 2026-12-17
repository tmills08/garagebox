import { CarPoster } from "@/components/car-poster";
import { Breadcrumbs } from "@/components/catalogue/breadcrumbs";
import { StatList } from "@/components/catalogue/stat-list";
import { StarRating } from "@/components/star-rating";
import { LogThisCar } from "@/components/vehicle/log-this-car";
import { cn } from "@/lib/cn";
import { formatNumber, formatRating, pluralize } from "@/lib/format";
import { routes } from "@/lib/routes";
import type { VehicleSummary } from "@/lib/types";

/**
 * The top of a vehicle page: where the car sits in the catalogue, the artwork, the name, the
 * average rating, how many owners and written reviews it has, and "Log this car". All of it comes
 * from the one cached VehicleSummary, so it's the same for every visitor; only the button checks
 * who is looking (inside its own <Suspense>, see log-this-car.tsx).
 */
export function VehicleHero({ vehicle }: { vehicle: VehicleSummary }) {
  return (
    <header>
      <Breadcrumbs
        items={[
          { label: "Cars", href: routes.browse() },
          { label: vehicle.makeName, href: routes.make(vehicle.makeSlug) },
          { label: vehicle.modelName, href: routes.model(vehicle.makeSlug, vehicle.modelSlug) },
          { label: String(vehicle.year) },
        ]}
      />

      <CarPoster
        variant="hero"
        makeName={vehicle.makeName}
        modelName={vehicle.modelName}
        year={vehicle.year}
        vehicleType={vehicle.vehicleType}
        imageUrl={vehicle.imageUrl}
        className="mt-4 shadow-2xl shadow-black/50 sm:mt-5"
      />

      {/*
        Phones: one column in reading order (name, rating, numbers, button). From lg there are two
        columns: name and numbers on the left; rating and button on the right, in a column as wide
        as the sidebar below so the two line up.
      */}
      <div className="mt-8 grid gap-6 sm:mt-10 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-end lg:gap-x-16">
        <h1 className="min-w-0 lg:col-start-1">
          <span className="block text-xs font-semibold tracking-[0.2em] text-accent uppercase">
            {vehicle.makeName}
          </span>{" "}
          <span className="mt-3 block font-display text-[clamp(2.5rem,8vw,4.5rem)] leading-[0.98] font-semibold tracking-tight text-balance wrap-break-word text-ink-50">
            {vehicle.modelName} <span className="font-light text-ink-400">{vehicle.year}</span>
          </span>
        </h1>

        <RatingSummary vehicle={vehicle} className="lg:col-start-2" />

        {vehicle.ownerCount > 0 && (
          <StatList
            className="lg:col-start-1"
            stats={[
              {
                label: vehicle.ownerCount === 1 ? "Owner" : "Owners",
                value: formatNumber(vehicle.ownerCount),
              },
              {
                label: vehicle.reviewCount === 1 ? "Written review" : "Written reviews",
                value: formatNumber(vehicle.reviewCount),
              },
            ]}
          />
        )}

        <LogThisCar modelYearId={vehicle.modelYearId} className="lg:col-start-2" />
      </div>
    </header>
  );
}

/**
 * The average as a big number next to the stars: "4.2 ★★★★☆ from 12 ratings". This is the plain
 * average of every rating, not the weighted score "Highest rated" sorts by (see
 * docs/Features/Vehicle page.md).
 */
function RatingSummary({ vehicle, className }: { vehicle: VehicleSummary; className?: string }) {
  if (vehicle.ratingAvg === null || vehicle.ratingCount === 0) {
    return (
      <div className={className}>
        {/* Empty stars are decoration here; the text says it. */}
        <div aria-hidden="true">
          <StarRating rating={null} size="lg" />
        </div>
        <p className="mt-2 text-sm text-ink-400">No ratings yet</p>
      </div>
    );
  }

  return (
    <div className={cn("flex items-center gap-4", className)}>
      {/* Screen readers skip the big number: the stars' label already says "Rated 4.2 out of 5". */}
      <p
        aria-hidden="true"
        className="font-display text-6xl leading-none font-semibold tracking-tight text-ink-50 tabular-nums sm:text-7xl"
      >
        {formatRating(vehicle.ratingAvg)}
      </p>
      <div>
        <StarRating rating={vehicle.ratingAvg} size="lg" />
        <p className="mt-1.5 text-sm text-ink-400">
          from {pluralize(vehicle.ratingCount, "rating")}
        </p>
      </div>
    </div>
  );
}
