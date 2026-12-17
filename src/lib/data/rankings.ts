import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { cacheTags } from "@/lib/cache-tags";
import { MIN_RATINGS_FOR_RANKING } from "@/lib/constants";
import { toVehicleSummary, VEHICLE_COLUMNS } from "@/lib/data/vehicles";
import { createPublicClient } from "@/lib/supabase/public";
import type { VehicleSummary } from "@/lib/types";

/**
 * Site-wide rankings and counts for the home page. They span every log on the site, so they're
 * tagged `logs`: whenever anyone saves, edits or deletes a log, these refresh.
 */

/**
 * The best-rated model-years. Ranked by `rating_score`, a weighted average that treats every
 * model-year as if it started with two extra 3-star ratings, so a single 5-star review can't beat
 * twenty 4.5-star ones (docs/Decisions/Highest rated uses a weighted score.md). Ties go to the
 * model-year with more ratings. Model-years with fewer than MIN_RATINGS_FOR_RANKING ratings are
 * left out altogether.
 */
export async function getTopRatedVehicles(limit = 8): Promise<VehicleSummary[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.logs);

  const { data, error } = await createPublicClient()
    .from("model_year_details")
    .select(VEHICLE_COLUMNS)
    .gte("rating_count", MIN_RATINGS_FOR_RANKING)
    .order("rating_score", { ascending: false, nullsFirst: false })
    .order("rating_count", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Couldn't load the highest rated cars: ${error.message}`);
  return data.map(toVehicleSummary);
}

export type SiteStats = {
  /** Every log on the site. */
  carsLogged: number;
  /** People who have logged at least one car. */
  owners: number;
  /** Model-years with at least one rating. */
  modelYearsRated: number;
};

/** The numbers in the home page's stats line. */
export async function getSiteStats(): Promise<SiteStats> {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.logs);

  const supabase = createPublicClient();
  // `head: true` asks only for the count, not the rows. `ownerships!inner(id)` keeps just the
  // profiles that have at least one log (an "inner join"), so members who never logged a car
  // aren't counted as owners.
  const [logs, owners, rated] = await Promise.all([
    supabase.from("ownerships").select("id", { count: "exact", head: true }),
    supabase.from("profiles").select("id, ownerships!inner(id)", { count: "exact", head: true }),
    supabase.from("model_years").select("id", { count: "exact", head: true }).gt("rating_count", 0),
  ]);

  const error = logs.error ?? owners.error ?? rated.error;
  if (error) throw new Error(`Couldn't load site stats: ${error.message}`);

  return {
    carsLogged: logs.count ?? 0,
    owners: owners.count ?? 0,
    modelYearsRated: rated.count ?? 0,
  };
}
