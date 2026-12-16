/**
 * Names ("tags") for cached data. Public data is cached with `'use cache'` + `cacheTag(...)`;
 * when something changes, a Server Action calls `updateTag(...)` with the same name so every
 * page showing that data is refreshed. Keep tags to ids and slugs, never personal data
 * (Next.js stores them as plain text).
 */
export const cacheTags = {
  /** Makes, models and model-year lists (changes only when the seed script runs). */
  catalogue: "catalogue",
  /** One model-year: its stats, reviews, problem counts. */
  modelYear: (modelYearId: number) => `model-year:${modelYearId}`,
  /** One model's page (its grid of years with ratings). */
  model: (modelId: number) => `model:${modelId}`,
  /** Lists that span all logs: "recently logged", "highest rated". */
  logs: "logs",
  /** One user's garage page. */
  profile: (userId: string) => `profile:${userId}`,
  /** The fixed list of problem tags. */
  problemTags: "problem-tags",
} as const;

/**
 * Every tag to refresh after someone creates, edits or deletes a log of a car. Pages tag their
 * data to match: vehicle pages use modelYear(id), model pages model(id), anything that lists or
 * counts logs across the site uses `logs`, and garages use profile(userId).
 */
export function tagsAfterLogChange(change: {
  modelYearId: number;
  modelId: number;
  userId: string;
}): string[] {
  return [
    cacheTags.modelYear(change.modelYearId),
    cacheTags.model(change.modelId),
    cacheTags.logs,
    cacheTags.profile(change.userId),
  ];
}
