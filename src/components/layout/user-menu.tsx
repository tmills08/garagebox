import Link from "next/link";
import { UserDropdown } from "@/components/layout/user-dropdown";
import { buttonClasses } from "@/components/ui/button";
import { getViewer } from "@/lib/auth";
import { routes } from "@/lib/routes";

/**
 * The right-hand side of the header. Reads the login cookie, so the header renders it inside
 * <Suspense>: the rest of the page can be prerendered and this part streams in per visitor.
 */
export async function UserMenu() {
  const viewer = await getViewer();

  if (!viewer) {
    return (
      <div className="flex items-center gap-1">
        <Link href={routes.login()} className={buttonClasses({ variant: "ghost", size: "sm" })}>
          Log in
        </Link>
        <Link href={routes.signup()} className={buttonClasses({ size: "sm" })}>
          Sign up
        </Link>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Link
        href={routes.logNew()}
        className={buttonClasses({ size: "sm", className: "px-2.5 sm:px-3" })}
        aria-label="Log a car"
      >
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
          <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <span className="hidden sm:inline">Log a car</span>
      </Link>
      <UserDropdown viewer={viewer} />
    </div>
  );
}

export function UserMenuSkeleton() {
  return <div className="h-8 w-36 animate-pulse rounded-md bg-ink-800" aria-hidden="true" />;
}
