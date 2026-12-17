/**
 * Length limits for the profile form, shared by the form (maxLength, the bio counter) and its
 * Server Action (validation). They match the check constraints on the profiles table, and the
 * username limit matches USERNAME_PATTERN in src/lib/validation/username.ts.
 *
 * Kept in their own tiny file, apart from the zod schema, so the browser bundle doesn't pull in zod.
 */
export const PROFILE_LIMITS = {
  displayName: 50,
  username: 20,
  bio: 300,
  location: 60,
} as const;
