---
tags: [feature, search]
---

# Search and vehicle pages

How people find a car: the **search box** in the header (suggestions as you type), the full
**results page** at `/search?q=…`, and the **browse pages** under `/cars` (all makes → one make →
one model). The page for a single model-year (`/cars/mazda/mx-5/2014`) has its own note:
[[Features/Vehicle page]]. Part of v1 in the [[Plan]].

## Search, end to end

```mermaid
flowchart TD
  key["Keystroke in the search box"] --> wait["Wait 150 ms after the last key, cancel the previous request"]
  wait --> api["GET /api/search?q=2014 miata (route handler)"]
  api --> short{"2 characters or more?"}
  short -->|no| none["Empty list, no cache, no database"]
  short -->|yes| cached["searchVehicles(q, 8): use cache, cacheLife minutes, tags catalogue + logs"]
  cached -->|cache hit| json["JSON results: the suggestions list"]
  cached -->|miss| rpc["supabase.rpc search_vehicles"]
  rpc --> pg["search_vehicles in Postgres: normalise, split into words, year filter, rank"]
  pg --> json
  enter["Enter, or 'See all results'"] --> page["Results page: /search?q=…"]
  page --> cached25["searchVehicles(q, 25): same function, its own cache entry"]
```

1. **The box** (`src/components/search/search-box.tsx`, a Client Component) follows the ARIA
   combobox pattern: Up/Down move through suggestions, Enter opens one (or the results page),
   Escape closes the list. It waits 150 ms after the last keystroke before asking the server and
   cancels any request a newer query has replaced. Underneath it's a plain
   `<form action="/search">`, so it still works without JavaScript.
2. **`GET /api/search?q=`** (`src/app/api/search/route.ts`) tidies the query (spaces squashed,
   80 characters at most) and returns `{ results }`, at most 8. Reading the query string makes
   the handler run on every request; the caching happens one level down, because `'use cache'`
   isn't allowed directly in a route handler's body.
3. **`searchVehicles(query, limit)`** (`src/lib/data/search.ts`) is the cached part. It calls the
   database function and turns its rows into typed results: a make, a model, or a model-year.
   It's tagged `logs` as well as `catalogue` because results show owner counts and ratings.
4. **`search_vehicles` in Postgres** normalises the text (`"MX-5"` → `mx5`), turns a word like
   `2014` into a year filter, and matches the other words against each model's `search_text`
   (make + model + nicknames such as "miata"). Without a year you get up to two makes plus
   models; with one, model-years. Why it lives in Postgres: [[Decisions/Search in Postgres]].
5. **`/search?q=`** (`src/app/search/page.tsx`) shows the big search box and up to 25 results,
   grouped into makes, models and model years. No query gets a few examples to try; one
   character gets "Keep typing"; no matches get spelling tips and a link to browse.

The database function adds its (at most two) makes on top of `max_results`, so
`searchVehicles` trims the list to the limit it was given.

## The `/cars` pages

```mermaid
flowchart LR
  browse["Every make: /cars"] --> make["Its models: /cars/mazda"]
  make --> model["Its years: /cars/mazda/mx-5"]
  model --> vehicle["Vehicle page: /cars/mazda/mx-5/2014"]
  search["Search box and /search"] --> make
  search --> model
  search --> vehicle
```

| Page                          | What it shows                                                                                                                                                                      | Data (`src/lib/data/catalogue.ts`)                             |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `/cars`                       | Page header; "Most logged": the 4 model-years with the most owners, hidden until anyone logs a car; "All makes": an A–Z index with model counts                                    | `getMostLoggedVehicles(4)`, `getMakes()`                       |
| `/cars/[make]`                | Breadcrumbs; stats (models, years, owners, average rating); "Most logged" models, hidden until anyone logs one; every model, grouped into cars, SUVs, trucks and vans, A–Z in each | `getMakeBySlug(slug)`                                          |
| `/cars/[make]/[model]`        | Breadcrumbs; stats (years, owners, average rating); the top-rated and most-logged years; every year as a poster card, newest first                                                 | `getModelBySlugs(make, model)`, then `getModelYears(model.id)` |
| `/cars/[make]/[model]/[year]` | The vehicle page                                                                                                                                                                   | [[Features/Vehicle page]]                                      |

- **Slugs** are checked with `isSlug()` before any query: lower-case letters and digits joined by
  single hyphens (`mercedes-benz`, `mx-5`). Anything else is a 404 straight away, with no
  database trip and no cache entry of its own. An unknown make or model returns `null` and the
  page calls `notFound()`.
- **`params` is awaited inside `<Suspense>`**, never at the top of the page, and there's no
  `generateStaticParams` (the database can be empty at build time). The page sends its column
  and a skeleton at once; the content streams in behind it ([[Learning/Next.js 16.5 cheat sheet]]
  §1.5). `/cars` has no params at all, so it's prerendered whole.
- **Titles**: "Browse cars", "Mazda reviews by model", "Mazda MX-5 reviews by year", "Search".
- The model page's header totals are added up from the years `getModelYears` returns
  (`summarizeYears`), so the header and the grid always agree and nothing is fetched twice.

## What each page caches, and what refreshes it

Every function below starts with `'use cache'` and `cacheLife("minutes")`. Saving, editing or
deleting a log calls `updateTag` for each tag in `tagsAfterLogChange()` (`modelYear(id)`,
`model(id)`, `logs`, `profile(userId)`), which is how these pages pick up new logs.

| Function                       | Used by                                                                  | Tags                     | Refreshed when                                        |
| ------------------------------ | ------------------------------------------------------------------------ | ------------------------ | ----------------------------------------------------- |
| `searchVehicles(q, n)`         | `/api/search`, `/search`                                                 | `catalogue`, `logs`      | anyone's log changes                                  |
| `getMostLoggedVehicles(n)`     | `/cars`                                                                  | `catalogue`, `logs`      | anyone's log changes                                  |
| `getMakes()`                   | `/cars`                                                                  | `catalogue`              | the catalogue changes (see below)                     |
| `getMakeBySlug(slug)`          | `/cars/[make]`                                                           | `catalogue`, `logs`      | anyone's log changes (it counts logs across the make) |
| `getModelBySlugs(make, model)` | `/cars/[make]/[model]`                                                   | `catalogue`              | the catalogue changes                                 |
| `getModelYears(modelId)`       | `/cars/[make]/[model]` (also meant for the vehicle page's "other years") | `catalogue`, `model(id)` | a log for any year of that model changes              |

Nothing in the app calls `updateTag("catalogue")`: the catalogue only changes when
`npm run seed:vehicles` runs, outside the app. After a re-seed the pages catch up on their own:
with the `minutes` profile, an entry is refreshed in the background once it's a minute old, and
one nobody has asked for in an hour is fetched afresh.

## PostgREST's 1,000-row limit

Supabase's API (PostgREST) returns at most 1,000 rows per list (`max_rows`) and quietly drops the
rest, with no error. The catalogue has ~8,900 model-years and Ford alone about 2,000, so asking
for "every model-year of Ford" as a plain list would come back cut short, and the make page's
totals would be wrong without anyone noticing.

The cap counts each list in a response separately: the top-level rows, and each list embedded
inside a row. So `getMakeBySlug` asks for **one make row**, with its models embedded and each
model's years embedded in that:

```
makes?select=id,name,slug,models(id,name,slug,vehicle_type,image_url,model_years(year,owner_count,rating_count,rating_avg))&slug=eq.ford
```

No list comes close to 1,000: one make, ~100 models, at most ~28 years per model. The totals are
then added up in TypeScript (`summarizeYears`), weighting each year's average by its number of
ratings so the result is the average of every rating, not an average of averages. `getMakes()`
works the same way (~45 makes, each with its model ids). Every other list is small by nature: a
model's years, 25 search results, 4 most-logged cars. If a list could ever pass 1,000, page
through it with `.range()` or count in the database (a view or a function) instead.

## Known limits

- **BMW is listed by variant** (`328i`, `335i`, `M3`…), not by series ("3 Series"), because that's
  how NHTSA's vPIC database names them, and the catalogue is seeded from it
  ([[Features/Vehicle seed]]). There's no single "3 Series" to log: search for the variant or
  look under `/cars/bmw`. Nicknames in `scripts/data/vehicle-config.ts` could add series names.
- **US-market data only.** vPIC covers vehicles sold in the US, so UK- and Europe-only makes and
  models (a Vauxhall Corsa, a Peugeot 208) aren't here. Scion's models sit under Toyota ("Scion
  tC"), as vPIC files them. Model years start at 2000.
- **Owner totals add up each year's owners**, so on make and model pages someone who logged two
  years of the same model counts twice. Per-year numbers are exact.
- **Search matches words, not typos**: "civc" finds nothing. A year on its own ("2014") finds
  nothing either, because it would match half the catalogue; makes are only suggested when the
  query has no year. Results stop at 25 (8 in the suggestions).
- **Slugs are strictly lower case**: `/cars/Mazda` is a 404, not a redirect.
- **404s are streamed**: `notFound()` runs inside `<Suspense>` after the page has started
  sending, so an unknown make or model shows the 404 page with status 200 and a `noindex` tag
  rather than a real 404 status (cheat sheet §6, "Status codes under streaming").

## Files

- `src/app/search/page.tsx`, `src/app/api/search/route.ts`, `src/lib/data/search.ts`,
  `src/components/search/*` (`search-box.tsx`, `search-results.tsx`, `search-result.ts` for
  helpers shared by browser and server, `make-monogram.tsx`)
- `src/app/cars/page.tsx`, `src/app/cars/[make]/page.tsx`, `src/app/cars/[make]/[model]/page.tsx`,
  `src/lib/data/catalogue.ts`, `src/components/catalogue/*` (page header, breadcrumbs, stats,
  make index, model list and cards, year highlights, vehicle grid, skeletons)

See also: [[Architecture/Database schema]] for the `makes`, `models` and `model_years` tables, the
`model_year_details` view and `search_vehicles()`.
