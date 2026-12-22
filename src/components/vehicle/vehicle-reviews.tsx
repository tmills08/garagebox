import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { ExamplesNote } from "@/components/example-label";
import { EditLogLink } from "@/components/owner-only";
import { ReviewCard } from "@/components/review-card";
import { buttonClasses } from "@/components/ui/button";
import { getLogsForModelYear } from "@/lib/data/ownerships";
import { vehicleName } from "@/lib/format";
import { routes } from "@/lib/routes";
import type { VehicleSummary } from "@/lib/types";

/**
 * Every owner's log of this model-year (cached data, tagged model-year:<id>), written reviews
 * first. The "Edit log" button on your own review is the only per-visitor part, and EditLogLink
 * keeps that in its own <Suspense>, so the list itself is the same for everyone.
 */
export async function VehicleReviews({ vehicle }: { vehicle: VehicleSummary }) {
  const logs = await getLogsForModelYear(vehicle.modelYearId);

  if (logs.length === 0) {
    return (
      <EmptyState
        title={`Nobody's logged a ${vehicleName(vehicle)} yet.`}
        action={
          <Link href={routes.logNew(vehicle.modelYearId)} className={buttonClasses()}>
            Log this car
          </Link>
        }
      >
        Owned one? Be the first to say what it was really like to live with: the good days, the
        bills and the bits that fell off.
      </EmptyState>
    );
  }

  const examples = logs.filter((log) => log.author.isDemo).length;

  return (
    <>
      {examples > 0 && (
        <ExamplesNote className="mb-8">
          {examples === logs.length ? "All of these are" : `${examples} of these are`} made-up
          examples from demo accounts, marked Example. They count towards this car&apos;s ratings
          too, until real owners outnumber them.
        </ExamplesNote>
      )}
      <div className="divide-y divide-ink-800">
        {logs.map((log) => (
          <ReviewCard
            key={log.id}
            log={log}
            showVehicle={false}
            actions={<EditLogLink logId={log.id} ownerId={log.author.id} />}
            className="py-8 first:pt-0 last:pb-0"
          />
        ))}
      </div>
    </>
  );
}

export function VehicleReviewsSkeleton() {
  return (
    <div aria-hidden="true" className="animate-pulse divide-y divide-ink-800">
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="py-8 first:pt-0 last:pb-0">
          <div className="flex items-center gap-2">
            <div className="size-6 rounded-full bg-ink-800" />
            <div className="h-3.5 w-28 rounded bg-ink-800" />
          </div>
          <div className="mt-3 h-4 w-52 max-w-full rounded bg-ink-800" />
          <div className="mt-4 max-w-prose space-y-2.5">
            <div className="h-3 rounded bg-ink-850" />
            <div className="h-3 w-11/12 rounded bg-ink-850" />
            <div className="h-3 w-2/3 rounded bg-ink-850" />
          </div>
        </div>
      ))}
    </div>
  );
}
