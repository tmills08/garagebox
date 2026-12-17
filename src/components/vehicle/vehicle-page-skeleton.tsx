import { Container } from "@/components/layout/container";

/**
 * What a vehicle page shows while it loads (the <Suspense> fallback in its page.tsx). It's the
 * same for every car, so Next.js prerenders it into the route's App Shell and can show it the
 * moment someone clicks a link to any car. Its shapes follow VehicleView, so little moves when
 * the real page arrives.
 */
export function VehiclePageSkeleton() {
  return (
    <Container className="pt-6 pb-20 sm:pt-8 sm:pb-28">
      <p role="status" className="sr-only">
        Loading car…
      </p>
      <div aria-hidden="true" className="animate-pulse">
        {/* Breadcrumbs and poster */}
        <div className="h-3 w-60 max-w-full rounded bg-ink-800" />
        <div className="mt-4 aspect-[16/10] rounded-xl bg-ink-850 sm:mt-5 sm:aspect-[21/9]" />

        {/* Name, rating, numbers, button */}
        <div className="mt-8 grid gap-6 sm:mt-10 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-end lg:gap-x-16">
          <div>
            <div className="h-3 w-20 rounded bg-ink-800" />
            <div className="mt-4 h-11 w-72 max-w-full rounded bg-ink-800 sm:h-16 sm:w-96" />
          </div>
          <div className="flex items-center gap-4">
            <div className="h-14 w-20 rounded bg-ink-800 sm:h-16 sm:w-24" />
            <div className="space-y-2.5">
              <div className="h-6 w-32 rounded bg-ink-800" />
              <div className="h-3 w-24 rounded bg-ink-850" />
            </div>
          </div>
          <div className="flex gap-10">
            <div className="h-12 w-16 rounded bg-ink-850" />
            <div className="h-12 w-28 rounded bg-ink-850" />
          </div>
          <div className="h-12 w-full rounded-md bg-ink-800 sm:w-44 lg:w-full" />
        </div>

        {/* Sidebar (first on phones) and reviews */}
        <div className="mt-14 grid gap-14 sm:mt-16 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-x-16">
          <div className="lg:col-start-2 lg:row-start-1">
            <div className="h-3 w-20 rounded bg-ink-800" />
            <div className="mt-12 h-24 rounded bg-ink-850" />
          </div>
          <div className="lg:col-start-1 lg:row-start-1">
            <div className="h-3 w-32 rounded bg-ink-800" />
            <div className="mt-8 space-y-10">
              {Array.from({ length: 2 }, (_, index) => (
                <div key={index}>
                  <div className="flex items-center gap-2">
                    <div className="size-6 rounded-full bg-ink-800" />
                    <div className="h-3.5 w-28 rounded bg-ink-800" />
                  </div>
                  <div className="mt-3 h-4 w-52 max-w-full rounded bg-ink-800" />
                  <div className="mt-4 max-w-prose space-y-2.5">
                    <div className="h-3 rounded bg-ink-850" />
                    <div className="h-3 w-5/6 rounded bg-ink-850" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Container>
  );
}
