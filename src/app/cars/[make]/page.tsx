import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BODY_STYLE_ORDER, bodyStyleLabel, formatYearRange } from "@/components/catalogue/labels";
import { ModelCard } from "@/components/catalogue/model-card";
import { ModelList } from "@/components/catalogue/model-list";
import { PageHeader } from "@/components/catalogue/page-header";
import { SectionCount } from "@/components/catalogue/section-count";
import { MakePageSkeleton } from "@/components/catalogue/skeletons";
import { RatingStatValue, StatList, type Stat } from "@/components/catalogue/stat-list";
import { EmptyState } from "@/components/empty-state";
import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/section-heading";
import { getMakeBySlug, isSlug, type MakeDetail, type ModelSummary } from "@/lib/data/catalogue";
import { formatNumber } from "@/lib/format";
import { routes } from "@/lib/routes";
import type { VehicleType } from "@/lib/types";

/** Models in the "Most logged" row: one row of four on desktop. */
const MOST_LOGGED_SHOWN = 4;

/**
 * A make's page: /cars/mazda. Its models grouped by body style, plus the ones owners log most.
 *
 * There's no generateStaticParams (the database can be empty at build time), so `params` is
 * request-time data: the page sends its column and a skeleton at once, and <Make> awaits
 * `params` inside <Suspense>. getMakeBySlug() is cached and tagged `catalogue` and `logs`, so
 * the owner counts and ratings refresh whenever anyone saves a log.
 */
export async function generateMetadata({ params }: PageProps<"/cars/[make]">): Promise<Metadata> {
  const { make: slug } = await params;
  const make = isSlug(slug) ? await getMakeBySlug(slug) : null;
  if (!make) return { title: "Make not found" };

  return {
    title: `${make.name} reviews by model`,
    description: `Every ${make.name} model in Garagebox, with ratings and long-term reviews from the people who owned them.`,
  };
}

export default function MakePage({ params }: PageProps<"/cars/[make]">) {
  return (
    <Container className="py-10 sm:py-14">
      <Suspense fallback={<MakePageSkeleton />}>
        <Make params={params} />
      </Suspense>
    </Container>
  );
}

async function Make({ params }: { params: Promise<{ make: string }> }) {
  const { make: slug } = await params;
  // Junk in the URL is a 404 straight away, without a database trip or a cache entry of its own.
  if (!isSlug(slug)) notFound();
  const make = await getMakeBySlug(slug);
  if (!make) notFound();

  const mostLogged = mostLoggedModels(make.models, MOST_LOGGED_SHOWN);

  return (
    <div className="space-y-14 sm:space-y-16">
      <PageHeader
        breadcrumbs={[{ label: "Cars", href: routes.browse() }, { label: make.name }]}
        title={make.name}
      >
        <StatList stats={makeStats(make)} className="mt-8" />
      </PageHeader>

      {mostLogged.length > 0 && (
        <section aria-labelledby="make-most-logged">
          <SectionHeading id="make-most-logged" title="Most logged" />
          <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-4">
            {mostLogged.map((model) => (
              <li key={model.id}>
                <ModelCard model={model} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {make.models.length === 0 ? (
        <EmptyState title="No models listed yet">
          Nothing from {make.name} has made it into the catalogue so far.
        </EmptyState>
      ) : (
        byBodyStyle(make.models).map(({ type, models }) => (
          <section key={type} aria-labelledby={`make-${type}`}>
            <SectionHeading
              id={`make-${type}`}
              title={bodyStyleLabel(type, true)}
              aside={<SectionCount value={models.length} noun="model" />}
            />
            <ModelList models={models} />
          </section>
        ))
      )}
    </div>
  );
}

/** "26 models · 2000–2027 · 34 owners · 4.2★ average" (no average until someone rates one). */
function makeStats(make: MakeDetail): Stat[] {
  const stats: Stat[] = [
    {
      label: make.models.length === 1 ? "Model" : "Models",
      value: formatNumber(make.models.length),
    },
  ];
  const years = formatYearRange(make.firstYear, make.lastYear);
  if (years) stats.push({ label: "Years", value: years });
  stats.push({
    label: make.ownerCount === 1 ? "Owner" : "Owners",
    value: formatNumber(make.ownerCount),
  });
  if (make.ratingAvg !== null) {
    stats.push({ label: "Average", value: <RatingStatValue rating={make.ratingAvg} /> });
  }
  return stats;
}

/** The models with the most owners, most first. Empty until somebody logs one. */
function mostLoggedModels(models: ModelSummary[], count: number): ModelSummary[] {
  return models
    .filter((model) => model.ownerCount > 0)
    .sort((a, b) => b.ownerCount - a.ownerCount || b.ratingCount - a.ratingCount)
    .slice(0, count);
}

/** Models split by body style (cars, SUVs, trucks, then vans), each group still A–Z. */
function byBodyStyle(models: ModelSummary[]): { type: VehicleType; models: ModelSummary[] }[] {
  return BODY_STYLE_ORDER.map((type) => ({
    type,
    models: models.filter((model) => model.vehicleType === type),
  })).filter((group) => group.models.length > 0);
}
