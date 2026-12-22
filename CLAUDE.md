# Garagebox: notes for Claude

@AGENTS.md

Garagebox is a "Letterboxd for used cars": people log cars they've owned, rate and review the
model-year ("2014 Mazda MX-5") and build a public garage. The plan, schema and build order are
in `docs/Plan.md`; `docs/` is an Obsidian vault (use `[[wikilinks]]` between notes).

**Before writing any Next.js code, read `docs/Learning/Next.js 16.5 cheat sheet.md`.** This is
Next.js 16.5 with Cache Components on, and much of what you remember from Next 13–15 is wrong here.

## Stack

- Next.js 16.5 App Router, React 19.3, TypeScript (strict), Tailwind CSS 4. Code lives in `src/`.
- Supabase: Postgres + Auth. Schema in `supabase/migrations/` (makes → models → model_years;
  profiles; ownerships + ownership_problems + problem_tags). Generated types in
  `src/lib/supabase/database.types.ts` (regenerate with `npm run db:types`, never edit by hand).
- zod 4 for validating form input (`z.flattenError(error).fieldErrors`, not `error.flatten()`).

## Commands

`npm run dev` · `npm run build` · `npm run lint` · `npm run typecheck` · `npm test` · `npm run format`
`npm run db:start` / `db:reset` / `db:types` · `npm run seed:vehicles` · `npm run seed:demo`

## How data flows (follow these patterns)

- **Public data** (cars, reviews, profiles): functions in `src/lib/data/*.ts` (`import "server-only"`),
  each starting with `'use cache'`, then `cacheLife(...)` and `cacheTag(...)` using names from
  `src/lib/cache-tags.ts`. Query with `createPublicClient()` created _inside_ the function.
  Return the camelCase types from `src/lib/types.ts`, not raw rows. Return `null` for "not found"
  and let the page call `notFound()`.
- **Who is signed in**: only through `src/lib/auth.ts` (`getSessionUser`, `getViewer`,
  `requireUser`). These read cookies, so call them in Server Actions, Route Handlers, or
  components rendered inside `<Suspense>`. Never inside `'use cache'`.
- **Per-user reads and all writes**: `createSessionClient()` from `src/lib/supabase/server.ts`
  (acts as the user, so row-level security applies). Writes happen in Server Actions.
- **Saving a log**: the `save_ownership` Postgres function (one transaction for the log and its
  problem tags). Deleting: `delete from ownerships` via the session client (RLS limits it to the owner).
  Data rules belong in the database, not only in the app: check constraints, the
  `ownerships_check_dates` trigger, column grants (users can't set `user_id`/`created_at`).
  Stats count one vote per owner.
- **After a write**: call `updateTag()` for every affected tag, then `redirect()` last, outside
  `try/catch`. For logs, `tagsAfterLogChange({ modelYearId, modelId, userId })` in
  `src/lib/cache-tags.ts` lists them (on an edit that changes the car, also the old car's tags).
- **Cache tag contract** (so writes refresh the right pages): vehicle-page data is tagged
  `modelYear(id)`; model-page data `model(id)`; anything listing or counting logs across the site
  (home, browse, search, rankings) `logs`; a garage `profile(userId)`; the catalogue `catalogue`.
- **Sign-in and sign-out** finish with a full page load (`window.location.assign(...)` on the
  client) rather than a client-side navigation, so no page kept in memory shows the old account.

## Pages under Cache Components

- Don't `await params` or `searchParams` at the top of a page. Render the static parts, and
  resolve them inside a `<Suspense>` child (pass the promise down, await it in the child).
- Don't use `generateStaticParams` (the database can be empty at build time).
- `generateMetadata` may `await params` and call cached data functions.
- Anything per-user (an "Edit" button only the owner sees) goes in its own small component
  inside `<Suspense>`, so the rest of the page stays cacheable.
- Use `routes.*` from `src/lib/routes.ts` to build every internal link. Query-string helpers
  (`firstParam`, `safeNextPath` against open redirects) are in `src/lib/url.ts`.

## UI kit (reuse before writing new)

- Tokens: `src/app/globals.css`. Colours: `ink-950` (page) … `ink-50` (brightest text), `accent`
  (amber; stars, primary buttons), `danger`, `success`. Fonts: `font-display` (Fraunces serif,
  headings and big numbers), default sans (Geist), `font-mono`.
- `src/components/`: `ui/button.tsx` (`Button`, `buttonClasses()` for links), `ui/form.tsx`
  (`Label`, `Input`, `Textarea`, `Select`, `Hint`, `FieldError`, `FormMessage`),
  `layout/container.tsx`, `star-rating.tsx`, `car-poster.tsx`, `avatar.tsx`, `vehicle-card.tsx`,
  `review-card.tsx` (each review has `id="log-<id>"` for links), `problem-tags.tsx`,
  `section-heading.tsx`, `empty-state.tsx`, `owner-only.tsx` (`OwnerOnly`, `EditLogLink`: owner-only
  controls that are safe in cached pages), `example-label.tsx` (`ExampleLabel`, `ExamplesNote`:
  demo content from `profiles.is_demo` must always be labelled as made up). Username rules:
  `src/lib/validation/username.ts`.
- Look: dark, editorial, generous spacing. Page titles in `font-display`, section headings via
  `SectionHeading`, stars front and centre. Mobile first: check layouts at 375px wide.
- Formatting helpers in `src/lib/format.ts` (dates by month, miles, ratings). They never read
  the clock; avoid `Date.now()`/`new Date()` in server components (see cheat sheet §1.4).
- Accessible by default: real `<label>`s, visible focus, `aria-live` for form messages,
  buttons are `<button>`, links are `<Link>`.

## Writing style

Comments and docs in plain English for a student audience: say _why_, briefly. No marketing
words. Product copy is warm and a little wry, like a car enthusiast talking to a friend.

## Parallel agents

When several agents build features at once in this tree:

- **Don't use Bash** (it stalls waiting for permission). Use Read, Glob, Grep, Write and Edit.
  The coordinating session runs typecheck, lint, build, tests and git.
- Only create or edit the files your brief assigns to you. Shared files (`src/lib/*` that
  already exist, `src/components/*` listed above, `globals.css`, `layout.tsx`, migrations) are
  read-only: if you need a change there, describe it in your final report instead.
- Put new components in your feature's folder (`src/components/<feature>/`), new data
  functions in a new `src/lib/data/<feature>.ts`.
- Write a feature note at `docs/Features/<Feature>.md` (Obsidian: frontmatter `tags`, short
  sections, `[[wikilinks]]` to `Plan`, `Architecture/Database schema`, decision notes).
- Double-check imports, prop names and types by reading the files you depend on; nobody can
  compile your code until you finish.
