/**
 * Placeholder while the log form loads (it waits for the login cookie and the car lists). The
 * same for everyone, so it's part of the prerendered page. `withHeading` adds a bar where the
 * edit page's "Edit your 2014 Mazda MX-5" heading will go.
 */
export function LogFormSkeleton({ withHeading = false }: { withHeading?: boolean }) {
  return (
    <div>
      <p role="status" className="sr-only">
        Loading the form…
      </p>
      <div aria-hidden="true" className="animate-pulse">
        {withHeading && (
          <>
            <div className="h-10 w-4/5 rounded-md bg-ink-800 sm:h-12" />
            <div className="mt-3 h-4 w-2/3 rounded bg-ink-850" />
          </>
        )}

        <div className="mt-10 space-y-14">
          {/* The car: three lists */}
          <div>
            <div className="mb-5 h-3 w-20 rounded bg-ink-800" />
            <div className="grid gap-4 sm:grid-cols-3">
              {Array.from({ length: 3 }, (_, i) => (
                <div key={i} className="space-y-2">
                  <div className="h-4 w-16 rounded bg-ink-800" />
                  <div className="h-10 rounded-md bg-ink-850" />
                </div>
              ))}
            </div>
          </div>

          {/* When you owned it: two dates, two mileages */}
          <div>
            <div className="mb-5 h-3 w-36 rounded bg-ink-800" />
            <div className="grid gap-x-6 gap-y-7 sm:grid-cols-2">
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="space-y-2">
                  <div className="h-4 w-28 rounded bg-ink-800" />
                  <div className="h-10 rounded-md bg-ink-850" />
                </div>
              ))}
            </div>
          </div>

          {/* Your verdict: stars and the review box */}
          <div>
            <div className="mb-5 h-3 w-24 rounded bg-ink-800" />
            <div className="flex gap-1">
              {Array.from({ length: 5 }, (_, i) => (
                <div key={i} className="size-11 rounded-full bg-ink-850 sm:size-12" />
              ))}
            </div>
            <div className="mt-9 h-4 w-24 rounded bg-ink-800" />
            <div className="mt-2 h-52 rounded-md bg-ink-850" />
          </div>
        </div>
      </div>
    </div>
  );
}
