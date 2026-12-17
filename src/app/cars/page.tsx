import type { Metadata } from "next";
import { Suspense } from "react";
import { MakeIndex } from "@/components/catalogue/make-index";
import { PageHeader } from "@/components/catalogue/page-header";
import { SectionCount } from "@/components/catalogue/section-count";
import { MakeIndexSkeleton, MostLoggedSkeleton } from "@/components/catalogue/skeletons";
import { VehicleGrid } from "@/components/catalogue/vehicle-grid";
import { EmptyState } from "@/components/empty-state";
import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/section-heading";
import { getMakes, getMostLoggedVehicles } from "@/lib/data/catalogue";

export const metadata: Metadata = {
  title: "Browse cars",
  description:
    "Every make in Garagebox, A to Z, and the model years owners have logged most. US-market cars, SUVs, trucks and vans from 2000 on.",
};

/** One row of four on desktop. */
const MOST_LOGGED_SHOWN = 4;

/**
 * /cars: the way into the catalogue. Nothing here depends on the URL or the visitor, and both
 * sections come from `'use cache'` functions, so Next.js prerenders the whole page and serves the
 * same copy to everyone. "Most logged" is tagged `logs` (any saved log refreshes it); the A–Z is
 * tagged `catalogue`. The <Suspense> boundaries only matter when a cache entry has expired: the
 * rest of the page can then be sent while that section is fetched again.
 */
export default function BrowsePage() {
  return (
    <Container className="py-10 sm:py-14">
      <PageHeader eyebrow="Browse" title="Pick a make">
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-300">
          Cars, SUVs, trucks and vans sold in the US since 2000. Choose a make, then a model, then
          the year that lived on your driveway.
        </p>
      </PageHeader>

      <div className="mt-14 space-y-14 sm:mt-16 sm:space-y-16">
        <Suspense fallback={<MostLoggedSkeleton />}>
          <MostLogged />
        </Suspense>

        <Suspense fallback={<MakeIndexSkeleton />}>
          <AllMakes />
        </Suspense>
      </div>
    </Container>
  );
}

/** The model-years with the most owners. Left out altogether until somebody logs a car. */
async function MostLogged() {
  const vehicles = await getMostLoggedVehicles(MOST_LOGGED_SHOWN);
  if (vehicles.length === 0) return null;

  return (
    <section aria-labelledby="browse-most-logged">
      <SectionHeading id="browse-most-logged" title="Most logged" />
      <VehicleGrid vehicles={vehicles} layout="row" />
    </section>
  );
}

async function AllMakes() {
  const makes = await getMakes();

  return (
    <section aria-labelledby="browse-all-makes">
      <SectionHeading
        id="browse-all-makes"
        title="All makes"
        aside={<SectionCount value={makes.length} noun="make" />}
      />
      {makes.length === 0 ? (
        <EmptyState title="The showroom's empty">
          No makes have been imported yet. The catalogue fills up when the vehicle seed runs (npm
          run seed:vehicles).
        </EmptyState>
      ) : (
        <MakeIndex makes={makes} />
      )}
    </section>
  );
}
