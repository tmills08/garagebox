import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { cacheTags } from "@/lib/cache-tags";
import { createPublicClient } from "@/lib/supabase/public";
import type { Tables } from "@/lib/supabase/database.types";
import type { VehicleSummary, VehicleType } from "@/lib/types";

/**
 * Data access for the vehicle catalogue. Every function here is PUBLIC data, so it uses
 * `'use cache'`: Next.js keeps the result and reuses it for every visitor until the cache
 * expires (`cacheLife`) or a Server Action calls `updateTag` with one of its tags.
 */

/** Columns of the model_year_details view that make up a VehicleSummary. */
export const VEHICLE_COLUMNS =
  "model_year_id, year, model_id, model_name, model_slug, make_name, make_slug, vehicle_type, image_url, rating_avg, rating_count, owner_count, review_count";

type VehicleRow = Pick<
  Tables<"model_year_details">,
  | "model_year_id"
  | "year"
  | "model_id"
  | "model_name"
  | "model_slug"
  | "make_name"
  | "make_slug"
  | "vehicle_type"
  | "image_url"
  | "rating_avg"
  | "rating_count"
  | "owner_count"
  | "review_count"
>;

export function toVehicleSummary(row: VehicleRow): VehicleSummary {
  return {
    modelYearId: row.model_year_id,
    year: row.year,
    modelId: row.model_id,
    modelName: row.model_name,
    modelSlug: row.model_slug,
    makeName: row.make_name,
    makeSlug: row.make_slug,
    vehicleType: row.vehicle_type as VehicleType,
    imageUrl: row.image_url,
    ratingAvg: row.rating_avg === null ? null : Number(row.rating_avg),
    ratingCount: row.rating_count,
    ownerCount: row.owner_count,
    reviewCount: row.review_count,
  };
}

/** The model-year at /cars/[make]/[model]/[year], or null if there's no such car. */
export async function getVehicleBySlugs(
  makeSlug: string,
  modelSlug: string,
  year: number,
): Promise<VehicleSummary | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.catalogue);

  if (!Number.isInteger(year)) return null;
  const { data, error } = await createPublicClient()
    .from("model_year_details")
    .select(VEHICLE_COLUMNS)
    .eq("make_slug", makeSlug)
    .eq("model_slug", modelSlug)
    .eq("year", year)
    .maybeSingle();
  if (error) throw new Error(`Couldn't load vehicle: ${error.message}`);
  if (!data) return null;

  cacheTag(cacheTags.modelYear(data.model_year_id));
  return toVehicleSummary(data);
}

/** A model-year by id (e.g. from ?vehicle=123 on the log form), or null. */
export async function getVehicleById(modelYearId: number): Promise<VehicleSummary | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(cacheTags.catalogue, cacheTags.modelYear(modelYearId));

  if (!Number.isInteger(modelYearId)) return null;
  const { data, error } = await createPublicClient()
    .from("model_year_details")
    .select(VEHICLE_COLUMNS)
    .eq("model_year_id", modelYearId)
    .maybeSingle();
  if (error) throw new Error(`Couldn't load vehicle: ${error.message}`);
  return data ? toVehicleSummary(data) : null;
}
