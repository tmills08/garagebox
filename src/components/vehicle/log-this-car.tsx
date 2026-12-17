import Link from "next/link";
import { Suspense } from "react";
import { buttonClasses } from "@/components/ui/button";
import { getSessionUser } from "@/lib/auth";
import { routes } from "@/lib/routes";
import { createSessionClient } from "@/lib/supabase/server";

/** Full width on phones, natural width on tablets, the width of the hero's right column from lg. */
const BUTTON_WIDTH = "w-full sm:w-auto lg:w-full";

/**
 * The hero's call to action. The plain "Log this car" button is the same for everyone, so it is
 * also the <Suspense> fallback and part of the cached page. <ViewerLogAction> then works out who
 * is looking: it reads the login cookie, so it renders per visitor and is never cached. Anyone who
 * has already logged this model-year sees "You've logged this" and a link to edit their log.
 */
export function LogThisCar({
  modelYearId,
  className,
}: {
  modelYearId: number;
  className?: string;
}) {
  return (
    <div className={className}>
      <Suspense fallback={<LogThisCarButton modelYearId={modelYearId} />}>
        <ViewerLogAction modelYearId={modelYearId} />
      </Suspense>
    </div>
  );
}

/** Signed-out visitors are sent to log in first (src/proxy.ts) and come back to the form after. */
export function LogThisCarButton({ modelYearId }: { modelYearId: number }) {
  return (
    <Link
      href={routes.logNew(modelYearId)}
      className={buttonClasses({ size: "lg", className: BUTTON_WIDTH })}
    >
      <PlusIcon />
      Log this car
    </Link>
  );
}

async function ViewerLogAction({ modelYearId }: { modelYearId: number }) {
  const user = await getSessionUser();
  if (!user) return <LogThisCarButton modelYearId={modelYearId} />;

  // The session client acts as the signed-in user. One person can log the same model-year more
  // than once (two MX-5s, years apart), so take their newest log of it.
  const supabase = await createSessionClient();
  const { data, error } = await supabase
    .from("ownerships")
    .select("id")
    .eq("user_id", user.id)
    .eq("model_year_id", modelYearId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  // If the check fails, the plain button is still the right answer for most people, so the page
  // carries on rather than showing an error.
  if (error) console.error("Couldn't check for the viewer's log of this car:", error.message);
  if (!data) return <LogThisCarButton modelYearId={modelYearId} />;

  return <AlreadyLogged logId={data.id} modelYearId={modelYearId} />;
}

function AlreadyLogged({ logId, modelYearId }: { logId: string; modelYearId: number }) {
  return (
    <div className="flex flex-col items-start gap-3">
      <p className="flex items-center gap-2 text-sm font-semibold text-success">
        <CheckIcon />
        You&apos;ve logged this
      </p>
      <Link
        href={routes.logEdit(logId)}
        className={buttonClasses({ variant: "secondary", size: "lg", className: BUTTON_WIDTH })}
      >
        Edit your log
      </Link>
      <p className="text-sm text-ink-400">
        Owned another one?{" "}
        <Link
          href={routes.logNew(modelYearId)}
          className="font-medium text-ink-200 underline decoration-ink-600 underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
        >
          Log it too
        </Link>
      </p>
    </div>
  );
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0">
      <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0">
      <path
        d="m3.5 8.5 3 3 6-7"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
