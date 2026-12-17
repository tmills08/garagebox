---
tags: [feature, profile]
---

# Profile and home

Three pages: the **home page** everyone lands on, each member's **garage** at
`/garage/<username>`, and **settings**, where you edit your own profile. Part of v1 in the
[[Plan]]. The rule throughout: public data is cached once and shared by every visitor, and only
the small bits that depend on who is looking are rendered per visitor (see
[[Learning/Next.js 16.5 cheat sheet]] §1 and §2).

## Home `/`

| Section         | What it shows                                                                                           | Data                                                                                                                                                      |
| --------------- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hero            | Headline, "Log a car" and "Browse cars" buttons, a stats line: cars logged · owners · model-years rated | `getSiteStats()` in `src/lib/data/rankings.ts`: three counts on `ownerships`, `profiles` with at least one log, and `model_years` with `rating_count > 0` |
| Recently logged | The 8 newest logs as review cards, 2 columns on desktop                                                 | `getRecentLogs(8)` in `src/lib/data/ownerships.ts`                                                                                                        |
| Highest rated   | The top 8 model-years as poster cards, 2 columns on phones and 4 on desktop                             | `getTopRatedVehicles(8)` in `rankings.ts`, from the `model_year_details` view                                                                             |

- An empty database gets friendly empty states ("No cars logged yet. Be the first.").
- "Log a car" links to `/log`; the proxy sends signed-out visitors to log in first.
- Every function above is `'use cache'` with `cacheLife("minutes")` and the tag `logs`, so the
  whole page is prerendered and served from cache. Saving, editing or deleting any log calls
  `updateTag("logs")` and the page is rebuilt on the next visit. The only per-visitor part is
  the header's account menu, which the layout renders inside `<Suspense>`.

### How "Highest rated" ranks

Model-years with at least `MIN_RATINGS_FOR_RANKING` (2) ratings, sorted by `rating_score`
(highest first), then by `rating_count` to break ties. `rating_score` is a weighted average that
treats every car as if it started with two extra 3★ ratings, so one lone 5★ review can't beat
twenty 4.5★ ones: [[Decisions/Highest rated uses a weighted score]]. The score is stored on
`model_years` and indexed ([[Decisions/Stats stored on model_years]]), so the ranking is a single
sorted query.

## Garage `/garage/<username>`

What it shows:

- **Header**: avatar (Google picture or initials), display name, @username, location, bio,
  "Member since Mar 2026". The owner also sees an **Edit profile** button.
- **Stats**: cars logged, cars owned now, the average rating they give, and miles logged (miles
  driven, summed over the logs where both odometer readings are known).
- **In the garage**: current cars (`owned_until` is null), drawn large.
- **Previously owned**: sold cars, most recently sold first.
- **Reviews**: logs with written reviews. The owner sees **Edit log** on each car and review.
- An empty garage says "Your garage is empty. Log your first car." to its owner and
  "Mel hasn't logged any cars yet." to everyone else.

Data: `getProfileByUsername(username)` in `src/lib/data/profiles.ts`, then
`getLogsForUser(profile.id)` in `src/lib/data/ownerships.ts`. Both are cached and tagged
`profile(userId)`. The stats are worked out from the logs, with no extra query. An unknown
username returns `null` and the page calls `notFound()`.

There's no `generateStaticParams` (the database can be empty at build time), so `params` is
request-time data. The page doesn't await it at the top: it sends the page column and a skeleton
at once, and awaits `params` inside `<Suspense>`. `generateMetadata` awaits it too, for titles
like "Mel's garage".

```mermaid
flowchart TD
  visit["Someone opens /garage/mel"] --> shell
  subgraph shell["App Shell: the same for every garage, sent at once"]
    chrome["Header, footer, page column"]
    skeleton["GarageSkeleton (the Suspense fallback)"]
  end
  shell --> garage
  subgraph garage["Garage, inside Suspense: awaits params"]
    profile["getProfileByUsername: use cache, tag profile:id"]
    logs["getLogsForUser: use cache, tag profile:id"]
    view["GarageView: header, stats, cars, reviews. Identical for every visitor"]
    profile --> logs --> view
  end
  view --> mine
  subgraph mine["Per visitor: each in its own Suspense, reads the login cookie"]
    edit["Edit profile button (OwnerOnly)"]
    editlog["Edit log buttons (EditLogLink)"]
    empty["Empty garage copy: owner or visitor"]
  end
```

Cached for everyone: the profile, the logs and everything drawn from them. Rendered per visitor:
only the three owner-only pieces at the bottom of the diagram, so a visitor's page never waits
for a login check before showing the garage.

A username nobody has is only remembered as "not found" for about a minute
(`cacheLife("seconds")`), because someone could sign up with it, or rename themselves to it, at
any moment. Real profiles are kept for `cacheLife("minutes")` and refreshed by their tag.

## Settings `/settings`

Signed-in members only: the proxy redirects everyone else to `/login`, and the page checks again
with `requireUser("/settings")` inside `<Suspense>`. It loads your profile with the session client
(acting as you, uncached) and shows a form for:

| Field        | Rules                                                                           |
| ------------ | ------------------------------------------------------------------------------- |
| Display name | up to 50 characters; blank means "use my username"                              |
| Username     | 3–20 lowercase letters, numbers or underscores, not reserved (`usernameSchema`) |
| Bio          | up to 300 characters, with a live counter                                       |
| Location     | up to 60 characters                                                             |

Your sign-in email is shown read-only. Avatars aren't editable in v1.

The form (`src/components/settings/profile-form.tsx`) uses `useActionState` with the
`updateProfile` Server Action (`src/app/settings/actions.ts`), which:

1. checks who is signed in again (a Server Action is a public endpoint);
2. validates with zod and returns `z.flattenError(error).fieldErrors` plus the submitted values,
   so the form keeps what you typed;
3. updates `profiles` with the session client. Row-level security and column grants allow
   exactly these four columns on your own row ([[Architecture/Security]]). A Postgres unique
   violation (`23505`) becomes "That username is taken.";
4. refreshes the cache (below), then either shows "Saved." or, if the username changed,
   redirects to the new garage address. The old address stops working.

## What a profile edit refreshes

Your name and picture appear on more pages than your garage, so the action calls `updateTag` for:

| Tag                                                | Pages refreshed                                                       |
| -------------------------------------------------- | --------------------------------------------------------------------- |
| `profile(yourId)`                                  | your garage: profile and logs                                         |
| `logs`                                             | the home page and other site-wide lists (review cards show your name) |
| `modelYear(id)` for every model-year you've logged | those car pages (your reviews show your name)                         |

After a rename it also calls `revalidatePath` on the new garage address, in case someone looked
it up while it was still empty.

## Files

- `src/app/page.tsx`, `src/components/home/*`
- `src/app/garage/[username]/page.tsx`, `src/components/garage/*`
- `src/app/settings/page.tsx`, `src/app/settings/actions.ts`, `src/components/settings/*`
- `src/lib/data/profiles.ts`, `src/lib/data/rankings.ts`

See also: [[Architecture/Database schema]] for the `profiles`, `ownerships` and `model_years`
tables.
