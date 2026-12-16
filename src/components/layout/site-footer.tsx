import Link from "next/link";
import { Logo } from "@/components/logo";
import { routes } from "@/lib/routes";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-ink-800 bg-ink-900/40">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-ink-400">
            Honest long-term reviews from the people who actually owned the car.
          </p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-8 gap-y-3 text-sm text-ink-300">
          <Link href={routes.browse()} className="hover:text-ink-50">
            Browse cars
          </Link>
          <Link href={routes.logNew()} className="hover:text-ink-50">
            Log a car
          </Link>
          <Link href={routes.signup()} className="hover:text-ink-50">
            Join Garagebox
          </Link>
        </nav>
      </div>
      <p className="mx-auto max-w-6xl px-4 pb-8 text-xs text-ink-500 sm:px-6">
        Makes, models and years come from the NHTSA vPIC database. Garagebox isn&apos;t affiliated
        with any car maker.
      </p>
    </footer>
  );
}
