import { unstable_rethrow } from "next/navigation";
import type { NextRequest } from "next/server";
import { isSlug } from "@/lib/data/catalogue";
import { getPickerModels, type PickerModelsResponse } from "@/lib/data/picker";

/**
 * GET /api/catalogue/models?make=mazda → { models: [{ id, name, slug, vehicleType, years }] }
 *
 * The car picker on the log form calls this when someone chooses a make. Reading the query string
 * makes the handler run on every request; the database work is cached inside getPickerModels(),
 * because `'use cache'` isn't allowed directly in a route handler's body.
 */
export async function GET(request: NextRequest): Promise<Response> {
  const make = request.nextUrl.searchParams.get("make") ?? "";

  // Turn junk away before it reaches the cache: every distinct argument would get its own entry.
  if (!isSlug(make)) {
    return Response.json(
      { models: [], error: "Say which make, e.g. ?make=mazda" } satisfies PickerModelsResponse,
      { status: 400 },
    );
  }

  try {
    const models = await getPickerModels(make);
    return Response.json({ models } satisfies PickerModelsResponse);
  } catch (error) {
    // Let Next.js's own control-flow errors through; only real failures become a 500.
    unstable_rethrow(error);
    console.error(error);
    return Response.json(
      { models: [], error: "Couldn't load models right now." } satisfies PickerModelsResponse,
      { status: 500 },
    );
  }
}
