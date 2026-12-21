---
tags: [feature, vehicle]
---

# Vehicle page

`/cars/[make]/[model]/[year]`, for example `/cars/mazda/mx-5/2014`. This is the heart of
Garagebox: one model-year's average rating, how many people owned it, what went wrong, and their
reviews. It's item 4 of v1 in the [[Plan]]. The search box and the browse pages that lead here
are in [[Features/Search and vehicle pages]].

## What it shows and where the data comes from

| Part            | What you see                                                                                                                                                                                             | Data                                                                                                                                                                                                          |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hero            | Poster, breadcrumbs (Cars / make / model / year), the name in big serif type, the average rating as a big number with stars and "from 12 ratings" (or "No ratings yet"), then owners and written reviews | `getVehicleBySlugs(make, model, year)` in `src/lib/data/vehicles.ts`: one row of the `model_year_details` view. The numbers are the stats stored on `model_years` ([[Decisions/Stats stored on model_years]]) |
| Log this car    | A button to `/log?vehicle=<id>`. If you've already logged this model-year: "You've logged this", **Edit your log**, and a small "Owned another one? Log it too"                                          | Per visitor: `getSessionUser()`, then the session client asks `ownerships` for `user_id = me and model_year_id = <id>`, newest first, limit 1                                                                 |
| Ratings         | Nine bars for 1, 1.5 … 5 stars, scaled to the biggest, with "1★" and "5★" at the ends. Hovering a bar shows its count; screen readers hear "3 ratings of 4.5 stars"                                      | `getRatingBreakdown(id)` in `src/lib/data/catalogue.ts`, from the `model_year_rating_counts` view (empty steps filled in with 0)                                                                              |
| Common problems | "Rust · 3 of 5 owners", most reported first, with a thin bar for the share. "Nothing reported so far" if owners reported none                                                                            | `getProblemCounts(id)` in `catalogue.ts`, from the `model_year_problem_counts` view                                                                                                                           |
| Owner reviews   | Every log as a `ReviewCard` without the car (it's this car): written reviews first, newest first within each group. **Edit log** on your own. An empty state inviting the first log when there are none  | `getLogsForModelYear(id)` in `src/lib/data/ownerships.ts` (the newest 200 logs)                                                                                                                               |
| Other years     | A strip of the model's years, oldest first, each with its average rating, this year highlighted                                                                                                          | `getModelYears(modelId)` in `catalogue.ts`                                                                                                                                                                    |

- Until the car has at least one log, the hero leaves out the owners and reviews numbers (a row
  of zeros says nothing the "No ratings yet" doesn't), and the ratings and problems sections are
  left out too. "Other years" is left out for a model sold for a single year.
- Both numbers in "3 of 5 owners" count people: the 5 is the car's `owner_count`, and the 3 is
  how many of those owners reported the problem. Someone who logged two of the same model-year
  counts once in each, just as they get one vote in the average
  ([[Decisions/Stats stored on model_years]]).
- The browser tab says "2014 Mazda MX-5 reviews · Garagebox". The description mentions the rating
  and how many owners, or invites the first log if there are none.

## Layout

- **Desktop** (from `lg`, 1024px): two columns under the hero. Reviews on the left; ratings,
  problems and other years in a 19rem sidebar on the right. The hero's rating and button sit in a
  column of the same width, so they line up with the sidebar.
- **Phones** (checked at 375px): one column in the order hero, ratings, problems, reviews, other
  years, so the numbers come before the long read. That's the HTML order too; the desktop grid
  only places the same elements into columns, so keyboard and screen-reader order follow what
  phones show. Tablets (`sm` to `lg`) keep one column but put ratings and problems side by side.
- A soft wash behind the hero takes the poster's colour (the same `hueFromString(make + model)`
  that `CarPoster` uses), so each car's page has its own tint.

## Cached for everyone vs rendered per visitor

```mermaid
flowchart TD
  visit["Someone opens /cars/mazda/mx-5/2014"] --> shell
  subgraph shell["App Shell: the same for every car, sent at once"]
    chrome["Header and footer"]
    skeleton["VehiclePageSkeleton (the Suspense fallback)"]
  end
  shell --> vehicle
  subgraph cached["Inside Suspense: awaits params, then cached data. Identical for every visitor"]
    vehicle["getVehicleBySlugs: tags catalogue, model-year:id"]
    hero["Hero: poster, name, rating, owners, reviews"]
    ratings["getRatingBreakdown: model-year:id"]
    problems["getProblemCounts: model-year:id"]
    reviews["getLogsForModelYear: model-year:id"]
    years["getModelYears: model:modelId"]
    vehicle --> hero
    vehicle --> ratings
    vehicle --> problems
    vehicle --> reviews
    vehicle --> years
  end
  subgraph visitor["Per visitor: each in its own Suspense, reads the login cookie, never cached"]
    cta["Log this car, or You've logged this + Edit your log"]
    editlog["Edit log on your own reviews (EditLogLink)"]
  end
  hero --> cta
  reviews --> editlog
```

- There's no `generateStaticParams` (the database can be empty at build time), so `params` is
  request-time data. The page doesn't await it at the top: it sends the skeleton at once and
  awaits `params` inside `<Suspense>`. `generateMetadata` awaits it too, which is allowed.
- Every data function is `'use cache'` with `cacheLife("minutes")`, so the database is only asked
  when an entry is missing or stale. Each section also has its own `<Suspense>`: free while the
  cache is warm, and when an entry has expired the hero shows first and the section fills in.
- The only per-visitor parts are the two at the bottom of the diagram. Their fallbacks are what a
  signed-out visitor sees anyway (the plain "Log this car" button, no Edit buttons), so most
  people never notice them load. See [[Learning/Next.js 16.5 cheat sheet]] §1 and §2.

## What refreshes it after someone logs the car

Saving, editing or deleting a log calls `updateTag` for each tag in
`tagsAfterLogChange({ modelYearId, modelId, userId })` from `src/lib/cache-tags.ts`
([[Features/Logging a car]]):

| Tag                        | What it refreshes on this page                                   |
| -------------------------- | ---------------------------------------------------------------- |
| `model-year:<id>`          | hero numbers, ratings chart, problems, reviews                   |
| `model:<modelId>`          | the "Other years" strip (this year's average in it changed too)  |
| `logs`, `profile:<userId>` | nothing here; the home page, browse lists and the owner's garage |

- An edit that moves a log to a different car also refreshes the old car's tags.
- Editing a profile refreshes `model-year:<id>` for every car that person has logged, because
  their name and picture are on those reviews ([[Features/Profile and home]]).
- "You've logged this" is never cached, so it's right on the very next page view.
- If the database changes without going through the app (the demo seed script, say), nothing
  calls `updateTag`; pages catch up when their `minutes` cache entries go stale.

## The big number vs "Highest rated"

The big number is the plain average of every rating: `rating_avg`, which the stats trigger keeps
to 2 decimals and the page shows to 1. It answers "what did owners think of it?".

"Highest rated" on the home page sorts by `rating_score` instead: a weighted average that treats
every model-year as if it started with two extra 3★ ratings, and only lists model-years with at
least 2 ratings ([[Decisions/Highest rated uses a weighted score]]). The score decides the order;
it's never shown. That's why a car whose page says 5.0 can rank below one that says 4.5:

| Ratings     | Its page shows | `rating_score` | On "Highest rated"?            |
| ----------- | -------------- | -------------- | ------------------------------ |
| one 5★      | 5.0            | 3.67           | no, it needs 2 ratings         |
| two 5★      | 5.0            | 4.00           | yes, below the twenty 4.5★ car |
| twenty 4.5★ | 4.5            | 4.36           | yes                            |

## Unknown cars and bad URLs

`findVehicle` in `page.tsx` checks the URL before any query: make and model must be slugs
(`isSlug`: lower-case letters and digits joined by hyphens) and the year must be four digits. Junk
URLs and cars that aren't in the catalogue both end in `notFound()`. That runs inside
`<Suspense>` after the skeleton has started streaming, so the response keeps status 200 and
Next.js adds a `noindex` tag. A real 404 status code would need a check in `src/proxy.ts`
(cheat sheet §6).

## Files

- `src/app/cars/[make]/[model]/[year]/page.tsx`: URL checks, metadata, `notFound()`
- `src/components/vehicle/vehicle-view.tsx`: the layout and its `<Suspense>` boundaries
- `src/components/vehicle/vehicle-hero.tsx`, `log-this-car.tsx` (the per-visitor part)
- `src/components/vehicle/rating-breakdown.tsx`, `common-problems.tsx`, `vehicle-reviews.tsx`,
  `other-years.tsx`, `vehicle-page-skeleton.tsx`
- No new data functions: everything comes from `vehicles.ts`, `catalogue.ts` and `ownerships.ts`
  in `src/lib/data/`.
