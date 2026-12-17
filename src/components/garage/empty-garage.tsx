import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { buttonClasses } from "@/components/ui/button";
import { getSessionUser } from "@/lib/auth";
import { routes } from "@/lib/routes";

/**
 * What an empty garage says. Visitors and the owner get different copy, and only that choice
 * depends on who is signed in: render <EmptyGarage> inside <Suspense> with the visitor version
 * as the fallback, so visitors (most people) see the right thing straight away.
 */
export async function EmptyGarage({
  ownerId,
  displayName,
}: {
  ownerId: string;
  displayName: string;
}) {
  const user = await getSessionUser();
  if (user?.id === ownerId) return <OwnerEmptyGarage />;
  return <VisitorEmptyGarage displayName={displayName} />;
}

export function VisitorEmptyGarage({ displayName }: { displayName: string }) {
  return (
    <EmptyState
      title={`${displayName} hasn't logged any cars yet.`}
      action={
        <Link href={routes.browse()} className={buttonClasses({ variant: "secondary" })}>
          Browse cars
        </Link>
      }
    >
      The garage door&apos;s up, but there&apos;s nothing parked inside. Check back soon.
    </EmptyState>
  );
}

function OwnerEmptyGarage() {
  return (
    <EmptyState
      title="Your garage is empty. Log your first car."
      action={
        <Link href={routes.logNew()} className={buttonClasses()}>
          Log a car
        </Link>
      }
    >
      Start with the one on your driveway, or the one you still miss. Every car you log shows up
      here with your rating and review.
    </EmptyState>
  );
}
