import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { cacheTags } from "@/lib/cache-tags";
import { isSlug, toVehicleType } from "@/lib/data/catalogue";
import { createPublicClient } from "@/lib/supabase/public";
import type { VehicleType } from "@/lib/types";

/**
 * Data for the car picker on the log form: Make → Model → Year.
 *
 * The makes come with the page. A make's models (with their years) are fetched by the browser
 * from GET /api/catalogue/models?make=… when someone picks that make, so the page never ships
 * the whole catalogue (~8,900 model-years) up front.
 *
 * The catalogue only changes when the seed script runs, so both functions keep their result for
 * hours and are tagged `catalogue`.
 */

/** One option in the Make list. */
export type PickerMake = { id: number; name: string; slug: string };

/** One option in the Year list. The value submitted is the model-year's id, not the year. */
export type PickerYear = { modelYearId: number; year: number };

/** One option in the Model list, with its years (newest first). */
export type PickerModel = {
  id: number;
  name: string;
  slug: string;
  vehicleType: VehicleType;
  years: PickerYear[];
};

/** The JSON that GET /api/catalogue/models returns. */
export type PickerModelsResponse = { models: PickerModel[]; error?: string };

/** A–Z that reads naturally: "3 Series" before "328i", "smart" between "Saturn" and "Subaru". */
const byName = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

/** Every make that has at least one model, A–Z. */
export async function getPickerMakes(): Promise<PickerMake[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.catalogue);

  // ~45 makes, each with its model ids embedded so empty makes can be left out.
  const { data, error } = await createPublicClient()
    .from("makes")
    .select("id, name, slug, models(id)");
  if (error) throw new Error(`Couldn't load makes for the car picker: ${error.message}`);

  return data
    .filter((make) => make.models.length > 0)
    .map((make) => ({ id: make.id, name: make.name, slug: make.slug }))
    .sort((a, b) => byName.compare(a.name, b.name));
}

/**
 * Every model of one make (A–Z), each with the years it was sold. Models with no years are left
 * out, since there would be nothing to pick. An unknown make gives an empty list.
 *
 * About limits: PostgREST returns at most 1,000 top-level rows per request. Here the top-level
 * rows are one make's models (Ford, the biggest, has ~100); their years are embedded inside each
 * row, and embedded rows don't count towards that limit.
 */
export async function getPickerModels(makeSlug: string): Promise<PickerModel[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.catalogue);

  if (!isSlug(makeSlug)) return [];

  // `makes!inner` turns the embed into an inner join, so the filter on makes.slug keeps only
  // this make's models (a plain embed would return every model with `makes: null`).
  const { data, error } = await createPublicClient()
    .from("models")
    .select("id, name, slug, vehicle_type, makes!inner(slug), model_years(id, year)")
    .eq("makes.slug", makeSlug);
  if (error) throw new Error(`Couldn't load the models of "${makeSlug}": ${error.message}`);

  return data
    .map((model) => ({
      id: model.id,
      name: model.name,
      slug: model.slug,
      vehicleType: toVehicleType(model.vehicle_type),
      years: model.model_years
        .map((row) => ({ modelYearId: row.id, year: row.year }))
        .sort((a, b) => b.year - a.year),
    }))
    .filter((model) => model.years.length > 0)
    .sort((a, b) => byName.compare(a.name, b.name));
}
