import Link from "next/link";
import { cn, hueFromString } from "@/lib/cn";
import type { MakeSummary } from "@/lib/data/catalogue";
import { pluralize } from "@/lib/format";
import { routes } from "@/lib/routes";

/** Makes grouped under their first letter, in the order given (already A–Z). */
function groupByLetter(makes: MakeSummary[]): [string, MakeSummary[]][] {
  const groups = new Map<string, MakeSummary[]>();
  for (const make of makes) {
    const letter = make.name.charAt(0).toUpperCase();
    const group = groups.get(letter);
    if (group) group.push(make);
    else groups.set(letter, [make]);
  }
  return [...groups.entries()];
}

/**
 * The A–Z of makes on /cars, laid out like an index: a big letter, then that letter's makes.
 * On phones the letter sits above its makes; from tablet width it sits in a column on the left.
 */
export function MakeIndex({ makes, className }: { makes: MakeSummary[]; className?: string }) {
  return (
    <div className={cn("space-y-8 sm:space-y-6", className)}>
      {groupByLetter(makes).map(([letter, group]) => (
        <section
          key={letter}
          aria-labelledby={`makes-${letter}`}
          className="grid gap-3 sm:grid-cols-[3.5rem_minmax(0,1fr)] sm:gap-x-6"
        >
          <h3
            id={`makes-${letter}`}
            className="font-display text-3xl leading-none font-semibold text-ink-600 sm:pt-2 sm:text-4xl"
          >
            {letter}
          </h3>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {group.map((make) => (
              <li key={make.id}>
                <MakeTile make={make} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function MakeTile({ make }: { make: MakeSummary }) {
  const hue = hueFromString(make.name);
  return (
    <Link
      href={routes.make(make.slug)}
      className="group relative isolate block h-full overflow-hidden rounded-lg bg-ink-900 px-4 py-3.5 ring-1 ring-ink-800 transition ring-inset hover:ring-accent/60"
    >
      {/* A faint wash of the make's own colour in the corner, like the car posters. */}
      <span
        aria-hidden="true"
        className="absolute inset-0 -z-10 opacity-70 transition-opacity group-hover:opacity-100"
        style={{
          background: `radial-gradient(90% 120% at 100% 0%, hsl(${hue} 45% 24% / 0.55), transparent 70%)`,
        }}
      />
      <span className="block font-display text-lg leading-tight font-semibold wrap-break-word text-ink-50 group-hover:text-accent-strong">
        {make.name}
      </span>
      <span className="mt-1 block text-xs text-ink-400">{pluralize(make.modelCount, "model")}</span>
    </Link>
  );
}
