import Link from "next/link";
import { Suspense } from "react";
import { CarPoster } from "@/components/car-poster";
import { Container } from "@/components/layout/container";
import { buttonClasses } from "@/components/ui/button";
import { getSiteStats } from "@/lib/data/rankings";
import { formatNumber } from "@/lib/format";
import { routes } from "@/lib/routes";
import type { VehicleType } from "@/lib/types";

type PosterCar = { makeName: string; modelName: string; year: number; vehicleType: VehicleType };

// Decorative artwork only (CarPoster hides itself from screen readers): three body styles
// fanned out like a magazine spread. They aren't links and show no ratings, so nobody mistakes
// them for real listings.
const LEFT_CAR: PosterCar = {
  makeName: "Toyota",
  modelName: "RAV4",
  year: 2019,
  vehicleType: "suv",
};
const CENTRE_CAR: PosterCar = {
  makeName: "Mazda",
  modelName: "MX-5",
  year: 2014,
  vehicleType: "car",
};
const RIGHT_CAR: PosterCar = {
  makeName: "Ford",
  modelName: "F-150",
  year: 2011,
  vehicleType: "truck",
};

/**
 * The top of the home page: the pitch, the two main actions and a live stats line. Everything
 * here is the same for every visitor, so it's part of the prerendered page.
 */
export function Hero() {
  return (
    <section className="relative isolate overflow-hidden border-b border-ink-800">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(55% 65% at 85% 15%, rgb(244 169 59 / 0.14), transparent 70%), " +
            "radial-gradient(45% 55% at 0% 100%, rgb(244 169 59 / 0.05), transparent 70%)",
        }}
      />
      <Container className="grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-16 lg:py-24">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">
            Long-term reviews from real owners
          </p>
          <h1 className="mt-5 font-display text-[2.5rem] leading-[1.03] font-semibold tracking-tight text-ink-50 sm:text-6xl lg:text-7xl">
            Every car you&apos;ve owned, <em className="text-accent">honestly</em> reviewed.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-300">
            Road tests last a week. Owners live with a car for years: the cold starts, the school
            runs, the gearbox at 90,000 miles. Log the cars you&apos;ve had, rate the model-year,
            and read the real story before you buy used.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={routes.logNew()} className={buttonClasses({ size: "lg" })}>
              Log a car
            </Link>
            <Link
              href={routes.browse()}
              className={buttonClasses({ variant: "secondary", size: "lg" })}
            >
              Browse cars
            </Link>
          </div>
          <Suspense fallback={<HomeStatsSkeleton />}>
            <HomeStats />
          </Suspense>
        </div>
        <HeroPosters />
      </Container>
    </section>
  );
}

function HeroPosters() {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto aspect-[16/10] w-full max-w-md lg:max-w-none"
    >
      <div className="absolute top-[4%] left-0 w-[54%] -rotate-6 opacity-70">
        <CarPoster {...LEFT_CAR} className="shadow-xl shadow-black/50" />
      </div>
      <div className="absolute top-[4%] right-0 w-[54%] rotate-6 opacity-70">
        <CarPoster {...RIGHT_CAR} className="shadow-xl shadow-black/50" />
      </div>
      <div className="absolute top-[13%] left-1/2 w-[62%] -translate-x-1/2">
        <CarPoster {...CENTRE_CAR} className="shadow-2xl shadow-black/70" />
      </div>
    </div>
  );
}

/** "1,204 cars logged · 380 owners · 512 model-years rated" (cached, tagged `logs`). */
async function HomeStats() {
  const stats = await getSiteStats();

  if (stats.carsLogged === 0) {
    return (
      <p className="mt-10 text-sm text-ink-400">
        The logbook is still blank. Your old hatchback could be entry number one.
      </p>
    );
  }

  return (
    <ul className="mt-10 flex flex-wrap gap-x-8 gap-y-3">
      <StatItem value={stats.carsLogged} singular="car logged" plural="cars logged" />
      <StatItem value={stats.owners} singular="owner" plural="owners" />
      <StatItem
        value={stats.modelYearsRated}
        singular="model-year rated"
        plural="model-years rated"
      />
    </ul>
  );
}

function StatItem({
  value,
  singular,
  plural,
}: {
  value: number;
  singular: string;
  plural: string;
}) {
  return (
    <li className="flex items-baseline gap-2">
      <span className="font-display text-2xl font-semibold text-ink-50 tabular-nums">
        {formatNumber(value)}
      </span>
      <span className="text-sm text-ink-400">{value === 1 ? singular : plural}</span>
    </li>
  );
}

function HomeStatsSkeleton() {
  return (
    <div aria-hidden="true" className="mt-10 flex animate-pulse flex-wrap gap-x-8 gap-y-3">
      <div className="h-8 w-36 rounded bg-ink-800" />
      <div className="h-8 w-28 rounded bg-ink-800" />
      <div className="h-8 w-44 rounded bg-ink-800" />
    </div>
  );
}
