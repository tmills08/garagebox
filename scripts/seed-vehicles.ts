/**
 * Fills the vehicle catalogue (makes → models → model_years) from the NHTSA vPIC API.
 *
 *   npm run seed:vehicles                                   # every make in the config, 2000 → next year
 *   npm run seed:vehicles -- --makes mazda,honda --from 2010 --to 2015
 *   npm run seed:vehicles -- --dry-run                      # download + tidy, don't touch the database
 *   npm run seed:vehicles -- --refresh                      # ignore the cache, download again
 *   npm run seed:vehicles -- --prune                        # also delete models no longer imported
 *
 * Safe to re-run: rows are matched on their slug / year and updated, never duplicated. Nothing is
 * deleted unless you pass --prune, and even then models that have logs are kept. Which makes to
 * import, nicknames and exclusions live in scripts/data/vehicle-config.ts.
 */
import { writeFile, mkdir } from "node:fs/promises";
import {
  DEFAULT_FIRST_YEAR,
  DEFAULT_LAST_YEAR,
  EXCLUDED_MODEL_PATTERNS,
  MAKES,
  MODEL_ALIASES,
  SKIP_TRUCK_TYPE_FOR,
  VAN_MODELS,
  VEHICLE_TYPES,
} from "./data/vehicle-config";
import {
  chunk,
  createAdminClient,
  parseArgs,
  slugify,
} from "./lib/supabase-admin";
import {
  mapWithConcurrency,
  vpicGet,
  type VpicMake,
  type VpicModel,
} from "./lib/vpic";

const CONCURRENCY = 6;

type VehicleType = "car" | "suv" | "truck" | "van";

type MakeDraft = {
  name: string;
  slug: string;
  vpic: string;
  nhtsaMakeId?: number;
};

type ModelDraft = {
  makeSlug: string;
  name: string; // display name, taken from the most recent year it appears in
  nameYear: number;
  nhtsaModelId: number;
  years: Set<number>;
  typeCounts: Map<VehicleType, number>;
};

/** "Town & Country" and "Town and Country" (or "MX-5" and "MX5") should be the same model. */
function modelKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "");
}

function cleanName(name: string): string {
  return name.replace(/\s+/g, " ").trim();
}

function pickVehicleType(draft: ModelDraft): VehicleType {
  if (VAN_MODELS.has(draft.name.toLowerCase())) return "van";
  const preference: VehicleType[] = ["suv", "truck", "car"]; // tie-break order
  let best: VehicleType = "car";
  let bestCount = -1;
  for (const type of preference) {
    const count = draft.typeCounts.get(type) ?? 0;
    if (count > bestCount) {
      best = type;
      bestCount = count;
    }
  }
  return best;
}

function fail(message: string): never {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

async function main() {
  const started = Date.now();
  const args = parseArgs();
  const firstYear = Number(args.from ?? DEFAULT_FIRST_YEAR);
  const lastYear = Number(args.to ?? DEFAULT_LAST_YEAR);
  const refresh = args.refresh === true;
  const dryRun = args["dry-run"] === true;
  const prune = args.prune === true;

  if (
    !Number.isInteger(firstYear) ||
    !Number.isInteger(lastYear) ||
    firstYear > lastYear
  ) {
    fail(`Invalid year range: --from ${args.from} --to ${args.to}`);
  }

  const wanted =
    typeof args.makes === "string"
      ? new Set(args.makes.split(",").map((m) => slugify(m)))
      : null;
  const makes: MakeDraft[] = MAKES.map((m) => ({
    ...m,
    slug: slugify(m.name),
  })).filter((m) => !wanted || wanted.has(m.slug));
  if (makes.length === 0) fail(`No makes matched --makes ${args.makes}`);

  // Create the client first so a missing key fails fast, before minutes of downloading.
  const supabase = dryRun ? null : createAdminClient();

  console.log(
    `Garagebox vehicle seed: ${makes.length} makes, model years ${firstYear}–${lastYear}`,
  );
  console.log(
    `Source: NHTSA vPIC API (cached in scripts/.cache/vpic${refresh ? ", refreshing" : ""})\n`,
  );

  const allMakes = await vpicGet<VpicMake>("GetAllMakes", { refresh });
  const makeIdByName = new Map<string, number>();
  for (const m of allMakes) {
    const name = m.Make_Name.trim().toUpperCase();
    if (!makeIdByName.has(name)) makeIdByName.set(name, m.Make_ID);
  }

  const years = Array.from(
    { length: lastYear - firstYear + 1 },
    (_, i) => firstYear + i,
  );
  const models = new Map<string, ModelDraft>();
  const failures: string[] = [];
  let excluded = 0;

  for (const make of makes) {
    const makeId = makeIdByName.get(make.vpic.toUpperCase());
    if (!makeId) {
      console.warn(
        `  ⚠ ${make.name}: no vPIC make called "${make.vpic}", skipped`,
      );
      continue;
    }
    make.nhtsaMakeId = makeId;

    const types = VEHICLE_TYPES.filter(
      (type) => !(type.vpic === "truck" && SKIP_TRUCK_TYPE_FOR.has(make.slug)),
    );
    const jobs = years.flatMap((year) => types.map((type) => ({ year, type })));
    await mapWithConcurrency(jobs, CONCURRENCY, async ({ year, type }) => {
      let rows: VpicModel[];
      try {
        rows = await vpicGet<VpicModel>(
          `GetModelsForMakeIdYear/makeId/${makeId}/modelyear/${year}/vehicletype/${type.vpic}`,
          { refresh },
        );
      } catch (error) {
        failures.push(
          `${make.name} ${year} ${type.vpic}: ${(error as Error).message}`,
        );
        return;
      }
      for (const row of rows) {
        const name = cleanName(row.Model_Name ?? "");
        if (!name) continue;
        if (EXCLUDED_MODEL_PATTERNS.some((pattern) => pattern.test(name))) {
          excluded++;
          continue;
        }
        const key = `${make.slug}/${modelKey(name)}`;
        let draft = models.get(key);
        if (!draft) {
          draft = {
            makeSlug: make.slug,
            name,
            nameYear: year,
            nhtsaModelId: row.Model_ID,
            years: new Set(),
            typeCounts: new Map(),
          };
          models.set(key, draft);
        }
        draft.years.add(year);
        draft.typeCounts.set(
          type.garagebox,
          (draft.typeCounts.get(type.garagebox) ?? 0) + 1,
        );
        if (year > draft.nameYear) {
          draft.name = name;
          draft.nameYear = year;
          draft.nhtsaModelId = row.Model_ID;
        }
      }
    });

    const count = [...models.values()].filter(
      (d) => d.makeSlug === make.slug,
    ).length;
    console.log(
      `  ✓ ${make.name.padEnd(14)} ${String(count).padStart(3)} models`,
    );
  }

  const modelDrafts = [...models.values()].sort(
    (a, b) =>
      a.makeSlug.localeCompare(b.makeSlug) || a.name.localeCompare(b.name),
  );
  const modelYearCount = modelDrafts.reduce((sum, d) => sum + d.years.size, 0);

  // A readable summary of what was downloaded, handy for checking the data.
  await mkdir("scripts/.cache", { recursive: true });
  await writeFile(
    "scripts/.cache/vehicles-summary.json",
    JSON.stringify(
      modelDrafts.map((d) => ({
        make: d.makeSlug,
        model: d.name,
        type: pickVehicleType(d),
        years: `${Math.min(...d.years)}–${Math.max(...d.years)}`,
        count: d.years.size,
      })),
      null,
      1,
    ),
  );

  console.log(
    `\nTidied: ${modelDrafts.length} models, ${modelYearCount} model-years` +
      ` (${excluded} commercial-vehicle rows skipped)`,
  );

  if (dryRun || !supabase) {
    console.log(
      "Dry run: nothing written. Summary in scripts/.cache/vehicles-summary.json",
    );
    reportFailures(failures);
    return;
  }

  // 1. Makes
  const importedMakes = makes.filter((m) => m.nhtsaMakeId);
  const { data: makeRows, error: makeError } = await supabase
    .from("makes")
    .upsert(
      importedMakes.map((m) => ({
        name: m.name,
        slug: m.slug,
        nhtsa_make_id: m.nhtsaMakeId,
      })),
      { onConflict: "slug" },
    )
    .select("id, slug");
  if (makeError) fail(`Saving makes failed: ${makeError.message}`);
  const makeIdBySlug = new Map(makeRows.map((row) => [row.slug, row.id]));

  // 2. Models
  const modelRows = modelDrafts.map((d) => {
    const slug = slugify(d.name);
    return {
      make_id: makeIdBySlug.get(d.makeSlug)!,
      name: d.name,
      slug,
      vehicle_type: pickVehicleType(d),
      aliases: MODEL_ALIASES[`${d.makeSlug}/${slug}`] ?? [],
      nhtsa_model_id: d.nhtsaModelId,
    };
  });
  const modelIdByKey = new Map<string, number>();
  for (const batch of chunk(modelRows, 500)) {
    const { data, error } = await supabase
      .from("models")
      .upsert(batch, { onConflict: "make_id,slug" })
      .select("id, make_id, slug");
    if (error) fail(`Saving models failed: ${error.message}`);
    for (const row of data)
      modelIdByKey.set(`${row.make_id}/${row.slug}`, row.id);
  }

  // 3. Model-years (existing rows are left alone so their ids, and logs, stay put)
  const yearRows = modelDrafts.flatMap((d) => {
    const modelId = modelIdByKey.get(
      `${makeIdBySlug.get(d.makeSlug)}/${slugify(d.name)}`,
    )!;
    return [...d.years].sort().map((year) => ({ model_id: modelId, year }));
  });
  for (const batch of chunk(yearRows, 1000)) {
    const { error } = await supabase
      .from("model_years")
      .upsert(batch, { onConflict: "model_id,year", ignoreDuplicates: true });
    if (error) fail(`Saving model-years failed: ${error.message}`);
  }

  if (prune) {
    await pruneModels(
      supabase,
      [...makeIdBySlug.values()],
      new Set(modelIdByKey.values()),
    );
  }

  const seconds = ((Date.now() - started) / 1000).toFixed(0);
  console.log(
    `\n✔ Saved ${importedMakes.length} makes, ${modelRows.length} models and ` +
      `${yearRows.length} model-years in ${seconds}s.`,
  );
  reportFailures(failures);
}

/**
 * Deletes models (and their model-years) of the imported makes that this run didn't produce,
 * e.g. after adding an exclusion. Models that anyone has logged are kept.
 */
async function pruneModels(
  supabase: ReturnType<typeof createAdminClient>,
  makeIds: number[],
  keepIds: Set<number>,
) {
  const { data: existing, error } = await supabase
    .from("models")
    .select("id, name")
    .in("make_id", makeIds);
  if (error) fail(`Pruning failed: ${error.message}`);

  const stale = existing.filter((model) => !keepIds.has(model.id));
  if (stale.length === 0) {
    console.log("Prune: nothing to remove.");
    return;
  }

  const { data: logged, error: loggedError } = await supabase
    .from("model_years")
    .select("model_id, ownerships!inner(id)")
    .in(
      "model_id",
      stale.map((model) => model.id),
    );
  if (loggedError) fail(`Pruning failed: ${loggedError.message}`);
  const hasLogs = new Set(logged.map((row) => row.model_id));

  const removable = stale.filter((model) => !hasLogs.has(model.id));
  for (const batch of chunk(removable, 200)) {
    const { error: deleteError } = await supabase
      .from("models")
      .delete()
      .in(
        "id",
        batch.map((model) => model.id),
      );
    if (deleteError) fail(`Pruning failed: ${deleteError.message}`);
  }
  console.log(`Prune: removed ${removable.length} models no longer imported.`);
  if (hasLogs.size > 0) {
    console.log(`Prune: kept ${hasLogs.size} models that have logs.`);
  }
}

function reportFailures(failures: string[]) {
  if (failures.length === 0) return;
  console.warn(
    `\n⚠ ${failures.length} vPIC requests failed (re-run to retry just those):`,
  );
  for (const f of failures.slice(0, 20)) console.warn(`  - ${f}`);
  if (failures.length > 20) console.warn(`  …and ${failures.length - 20} more`);
  process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
