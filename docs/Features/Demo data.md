---
tags: [feature, seed]
---

# Demo data

`npm run seed:demo` fills a development database with made-up people and the cars they've
logged, so the app looks lived-in while you build it: the home page has recent logs and a
"Highest rated" chart, garages have cars in them, and car pages have reviews and problem
reports. Part of the v1 [[Plan]].

> [!note] Everyone here is fictional
> Every person, place and review was made up for Garagebox's development data. The problems
> they describe are the kind real owners widely report, told as one person's experience, not
> as facts about every car.

## What it creates

- **13 demo accounts**, each `<username>@example.com` with the password `garagebox-demo`.
  `example.com` is reserved for examples, so these addresses can never belong to anyone.
- **A profile** for each: display name, bio and location, flagged `is_demo` so the app labels
  it (next section).
- **61 logs** of model-years from the catalogue: 16 cars still owned and 45 sold, each with
  dates, mileage and a half-star rating, most with problem tags, and all but 4 with a written
  review.

It doesn't add or edit any cars (only their stats move, as with any log), and it never touches
anyone else's account.

| Username           | Who they are                                                  |
| ------------------ | ------------------------------------------------------------- |
| `miata_mel`        | MX-5 lifer in Sheffield, with a Honda Jazz (Fit) for weekdays |
| `diesel_dave`      | trucks only, central Alberta                                  |
| `cheerio_crumbs`   | three kids, three minivans, Ohio                              |
| `400k_or_bust`     | 90 miles of commuting every weekday, Bakersfield              |
| `range_anxiety`    | electric since 2013, Vancouver                                |
| `limp_mode_lars`   | cheap old German cars, Hamilton                               |
| `first_car_fern`   | a new driver, Halifax                                         |
| `head_gasket_hal`  | Subaru loyalist, Vermont                                      |
| `redline_rosa`     | sensible daily, silly weekends, Blue Ridge Parkway            |
| `posh_and_broke`   | luxury cars at the bottom of their depreciation curve, Surrey |
| `trail_rated_tia`  | dirt roads and trailheads, Colorado                           |
| `torque_steer_tom` | hot hatches with manual gearboxes, Pittsburgh                 |
| `bench_seat_gord`  | big comfortable cars, Saskatoon                               |

The people are in `scripts/data/demo-users.ts`. Their cars and reviews are in
`scripts/data/demo-reviews.ts`, with the rules for an entry at the top of the file.

## How the app labels them

Made-up reviews must never pass for real owners' experiences, so wherever they appear the app
says so (`src/components/example-label.tsx`):

- every demo review has an **Example** tag next to its stars
- a demo garage says "Demo account: … is made up, and so are these cars and reviews"
- a car page with demo reviews says how many of them are made up, and that they count towards
  its ratings
- the home page explains the tag while any of the newest logs are demo ones

The labels come from `profiles.is_demo`, which only the seed script can set
(migration 5 in [[Architecture/Database schema]]).

## Running it

Before the first run you need the local Supabase running (`npm run db:start`), its URL and
secret key in `.env.local` ([[Manual steps]]), and the catalogue filled with
`npm run seed:vehicles` ([[Features/Vehicle seed]]). Every log points at a model-year, so with
an empty catalogue there's nothing to log.

| Command                         | What it does                                                                             |
| ------------------------------- | ---------------------------------------------------------------------------------------- |
| `npm run seed:demo`             | Creates the demo users (or finds them) and resets their profiles and logs                |
| `npm run seed:demo -- --remove` | Deletes every demo user, with their profiles and logs                                    |
| `npm run seed:demo -- --remote` | Allows a Supabase that isn't on your machine (see [[#Why hosted databases are refused]]) |

The `--` tells npm to pass the flags on to the script. The two flags can be used together.

**Signing in as a demo user:** use their email, e.g. `miata_mel@example.com`, and the password
`garagebox-demo`. It's `DEMO_PASSWORD` in `scripts/data/demo-users.ts`, and the script prints it
at the end. Handy for seeing a garage from the owner's side, Edit buttons and all.

## Re-running and removing

- **Re-running is safe.** People are matched by email. Missing accounts are created; existing
  ones are left alone, so if you're signed in as one you stay signed in. Then each person's
  profile is set again and their logs are deleted and inserted fresh. To change the demo data,
  edit the files and run it again.
- **Renamed or deleted someone in `demo-users.ts`?** The next run deletes their old account.
- **Changed a demo password while testing?** Re-running keeps it. Run `--remove`, then seed
  again, to start over.
- **`--remove`** deletes every demo account: those with the demo flag (see step 4 below) and
  any using a demo email. Deleting an account deletes its profile, which deletes its logs and
  their problem tags ("on delete cascade"). The cars in the catalogue stay as they are.

Either way, the stats on `model_years` (average rating, owner count…) are recounted by the same
trigger as for any other log ([[Decisions/Stats stored on model_years]]).

## How it works

1. **Checks the data** before connecting to anything, against the same rules as the database
   and the log form:
   - usernames follow the sign-up rules (3–20 lowercase letters, numbers or `_`, not reserved)
     and appear once; display names are 1–50 characters, bios up to 300, locations up to 60
   - each log belongs to someone in `demo-users.ts`
   - ratings are 1 to 5 in half stars
   - months are written `YYYY-MM`; a car is sold no earlier than it was bought, and bought no
     earlier than January of the year before its model year (a 2014 car from 2013-01, the same
     rule as `save_ownership`); nothing is after the current month
   - mileage is a whole number from 0 to 2,000,000, and the end reading isn't below the start
   - problem tags are from the 22 the ownerships migration creates, each listed once

   If anything is wrong, it lists every broken entry by number, like
   "entry 12 (cheerio_crumbs: 2009 honda/odyssey)", and writes nothing.

2. **Refuses a hosted database** unless you pass `--remote` (next section).
3. **Looks things up**: problem tag ids by slug, and each car's `model_years` id by make slug →
   model slug → year, in a few batched queries. A car that isn't in the catalogue is skipped
   with a warning. If none are found, it stops and asks you to run the vehicle seed.
4. **Accounts**: it lists every account (`auth.admin.listUsers`, page by page) to find the demo
   emails, and creates the missing ones with `auth.admin.createUser`: email already confirmed,
   username and display name as user metadata, and `app_metadata.demo = true`. Only the secret
   key can set `app_metadata`, so a real user can't put that flag on their own account.
5. **Profiles**: the sign-up trigger (`handle_new_user`) makes a profile, but it cuts usernames
   to 15 characters (`torque_steer_tom` would become `torque_steer_to`) and adds a number if a
   name is taken. So the script then sets the username, display name, bio and location itself.
6. **Logs**: it deletes the person's logs, inserts the new ones, then their problem tags. It
   writes to the tables with the secret key instead of calling `save_ownership`, because that
   function acts as the signed-in user (the script isn't anyone) and can't set `created_at`.
   The secret key skips row-level security ([[Architecture/Security]]), so the script fills in
   `user_id` itself, and step 1 repeats the function's checks.

### Making "Recently logged" look real

Each log gets a `created_at` in the 60 days before the run. Logs are dealt out one person at a
time (everyone's first entry, then everyone's second…), newest first, and each person's first
entry is a car they still own. So the newest logs on the home page come from different people,
with natural-looking gaps between them. Every run dates them again.

## Why hosted databases are refused

The script only runs when `NEXT_PUBLIC_SUPABASE_URL` points at `localhost` or `127.0.0.1`,
unless you add `--remote`. Two reasons:

- Every demo account has the same password, and it's written in this repo and in this note. On
  a hosted project, anyone who has read it could sign in as Mel or Dave and post as them.
- The reviews are made up. They're labelled, but on a real site they still change real cars'
  ratings.

Use `--remote` only for a throwaway or staging project where that's fine, and clear it
afterwards with `npm run seed:demo -- --remove --remote`.

## On the live site

The live site has the demo data too, so visitors don't arrive at an empty site. That was a
deliberate choice, made together with the labels above. It wasn't loaded with this script,
because of the shared password: the same rows were copied over from a local database as SQL,
with one change. Each demo account got a long random password that was never written down, so
nobody can sign in as them.

To take them off the live site, delete the `@example.com` users in the Supabase dashboard
(Authentication → Users), or run `npm run seed:demo -- --remove --remote` with the live
project's URL and secret key in `.env.local`. Deleting an account deletes its profile and logs,
and the stats trigger recounts the ratings.

## Model-years with several owners

"Highest rated" on the home page only lists model-years with at least 2 ratings
([[Features/Profile and home]]), so the data gives nine model-years more than one owner. With
only demo logs in the database, they rank like this:

| Model-year             | Owners (rating)                                              | Average | Score |
| ---------------------- | ------------------------------------------------------------ | ------- | ----- |
| 2014 Mazda MX-5        | miata_mel (5), redline_rosa (4.5), posh_and_broke (4.5)      | 4.67    | 4.002 |
| 2003 Toyota Camry      | 400k_or_bust (5), range_anxiety (4)                          | 4.50    | 3.750 |
| 2012 Honda Civic       | cheerio_crumbs (4), 400k_or_bust (4.5), torque_steer_tom (4) | 4.17    | 3.702 |
| 2017 Chevrolet Bolt EV | 400k_or_bust (4.5), range_anxiety (4)                        | 4.25    | 3.625 |
| 2011 Ford F-150        | diesel_dave (3.5), bench_seat_gord (4.5)                     | 4.00    | 3.500 |
| 2018 Toyota RAV4       | head_gasket_hal (3), redline_rosa (4), bench_seat_gord (4.5) | 3.83    | 3.498 |
| 2015 Jeep Wrangler     | cheerio_crumbs (3), trail_rated_tia (3.5)                    | 3.25    | 3.125 |
| 2008 BMW 335i          | limp_mode_lars (3.5), posh_and_broke (2.5)                   | 3.00    | 3.000 |
| 2013 Ford Focus        | 400k_or_bust (1.5), first_car_fern (2), torque_steer_tom (4) | 2.50    | 2.700 |

The score is `rating_score`, which treats every model-year as if it had two extra 3★ ratings
([[Decisions/Highest rated uses a weighted score]]). Two things worth noticing:

- The Bolt EV averages more than the Civic but ranks below it, because it has fewer ratings.
- The 2013 Focus comes ninth, so it misses the home page's eight places. Two of its owners had
  the PowerShift automatic and one had the ST with a manual gearbox, and the reviews say so.

## Seeing it in a running dev server

Pages that list logs are cached with `cacheLife("minutes")`, which refreshes them once they're a
minute old. The app's Server Actions call `updateTag()` after a write so the right pages
refresh at once, but this script runs outside Next.js and can't. So if `npm run dev` is already
running, it can show the old pages for up to a minute: reload after that, or restart it.

## Files

- `scripts/seed-demo.ts`: the script
- `scripts/data/demo-users.ts`: the people, `DEMO_PASSWORD` and `demoEmail()`
- `scripts/data/demo-reviews.ts`: their logs, and the list of problem tag slugs
- `scripts/lib/supabase-admin.ts`: the secret-key client and helpers shared with
  [[Features/Vehicle seed]]
