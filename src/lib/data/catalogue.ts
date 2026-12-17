import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { cacheTags } from "@/lib/cache-tags";
import { MAX_RATING, MIN_RATING, RATING_STEP } from "@/lib/constants";
import { toVehicleSummary, VEHICLE_COLUMNS } from "@/lib/data/vehicles";
import { createPublicClient } from "@/lib/supabase/public";
import type { VehicleSummary, VehicleType } from "@/lib/types";

/**
 * Data for browsing the catalogue: the /cars pages (makes → models → model-years) and the extra
 * numbers on a vehicle page (the rating breakdown and common problems). All of it is public, so
 * every function is cached with `'use cache'` and tagged per the contract in src/lib/cache-tags.ts.
 *
 * About row limits: PostgREST (the API in front of Postgres) returns at most 1,000 rows per list
 * (Supabase's default `max-rows`) and silently drops the rest. The catalogue has ~8,900
 * model-years and Ford alone ~2,000, so "every model-year of a make" as a plain list would come
 * back cut short. The cap counts each list separately, though: the top-level rows, and each
 * embedded list inside a row. So per-make totals are fetched as ONE make row with its models
 * embedded and each model's years embedded in that (~100 models, at most ~28 years each, all far
 * below the cap), then added up here in TypeScript.
 */

// ---------------------------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------------------------

/** A make in the A–Z list on /cars. */
export type MakeSummary = {
  id: number;
  name: string;
  slug: string;
  modelCount: number;
};

/** Totals across a set of model-years (one model's, or a whole make's). */
export type YearTotals = {
  firstYear: number | null;
  lastYear: number | null;
  yearCount: number;
  /** Owners summed across years (someone who logged two years of a model counts twice). */
  ownerCount: number;
  ratingCount: number;
  /** Average of every rating across the years, or null if nobody has rated any of them. */
  ratingAvg: number | null;
};

/** One model on its make's page. */
export type ModelSummary = YearTotals & {
  id: number;
  name: string;
  slug: string;
  makeName: string;
  makeSlug: string;
  vehicleType: VehicleType;
  imageUrl: string | null;
};

/** A make's page: the make, its models (A–Z) and totals across all of them. */
export type MakeDetail = YearTotals & {
  id: number;
  name: string;
  slug: string;
  models: ModelSummary[];
};

/**
 * Which model a model page is about. Its years come from getModelYears, and the page adds them
 * up with summarizeYears for its header.
 */
export type ModelDetail = {
  id: number;
  name: string;
  slug: string;
  makeName: string;
  makeSlug: string;
  vehicleType: VehicleType;
};

/** One bar of the ratings chart: how many owners gave exactly this rating. */
export type RatingBucket = { rating: number; count: number };

/** A problem owners reported for a model-year, and how many logs mention it. */
export type ProblemCount = { slug: string; label: string; count: number };

// ---------------------------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------------------------

const VEHICLE_TYPES: readonly VehicleType[] = ["car", "suv", "truck", "van"];

/** The database stores the body style as plain text; anything unexpected becomes "car". */
export function toVehicleType(value: string | null | undefined): VehicleType {
  return VEHICLE_TYPES.find((type) => type === value) ?? "car";
}

/**
 * Slugs are lower-case letters and digits joined by single hyphens ("mercedes-benz", "mx-5").
 * Pages check this before querying, so a junk URL is a quick 404 rather than a database trip
 * (and a cache entry) of its own.
 */
export function isSlug(value: string): boolean {
  return value.length <= 100 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

/** A–Z that reads naturally: "3 Series" before "328i", "smart" between "Saturn" and "Subaru". */
const byName = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

/** Every rating someone can give: 1, 1.5, 2 … 5. */
const RATING_VALUES: number[] = Array.from(
  { length: Math.round((MAX_RATING - MIN_RATING) / RATING_STEP) + 1 },
  (_, index) => MIN_RATING + index * RATING_STEP,
);

/** The numbers totals are added up from. A VehicleSummary has all of them. */
type YearStats = Pick<VehicleSummary, "year" | "ownerCount" | "ratingCount" | "ratingAvg">;

type YearRow = {
  year: number;
  owner_count: number;
  rating_count: number;
  rating_avg: number | null;
};

function toYearStats(row: YearRow): YearStats {
  return {
    year: row.year,
    ownerCount: row.owner_count,
    ratingCount: row.rating_count,
    ratingAvg: row.rating_avg === null ? null : Number(row.rating_avg),
  };
}

/**
 * Adds up a set of model-years: first and last year, owners, and the overall average rating.
 * Pure arithmetic (no database), so pages can use it on years they already have.
 */
export function summarizeYears(years: YearStats[]): YearTotals {
  let firstYear: number | null = null;
  let lastYear: number | null = null;
  let ownerCount = 0;
  let ratingCount = 0;
  let ratingSum = 0;

  for (const y of years) {
    firstYear = firstYear === null ? y.year : Math.min(firstYear, y.year);
    lastYear = lastYear === null ? y.year : Math.max(lastYear, y.year);
    ownerCount += y.ownerCount;
    if (y.ratingAvg !== null && y.ratingCount > 0) {
      // Weight each year's average by its number of ratings, so the overall figure is the
      // average of every rating rather than an average of averages.
      ratingCount += y.ratingCount;
      ratingSum += y.ratingAvg * y.ratingCount;
    }
  }

  return {
    firstYear,
    lastYear,
    yearCount: years.length,
    ownerCount,
    ratingCount,
    ratingAvg: ratingCount > 0 ? Math.round((ratingSum / ratingCount) * 100) / 100 : null,
  };
}

// ---------------------------------------------------------------------------------------------
// Browse (/cars)
// ---------------------------------------------------------------------------------------------

/** Every make with at least one model, A–Z, with its model count. */
export async function getMakes(): Promise<MakeSummary[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.catalogue);

  // ~45 makes, each with its model ids embedded (one list per make, well under the row cap).
  const { data, error } = await createPublicClient()
    .from("makes")
    .select("id, name, slug, models(id)");
  if (error) throw new Error(`Couldn't load makes: ${error.message}`);

  return data
    .map((make) => ({
      id: make.id,
      name: make.name,
      slug: make.slug,
      modelCount: make.models.length,
    }))
    .filter((make) => make.modelCount > 0)
    .sort((a, b) => byName.compare(a.name, b.name));
}

/** The model-years the most people have logged ("Most logged" on /cars). Empty until anyone logs. */
export async function getMostLoggedVehicles(limit = 8): Promise<VehicleSummary[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.catalogue, cacheTags.logs);

  const { data, error } = await createPublicClient()
    .from("model_year_details")
    .select(VEHICLE_COLUMNS)
    .gt("owner_count", 0)
    .order("owner_count", { ascending: false })
    .order("rating_count", { ascending: false })
    .order("year", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Couldn't load the most logged cars: ${error.message}`);
  return data.map(toVehicleSummary);
}

// ---------------------------------------------------------------------------------------------
// Make page (/cars/[make])
// ---------------------------------------------------------------------------------------------

/**
 * A make with all its models, each with its year range, owners and average rating, or null if
 * there's no such make. Tagged `logs` because it counts logs across the whole make.
 */
export async function getMakeBySlug(slug: string): Promise<MakeDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.catalogue, cacheTags.logs);

  if (!isSlug(slug)) return null;

  // One make row with its models and their years embedded. Ford is ~100 models and ~2,000
  // model-years, but no single list is anywhere near the 1,000-row cap: one make, ~100 models
  // in it, at most ~28 years in each model.
  const { data, error } = await createPublicClient()
    .from("makes")
    .select(
      "id, name, slug, models(id, name, slug, vehicle_type, image_url, model_years(year, owner_count, rating_count, rating_avg))",
    )
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(`Couldn't load make "${slug}": ${error.message}`);
  if (!data) return null;

  const allYears: YearStats[] = [];
  const models: ModelSummary[] = [];
  for (const model of data.models) {
    const years = model.model_years.map(toYearStats);
    if (years.length === 0) continue; // a model with no years has no page to link to
    allYears.push(...years);
    models.push({
      id: model.id,
      name: model.name,
      slug: model.slug,
      makeName: data.name,
      makeSlug: data.slug,
      vehicleType: toVehicleType(model.vehicle_type),
      imageUrl: model.image_url,
      ...summarizeYears(years),
    });
  }
  models.sort((a, b) => byName.compare(a.name, b.name));

  return { id: data.id, name: data.name, slug: data.slug, models, ...summarizeYears(allYears) };
}

// ---------------------------------------------------------------------------------------------
// Model page (/cars/[make]/[model])
// ---------------------------------------------------------------------------------------------

/**
 * The model at /cars/[make]/[model], or null if there's no such model. Names and slugs only:
 * no stats, so only the `catalogue` tag (the page's numbers come from getModelYears, which is
 * tagged model(id) and refreshes when someone logs one of its years).
 *
 * It reads the model-years view, so a model with no years counts as "not found": its page would
 * have nothing to show, and the make page doesn't link to it either.
 */
export async function getModelBySlugs(
  makeSlug: string,
  modelSlug: string,
): Promise<ModelDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.catalogue);

  if (!isSlug(makeSlug) || !isSlug(modelSlug)) return null;

  // Every year of a model repeats the same names, so any one row will do.
  const { data, error } = await createPublicClient()
    .from("model_year_details")
    .select("model_id, model_name, model_slug, make_name, make_slug, vehicle_type")
    .eq("make_slug", makeSlug)
    .eq("model_slug", modelSlug)
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`Couldn't load model "${makeSlug}/${modelSlug}": ${error.message}`);
  if (!data) return null;

  return {
    id: data.model_id,
    name: data.model_name,
    slug: data.model_slug,
    makeName: data.make_name,
    makeSlug: data.make_slug,
    vehicleType: toVehicleType(data.vehicle_type),
  };
}

/**
 * Every year of one model, newest first: the grid on its model page, and the "Other years"
 * strip on a vehicle page. At most ~28 rows, one per year the model was sold.
 */
export async function getModelYears(modelId: number): Promise<VehicleSummary[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.catalogue, cacheTags.model(modelId));

  const { data, error } = await createPublicClient()
    .from("model_year_details")
    .select(VEHICLE_COLUMNS)
    .eq("model_id", modelId)
    .order("year", { ascending: false });
  if (error) throw new Error(`Couldn't load the years of model ${modelId}: ${error.message}`);
  return data.map(toVehicleSummary);
}

// ---------------------------------------------------------------------------------------------
// Vehicle page (/cars/[make]/[model]/[year])
// ---------------------------------------------------------------------------------------------

/** How many owners gave each rating, for all nine steps from 1 to 5 (zeros included). */
export async function getRatingBreakdown(modelYearId: number): Promise<RatingBucket[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.catalogue, cacheTags.modelYear(modelYearId));

  const { data, error } = await createPublicClient()
    .from("model_year_rating_counts")
    .select("rating, rating_count")
    .eq("model_year_id", modelYearId);
  if (error) throw new Error(`Couldn't load the ratings breakdown: ${error.message}`);

  const counts = new Map<number, number>();
  for (const row of data) counts.set(Number(row.rating), row.rating_count ?? 0);
  return RATING_VALUES.map((rating) => ({ rating, count: counts.get(rating) ?? 0 }));
}

/** The problems owners reported for a model-year, most reported first. */
export async function getProblemCounts(modelYearId: number): Promise<ProblemCount[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.catalogue, cacheTags.modelYear(modelYearId), cacheTags.problemTags);

  const { data, error } = await createPublicClient()
    .from("model_year_problem_counts")
    .select("slug, label, report_count")
    .eq("model_year_id", modelYearId)
    .order("report_count", { ascending: false })
    .order("label");
  if (error) throw new Error(`Couldn't load reported problems: ${error.message}`);
  return data.map((row) => ({ slug: row.slug, label: row.label, count: row.report_count ?? 0 }));
}
