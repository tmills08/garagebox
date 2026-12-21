import { Suspense } from "react";
import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/section-heading";
import { CommonProblems, CommonProblemsSkeleton } from "@/components/vehicle/common-problems";
import { OtherYears } from "@/components/vehicle/other-years";
import { RatingBreakdown, RatingBreakdownSkeleton } from "@/components/vehicle/rating-breakdown";
import { VehicleHero } from "@/components/vehicle/vehicle-hero";
import { VehicleReviews, VehicleReviewsSkeleton } from "@/components/vehicle/vehicle-reviews";
import { cn, hueFromString } from "@/lib/cn";
import { formatNumber, pluralize } from "@/lib/format";
import type { VehicleSummary } from "@/lib/types";

/**
 * A whole vehicle page for one model-year. Every bit of data on it is public and cached (tagged
 * model-year:<id>, or model:<id> for the other years), so it's identical for every visitor. The
 * only per-visitor parts are "Log this car" in the hero and the "Edit log" buttons on your own
 * reviews, each in its own small <Suspense>.
 *
 * Each section's data has its own <Suspense> too. While the cache is warm they cost nothing;
 * when an entry has expired, the hero and headings show straight away and that section's
 * placeholder fills in when its data arrives.
 *
 * Layout: on phones one column, in HTML order: ratings, problems, reviews, other years (tablets
 * put ratings and problems side by side). From lg
 * the reviews take the wide left column (spanning both grid rows) and the rest stack in a sidebar
 * on the right: ratings and problems in row 1, other years in row 2. Row 2 is `1fr`, so it soaks
 * up the reviews' extra height and "Other years" sits right under the problems, not far below.
 */
export function VehicleView({ vehicle }: { vehicle: VehicleSummary }) {
  // Every log carries a rating, so ratingCount is also the number of logs.
  const hasLogs = vehicle.ratingCount > 0;
  const hue = hueFromString(`${vehicle.makeName} ${vehicle.modelName}`);

  return (
    <div className="relative isolate">
      {/* A soft wash in the poster's colour (CarPoster picks the same hue) behind the hero. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[44rem]"
        style={{
          background: `radial-gradient(60% 60% at 50% 0%, hsl(${hue} 45% 30% / 0.3), transparent 72%)`,
        }}
      />

      <Container className="pt-6 pb-20 sm:pt-8 sm:pb-28">
        <VehicleHero vehicle={vehicle} />

        <div className="mt-14 grid gap-14 sm:mt-16 lg:grid-cols-[minmax(0,1fr)_19rem] lg:grid-rows-[auto_1fr] lg:gap-x-16">
          {hasLogs && (
            // Stacked on phones and in the desktop sidebar; side by side on tablets, where a
            // single full-width chart would be stretched thin.
            <div className="space-y-14 sm:grid sm:grid-cols-2 sm:space-y-0 sm:gap-x-10 lg:col-start-2 lg:row-start-1 lg:block lg:space-y-14">
              <section aria-labelledby="vehicle-ratings">
                <SectionHeading
                  id="vehicle-ratings"
                  title="Ratings"
                  aside={<Count value={vehicle.ratingCount} noun="rating" />}
                />
                <Suspense fallback={<RatingBreakdownSkeleton />}>
                  <RatingBreakdown modelYearId={vehicle.modelYearId} />
                </Suspense>
              </section>

              <section aria-labelledby="vehicle-problems">
                <SectionHeading id="vehicle-problems" title="Common problems" />
                <Suspense fallback={<CommonProblemsSkeleton />}>
                  <CommonProblems
                    modelYearId={vehicle.modelYearId}
                    ownerCount={vehicle.ownerCount}
                  />
                </Suspense>
              </section>
            </div>
          )}

          <section aria-labelledby="vehicle-reviews" className="lg:col-start-1 lg:row-[1/span_2]">
            <SectionHeading
              id="vehicle-reviews"
              title="Owner reviews"
              aside={hasLogs ? <Count value={vehicle.ratingCount} noun="log" /> : undefined}
            />
            <Suspense fallback={<VehicleReviewsSkeleton />}>
              <VehicleReviews vehicle={vehicle} />
            </Suspense>
          </section>

          <Suspense fallback={null}>
            <OtherYears
              vehicle={vehicle}
              className={cn("lg:col-start-2", hasLogs ? "lg:row-start-2" : "lg:row-start-1")}
            />
          </Suspense>
        </div>
      </Container>
    </div>
  );
}

/** The small number at the right-hand end of a section heading ("12", read out as "12 ratings"). */
function Count({ value, noun }: { value: number; noun: string }) {
  return (
    <span className="text-xs font-semibold text-ink-400 tabular-nums">
      <span aria-hidden="true">{formatNumber(value)}</span>
      <span className="sr-only">{pluralize(value, noun)}</span>
    </span>
  );
}
