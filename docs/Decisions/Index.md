---
tags: [decisions, index]
---

# Decision log

Short notes on design choices, so future-you knows _why_. Each note says what was decided, the
alternative, and the trade-off.

## Data model

- [[Decisions/Review lives on the ownership]]: one row = one car you owned + your verdict
- [[Decisions/Stats stored on model_years]]: averages are kept up to date by a trigger
- [[Decisions/Half-star ratings from 1 to 5]]
- [[Decisions/Highest rated uses a weighted score]]
- [[Decisions/Dates by month, mileage in miles]]

## Database behaviour

- [[Decisions/Search in Postgres]]: no external search service
- [[Decisions/Saving a log in one transaction]]
- [[Architecture/Security]]: grants + row-level security

## App

- [[Decisions/Two Supabase clients]]: public data vs signed-in data (and why caching cares)
- [[Decisions/Local Supabase for development]]: a real database on your laptop, no cloud needed
- [[Decisions/Full page load after sign-in]]: why signing in or out reloads the page

## Testing the rules

The security rules are checked by SQL tests that pretend to be different users: they switch to
the `authenticated` role with a fake login token for "Mel", try things, then do the same as
"Dave" and as an anonymous visitor. See `supabase/tests/` and run them with
`npx supabase test db` (needs the local stack running).
