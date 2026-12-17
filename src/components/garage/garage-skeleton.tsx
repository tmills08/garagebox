/**
 * Placeholder shown while a garage loads (the page's <Suspense> fallback). It's the same for
 * every garage, so Next.js can prerender it and show it the moment someone clicks a link.
 */
export function GarageSkeleton() {
  return (
    <div>
      <p role="status" className="sr-only">
        Loading garage…
      </p>
      <div aria-hidden="true" className="animate-pulse space-y-14 sm:space-y-16">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-8">
          <div className="size-24 shrink-0 rounded-full bg-ink-800" />
          <div className="flex-1 space-y-3 pt-1">
            <div className="h-3 w-16 rounded bg-ink-800" />
            <div className="h-10 w-72 max-w-full rounded bg-ink-800" />
            <div className="h-4 w-56 max-w-full rounded bg-ink-850" />
          </div>
        </div>

        <div className="h-[11.5rem] rounded-xl bg-ink-850 sm:h-[6.5rem]" />

        <div>
          <div className="mb-5 h-3 w-28 rounded bg-ink-800" />
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i}>
                <div className="aspect-[4/3] rounded-lg bg-ink-800" />
                <div className="mt-3 h-3 w-1/3 rounded bg-ink-800" />
                <div className="mt-2 h-5 w-3/4 rounded bg-ink-800" />
                <div className="mt-2 h-3 w-1/2 rounded bg-ink-850" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
