import Link from "next/link";
import { Suspense } from "react";
import { UserMenu, UserMenuSkeleton } from "@/components/layout/user-menu";
import { Logo } from "@/components/logo";
import { SearchBox } from "@/components/search/search-box";
import { routes } from "@/lib/routes";

/**
 * On phones the search box drops to its own full-width row under the logo; from tablet width
 * up everything sits on one line.
 */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-ink-800 bg-ink-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-3 px-4 py-3 sm:px-6">
        <Logo />
        <nav aria-label="Main" className="hidden sm:block">
          <Link
            href={routes.browse()}
            className="text-sm font-medium text-ink-300 transition-colors hover:text-ink-50"
          >
            Browse cars
          </Link>
        </nav>
        <SearchBox className="order-last w-full md:order-none md:ml-auto md:w-72 lg:w-80" />
        <div className="ml-auto md:ml-0">
          <Suspense fallback={<UserMenuSkeleton />}>
            <UserMenu />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
