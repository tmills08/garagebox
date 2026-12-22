import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { ExamplesNote } from "@/components/example-label";
import { ReviewCard } from "@/components/review-card";
import { buttonClasses } from "@/components/ui/button";
import { getRecentLogs } from "@/lib/data/ownerships";
import { routes } from "@/lib/routes";

/** An even number, so the two-column layout on desktop has no gap at the end. */
const RECENT_LOGS_SHOWN = 8;

/** "Recently logged": the newest logs across the site (cached, tagged `logs`). */
export async function RecentLogs() {
  const logs = await getRecentLogs(RECENT_LOGS_SHOWN);

  if (logs.length === 0) {
    return (
      <EmptyState
        title="No cars logged yet. Be the first."
        action={
          <Link href={routes.logNew()} className={buttonClasses()}>
            Log a car
          </Link>
        }
      >
        Rate a car you&apos;ve owned and your review shows up here for everyone thinking of buying
        one.
      </EmptyState>
    );
  }

  return (
    <>
      {/* Explains the "Example" labels while any of the newest logs are demo ones. */}
      {logs.some((log) => log.author.isDemo) && (
        <ExamplesNote className="-mt-1 mb-8">
          Garagebox is new, so reviews marked Example come from made-up demo accounts. They show how
          things work, and they count towards the ratings below until real owners outnumber them.
        </ExamplesNote>
      )}
      <div className="grid gap-x-12 gap-y-12 lg:grid-cols-2">
        {logs.map((log) => (
          <ReviewCard key={log.id} log={log} clamp />
        ))}
      </div>
    </>
  );
}

export function RecentLogsSkeleton() {
  return (
    <div aria-hidden="true" className="grid animate-pulse gap-x-12 gap-y-12 lg:grid-cols-2">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="flex gap-4 sm:gap-5">
          <div className="aspect-[4/3] w-24 shrink-0 rounded-md bg-ink-800 sm:w-36" />
          <div className="flex-1 space-y-3 pt-1">
            <div className="h-5 w-2/3 rounded bg-ink-800" />
            <div className="h-3 w-1/3 rounded bg-ink-800" />
            <div className="h-3 w-full rounded bg-ink-850" />
            <div className="h-3 w-5/6 rounded bg-ink-850" />
          </div>
        </div>
      ))}
    </div>
  );
}
