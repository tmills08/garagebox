---
tags: [architecture, security, database]
---

# Security: who can read and change what

Garagebox talks to the database straight from the app using Supabase's **publishable key**
(formerly called the "anon key"). That key is public; it ends up in the browser, and anyone can
use it to call the database API directly, skipping the app. So the database itself must enforce
the rules. It does this in three layers.

## Layer 1: grants (what kinds of statements a role may run)

Every request runs as one of these Postgres **roles**:

- `anon`: a visitor who isn't signed in
- `authenticated`: a signed-in user
- `service_role`: the seed scripts (secret key, never shipped to the browser)

The migrations `revoke` everything from `anon` and `authenticated`, then `grant` back only
what's needed, sometimes column by column:

- `profiles`: signed-in users may `update` only `username`, `display_name`, `bio` and
  `location`.
- `ownerships`: signed-in users may write only the columns the log form fills in (car, dates,
  mileage, rating, review). The database sets `id`, `user_id` (always you), `created_at` and
  `updated_at`. Without this, someone could set their log's `created_at` to 2099 and stay at the
  top of "Recently logged" for good.

## Layer 2: row-level security (RLS) (which rows)

With RLS switched on, a table is locked until a **policy** allows something. Policies here:

| Table                                    | Read     | Create                                    | Change / delete                   |
| ---------------------------------------- | -------- | ----------------------------------------- | --------------------------------- |
| makes, models, model_years, problem_tags | everyone | seed script only                          | seed script only                  |
| profiles                                 | everyone | automatic at sign-up                      | only your own (`auth.uid() = id`) |
| ownerships                               | everyone | only as yourself (`auth.uid() = user_id`) | only your own                     |
| ownership_problems                       | everyone | only on your own logs                     | only on your own logs             |

`auth.uid()` is a Supabase function that returns the id of the signed-in user making the request,
taken from their login token, so it can't be faked by the browser.

## Layer 3: rules on the data itself

These hold however a row is written: through the app, a script, or a direct API call.

- **Check constraints**: ratings are 1–5 in half steps, the sold date isn't before the bought
  date, mileage doesn't go backwards, a review is never just spaces, usernames match
  `^[a-z0-9_]{3,20}$` and aren't on the reserved list (`admin`, `support`…; the same list as
  `src/lib/validation/username.ts`).
- **A trigger on `ownerships`** (`ownerships_check_dates`): dates can't be in the future, and you
  can't have owned a 2014 model before 2013.
- **Sign-up** (`handle_new_user`): the username and display name sent by the browser are
  checked like any other; a reserved or taken username gets a number added. The profile picture
  is taken only from a Google sign-in (an address on `googleusercontent.com`), never from what
  the browser sends with an email sign-up, which could be a tracking pixel.

## Sign-in links and redirects

- `/auth/callback` only accepts a sign-in **code** tied to the browser that started the sign-in
  (PKCE), so nobody can send you a link that quietly signs you in to _their_ account.
- After signing in, people are sent to the page they came from, but only if it's on this site:
  `safeNextPath` in `src/lib/url.ts` (with unit tests: `npm test`) rejects anything that a
  browser would read as another site, such as `//evil.com` or `/.//evil.com`.

## Tested

The rules are tested in SQL by pretending to be different users (see
[[Decisions/Index#Testing the rules|how]]); 52 checks in `supabase/tests/`. Confirmed:

- ✅ Mel can log a car and edit her bio; ❌ she can't change columns outside the allowed list
  (such as `avatar_url`, or `is_demo`, which labels a profile as made up), pick a log's
  `created_at`, rename herself `admin`, or save a blank review.
- ✅ New accounts are never demo accounts.
- ❌ Dave can't edit, delete, re-tag or impersonate Mel's logs, or edit her profile.
- ❌ Visitors (anon) can read but can't write anything, or call `save_ownership`.
- ❌ Ratings like 4.3, dates in the future, or owning a 2014 car in 2010 are rejected, through
  `save_ownership` or by writing to the table directly.
- ✅ A picture address sent with an email sign-up is ignored; a Google photo is kept.
- ✅ Two logs of the same model-year by one person count as one vote
  ([[Decisions/Stats stored on model_years]]).

## "security definer" functions

A few database functions run with the table owner's rights instead of the caller's:

- `handle_new_user`: creates your profile at sign-up (you can't insert profiles yourself).
- `refresh_model_year_stats` / `ownerships_refresh_stats`: update the stats on `model_years`
  (users can't write to the catalogue).

They're locked down: they can't be called through the API, and they set `search_path = ''` so
they can't be tricked into running someone else's function of the same name. `save_ownership`
is deliberately _not_ one of them: it runs as you, so all the rules above still apply
([[Decisions/Saving a log in one transaction]]).
