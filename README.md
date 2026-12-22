# Garagebox

**Letterboxd for used cars.** Log the cars you've owned, rate the model-year ("2014 Mazda MX-5")
from 1 to 5 stars in half steps, write the review you wish you'd read before buying, and keep a
public garage of everything you've driven.

Built with Next.js 16.5 (App Router, TypeScript), Supabase (Postgres + Auth, with row-level
security) and Tailwind CSS 4. Deploys to Vercel.

| Home                               | Vehicle page                             | Phone                                             |
| ---------------------------------- | ---------------------------------------- | ------------------------------------------------- |
| ![Home page](docs/images/home.jpg) | ![Vehicle page](docs/images/vehicle.jpg) | ![Vehicle page on a phone](docs/images/phone.jpg) |

> [!NOTE]
> The `docs/` folder is an [Obsidian](https://obsidian.md) vault: open it as a vault to read the
> plan, architecture, design decisions and a Next.js cheat sheet, with diagrams and links.
> Start at `docs/Home.md`. Everything there is plain Markdown, so GitHub renders it too.

## What's in v1

- **Accounts**: sign up / log in with email and password, or Google.
- **Vehicle database**: 45 makes, ~975 models and ~8,900 model-years from 2000 onwards, loaded
  from the free [NHTSA vPIC API](https://vpic.nhtsa.dot.gov/api/) by a script.
- **Search** with autocomplete by make, model and year ("miata 2014", "f150", "golf gti").
- **Vehicle pages**: average rating, owners, a ratings histogram, the most reported problems and
  every owner's review.
- **Log a car**: pick the model-year, months owned, mileage bought and sold at, a half-star
  rating, a review and "problems encountered" tags (gearbox, electrics, rust…). Edit or delete it
  later.
- **Garages** (profiles): current and past cars, stats and reviews. Edit your profile in Settings.
- **Home page**: recently logged cars and the highest-rated model-years.

---

## Quick start (on your computer)

You need **Node.js 20.9 or newer** and **Docker Desktop** (running). Docker runs a complete
local copy of Supabase, so you can develop without creating a Supabase account.

```bash
npm install
```

```bash
npm run db:start
```

The first `db:start` downloads the Supabase containers (a few minutes). When it finishes it
prints the local URLs and keys; you can see them again any time with `npx supabase status`.

Create `.env.local` from the template and fill it in (see [Environment variables](#environment-variables)):

```bash
cp .env.example .env.local
```

For the local stack the values are:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<PUBLISHABLE_KEY from npx supabase status>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
SUPABASE_SECRET_KEY=<SECRET_KEY from npx supabase status>
```

Load the cars (about two minutes the first time; the API responses are cached in
`scripts/.cache/`, so re-runs take a second):

```bash
npm run seed:vehicles
```

Optionally, add 13 fictional owners and 61 reviews so the site looks alive:

```bash
npm run seed:demo
```

Every demo account uses the password `garagebox-demo` (for example
`miata_mel@example.com`), so you can log in as one. The app tags their reviews "Example", so
nobody takes them for real owners' experiences.

Start the app and open <http://localhost:3000>:

```bash
npm run dev
```

Local extras: Supabase Studio (a database browser) is at <http://127.0.0.1:54323>, and every
email the local stack sends (sign-up confirmations, if you turn them on) lands in Mailpit at
<http://127.0.0.1:54324> instead of a real inbox.

## Environment variables

| Variable                               | Where it's used                  | Where to find it                                                                                                                                       |
| -------------------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `NEXT_PUBLIC_SUPABASE_URL`             | App (browser and server)         | Local: `API_URL` from `npx supabase status`. Hosted: dashboard → Project Settings → Data API                                                           |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | App (browser and server)         | Local: `PUBLISHABLE_KEY`. Hosted: Project Settings → API Keys (`sb_publishable_…`). An older `anon` key also works, as `NEXT_PUBLIC_SUPABASE_ANON_KEY` |
| `NEXT_PUBLIC_SITE_URL`                 | Sign-up and Google sign-in links | `http://localhost:3000` locally; your real address in production, no trailing slash                                                                    |
| `SUPABASE_SECRET_KEY`                  | Seed scripts only                | Local: `SECRET_KEY`. Hosted: Project Settings → API Keys (`sb_secret_…`). An older `service_role` key also works, as `SUPABASE_SERVICE_ROLE_KEY`       |

The URL and publishable key are meant to be public: the browser receives them, and the
database's row-level security decides what each visitor may read and change (see
`docs/Architecture/Security.md`).

> [!CAUTION]
> `SUPABASE_SECRET_KEY` bypasses all security rules. Keep it in `.env.local` on your machine
> for the seed scripts. Never prefix it with `NEXT_PUBLIC_`, never commit it, and don't add it
> to Vercel: the app itself never needs it.

## Setting up a hosted Supabase project

Do this when you want the site online (the local stack is enough for development).

1. **Create a project** at <https://supabase.com/dashboard> (the free tier is fine). Save the
   database password it asks for.
2. **Create the tables.** Link this folder to the project and push the migrations in
   `supabase/migrations/` (it asks for the database password):

   ```bash
   npx supabase login
   ```

   ```bash
   npx supabase link --project-ref <your-project-ref>
   ```

   ```bash
   npx supabase db push
   ```

   The project ref is the part of your project URL before `.supabase.co`. (Alternative: paste
   each migration file, in order, into the dashboard's SQL Editor and run it.)

3. **Point your `.env.local` at the hosted project** (URL, publishable key and secret key from
   the dashboard), then load the cars into it:

   ```bash
   npm run seed:vehicles
   ```

   The demo seed refuses to run against a hosted database unless you add `-- --remote`, because
   every demo account shares a password that's published here. (The live Garagebox site does
   show the labelled demo reviews, copied in with passwords nobody knows: see
   [docs/Features/Demo data.md](docs/Features/Demo%20data.md).)

4. **Auth settings** (dashboard → Authentication → URL Configuration): set **Site URL** to your
   live address (for example `https://garagebox.vercel.app`) and add
   `https://garagebox.vercel.app/**` to **Redirect URLs**. Keep `http://localhost:3000/**` there
   too if you'll run the app locally against this project.
5. **Email confirmation** is on by default for hosted projects: new users must click a link
   before they can log in, and Garagebox shows them a "check your inbox" message. Supabase's
   built-in email sender only allows a few messages an hour, so for real use add your own SMTP
   provider (Authentication → Emails → SMTP Settings).

## Google sign-in

The "Continue with Google" button appears only once Google is switched on in Supabase. Until
then, development builds show a hint instead and production hides the button.

1. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials), configure the
   OAuth consent screen, then create an **OAuth client ID** of type **Web application**.
2. Add the authorised redirect URI, which points at **Supabase**, not at Garagebox:
   - hosted: `https://<your-project-ref>.supabase.co/auth/v1/callback`
   - local: `http://127.0.0.1:54321/auth/v1/callback`
3. **Hosted:** dashboard → Authentication → Sign In / Providers → Google: switch it on and paste
   the client ID and secret.
   **Local:** create `supabase/.env` (git ignores it) containing:

   ```dotenv
   SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID=<client id>
   SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET=<client secret>
   ```

   then set `"enabled": true` in the `google` block of `supabase/config.jsonc` and restart:

   ```bash
   npx supabase stop && npx supabase start
   ```

4. Restart `npm run dev`. (The app checks whether Google is on and caches the answer for up to
   an hour.)

New Google users get a username made from their name (for example `mel_hargreaves`); they can
change it in Settings.

## Deploying to Vercel

1. Push this repository to GitHub and import it at <https://vercel.com/new>. Vercel detects
   Next.js; keep the defaults.
2. Add three environment variables (Project → Settings → Environment Variables):
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and
   `NEXT_PUBLIC_SITE_URL` (your Vercel address, for example `https://garagebox.vercel.app`).
   **Not** the secret key.
3. Deploy. The build reads from your hosted database (pages like the home page are
   pre-rendered), so finish the hosted Supabase setup above first.
4. Add the Vercel address to Supabase's Site URL and Redirect URLs (step 4 of the hosted setup),
   or sign-in links will point at localhost.

Pages are cached, and saving a log refreshes the cached copies it affects. On Vercel that's
handled for you. If you host it yourself on more than one server, each server keeps its own
cache in memory, so a save refreshes only the server that handled it and the others catch up
within a few minutes; to fix that, Next.js needs a shared cache (see "cacheHandlers" in the
Next.js docs).

## Scripts

| Command                        | What it does                                                                                                                                             |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                  | Start the app in development mode at http://localhost:3000                                                                                               |
| `npm run build` / `npm start`  | Production build / serve it                                                                                                                              |
| `npm run lint`                 | ESLint                                                                                                                                                   |
| `npm run typecheck`            | Generate route types, then check TypeScript                                                                                                              |
| `npm run format`               | Prettier (with Tailwind class sorting)                                                                                                                   |
| `npm run db:start` / `db:stop` | Start / stop the local Supabase stack (Docker)                                                                                                           |
| `npm run db:reset`             | Rebuild the local database from the migrations (deletes local data; re-run the seeds after)                                                              |
| `npm run db:types`             | Regenerate `src/lib/supabase/database.types.ts` after changing the schema                                                                                |
| `npm run seed:vehicles`        | Load makes, models and model-years from NHTSA. Flags: `-- --makes mazda,honda`, `-- --from 2010 --to 2015`, `-- --dry-run`, `-- --refresh`, `-- --prune` |
| `npm run seed:demo`            | Add fictional users and reviews (local only). `-- --remove` deletes them                                                                                 |
| `npx supabase test db`         | Run the database tests in `supabase/tests/` (security rules, stats, search)                                                                              |
| `npm test`                     | Run the unit tests (the sign-in redirect check)                                                                                                          |

## How it's organised

```text
src/
  app/                 pages and routes (App Router)
    cars/[make]/[model]/[year]/   the vehicle page
    garage/[username]/            a user's garage
    log/                          log, edit and delete a car
    login/ signup/ auth/          accounts and the sign-in callback
    api/                          JSON for search suggestions and the car picker
  components/          UI, grouped by feature (ui/ holds buttons and form controls)
  lib/
    data/              every database query (cached where the data is public)
    supabase/          the two Supabase clients and generated database types
    auth.ts            who is signed in
  proxy.ts             keeps the login session fresh (Next.js 16's "middleware")
supabase/
  migrations/          the database schema, security rules and functions
  tests/               database tests (pgTAP)
scripts/               seed scripts (NHTSA catalogue, demo data)
docs/                  Obsidian vault: plan, architecture, decisions, cheat sheet
```

The short version of the architecture (more in `docs/Architecture/How a page gets its data.md`):
public pages are cached and shared by every visitor; the few per-visitor bits (your account
menu, "Edit log" on your own reviews) stream in separately; and every write goes through a Server
Action that the database checks again with row-level security.

## Known limits of v1

- **US-market data.** NHTSA lists cars sold in the US, so European-only models (a Vauxhall
  Corsa, say) are missing, and some names follow US branding.
- **BMW is listed by variant** (328i, 335i…) rather than "3 Series", and Saturn by trim, because
  that's how NHTSA names them.
- **Miles only**, and ownership dates by month.
- **No password reset yet**: a forgotten password needs a new account (or a reset from the
  Supabase dashboard).
- **No "resend confirmation email" yet** (hosted projects only, where confirmation is on): an
  account that never confirms keeps its username. Delete it in the Supabase dashboard
  (Authentication → Users) to free the name.
- Not built yet, but the database leaves room for them: following people, lists,
  comments and likes, running-cost tracking, UK number-plate (DVLA/MOT) lookup, payments. See
  `docs/Plan.md` → "Room to grow".
