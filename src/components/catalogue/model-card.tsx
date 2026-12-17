import Link from "next/link";
import { CarPoster } from "@/components/car-poster";
import { formatYearRange } from "@/components/catalogue/labels";
import { StarRating } from "@/components/star-rating";
import { cn } from "@/lib/cn";
import type { ModelSummary } from "@/lib/data/catalogue";
import { formatRating, pluralize } from "@/lib/format";
import { routes } from "@/lib/routes";

/** A model in a grid ("Most logged" on a make's page): artwork, name, years, rating, owners. */
export function ModelCard({ model, className }: { model: ModelSummary; className?: string }) {
  return (
    <Link href={routes.model(model.makeSlug, model.slug)} className={cn("group block", className)}>
      <CarPoster
        makeName={model.makeName}
        modelName={model.name}
        vehicleType={model.vehicleType}
        imageUrl={model.imageUrl}
        className="transition duration-200 group-hover:ring-2 group-hover:ring-accent/70"
      />
      <div className="mt-3">
        <p className="text-[11px] font-semibold tracking-[0.16em] text-ink-400 uppercase">
          {formatYearRange(model.firstYear, model.lastYear)}
        </p>
        <h3 className="mt-0.5 font-display text-lg leading-snug text-ink-50 group-hover:text-accent-strong">
          {model.name}
        </h3>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <StarRating rating={model.ratingAvg} size="sm" />
          <span className="font-medium text-ink-100 tabular-nums">
            {formatRating(model.ratingAvg)}
          </span>
          <span className="text-ink-600" aria-hidden="true">
            ·
          </span>
          <span className="text-ink-400">{pluralize(model.ownerCount, "owner")}</span>
        </div>
      </div>
    </Link>
  );
}
