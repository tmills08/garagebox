/**
 * Fills a development database with demo data: made-up people and the cars they've logged
 * (dates, mileage, ratings, problems and reviews), so the home page, garages and car pages have
 * something to show while you work on them.
 *
 *   npm run seed:demo                  # create the demo users (or find them) and reset their logs
 *   npm run seed:demo -- --remove      # delete every demo user, with their profiles and logs
 *   npm run seed:demo -- --remote      # allow a Supabase that isn't on this machine (see below)
 *
 * Safe to re-run: people are matched by email, and their profiles and logs are reset to what's
 * in scripts/data/demo-users.ts and scripts/data/demo-reviews.ts. The logs point at cars in the
 * catalogue, so run `npm run seed:vehicles` first. More in docs/Features/Demo data.md.
 */
import { randomUUID } from "node:crypto";
import type { User } from "@supabase/supabase-js";
import { MAX_MILEAGE, MAX_RATING, MIN_RATING, REVIEW_MAX_LENGTH } from "../src/lib/constants";
import { formatNumber, pluralize } from "../src/lib/format";
import type { TablesInsert } from "../src/lib/supabase/database.types";
import { usernameSchema } from "../src/lib/validation/username";
import { DEMO_REVIEWS, PROBLEM_SLUGS, type DemoReview } from "./data/demo-reviews";
import { DEMO_PASSWORD, DEMO_USERS, demoEmail, type DemoUser } from "./data/demo-users";
import { chunk, createAdminClient, isLocalSupabase, parseArgs } from "./lib/supabase-admin";

type AdminClient = ReturnType<typeof createAdminClient>;
type CarRef = Pick<DemoReview, "make" | "model" | "year">;
/** A demo log whose car was found in the catalogue. */
type FoundLog = { entry: DemoReview; modelYearId: number };
/** A found log plus the time it will say it was logged. */
type PlannedLog = FoundLog & { createdAt: string };

/** Logs are dated over this many days before the run, so "Recently logged" looks lived-in. */
const SPREAD_DAYS = 60;
const DAY_MS = 24 * 60 * 60 * 1000;
/** How many accounts to ask for at a time when listing them. */
const ACCOUNTS_PER_PAGE = 1000;
const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
const KNOWN_OPTIONS = ["remove", "remote"];
const DEMO_EMAILS = new Set(DEMO_USERS.map((user) => demoEmail(user.username)));

// The app refreshes its cached pages with updateTag() after every write, but this script runs
// outside Next.js and can't, so a running dev server keeps its copies until they expire.
const CACHE_NOTE =
  "If `npm run dev` is already running, it can show cached pages for up to a minute: " +
  "reload after that to see the change.";

function fail(message: string): never {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

async function main() {
  const started = Date.now();
  const args = parseArgs();
  const unknown = Object.keys(args).filter((key) => !KNOWN_OPTIONS.includes(key));
  if (unknown.length > 0) {
    fail(
      `Unknown option ${unknown.map((key) => `--${key}`).join(", ")}. Try --remove or --remote.`,
    );
  }
  const removing = args.remove !== undefined;

  // Check the data files before touching the database, so a typo can't leave it half seeded.
  if (!removing) {
    const errors = findDataErrors();
    if (errors.length > 0) {
      fail(
        "The demo data breaks these rules, so nothing was written:\n" +
          errors.map((error) => `  - ${error}`).join("\n") +
          "\n  Fix scripts/data/demo-users.ts or scripts/data/demo-reviews.ts and run it again.",
      );
    }
  }

  // createAdminClient() also loads .env.local, so the check below sees the app's Supabase URL.
  const supabase = createAdminClient();
  if (!isLocalSupabase() && args.remote === undefined) refuseRemote();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (removing) {
    console.log(`Garagebox demo seed: removing the demo accounts from ${url}\n`);
    await removeDemoAccounts(supabase);
  } else {
    console.log(
      `Garagebox demo seed: ${DEMO_USERS.length} people, ${DEMO_REVIEWS.length} logs → ${url}\n`,
    );
    await seed(supabase, started);
  }
}

/**
 * Demo data is for development. Every demo account shares one password that's published in this
 * repo, so on a hosted project anyone could sign in as them, and their made-up reviews would sit
 * next to real ones and change real cars' ratings. So only a local Supabase is allowed, unless
 * you say otherwise with --remote (for a throwaway or staging project).
 */
function refuseRemote(): never {
  fail(
    `NEXT_PUBLIC_SUPABASE_URL is ${process.env.NEXT_PUBLIC_SUPABASE_URL}, which isn't a local ` +
      "Supabase\n  (localhost or 127.0.0.1), so nothing was changed.\n" +
      "  Demo data is for development: every demo account shares a password that's published in\n" +
      "  this repo, so on a hosted project anyone could sign in as them, and their made-up\n" +
      "  reviews would sit next to real ones and change real cars' ratings.\n" +
      "  If this is a throwaway or staging project and that's fine, run it again with --remote.",
  );
}

// ── Checking the data ───────────────────────────────────────────────────────────────────────────

/**
 * Checks every person and log against the rules the database and the log form enforce, and
 * returns what's wrong (an empty list means all good). It runs before anything is written.
 */
function findDataErrors(): string[] {
  const errors: string[] = [];
  // "YYYY-MM" strings sort like dates, so months can be compared as plain text. The ISO string
  // is in UTC, like the database's clock.
  const thisMonth = new Date().toISOString().slice(0, 7);

  const usernames = new Set<string>();
  for (const user of DEMO_USERS) {
    const who = `demo-users.ts, ${user.username}`;
    // The same rules as sign-up and Settings.
    const parsed = usernameSchema.safeParse(user.username);
    if (!parsed.success || parsed.data !== user.username) {
      errors.push(`${who}: a username is 3–20 lowercase letters, numbers or _, and not reserved`);
    }
    if (usernames.has(user.username)) errors.push(`${who}: this username is listed twice`);
    usernames.add(user.username);
    if (user.displayName.length < 1 || user.displayName.length > 50) {
      errors.push(`${who}: the display name must be 1 to 50 characters`);
    }
    if (user.bio.length > 300) {
      errors.push(`${who}: the bio is ${user.bio.length} characters (300 at most)`);
    }
    if (user.location.length > 60) {
      errors.push(`${who}: the location is ${user.location.length} characters (60 at most)`);
    }
  }

  const knownTags = new Set<string>(PROBLEM_SLUGS);
  DEMO_REVIEWS.forEach((entry, index) => {
    const which = `demo-reviews.ts, ${describeEntry(entry, index)}`;

    if (!usernames.has(entry.user)) {
      errors.push(`${which}: there's no demo user called "${entry.user}"`);
    }
    if (!Number.isInteger(entry.year)) errors.push(`${which}: the year must be a whole number`);
    const { rating } = entry;
    if (!(rating >= MIN_RATING && rating <= MAX_RATING && Number.isInteger(rating * 2))) {
      errors.push(`${which}: a rating is 1 to 5 stars in half steps, not ${rating}`);
    }

    const months = entry.until === null ? [entry.from] : [entry.from, entry.until];
    const badMonth = months.find((month) => !MONTH_PATTERN.test(month));
    if (badMonth !== undefined) {
      errors.push(`${which}: "${badMonth}" isn't a month written as YYYY-MM`);
    } else {
      // Same rule as save_ownership(): a 2014 car can be bought from January 2013.
      const earliest = `${entry.year - 1}-01`;
      if (entry.from < earliest) {
        errors.push(
          `${which}: bought ${entry.from}, but a ${entry.year} car can't be owned before ${earliest}`,
        );
      }
      if (entry.until !== null && entry.until < entry.from) {
        errors.push(`${which}: sold (${entry.until}) before it was bought (${entry.from})`);
      }
      for (const month of months) {
        if (month > thisMonth) errors.push(`${which}: ${month} is in the future`);
      }
    }

    const readings = [
      ["start", entry.mileageStart],
      ["end", entry.mileageEnd],
    ] as const;
    for (const [label, miles] of readings) {
      if (miles !== null && !(Number.isInteger(miles) && miles >= 0 && miles <= MAX_MILEAGE)) {
        errors.push(
          `${which}: mileage ${label} must be a whole number from 0 to ${formatNumber(MAX_MILEAGE)}`,
        );
      }
    }
    if (
      entry.mileageStart !== null &&
      entry.mileageEnd !== null &&
      entry.mileageEnd < entry.mileageStart
    ) {
      errors.push(`${which}: the mileage goes down (${entry.mileageStart} to ${entry.mileageEnd})`);
    }

    const seen = new Set<string>();
    for (const slug of entry.problems) {
      if (!knownTags.has(slug)) errors.push(`${which}: there's no problem tag called "${slug}"`);
      if (seen.has(slug)) errors.push(`${which}: the problem tag "${slug}" is listed twice`);
      seen.add(slug);
    }

    if (entry.review !== null && entry.review.length > REVIEW_MAX_LENGTH) {
      errors.push(`${which}: the review is over ${REVIEW_MAX_LENGTH} characters`);
    }
  });

  return errors;
}

/** "entry 12 (cheerio_crumbs: 2009 honda/odyssey)": numbered from 1, in file order. */
function describeEntry(entry: DemoReview, index: number): string {
  return `entry ${index + 1} (${entry.user}: ${entry.year} ${entry.make}/${entry.model})`;
}

// ── Seeding ─────────────────────────────────────────────────────────────────────────────────────

async function seed(supabase: AdminClient, started: number) {
  // 1. Read everything the logs need before writing anything, so a missing catalogue stops the
  //    run before any accounts are made.
  const tagIdBySlug = await loadProblemTags(supabase);
  const modelYearIdByCar = await findModelYearIds(supabase, DEMO_REVIEWS);

  const found: FoundLog[] = [];
  let skipped = 0;
  DEMO_REVIEWS.forEach((entry, index) => {
    const modelYearId = modelYearIdByCar.get(carKey(entry));
    if (modelYearId === undefined) {
      skipped++;
      console.warn(`  ⚠ Skipped ${describeEntry(entry, index)}: that car isn't in the catalogue`);
    } else {
      found.push({ entry, modelYearId });
    }
  });
  if (found.length === 0) {
    fail("None of the demo cars are in the catalogue. Fill it first with `npm run seed:vehicles`.");
  }
  const planned = dateLogs(found);

  // 2. Accounts. Demo accounts whose person is no longer in demo-users.ts (renamed or deleted
  //    there) are removed, so the database matches the data files.
  const accounts = await listAllAccounts(supabase);
  const stale = accounts.filter(
    (account) => account.app_metadata?.demo === true && !DEMO_EMAILS.has(emailOf(account)),
  );
  for (const account of stale) await deleteAccount(supabase, account);

  const accountByEmail = new Map<string, User>();
  for (const account of accounts) accountByEmail.set(emailOf(account), account);

  // 3. Each person: their account, their profile, then their logs.
  let created = 0;
  for (const user of DEMO_USERS) {
    const existing = accountByEmail.get(demoEmail(user.username));
    const userId = existing?.id ?? (await createAccount(supabase, user));
    if (!existing) created++;
    await saveProfile(supabase, user, userId);

    const logs = planned.filter((log) => log.entry.user === user.username);
    await replaceLogs(supabase, user, userId, logs, tagIdBySlug);
    console.log(
      `  ✓ ${user.username.padEnd(18)} ${pluralize(logs.length, "log")}` +
        (existing ? "" : "  (new account)"),
    );
  }

  const seconds = ((Date.now() - started) / 1000).toFixed(0);
  const updated = DEMO_USERS.length - created;
  const skippedText =
    skipped === 0
      ? "none"
      : `${pluralize(skipped, "entry", "entries")} (cars not in the catalogue, see ⚠ above)`;
  console.log(`\n✔ Demo data ready in ${seconds}s`);
  console.log(`  Users:     ${DEMO_USERS.length} (${created} created, ${updated} updated)`);
  console.log(`  Logs:      ${planned.length} inserted`);
  console.log(`  Skipped:   ${skippedText}`);
  if (stale.length > 0) {
    console.log(
      `  Removed:   ${pluralize(stale.length, "old demo account")} no longer in demo-users.ts`,
    );
  }
  console.log(
    `  Password:  ${DEMO_PASSWORD} for every demo account, e.g. ` +
      `${demoEmail(DEMO_USERS[0].username)}`,
  );
  console.log(`\n${CACHE_NOTE}`);
}

/** Problem tag ids by slug ("rust" -> 5). Stops if a tag the logs use isn't in the database. */
async function loadProblemTags(supabase: AdminClient): Promise<Map<string, number>> {
  const { data, error } = await supabase.from("problem_tags").select("id, slug");
  if (error) fail(`Loading problem tags failed: ${error.message}`);
  const tagIdBySlug = new Map<string, number>();
  for (const tag of data) tagIdBySlug.set(tag.slug, tag.id);

  const used = unique(DEMO_REVIEWS.flatMap((entry) => entry.problems));
  const missing = used.filter((slug) => !tagIdBySlug.has(slug));
  if (missing.length > 0) {
    fail(
      `The database has no problem tag called ${missing.join(", ")}. The ownerships migration ` +
        "creates them: is the database missing a migration?",
    );
  }
  return tagIdBySlug;
}

/** "mazda/mx-5/2014": how a demo entry is matched to the catalogue. */
function carKey(car: CarRef): string {
  return `${car.make}/${car.model}/${car.year}`;
}

/**
 * Finds the model_years id of each car, keyed by carKey(). Three steps (makes by slug, then their
 * models, then those models' years), each a few batched queries rather than one query per car.
 * The batches keep URLs short and every answer under the API's 1,000-row limit.
 */
async function findModelYearIds(
  supabase: AdminClient,
  cars: CarRef[],
): Promise<Map<string, number>> {
  // 1. Makes: 7 -> "mazda"
  const makeSlugById = new Map<number, string>();
  for (const batch of chunk(unique(cars.map((car) => car.make)), 100)) {
    const { data, error } = await supabase.from("makes").select("id, slug").in("slug", batch);
    if (error) fail(`Looking up makes failed: ${error.message}`);
    for (const make of data) makeSlugById.set(make.id, make.slug);
  }

  // 2. Their models: "mazda/mx-5" -> 31, and back again
  const modelSlugs = unique(cars.map((car) => car.model));
  const modelIdByKey = new Map<string, number>();
  const modelKeyById = new Map<number, string>();
  for (const batch of chunk([...makeSlugById.keys()], 50)) {
    const { data, error } = await supabase
      .from("models")
      .select("id, make_id, slug")
      .in("make_id", batch)
      .in("slug", modelSlugs);
    if (error) fail(`Looking up models failed: ${error.message}`);
    for (const model of data) {
      const key = `${makeSlugById.get(model.make_id)}/${model.slug}`;
      modelIdByKey.set(key, model.id);
      modelKeyById.set(model.id, key);
    }
  }

  // 3. The years we want of those models: "mazda/mx-5/2014" -> 812
  const yearsByModelId = new Map<number, Set<number>>();
  for (const car of cars) {
    const modelId = modelIdByKey.get(`${car.make}/${car.model}`);
    if (modelId === undefined) continue; // not in the catalogue: the caller warns about it
    yearsByModelId.set(modelId, (yearsByModelId.get(modelId) ?? new Set<number>()).add(car.year));
  }
  const modelYearIdByCar = new Map<string, number>();
  // 20 models at a time: even if every one of their years matched, that's well under 1,000 rows.
  for (const batch of chunk([...yearsByModelId.keys()], 20)) {
    const years = unique(batch.flatMap((modelId) => [...(yearsByModelId.get(modelId) ?? [])]));
    const { data, error } = await supabase
      .from("model_years")
      .select("id, model_id, year")
      .in("model_id", batch)
      .in("year", years);
    if (error) fail(`Looking up model-years failed: ${error.message}`);
    for (const row of data) {
      modelYearIdByCar.set(`${modelKeyById.get(row.model_id)}/${row.year}`, row.id);
    }
  }
  return modelYearIdByCar;
}

/**
 * Gives each log a creation time in the SPREAD_DAYS days before now. Logs are dealt out one
 * person at a time (everyone's first entry, then everyone's second...), newest first, so the
 * home page's "Recently logged" shows different people. Each log gets its own slice of the time
 * range and a random moment inside it: the order is fixed, but the gaps look natural.
 */
function dateLogs(logs: FoundLog[]): PlannedLog[] {
  const queues = DEMO_USERS.map((user) => logs.filter((log) => log.entry.user === user.username));
  const rounds = Math.max(...queues.map((queue) => queue.length));
  const dealt: FoundLog[] = [];
  for (let round = 0; round < rounds; round++) {
    for (const queue of queues) {
      if (round < queue.length) dealt.push(queue[round]);
    }
  }

  const now = Date.now();
  const slice = (SPREAD_DAYS * DAY_MS) / dealt.length;
  return dealt.map((log, i) => ({
    ...log,
    createdAt: new Date(now - (i + 0.1 + 0.8 * Math.random()) * slice).toISOString(),
  }));
}

// ── Accounts, profiles and logs ─────────────────────────────────────────────────────────────────

/** Every account in Supabase Auth. The admin API hands them out a page at a time. */
async function listAllAccounts(supabase: AdminClient): Promise<User[]> {
  const accounts: User[] = [];
  // Keep asking for the next page until one comes back empty.
  for (let page = 1; ; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage: ACCOUNTS_PER_PAGE,
    });
    if (error) fail(`Listing accounts failed: ${error.message}`);
    if (data.users.length === 0) return accounts;
    accounts.push(...data.users);
  }
}

function emailOf(account: User): string {
  return (account.email ?? "").toLowerCase();
}

/**
 * A demo account: one this script made (flagged `demo` in app_metadata, which only the secret
 * key can set, so a real user can't fake it) or one using a demo email.
 */
function isDemoAccount(account: User): boolean {
  return account.app_metadata?.demo === true || DEMO_EMAILS.has(emailOf(account));
}

/** Creates the person's account and returns its id. Existing accounts are left as they are. */
async function createAccount(supabase: AdminClient, user: DemoUser): Promise<string> {
  const email = demoEmail(user.username);
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password: DEMO_PASSWORD,
    email_confirm: true, // counts as confirmed: no email is sent and they can sign in at once
    // The sign-up trigger (handle_new_user) builds the profile from these two.
    user_metadata: { username: user.username, display_name: user.displayName },
    app_metadata: { demo: true }, // marks it for --remove
  });
  if (error) fail(`Creating the account ${email} failed: ${error.message}`);
  return data.user.id;
}

/**
 * Sets the public profile. The sign-up trigger has already made one, but it cuts usernames to
 * 15 characters and adds a number when a name is taken, so this sets exactly the chosen one.
 * It also flags the profile as a demo, so the app labels their reviews as made-up examples.
 * An upsert (insert, or update if the row exists) also covers an account without a profile.
 */
async function saveProfile(supabase: AdminClient, user: DemoUser, userId: string) {
  const { error } = await supabase.from("profiles").upsert(
    {
      id: userId,
      username: user.username,
      display_name: user.displayName,
      bio: user.bio,
      location: user.location,
      is_demo: true,
    },
    { onConflict: "id" },
  );
  if (!error) return;
  if (error.code === "23505") {
    // 23505 is Postgres's "unique violation": someone else already has this username.
    fail(
      `Another account already has the username "${user.username}". Rename that account ` +
        "(in Settings) or this person in scripts/data/demo-users.ts, then run the seed again.",
    );
  }
  fail(`Saving the profile of ${user.username} failed: ${error.message}`);
}

/**
 * Swaps the person's logs for the ones in the data file. The rows go straight into the tables
 * rather than through save_ownership(), which acts as the signed-in user (this script isn't
 * anyone) and can't backdate created_at; findDataErrors() repeats its checks instead. Each insert
 * fires the stats trigger, which updates the car's average rating and owner count.
 */
async function replaceLogs(
  supabase: AdminClient,
  user: DemoUser,
  userId: string,
  logs: PlannedLog[],
  tagIdBySlug: Map<string, number>,
) {
  // Deleting a log also deletes its problem tags ("on delete cascade").
  const { error: deleteError } = await supabase.from("ownerships").delete().eq("user_id", userId);
  if (deleteError) fail(`Deleting the old logs of ${user.username} failed: ${deleteError.message}`);
  if (logs.length === 0) return;

  // The ids are made here rather than by the database, so the problem tags below can point at
  // their log without reading the new rows back.
  const ids = logs.map(() => randomUUID());
  const rows = logs.map(({ entry, modelYearId, createdAt }, i): TablesInsert<"ownerships"> => ({
    id: ids[i],
    user_id: userId, // the secret key skips row-level security, so say whose log this is
    model_year_id: modelYearId,
    owned_from: `${entry.from}-01`, // like the app, store the 1st of the month
    owned_until: entry.until === null ? null : `${entry.until}-01`,
    mileage_start: entry.mileageStart,
    mileage_end: entry.mileageEnd,
    rating: entry.rating,
    review: entry.review?.trim() || null,
    created_at: createdAt,
    updated_at: createdAt,
  }));
  const { error: insertError } = await supabase.from("ownerships").insert(rows);
  if (insertError) fail(`Saving the logs of ${user.username} failed: ${insertError.message}`);

  const problemRows = logs.flatMap(({ entry }, i) =>
    entry.problems.map((slug): TablesInsert<"ownership_problems"> => ({
      ownership_id: ids[i],
      tag_id: tagIdBySlug.get(slug)!, // loadProblemTags() checked that every slug exists
    })),
  );
  if (problemRows.length === 0) return;
  const { error: problemError } = await supabase.from("ownership_problems").insert(problemRows);
  if (problemError) {
    fail(`Saving the problem tags of ${user.username} failed: ${problemError.message}`);
  }
}

// ── Removing ────────────────────────────────────────────────────────────────────────────────────

/** --remove: deletes every demo account. Other people's accounts and logs are left alone. */
async function removeDemoAccounts(supabase: AdminClient) {
  const accounts = (await listAllAccounts(supabase)).filter(isDemoAccount);
  if (accounts.length === 0) {
    console.log("No demo accounts found, so there was nothing to remove.");
    return;
  }
  for (const account of accounts) await deleteAccount(supabase, account);
  console.log(
    `\n✔ Removed ${pluralize(accounts.length, "demo account")}, with their profiles and logs.`,
  );
  console.log(`\n${CACHE_NOTE}`);
}

/**
 * Deleting an account deletes its profile, and with it every log and problem tag ("on delete
 * cascade" in the migrations). The stats trigger then recounts the cars those logs were for.
 */
async function deleteAccount(supabase: AdminClient, account: User) {
  const name = account.email ?? account.id;
  const { error } = await supabase.auth.admin.deleteUser(account.id);
  if (error) fail(`Deleting the account ${name} failed: ${error.message}`);
  console.log(`  ✓ removed ${name}`);
}

function unique<T>(items: T[]): T[] {
  return [...new Set(items)];
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
