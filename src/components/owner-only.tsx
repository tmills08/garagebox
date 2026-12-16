import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { buttonClasses } from "@/components/ui/button";
import { getSessionUser } from "@/lib/auth";
import { routes } from "@/lib/routes";

/**
 * Shows its children only to the signed-in user whose id is `ownerId` (e.g. an "Edit" button on
 * your own review). It reads the login cookie, so always render it inside <Suspense>; the rest
 * of the page stays cached and identical for everyone.
 */
export async function OwnerOnly({ ownerId, children }: { ownerId: string; children: ReactNode }) {
  const user = await getSessionUser();
  return user?.id === ownerId ? children : null;
}

/** "Edit log" button that only the log's owner sees. Safe to drop into a cached page. */
export function EditLogLink({ logId, ownerId }: { logId: string; ownerId: string }) {
  return (
    <Suspense fallback={null}>
      <OwnerOnly ownerId={ownerId}>
        <Link
          href={routes.logEdit(logId)}
          className={buttonClasses({ variant: "secondary", size: "sm" })}
        >
          Edit log
        </Link>
      </OwnerOnly>
    </Suspense>
  );
}
