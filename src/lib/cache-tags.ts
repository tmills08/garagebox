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
