import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { formatYearRange } from "@/components/catalogue/labels";
import { ModelHighlights } from "@/components/catalogue/model-highlights";
import { PageHeader } from "@/components/catalogue/page-header";
import { SectionCount } from "@/components/catalogue/section-count";
import { ModelPageSkeleton } from "@/components/catalogue/skeletons";
import { RatingStatValue, StatList, type Stat } from "@/components/catalogue/stat-list";
import { VehicleGrid } from "@/components/catalogue/vehicle-grid";
import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/section-heading";
import {
  getModelBySlugs,
  getModelYears,
  isSlug,
  summarizeYears,
  type YearTotals,
} from "@/lib/data/catalogue";
import { formatNumber } from "@/lib/format";
import { routes } from "@/lib/routes";

/**
 * A model's page: /cars/mazda/mx-5. Every year of the model as a poster card, newest first, with
 * the best-rated and most-logged years picked out at the top.
 *
 * As on the make page, `params` is awaited inside <Suspense>, behind a skeleton. getModelBySlugs()
 * (tagged `catalogue`) says which model it is; getModelYears() (tagged `catalogue` and model(id))
 * brings the years and their stats, so saving a log for any year of this model refreshes the
 * page. The header's totals are added up from those years, with no extra query.
 */
export async function generateMetadata({
  params,
}: PageProps<"/cars/[make]/[model]">): Promise<Metadata> {
  const { make: makeSlug, model: modelSlug } = await params;
  const model =
    isSlug(makeSlug) && isSlug(modelSlug) ? await getModelBySlugs(makeSlug, modelSlug) : null;
  if (!model) return { title: "Model not found" };

  const name = `${model.makeName} ${model.name}`;
  return {
    title: `${name} reviews by year`,
    description: `Ratings and long-term reviews for every year of the ${name}, from the people who owned one. Find out which year to buy.`,
  };
}

export default function ModelPage({ params }: PageProps<"/cars/[make]/[model]">) {
  return (
    <Container className="py-10 sm:py-14">
      <Suspense fallback={<ModelPageSkeleton />}>
        <Model params={params} />
      </Suspense>
    </Container>
  );
}

async function Model({ params }: { params: Promise<{ make: string; model: string }> }) {
  const { make: makeSlug, model: modelSlug } = await params;
  // Junk in the URL is a 404 straight away, without a database trip or a cache entry of its own.
  if (!isSlug(makeSlug) || !isSlug(modelSlug)) notFound();
  const model = await getModelBySlugs(makeSlug, modelSlug);
  if (!model) notFound();

  const years = await getModelYears(model.id); // newest first
  // Only possible if the catalogue changed between the two (cached) reads.
  if (years.length === 0) notFound();
  const totals = summarizeYears(years);

  return (
    <div className="space-y-14 sm:space-y-16">
      <PageHeader
        breadcrumbs={[
          { label: "Cars", href: routes.browse() },
          { label: model.makeName, href: routes.make(model.makeSlug) },
          { label: model.name },
        ]}
        // The make sits above the name on screen; screen readers get it as part of the heading.
        eyebrow={<span aria-hidden="true">{model.makeName}</span>}
        title={
          <>
            <span className="sr-only">{model.makeName} </span>
            {model.name}
          </>
        }
      >
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-300">
          Pick a year to see what owners make of it.
        </p>
        <StatList stats={modelStats(totals)} className="mt-8" />
      </PageHeader>

      {/* Top rated and most logged years; renders nothing until there are logs to go on. */}
      <ModelHighlights years={years} />

      <section aria-labelledby="model-years">
        <SectionHeading
          id="model-years"
          title="Every year"
          aside={<SectionCount value={years.length} noun="year" />}
        />
        <VehicleGrid vehicles={years} />
      </section>
    </div>
  );
}

/** "2000–2026 · 34 owners · 4.2★ average" (no average until someone rates one). */
function modelStats(totals: YearTotals): Stat[] {
  const stats: Stat[] = [];
  const range = formatYearRange(totals.firstYear, totals.lastYear);
  if (range) stats.push({ label: totals.yearCount === 1 ? "Year" : "Years", value: range });
  stats.push({
    label: totals.ownerCount === 1 ? "Owner" : "Owners",
    value: formatNumber(totals.ownerCount),
  });
  if (totals.ratingAvg !== null) {
    stats.push({ label: "Average", value: <RatingStatValue rating={totals.ratingAvg} /> });
  }
  return stats;
}
