import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { VehiclePageSkeleton } from "@/components/vehicle/vehicle-page-skeleton";
import { VehicleView } from "@/components/vehicle/vehicle-view";
import { isSlug } from "@/lib/data/catalogue";
import { getVehicleBySlugs } from "@/lib/data/vehicles";
import { formatRating, pluralize, vehicleName } from "@/lib/format";
import { routes } from "@/lib/routes";
import type { VehicleSummary } from "@/lib/types";

/**
 * The vehicle page: one model-year, e.g. /cars/mazda/mx-5/2014. Its average rating, how many
 * people owned it, the problems they reported and their reviews.
 *
 * There's no generateStaticParams (the database can be empty at build time), so `params` is
 * request-time data. The page doesn't await it at the top: it sends a skeleton straight away and
 * <Vehicle> awaits `params` inside <Suspense>. Everything it then loads comes from `'use cache'`
 * functions, so most visits never touch the database. See docs/Features/Vehicle page.md.
 */

type VehicleParams = { make: string; model: string; year: string };

/**
 * The car in the URL, or null if there isn't one. The cheap checks come first, so a junk URL is a
 * quick 404 without a database trip (or a cache entry of its own).
 */
async function findVehicle({ make, model, year }: VehicleParams): Promise<VehicleSummary | null> {
  if (!isSlug(make) || !isSlug(model) || !/^\d{4}$/.test(year)) return null;
  return getVehicleBySlugs(make, model, Number(year));
}

/** The search-result snippet: the rating and how many owners, or an invitation to be first. */
function metaDescription(vehicle: VehicleSummary): string {
  const name = vehicleName(vehicle);
  if (vehicle.ratingAvg === null || vehicle.ratingCount === 0) {
    return `Nobody has rated the ${name} on Garagebox yet. Owned one? Log it and write the first long-term review.`;
  }
  return `The ${name} is rated ${formatRating(vehicle.ratingAvg)} out of 5 by ${pluralize(vehicle.ownerCount, "owner")}. Read their long-term reviews and the problems they ran into.`;
}

export async function generateMetadata({
  params,
}: PageProps<"/cars/[make]/[model]/[year]">): Promise<Metadata> {
  const vehicle = await findVehicle(await params);
  if (!vehicle) return { title: "Car not found" };

  return {
    title: `${vehicleName(vehicle)} reviews`,
    description: metaDescription(vehicle),
    alternates: { canonical: routes.vehicle(vehicle) },
  };
}

export default function VehiclePage({ params }: PageProps<"/cars/[make]/[model]/[year]">) {
  return (
    <Suspense fallback={<VehiclePageSkeleton />}>
      <Vehicle params={params} />
    </Suspense>
  );
}

async function Vehicle({ params }: { params: Promise<VehicleParams> }) {
  const vehicle = await findVehicle(await params);
  if (!vehicle) notFound();

  return <VehicleView vehicle={vehicle} />;
}
