import Link from "next/link";
import { formatYearRange } from "@/components/catalogue/labels";
import { StarRating } from "@/components/star-rating";
import { cn } from "@/lib/cn";
import type { ModelSummary } from "@/lib/data/catalogue";
import { formatRating, pluralize } from "@/lib/format";
import { routes } from "@/lib/routes";

/**
 * A compact A–Z list of models: name and years on one line, rating and owners underneath. Denser
 * than poster cards, which matters for makes like BMW with a hundred-odd entries.
 */
export function ModelList({ models, className }: { models: ModelSummary[]; className?: string }) {
  return (
    <ul className={cn("grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3", className)}>
      {models.map((model) => (
        <li key={model.id} className="border-b border-ink-800">
          <Link
            href={routes.model(model.makeSlug, model.slug)}
            className="group flex items-baseline justify-between gap-4 py-3"
          >
            <span className="min-w-0">
              <span className="block font-display text-lg leading-snug wrap-break-word text-ink-50 group-hover:text-accent-strong">
                {model.name}
              </span>
              <span className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-ink-400">
                {model.ratingAvg !== null && (
                  <>
                    <StarRating rating={model.ratingAvg} size="xs" />
                    <span aria-hidden="true" className="font-medium text-ink-200 tabular-nums">
                      {formatRating(model.ratingAvg)}
                    </span>
                    <span aria-hidden="true" className="text-ink-600">
                      ·
                    </span>
                  </>
                )}
                <span>
                  {model.ownerCount > 0 ? pluralize(model.ownerCount, "owner") : "No logs yet"}
                </span>
              </span>
            </span>
            <span className="shrink-0 text-sm text-ink-400 tabular-nums">
              {formatYearRange(model.firstYear, model.lastYear)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
