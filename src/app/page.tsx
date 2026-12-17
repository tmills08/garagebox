import { Suspense } from "react";
import { Hero } from "@/components/home/hero";
import { RecentLogs, RecentLogsSkeleton } from "@/components/home/recent-logs";
import { TopRated, TopRatedSkeleton } from "@/components/home/top-rated";
import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/section-heading";
import { routes } from "@/lib/routes";

/**
 * The home page. Everything on it is public and comes from `'use cache'` functions tagged
 * `logs`, so Next.js prerenders the whole page and serves the same copy to everyone; saving or
 * deleting a log anywhere refreshes it. (The header's account menu is the only per-visitor part,
 * and the layout renders that inside its own <Suspense>.)
 *
 * The <Suspense> boundaries cost nothing while the cache is warm. They only matter when an entry
 * has expired: the rest of the page can then be sent while that section is fetched again.
 */
export default function HomePage() {
  return (
    <>
      <Hero />

      <Container className="space-y-20 pt-16 sm:space-y-24 sm:pt-20">
        <section aria-labelledby="recently-logged">
          <SectionHeading id="recently-logged" title="Recently logged" />
          <Suspense fallback={<RecentLogsSkeleton />}>
            <RecentLogs />
          </Suspense>
        </section>

        <section aria-labelledby="highest-rated">
          <SectionHeading
            id="highest-rated"
            title="Highest rated"
            href={routes.browse()}
            linkLabel="Browse all cars"
          />
          <p className="-mt-1 mb-8 max-w-2xl text-sm text-ink-400">
            Weighted by how many ratings each model-year has, so one lone five-star review
            can&apos;t top the chart.
          </p>
          <Suspense fallback={<TopRatedSkeleton />}>
            <TopRated />
          </Suspense>
        </section>
      </Container>
    </>
  );
}
