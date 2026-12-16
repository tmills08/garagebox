import { cn } from "@/lib/cn";

/**
 * Site-wide search. PLACEHOLDER: the search feature replaces this with the autocomplete
 * version. Without JavaScript it still works as a normal form that opens /search?q=…
 */
export function SearchBox({ className }: { className?: string }) {
  return (
    <form action="/search" role="search" className={cn("relative", className)}>
      <label htmlFor="site-search" className="sr-only">
        Search cars
      </label>
      <input
        id="site-search"
        name="q"
        type="search"
        autoComplete="off"
        placeholder="Search make, model or year…"
        className="h-9 w-full rounded-full bg-ink-800 px-4 text-sm text-ink-50 ring-1 ring-ink-700 ring-inset placeholder:text-ink-500 focus:ring-2 focus:ring-accent focus:outline-none"
      />
    </form>
  );
}
