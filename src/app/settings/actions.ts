"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { PROFILE_LIMITS } from "@/components/settings/profile-fields";
import { requireUser } from "@/lib/auth";
import { cacheTags } from "@/lib/cache-tags";
import { routes } from "@/lib/routes";
import { createSessionClient } from "@/lib/supabase/server";
import { usernameSchema } from "@/lib/validation/username";

/** What the settings form submits. Every field is text; an empty field means "not set". */
export type ProfileFormValues = {
  displayName: string;
  username: string;
  bio: string;
  location: string;
};

/** What the action sends back to the form (it's the `state` from useActionState). */
export type ProfileFormState = {
  /** What to show in the fields afterwards: React resets uncontrolled fields after an action. */
  values?: ProfileFormValues;
  errors?: Partial<Record<keyof ProfileFormValues, string[]>>;
  message?: string;
  tone?: "success" | "error";
};

const tooLong = (max: number) => `Keep it to ${max} characters or fewer.`;

const profileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .max(PROFILE_LIMITS.displayName, tooLong(PROFILE_LIMITS.displayName)),
  username: usernameSchema,
  bio: z.string().trim().max(PROFILE_LIMITS.bio, tooLong(PROFILE_LIMITS.bio)),
  location: z.string().trim().max(PROFILE_LIMITS.location, tooLong(PROFILE_LIMITS.location)),
});

/**
 * One text field from the form. Browsers send a textarea's line breaks as "\r\n"; turn them back
 * into "\n" so each counts as one character, the same as the bio counter in the form.
 */
function readText(formData: FormData, name: keyof ProfileFormValues): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.replace(/\r\n?/g, "\n") : "";
}

/** An empty field is stored as null ("not set"), which also suits the database's length checks. */
function orNull(value: string): string | null {
  return value === "" ? null : value;
}

const SAVE_FAILED: Pick<ProfileFormState, "message" | "tone"> = {
  message: "We couldn't save your profile. Please try again.",
  tone: "error",
};

/** Saves the signed-in user's display name, username, bio and location. */
export async function updateProfile(
  _previous: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  // A Server Action is a public endpoint, so check who is calling every time. Never trust the
  // form to say whose profile this is.
  const user = await requireUser(routes.settings());

  const values: ProfileFormValues = {
    displayName: readText(formData, "displayName"),
    username: readText(formData, "username"),
    bio: readText(formData, "bio"),
    location: readText(formData, "location"),
  };

  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) {
    return { values, errors: z.flattenError(parsed.error).fieldErrors };
  }
  const profile = parsed.data;

  const supabase = await createSessionClient();

  // Before saving, look up the current username (to spot a rename) and the model-years this
  // person has logged (their name appears on those car pages, so they need refreshing too).
  const [current, logged] = await Promise.all([
    supabase.from("profiles").select("username").eq("id", user.id).single(),
    supabase.from("ownerships").select("model_year_id").eq("user_id", user.id),
  ]);
  if (current.error || !current.data || logged.error || !logged.data) {
    return { values, ...SAVE_FAILED };
  }

  // The session client acts as the user: row-level security limits this to their own row, and
  // the column grants to exactly these four columns (docs/Architecture/Security.md).
  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: orNull(profile.displayName),
      username: profile.username,
      bio: orNull(profile.bio),
      location: orNull(profile.location),
    })
    .eq("id", user.id);

  if (error) {
    // 23505 is Postgres's "unique violation": someone else already has this username.
    if (error.code === "23505") {
      return { values, errors: { username: ["That username is taken. Try another."] } };
    }
    console.error("Couldn't update profile:", error.message);
    return { values, ...SAVE_FAILED };
  }

  // Refresh every cached page that shows this profile: the garage, site-wide lists (the home
  // page's review cards show the author's name) and each car page with one of their logs.
  updateTag(cacheTags.profile(user.id));
  updateTag(cacheTags.logs);
  for (const modelYearId of new Set(logged.data.map((row) => row.model_year_id))) {
    updateTag(cacheTags.modelYear(modelYearId));
  }

  if (profile.username !== current.data.username) {
    const newGarage = routes.garage(profile.username);
    // Someone may have opened the new address while it was still empty; forget that cached miss.
    revalidatePath(newGarage);
    // redirect() works by throwing, so it comes last and outside any try/catch.
    redirect(newGarage);
  }

  return { values: profile, message: "Saved.", tone: "success" };
}
