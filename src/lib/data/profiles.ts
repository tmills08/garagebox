import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { cacheTags } from "@/lib/cache-tags";
import { createPublicClient } from "@/lib/supabase/public";
import type { Tables } from "@/lib/supabase/database.types";
import { USERNAME_PATTERN } from "@/lib/validation/username";

/**
 * Data access for public profiles (the top of someone's garage). Profiles are public, so reads
 * are cached with `'use cache'` and tagged `profile(userId)`: editing your profile or saving a
 * log calls `updateTag` with that tag and the garage refreshes.
 */

/** A member's public profile, as their garage shows it. */
export type Profile = {
  id: string;
  username: string;
  /** Falls back to the username when they haven't set one. */
  displayName: string;
  bio: string | null;
  location: string | null;
  avatarUrl: string | null;
  createdAt: string;
  /** A made-up account from the demo seed: the garage says so. */
  isDemo: boolean;
};

const PROFILE_COLUMNS =
  "id, username, display_name, bio, location, avatar_url, created_at, is_demo";

type ProfileRow = Pick<
  Tables<"profiles">,
  "id" | "username" | "display_name" | "bio" | "location" | "avatar_url" | "created_at" | "is_demo"
>;

function toProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name ?? row.username,
    bio: row.bio,
    location: row.location,
    avatarUrl: row.avatar_url,
    createdAt: row.created_at,
    isDemo: row.is_demo,
  };
}

/** The profile at /garage/[username], or null if nobody has that username. */
export async function getProfileByUsername(username: string): Promise<Profile | null> {
  "use cache";

  // Usernames are stored in lower case, so /garage/Mel finds "mel". Something that can never be a
  // username (spaces, symbols, too long) is a miss without asking the database.
  const name = username.trim().toLowerCase();
  if (!USERNAME_PATTERN.test(name)) {
    cacheLife("minutes");
    return null;
  }

  const { data, error } = await createPublicClient()
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .eq("username", name)
    .maybeSingle();
  if (error) throw new Error(`Couldn't load profile: ${error.message}`);

  if (!data) {
    // Nobody has this name *yet*, but someone could sign up with it or rename themselves to it
    // at any moment. Remember the miss only briefly, so their new garage doesn't show a stale 404.
    // (Only one cacheLife call runs per lookup; see "Conditional cache lifetimes" in the docs.)
    cacheLife("seconds");
    return null;
  }

  cacheLife("minutes");
  cacheTag(cacheTags.profile(data.id));
  return toProfile(data);
}
