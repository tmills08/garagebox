---
tags: [architecture, database]
---

# Database schema

The schema lives in `supabase/migrations/`, one SQL file per step, applied in filename order.
A **migration** is a script that changes the database's structure. Keeping them in git means
anyone can rebuild the exact same database with `npx supabase db reset` (local) or
`npx supabase db push` (hosted). Diagram: [[Plan#Database schema]].

## 1. Vehicle catalogue: `20261216100000_vehicle_catalog.sql`

| Table         | One row per              | Notes                                                                                                                                     |
| ------------- | ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `makes`       | manufacturer (Mazda)     | `slug` is the URL form: `/cars/mazda`                                                                                                     |
| `models`      | model (MX-5)             | `vehicle_type` (car/suv/truck/van) picks the placeholder art; `aliases` adds search words ("miata"); `search_text` is filled by a trigger |
| `model_years` | model + year (2014 MX-5) | what people review; stats columns added in migration 3                                                                                    |

- Filled by `npm run seed:vehicles` ([[Features/Vehicle seed]]).
- `normalize_search()` turns "Mercedes-Benz C-Class" into `mercedesbenz cclass`, so "mx5",
  "MX-5" and "mx 5" all find the MX-5.
- `nhtsa_make_id` / `nhtsa_model_id` remember where a row came from, so re-running the seed
  updates rows instead of duplicating them. Non-NHTSA data (UK-only models) can leave them null.

## 2. Profiles: `20261216100100_profiles.sql`

- Supabase Auth stores private account data in `auth.users` (email, password hash). The app
  never reads that table; it reads `profiles`, the **public** side of an account.
- A trigger (`handle_new_user`) creates the profile at sign-up. The username comes from the
  sign-up form, or from the Google name / email; a number is added if it's taken or reserved.
- Usernames: 3–20 characters, `a-z 0-9 _`, unique, not reserved (`is_reserved_username`); they're
  used in URLs: `/garage/miata_mel`.

## 3. Ownerships: `20261216100200_ownerships.sql`

| Table                | One row per         | Notes                                                                         |
| -------------------- | ------------------- | ----------------------------------------------------------------------------- |
| `ownerships`         | logged car          | dates (month precision), mileage in miles, rating 1–5 in ½ steps, review text |
| `problem_tags`       | kind of problem     | fixed list: engine, gearbox, electrics, rust… (22 tags)                       |
| `ownership_problems` | (log, problem) pair | a "join table" linking a log to the problems it reported                      |

- `owned_until = null` means "I still own it": that's how the garage splits current vs past cars.
- `mileage_end` is the mileage when sold, or the latest reading if still owned.
- `review = null` means a rating without words; a review is never blank.
- A trigger (`ownerships_check_dates`) rejects dates in the future and dates before the model
  could have been bought, however the log is written. Users can only write the columns the form
  fills in; `user_id` and `created_at` are set by the database ([[Architecture/Security]]).
- Stats on `model_years` (`rating_count`, `rating_avg`, `owner_count`, `review_count`,
  `rating_score`) are recalculated by a trigger after every insert / update / delete on
  `ownerships`, with one vote per owner. See [[Decisions/Stats stored on model_years]].

## 4. Functions and views: `20261216100300_search_and_logging.sql`

| Name                        | Kind     | Used for                                                                                 |
| --------------------------- | -------- | ---------------------------------------------------------------------------------------- |
| `model_year_details`        | view     | flat "2014 · Mazda · MX-5 + stats" rows for cards and vehicle pages                      |
| `model_year_problem_counts` | view     | "Gearbox: reported by 7 owners" on a vehicle page (counts people, not logs)              |
| `model_year_rating_counts`  | view     | the rating bar chart on a vehicle page (one vote per owner)                              |
| `search_vehicles(query)`    | function | the search box ([[Decisions/Search in Postgres]])                                        |
| `save_ownership(...)`       | function | saving a log + its problem tags together ([[Decisions/Saving a log in one transaction]]) |

The app calls functions with `supabase.rpc('search_vehicles', { query: 'mx5' })`.

## 5. Demo accounts: `20261222100000_demo_accounts.sql`

- Adds `profiles.is_demo`, true for the made-up people of the demo seed ([[Features/Demo data]]).
  The app labels their reviews "Example" and their garages "Demo account", so visitors never take
  a made-up review for a real owner's.
- Users can't set it: they may update only the profile columns granted in migration 2, and this
  isn't one of them. Only the seed script, with the secret key, sets it.
- It's a separate migration, rather than an edit to migration 2, because migrations that a
  database has already run are never run again: a change needs a new file. (The first four had
  only ever run on local databases when this one was added.)

## Generated types

`src/lib/supabase/database.types.ts` is generated from the live schema with `npm run db:types`
(local) so TypeScript knows every table and column. Re-run it after changing a migration.
