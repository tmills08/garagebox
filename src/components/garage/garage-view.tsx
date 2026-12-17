import { Suspense } from "react";
import { EmptyGarage, VisitorEmptyGarage } from "@/components/garage/empty-garage";
import { GarageCarCard } from "@/components/garage/garage-car-card";
import { GarageStats } from "@/components/garage/garage-stats";
import { ProfileHeader } from "@/components/garage/profile-header";
import { EditLogLink } from "@/components/owner-only";
import { ReviewCard } from "@/components/review-card";
import { SectionHeading } from "@/components/section-heading";
import type { Profile } from "@/lib/data/profiles";
import { pluralize } from "@/lib/format";
import type { OwnershipLog } from "@/lib/types";

/** Most recently sold first; for two cars sold the same month, the one bought later first. */
function byMostRecentlySold(a: OwnershipLog, b: OwnershipLog): number {
  return (
    (b.ownedUntil ?? "").localeCompare(a.ownedUntil ?? "") || b.ownedFrom.localeCompare(a.ownedFrom)
  );
}

/**
 * A whole garage page: header, stats, the cars they own now, the ones they've sold, and their
 * written reviews. It renders the same for every visitor, so its data can stay cached; the
 * owner-only bits (Edit profile, Edit log, the owner's empty-garage message) are small
 * components that read the login cookie inside their own <Suspense>.
 */
export function GarageView({ profile, logs }: { profile: Profile; logs: OwnershipLog[] }) {
  // getLogsForUser returns logs most recently bought first, which suits current cars and reviews.
  const current = logs.filter((log) => log.ownedUntil === null);
  const past = logs.filter((log) => log.ownedUntil !== null).sort(byMostRecentlySold);
  const reviews = logs.filter((log) => log.review);

  return (
    <div className="space-y-14 sm:space-y-16">
      <ProfileHeader profile={profile} />

      {logs.length === 0 ? (
        <Suspense fallback={<VisitorEmptyGarage displayName={profile.displayName} />}>
          <EmptyGarage ownerId={profile.id} displayName={profile.displayName} />
        </Suspense>
      ) : (
        <>
          <GarageStats logs={logs} />

          {current.length > 0 && (
            <section aria-labelledby="garage-current">
              <SectionHeading
                id="garage-current"
                title="In the garage"
                aside={<Count value={current.length} noun="car" />}
              />
              <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2">
                {current.map((log) => (
                  <GarageCarCard
                    key={log.id}
                    log={log}
                    featured
                    actions={<EditLogLink logId={log.id} ownerId={profile.id} />}
                  />
                ))}
              </div>
            </section>
          )}

          {past.length > 0 && (
            <section aria-labelledby="garage-past">
              <SectionHeading
                id="garage-past"
                title="Previously owned"
                aside={<Count value={past.length} noun="car" />}
              />
              <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
                {past.map((log) => (
                  <GarageCarCard
                    key={log.id}
                    log={log}
                    actions={<EditLogLink logId={log.id} ownerId={profile.id} />}
                  />
                ))}
              </div>
            </section>
          )}

          {reviews.length > 0 && (
            <section aria-labelledby="garage-reviews">
              <SectionHeading
                id="garage-reviews"
                title="Reviews"
                aside={<Count value={reviews.length} noun="review" />}
              />
              <div className="divide-y divide-ink-800">
                {reviews.map((log) => (
                  <ReviewCard
                    key={log.id}
                    log={log}
                    showAuthor={false}
                    actions={<EditLogLink logId={log.id} ownerId={profile.id} />}
                    className="py-8 first:pt-0 last:pb-0"
                  />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

/** The small number at the right-hand end of a section heading ("3", read out as "3 cars"). */
function Count({ value, noun }: { value: number; noun: string }) {
  return (
    <span className="text-xs font-semibold text-ink-500 tabular-nums">
      <span aria-hidden="true">{value}</span>
      <span className="sr-only">{pluralize(value, noun)}</span>
    </span>
  );
}
