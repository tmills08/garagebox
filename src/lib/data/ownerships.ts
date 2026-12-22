import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { QueryData } from "@supabase/supabase-js";
import { cacheTags } from "@/lib/cache-tags";
import { createPublicClient } from "@/lib/supabase/public";
import type { OwnershipLog, VehicleType } from "@/lib/types";

/**
 * Data access for ownership logs (a logged car + its rating and review). All public, so all
 * cached. Writes happen in Server Actions via the `save_ownership` database function.
 */

/**
 * One query that fetches a log together with its author, vehicle and problem tags.
 * The `name:table(...)` syntax is how Supabase follows foreign keys ("embedding"), e.g.
 * ownerships.user_id → profiles gives each log an `author`.
 */
export const OWNERSHIP_LOG_SELECT = `
  id, owned_from, owned_until, mileage_start, mileage_end, rating, review, created_at,
  author:profiles!inner ( id, username, display_name, avatar_url, is_demo ),
  model_year:model_years!inner (
    id, year, image_url, rating_avg, rating_count, owner_count, review_count,
    model:models!inner ( id, name, slug, vehicle_type, image_url, make:makes!inner ( name, slug ) )
  ),
  problems:ownership_problems ( tag:problem_tags ( slug, label, sort_order ) )
`;

function ownershipLogQuery() {
  return createPublicClient().from("ownerships").select(OWNERSHIP_LOG_SELECT);
}

export type OwnershipLogRow = QueryData<ReturnType<typeof ownershipLogQuery>>[number];

export function toOwnershipLog(row: OwnershipLogRow): OwnershipLog {
  const modelYear = row.model_year;
  const model = modelYear.model;
  return {
    id: row.id,
    ownedFrom: row.owned_from,
    ownedUntil: row.owned_until,
    mileageStart: row.mileage_start,
    mileageEnd: row.mileage_end,
    rating: Number(row.rating),
    review: row.review,
    createdAt: row.created_at,
    author: {
      id: row.author.id,
      username: row.author.username,
      displayName: row.author.display_name ?? row.author.username,
      avatarUrl: row.author.avatar_url,
      isDemo: row.author.is_demo,
    },
    vehicle: {
      modelYearId: modelYear.id,
      year: modelYear.year,
      modelId: model.id,
      modelName: model.name,
      modelSlug: model.slug,
      makeName: model.make.name,
      makeSlug: model.make.slug,
      vehicleType: model.vehicle_type as VehicleType,
      imageUrl: modelYear.image_url ?? model.image_url,
      ratingAvg: modelYear.rating_avg === null ? null : Number(modelYear.rating_avg),
      ratingCount: modelYear.rating_count,
      ownerCount: modelYear.owner_count,
      reviewCount: modelYear.review_count,
    },
    problems: row.problems
      .flatMap((p) => (p.tag ? [p.tag] : []))
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((tag) => ({ slug: tag.slug, label: tag.label })),
  };
}

/** Newest logs across the whole site (home page "Recently logged"). */
export async function getRecentLogs(limit = 12): Promise<OwnershipLog[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.logs);

  const { data, error } = await ownershipLogQuery()
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Couldn't load recent logs: ${error.message}`);
  return data.map(toOwnershipLog);
}

/**
 * The logs of one model-year for its vehicle page: written reviews first (they have the most to
 * tell a buyer), then rating-only logs, each newest first. They're fetched as two lists so a car
 * with hundreds of quick ratings can never push its written reviews off the page.
 */
export async function getLogsForModelYear(modelYearId: number): Promise<OwnershipLog[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.modelYear(modelYearId));

  const [written, ratingOnly] = await Promise.all([
    ownershipLogQuery()
      .eq("model_year_id", modelYearId)
      .not("review", "is", null)
      .order("created_at", { ascending: false })
      .limit(200),
    ownershipLogQuery()
      .eq("model_year_id", modelYearId)
      .is("review", null)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);
  if (written.error) throw new Error(`Couldn't load reviews: ${written.error.message}`);
  if (ratingOnly.error) throw new Error(`Couldn't load ratings: ${ratingOnly.error.message}`);
  return [...written.data, ...ratingOnly.data].map(toOwnershipLog);
}

/** Every log by one user, most recently acquired first (garage page). */
export async function getLogsForUser(userId: string): Promise<OwnershipLog[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.profile(userId));

  const { data, error } = await ownershipLogQuery()
    .eq("user_id", userId)
    .order("owned_from", { ascending: false })
    .limit(500);
  if (error) throw new Error(`Couldn't load garage: ${error.message}`);
  return data.map(toOwnershipLog);
}
