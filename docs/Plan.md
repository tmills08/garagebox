---
tags: [plan, v1]
---

# Garagebox v1 plan

> [!note] About this plan
> You asked to see this plan and OK it before any code was written. This build ran as an
> unattended session (you asked it to continue from where it left off), so the plan was
> recorded here first and the app was built against it. Every step is its own git commit, so
> any decision below can be revisited. See [[Decisions/Index|Decisions]] for the reasoning.

## What v1 does

1. **Auth**: sign up / log in with email + password or Google ([[Features/Auth]]).
2. **Vehicle database**: makes → models → model-years, seeded from the NHTSA vPIC API
   ([[Features/Vehicle seed]]).
3. **Search** with autocomplete by make / model / year ([[Features/Search and vehicle pages]]).
4. **Vehicle page** (a model-year): average rating, number of owners, reviews
   ([[Features/Vehicle page]]).
5. **Log an ownership**: dates, mileage, ½-star rating, review, problem tags ([[Features/Logging a car]]).
6. **Profile** ("garage"): current and past cars plus reviews ([[Features/Profile and home]]).
7. **Home**: recently logged cars and highest-rated model-years.

Not in v1 (but the schema leaves room): following, lists, comments/likes, running costs,
UK DVLA/MOT lookup, payments. See "Room to grow" below.

## Status

All seven v1 features are built, each in its own commit (`git log --oneline` shows the order).
Checked with: a TypeScript build with no errors, ESLint, `next build`, 35 database tests
(`npx supabase test db`), and a scripted browser run that signs up, logs a car, edits it,
renames the profile, signs out and back in, on desktop and phone widths.
What's left for you: [[Manual steps]].

## Database schema

Full detail: [[Architecture/Database schema]] · Security rules: [[Architecture/Security]]

```mermaid
erDiagram
  makes ||--o{ models : "has"
  models ||--o{ model_years : "has"
  model_years ||--o{ ownerships : "is logged in"
  profiles ||--o{ ownerships : "logs"
  ownerships ||--o{ ownership_problems : "reports"
  problem_tags ||--o{ ownership_problems : "labels"
  auth_users ||--|| profiles : "has public profile"

  makes { bigint id PK
    text name
    text slug UK
    int nhtsa_make_id }
  models { bigint id PK
    bigint make_id FK
    text name
    text slug
    text vehicle_type
    text_array aliases
    text search_text }
  model_years { bigint id PK
    bigint model_id FK
    smallint year
    int rating_count
    numeric rating_avg
    int owner_count
    int review_count
    numeric rating_score }
  profiles { uuid id PK
    text username UK
    text display_name
    text bio
    text location
    text avatar_url }
  ownerships { uuid id PK
    uuid user_id FK
    bigint model_year_id FK
    date owned_from
    date owned_until
    int mileage_start
    int mileage_end
    numeric rating
    text review }
  problem_tags { bigint id PK
    text slug UK
    text label }
  ownership_problems { uuid ownership_id PK
    bigint tag_id PK }
```

Key points:

- People review a **model-year** (`2014 Mazda MX-5`), so `ownerships.model_year_id` points there.
- An **ownership** is one log entry. Its star rating and written review live on the same row.
- `model_years` stores its own stats (average rating, owner count…), recalculated by a database
  trigger whenever a log changes, so pages never have to count reviews on the fly.
- Row-level security: everyone can **read** everything public; you can only **change your own**
  profile and logs. Only the seed script can change the vehicle catalogue.

## Folder structure

```
garagebox/
├─ docs/                      ← this Obsidian vault
├─ scripts/
│  ├─ seed-vehicles.ts        ← NHTSA vPIC API → makes / models / model_years
│  └─ seed-demo.ts            ← fake users and reviews for development
├─ supabase/
│  ├─ config.jsonc            ← local Supabase settings (ports, auth redirect URLs)
│  └─ migrations/             ← the database schema, applied in filename order
└─ src/
   ├─ proxy.ts                ← runs before every request; keeps the login session fresh
   ├─ app/                    ← pages: the folder path is the URL
   │  ├─ page.tsx             ← home  /
   │  ├─ login/  signup/      ← auth pages
   │  ├─ auth/callback/       ← finishes Google + email-link sign-in
   │  ├─ cars/[make]/[model]/[year]/  ← vehicle page  /cars/mazda/mx-5/2014
   │  ├─ log/                 ← log a car;  log/[id]/edit  ← edit a log
   │  ├─ garage/[username]/   ← profile  /garage/miata_mel
   │  ├─ settings/            ← edit your profile
   │  └─ api/search/          ← JSON for the search box
   ├─ components/             ← reusable UI: stars, car posters, cards
   └─ lib/
      ├─ supabase/            ← Supabase clients + generated database types
      └─ data/                ← every database read lives here (the "data access layer")
```

## Build order (one commit or more per step)

1. Scaffold Next.js + Tailwind, this plan, the vault.
2. Database schema, security rules, database functions; tested with SQL as different users.
3. Vehicle seed script (NHTSA vPIC).
4. App foundation: Supabase clients, session refresh, design system, layout, shared components.
5. Features, built in parallel by agents: auth · search + vehicle pages · logging ·
   profile + settings + home · demo seed data.
6. Integrate, test end-to-end in a real browser, write the README.

## Room to grow (designed in, not built)

| Later feature        | How it fits                                                                        |
| -------------------- | ---------------------------------------------------------------------------------- |
| Following users      | `follows (follower_id, followee_id)` → both reference `profiles.id`                |
| Lists                | `lists` + `list_items (list_id, model_year_id, position, note)`                    |
| Comments / likes     | `comments (ownership_id, …)`, `likes (ownership_id, user_id)`                      |
| Running costs        | `ownership_costs (ownership_id, date, category, amount)`                           |
| UK DVLA / MOT lookup | a nullable `registration` on `ownerships`, or a `vehicles` table for physical cars |
| Payments             | `subscriptions (user_id, plan, status, …)` keyed by `profiles.id`                  |
| Real photos          | `image_url` columns already exist on `models` and `model_years`                    |
