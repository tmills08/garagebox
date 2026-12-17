---
tags: [learning, glossary]
---

# Glossary

The jargon used in this project, in one place. Alphabetical.

**App Router**: Next.js's way of mapping folders in `src/app/` to URLs. `src/app/cars/[make]/page.tsx`
is the page at `/cars/<anything>`; the `[make]` part arrives as a parameter.

**Cache Components**: the Next.js 16 rendering model used here. Pages are split into a part
that can be prepared ahead of time and shared, and "holes" that render per request. See
[[Learning/Next.js 16.5 cheat sheet]].

**`cacheLife` / `cacheTag` / `updateTag`**: how long a cached result lives; a label on it; and
"throw away everything with this label" after a change. See [[Architecture/How a page gets its data]].

**Client component**: a React component that also runs in the browser (marked `"use client"`),
needed for anything interactive: the search box, the star picker, dropdown menus. Everything
else is a server component.

**Grant**: a Postgres permission on a whole table or column ("anon may `select` from
`makes`"). The first of two security layers. See [[Architecture/Security]].

**Migration**: a numbered SQL file in `supabase/migrations/` that changes the database schema.
Run in order, they rebuild the database from nothing. See [[Decisions/Local Supabase for development]].

**Model-year**: one model in one year, e.g. the 2014 Mazda MX-5. It's what people rate, because
the same model can change a lot between years.

**OAuth / PKCE**: the standard "Sign in with Google" handshake. PKCE adds a one-time secret kept
in a cookie, so a stolen sign-in code is useless to anyone else. See [[Features/Auth]].

**Ownership / log**: one person's time with one car: dates, mileage, rating, review, problems.
Table `ownerships`. See [[Decisions/Review lives on the ownership]].

**pgTAP**: a testing tool for Postgres. Our tests in `supabase/tests/` pretend to be different
users and check what each may do.

**Prerendering**: building a page's HTML ahead of time (at build or after a cache refresh)
rather than for each visitor.

**Proxy** (`src/proxy.ts`): code that runs before every page request. Next.js 16's new name for
"middleware".

**PostgREST**: the service inside Supabase that turns database tables into a web API; the
`supabase.from("makes").select(...)` calls go through it. It returns at most 1,000 rows per
request.

**Publishable key / secret key**: Supabase's two API keys. The publishable one (formerly "anon")
is public and limited by security rules; the secret one (formerly "service_role") ignores them
and must stay private. See [[Manual steps]].

**Row-level security (RLS)**: Postgres rules about which _rows_ a user may read or change
("only your own logs"). The second security layer. See [[Architecture/Security]].

**Server Action**: an async function marked `'use server'` that a form can call directly. It runs
on the server, so it can check who you are and write to the database.

**Slug**: the URL-friendly version of a name: "Land Rover" → `land-rover`, "MX-5" → `mx-5`.

**Suspense**: a React boundary with a placeholder (`fallback`) shown until the content inside is
ready. Here it marks the per-visitor parts of a page.

**Trigger**: database code that runs automatically when rows change. Ours keep each model-year's
average rating up to date ([[Decisions/Stats stored on model_years]]) and create a profile when
someone signs up.

**vPIC**: NHTSA's free Vehicle Product Information Catalog API, the source of all makes and
models. See [[Features/Vehicle seed]].

**Weighted score**: the "Highest rated" ranking adds two imaginary 3-star ratings to every
car, so one lucky 5-star review can't top the chart. See
[[Decisions/Highest rated uses a weighted score]].

**zod**: a library that checks form input against rules ("rating is 1–5 in half steps") and
produces friendly error messages.
