import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { cacheTags } from "@/lib/cache-tags";
import { createPublicClient } from "@/lib/supabase/public";
import type { ProblemTag } from "@/lib/types";

/** The fixed list of problem tags (engine, gearbox, rust…), in display order. */
export async function getProblemTags(): Promise<ProblemTag[]> {
  "use cache";
  cacheLife("max");
  cacheTag(cacheTags.problemTags);

  const { data, error } = await createPublicClient()
    .from("problem_tags")
    .select("slug, label")
    .order("sort_order");
  if (error) throw new Error(`Couldn't load problem tags: ${error.message}`);
  return data;
}
