---
tags: [architecture, security, database]
---

# Security: who can read and change what

Garagebox talks to the database straight from the app using Supabase's **publishable key**
(formerly called the "anon key"). That key is public; it ends up in the browser. So the
database itself must enforce the rules. It does this with two layers.

## Layer 1: grants (what kinds of statements a role may run)

Every request runs as one of these Postgres **roles**:

- `anon`: a visitor who isn't signed in
- `authenticated`: a signed-in user
- `service_role`: the seed scripts (secret key, never shipped to the browser)

The migrations `revoke` everything from `anon` and `authenticated`, then `grant` back only
what's needed. For example, signed-in users may `update` only the `username`, `display_name`,
`bio` and `location` columns of `profiles`.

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

## Tested

The rules were tested in SQL by pretending to be different users (see
[[Decisions/Index#Testing the rules|how]]). Confirmed:

- ✅ Mel can log a car, edit her bio; ❌ she can't change columns outside the allowed list.
- ❌ Dave can't edit, delete, re-tag or impersonate Mel's logs, or edit her profile.
- ❌ Visitors (anon) can read but can't write anything, or call `save_ownership`.
- ❌ Ratings like 4.3, dates in the future, or owning a 2014 car in 2010 are rejected.

## "security definer" functions

A few database functions run with the table owner's rights instead of the caller's:

- `handle_new_user`: creates your profile at sign-up (you can't insert profiles yourself).
- `refresh_model_year_stats` / `ownerships_refresh_stats`: update the stats on `model_years`
  (users can't write to the catalogue).

They're locked down: they can't be called through the API, and they set `search_path = ''` so
they can't be tricked into running someone else's function of the same name.
