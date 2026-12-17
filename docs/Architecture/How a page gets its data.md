---
tags: [architecture, nextjs, caching]
---

# How a page gets its data

Every Garagebox page follows the same recipe. Once you know it, you can read any page in
`src/app/`.

## The recipe

1. **Public data comes from a cached function** in `src/lib/data/`. It starts with
   `'use cache'`, says how long the result may live (`cacheLife`) and labels it with tags
   (`cacheTag`), then queries Supabase with the cookie-free public client
   ([[Decisions/Two Supabase clients]]). The first visitor's result is stored; everyone after
   gets the stored copy.
2. **Anything about "you"** (the account menu, an "Edit log" button on your own review, "You've
   logged this car") is a small separate component wrapped in `<Suspense>`. It reads your login
   cookie through `src/lib/auth.ts`, so it runs per visitor, but the rest of the page doesn't
   wait for it.
3. **Every change goes through a Server Action** (a function marked `'use server'` that a form
   calls). It checks who you are, validates the input with zod, writes with your session (so the
   database's row-level security applies), then calls `updateTag(...)` for each tag the change
   affects and redirects.

```mermaid
flowchart TB
  subgraph Page["Vehicle page /cars/mazda/mx-5/2014"]
    direction TB
    Shell["Static shell: header, footer, layout<br/>(prerendered, sent instantly)"]
    Cached["Rating, histogram, problems, reviews<br/>'use cache' — shared by all visitors"]
    Personal["'Log this car' / 'You've logged this'<br/>&lt;Suspense&gt; — per visitor"]
  end
  Cached -- public client --> DB[(Supabase Postgres)]
  Personal -- session client + cookie --> DB
  Form["Log form"] -- Server Action --> Save["save_ownership()"] --> DB
  Save -. "updateTag('model-year:123', …)" .-> Cached
```

## The tag contract

Tags are how a write finds the cached pages it made stale. They're defined in
`src/lib/cache-tags.ts`:

| Tag                | Labels                                | Refreshed when                                                              |
| ------------------ | ------------------------------------- | --------------------------------------------------------------------------- |
| `model-year:<id>`  | a vehicle page's stats and reviews    | a log of that car is saved, edited or deleted; its owner renames themselves |
| `model:<id>`       | a model page's grid of years          | a log of any year of that model changes                                     |
| `logs`             | home page, browse, make pages, search | any log changes                                                             |
| `profile:<userId>` | a garage page                         | that user's logs or profile change                                          |
| `catalogue`        | makes, models, years                  | (only the seed script changes these; cached for hours)                      |

`tagsAfterLogChange()` returns the four tags to refresh after a log changes, so the log, edit
and delete actions can't forget one.

## Why not just fetch everything on every request?

Because then every page view would query the database. With caching, the home page, vehicle
pages and garages are served from Next.js's cache and refreshed only when something actually
changed. The rules that make this work (and the build errors you get when you break them) are in
the [[Learning/Next.js 16.5 cheat sheet]], sections 1 and 2.

## Where things live

- `src/lib/data/*.ts`: every query (`vehicles`, `catalogue`, `search`, `ownerships`, `profiles`,
  `rankings`, `picker`, `problem-tags`)
- `src/lib/auth.ts`: `getSessionUser()`, `getViewer()`, `requireUser()`
- `src/proxy.ts`: refreshes the login token on each request, sends signed-out visitors from
  `/log` and `/settings` to the login page
- Server Actions: `src/app/auth/actions.ts`, `src/app/log/actions.ts`,
  `src/app/settings/actions.ts`

Related: [[Architecture/Security]] · [[Architecture/Database schema]] · [[Plan]]
