"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import type { DeleteLogState, OwnershipFormState } from "@/components/log/ownership-fields";
import { getSessionUser, getViewer } from "@/lib/auth";
import { cacheTags, tagsAfterLogChange } from "@/lib/cache-tags";
import { getVehicleById } from "@/lib/data/vehicles";
import { routes } from "@/lib/routes";
import { createSessionClient } from "@/lib/supabase/server";
import { isUuid, parseOwnership, readOwnershipForm } from "@/lib/validation/ownership";

const NOT_YOURS = "That log doesn't exist or isn't yours.";
const SAVE_FAILED = "We couldn't save your log. Please try again.";
const DELETE_FAILED = "We couldn't delete this log. Please try again.";

/** One text field from the form ("" if it's missing). */
function readText(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

/** Where to come back to after logging in: the edit page for a real log id, otherwise /log. */
function returnPath(ownershipId: string): string {
  return isUuid(ownershipId) ? routes.logEdit(ownershipId) : routes.logNew();
}

/**
 * Every cache tag to refresh after a log of this model-year changes (see tagsAfterLogChange).
 * If the car can't be found, it still refreshes everything that doesn't need its model id.
 */
async function tagsForLogOf(modelYearId: number, userId: string): Promise<string[]> {
  const vehicle = await getVehicleById(modelYearId);
  if (vehicle) return tagsAfterLogChange({ modelYearId, modelId: vehicle.modelId, userId });
  return [cacheTags.modelYear(modelYearId), cacheTags.logs, cacheTags.profile(userId)];
}

/**
 * Creates a log, or updates one when the form carries an `ownershipId`. On success it refreshes
 * the cached pages that show the log and goes to the car's page, scrolled to the new review.
 * Otherwise it returns the errors along with what was submitted, so the form keeps it all.
 */
export async function saveOwnership(
  _previous: OwnershipFormState,
  formData: FormData,
): Promise<OwnershipFormState> {
  const ownershipId = readText(formData, "ownershipId");
  const editing = ownershipId !== "";

  // A Server Action is a public endpoint: check who is calling every time, and never trust the
  // form to say whose log this is.
  const user = await getSessionUser();
  if (!user) redirect(routes.login(returnPath(ownershipId)));

  const values = readOwnershipForm(formData);
  if (editing && !isUuid(ownershipId)) return { values, message: NOT_YOURS };

  // Server Actions run per request, so reading the clock here is fine. UTC matches the
  // database's current_date, which save_ownership checks against.
  const today = new Date().toISOString().slice(0, 10);
  const parsed = parseOwnership(values, today);
  if (!parsed.success) return { values, errors: parsed.errors };
  const log = parsed.data;

  const vehicle = await getVehicleById(log.modelYearId);
  if (!vehicle) {
    return { values, errors: { modelYearId: ["We couldn't find that car. Pick it again."] } };
  }
  // Cars go on sale the year before their model year (save_ownership checks this too).
  if (Number(log.ownedFrom.slice(0, 4)) < vehicle.year - 1) {
    return {
      values,
      errors: {
        ownedFrom: [`A ${vehicle.year} model wasn't on sale before ${vehicle.year - 1}.`],
      },
    };
  }

  const supabase = await createSessionClient();

  // When editing, find which car the log was about before. If that changes, the old car's
  // pages list this log too and need refreshing as well.
  let previousModelYearId: number | null = null;
  if (editing) {
    const { data: existing, error } = await supabase
      .from("ownerships")
      .select("model_year_id")
      .eq("id", ownershipId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (error) {
      console.error("Couldn't look up the log being edited:", error.message);
      return { values, message: SAVE_FAILED };
    }
    if (!existing) return { values, message: NOT_YOURS };
    previousModelYearId = existing.model_year_id;
  }

  // One database function saves the log and its problem tags in a single transaction, as the
  // signed-in user, so row-level security still applies. Optional arguments that are left out
  // (undefined) become null in the database.
  const { data: savedId, error } = await supabase.rpc("save_ownership", {
    p_model_year_id: log.modelYearId,
    p_owned_from: log.ownedFrom,
    p_owned_until: log.ownedUntil ?? undefined,
    p_mileage_start: log.mileageStart ?? undefined,
    p_mileage_end: log.mileageEnd ?? undefined,
    p_rating: log.rating,
    p_review: log.review ?? undefined,
    p_problem_slugs: log.problems,
    p_ownership_id: editing ? ownershipId : undefined,
  });

  if (error) {
    // 22023 ("invalid parameter value") carries a message written for people, such as
    // "Ownership dates can't be in the future." P0002 means no log with that id is yours.
    if (error.code === "22023") return { values, message: error.message };
    if (error.code === "P0002") return { values, message: NOT_YOURS };
    console.error("save_ownership failed:", error.code, error.message);
    return { values, message: SAVE_FAILED };
  }

  // Refresh every cached page that shows this log: the car's page, its model's page, site-wide
  // lists and the garage. An edit that moved the log to another car refreshes the old car too.
  const tags = new Set(
    tagsAfterLogChange({
      modelYearId: vehicle.modelYearId,
      modelId: vehicle.modelId,
      userId: user.id,
    }),
  );
  if (previousModelYearId !== null && previousModelYearId !== vehicle.modelYearId) {
    for (const tag of await tagsForLogOf(previousModelYearId, user.id)) tags.add(tag);
  }
  for (const tag of tags) updateTag(tag);

  // redirect() works by throwing, so it comes last and outside any try/catch.
  redirect(`${routes.vehicle(vehicle)}#log-${savedId}`);
}

/** Deletes one of your logs, refreshes the pages that showed it, and goes to your garage. */
export async function deleteOwnership(
  _previous: DeleteLogState,
  formData: FormData,
): Promise<DeleteLogState> {
  const ownershipId = readText(formData, "ownershipId");

  const user = await getSessionUser();
  if (!user) redirect(routes.login(returnPath(ownershipId)));
  if (!isUuid(ownershipId)) return { message: NOT_YOURS };

  // Row-level security only lets people delete their own logs, so someone else's id simply
  // deletes nothing. `.select()` returns the deleted row, which says which car to refresh.
  const supabase = await createSessionClient();
  const { data, error } = await supabase
    .from("ownerships")
    .delete()
    .eq("id", ownershipId)
    .select("model_year_id");
  if (error) {
    console.error("Couldn't delete log:", error.message);
    return { message: DELETE_FAILED };
  }
  const deleted = data[0];
  if (!deleted) return { message: NOT_YOURS };

  for (const tag of await tagsForLogOf(deleted.model_year_id, user.id)) updateTag(tag);

  const viewer = await getViewer();
  redirect(viewer ? routes.garage(viewer.username) : routes.home());
}
