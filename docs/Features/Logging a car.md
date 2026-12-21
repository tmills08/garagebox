---
tags: [feature, logging]
---

# Logging a car

A **log** is one ownership: which model-year you had ("2014 Mazda MX-5"), when, how far you
drove it, a 1–5 star rating (half stars allowed), a written review and any problems. Item 5 of v1
in the [[Plan]]. The rating and review live on the ownership itself
([[Decisions/Review lives on the ownership]]).

## Pages

| URL                | What it does                                                                                                                                      |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/log`             | Log a car. Heading "Log a car" is prerendered; the form renders per request inside `<Suspense>` (it needs the login cookie and the query string). |
| `/log?vehicle=123` | Same, with model-year 123 already chosen (for a "Log this car" button on a car's page). An unknown id just gives the empty picker.                |
| `/log/<id>/edit`   | Edit one of your own logs, or delete it. A non-UUID id, or a log that isn't yours, is a 404.                                                      |

Both are for signed-in members only: `src/proxy.ts` sends everyone else to `/login?next=…`, and
each page calls `requireUser(...)` again inside `<Suspense>` (the proxy is a convenience, not the
security). The edit page loads the log with the session client filtered by `id` **and**
`user_id = me`, so someone else's log is simply "not found".

## Fields and rules

| Section           | Field                                      | Rules                                                                                                                             |
| ----------------- | ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| The car           | Make → Model → Year                        | Required. The chosen model-year id goes in a hidden `modelYearId` input.                                                          |
| When you owned it | Owned from (month + year)                  | Required. Not in the future. Not before the year before the model year (a 2014 model went on sale in 2013 at the earliest).       |
|                   | Owned until (month + year)                 | Required unless "I still own it" is ticked (then `null`, and the selects are hidden). Not in the future, not before "owned from". |
|                   | Mileage when bought / when sold (or "now") | Optional whole miles, 0–2,000,000; "88,000" is fine (commas are stripped). The second can't be lower than the first.              |
| Your verdict      | Rating                                     | Required: 1 to 5 in steps of 0.5 ([[Decisions/Half-star ratings from 1 to 5]]).                                                   |
|                   | Review                                     | Optional, up to 10,000 characters, with a live counter.                                                                           |
| What went wrong   | Problems                                   | Optional tick-box chips from `problem_tags` (engine, gearbox, rust…).                                                             |

Dates are stored as the 1st of the chosen month; mileage in miles
([[Decisions/Dates by month, mileage in miles]]). Year options run from the car's model year − 1
to this year, newest first, and months after the current one are disabled in the current year.
"Today" is worked out on the server, after `await io()`, inside the `<Suspense>` part of the page
(cheat sheet §1.4), and passed to the form.

The same rules are checked three times, each for a reason:

1. **In the browser**: `required` on the selects and the rating radios, so the browser stops an
   obviously incomplete form without a round trip.
2. **In the Server Action** with zod (`src/lib/validation/ownership.ts`), for friendly messages
   under each field. A Server Action is a public endpoint, so it trusts nothing the form says.
3. **In the database**: check constraints on `ownerships` and the checks inside `save_ownership`,
   which hold even for a client that skips the first two.

## How a save works

```mermaid
sequenceDiagram
  actor Owner
  participant Form as LogForm (browser)
  participant Action as saveOwnership (Server Action)
  participant Fn as save_ownership (Postgres)
  participant Trigger as stats trigger
  participant Cache as Next.js cache
  Owner->>Form: Press "Save log"
  Form->>Action: FormData
  Action->>Action: getSessionUser, zod checks, getVehicleById
  alt something needs fixing
    Action-->>Form: values, field errors, message
  else all good
    Action->>Fn: rpc save_ownership, as the signed-in user
    Note over Fn: One transaction: insert or update the ownership and replace its problem tags
    Fn->>Trigger: after insert or update on ownerships
    Trigger->>Fn: refresh_model_year_stats updates rating_avg and counts on model_years
    Fn-->>Action: the ownership id
    Action->>Cache: updateTag for each tag from tagsAfterLogChange
    Action-->>Owner: redirect to the car page, scrolled to the new review
  end
```

- Everything happens in **one transaction**, so a log is never saved without its problem tags
  ([[Decisions/Saving a log in one transaction]]). The function runs as the user
  (`security invoker`), so row-level security still decides what they may change.
- The `ownerships_refresh_stats` trigger recalculates the car's average and counts on
  `model_years` inside that same transaction ([[Decisions/Stats stored on model_years]]), so the
  car page is right the moment it reloads.
- Errors from the function: `22023` carries a message written for people ("Ownership dates can't
  be in the future.", raised by the `ownerships_check_dates` trigger on the table) and is shown
  as is; `P0002` becomes "That log doesn't exist or isn't
  yours."; anything else gets a generic "We couldn't save your log" (and is logged on the server).
- `redirect()` comes last, outside any `try/catch`, because it works by throwing.
- **Deleting** (edit page): "Delete this log" asks "Yes, delete it" / "Cancel" first. The action
  runs `delete from ownerships where id = …` with the session client and `.select("model_year_id")`;
  RLS limits it to the owner, so nothing deleted means "not yours". The same stats trigger updates
  the car's numbers, the same tags are refreshed, and you land on your garage.

## Which cache tags a save refreshes

`tagsAfterLogChange({ modelYearId, modelId, userId })` in `src/lib/cache-tags.ts`:

| Tag                | Pages refreshed                                                      |
| ------------------ | -------------------------------------------------------------------- |
| `model-year:<id>`  | the car's page: its stats, reviews and problem counts                |
| `model:<id>`       | the model's page (its grid of years with ratings)                    |
| `logs`             | everything that lists or counts logs: home, browse, search, rankings |
| `profile:<userId>` | your garage                                                          |

`modelId` comes from `getVehicleById`. An edit that moves a log to a different car refreshes the
old car's tags as well, since its page listed the log too.

## Why the picker is three cascading selects

- **It works everywhere.** Native `<select>`s are keyboard- and screen-reader-friendly out of the
  box, and on phones they open the system picker, which beats any custom dropdown at 375px wide.
- **Small downloads.** The page only carries the ~45 makes (`getPickerMakes()`, cached for hours,
  tag `catalogue`). Choosing a make fetches its models and their years from
  `GET /api/catalogue/models?make=<slug>`, backed by `getPickerModels()` (also cached for hours).
  The `'use cache'` sits in the data function, because it isn't allowed in a route handler body.
- **No 1,000-row problem.** PostgREST caps a response at 1,000 top-level rows; the query asks for
  one make's models (Ford, the biggest, has ~100) with `model_years(id, year)` embedded, and
  embedded rows don't count.
- **It can't pick something that doesn't exist.** Free-text search
  ([[Features/Search and vehicle pages]]) is better for browsing, but a form needs exactly one
  model-year id.

A model sold for one year only gets that year picked automatically. With `?vehicle=` (or on the
edit page) the car is shown already chosen, with a small poster and a "Change car" button that
brings up the three lists set to that car.

## Half stars that still work with a keyboard

`RatingInput` is nine ordinary radio buttons (`name="rating"`, values 1, 1.5 … 5), visually
hidden and stretched over the halves of five big stars: the first star is one whole target (1),
every other star has its half rating on the left and its whole rating on the right. Because
they're real radios in one group:

- Tab enters the group once, and the arrow keys step half a star at a time (the browser does it).
- Screen readers announce each choice by its label: "4.5 stars, Great, radio button, 8 of 9".
- The form submits the checked value with no JavaScript glue.

The radios are invisible, so the focus ring is drawn around all five stars with `:has(:focus-visible)`.
Hovering previews a rating, and the value is shown with a word beside it: Avoid, Rough, Poor,
Meh, Fine, Decent, Good, Great, Loved it. The group is a `fieldset` with `role="radiogroup"`, so it
can be marked required and invalid as a whole.

## Keeping what you typed

Two things could wipe the form, and both are handled:

- **After a failed save.** React resets a form when its action finishes, and a reset puts every
  `<select>` back to the option it was first rendered with, whatever `defaultValue` says now. So
  the form calls the action itself from `onSubmit` (`startTransition(() => formAction(formData))`),
  which skips the reset. The action still returns the submitted values, used as the starting
  values when the page is rendered afresh (a submit without JavaScript posts to the same action).
- **Coming back later.** Next.js keeps pages you leave alive but hidden (React `<Activity>`), form
  contents included. The new-log form is keyed by your newest log's id, so after a save you get a
  blank form, while a half-written log survives a quick look at another page. The edit form is
  keyed by the log's `updated_at`.

## Files

- `src/app/log/page.tsx`, `src/app/log/[id]/edit/page.tsx`, `src/app/log/actions.ts`
- `src/app/api/catalogue/models/route.ts`, `src/lib/data/picker.ts`
- `src/lib/validation/ownership.ts` (zod rules) and `src/components/log/ownership-fields.ts`
  (shared types and limits with no zod, so it can go to the browser)
- `src/components/log/`: `log-form.tsx`, `vehicle-picker.tsx`, `rating-input.tsx`,
  `delete-log.tsx`, `log-form-skeleton.tsx`

See also: [[Architecture/Database schema]] for `ownerships`, `ownership_problems` and the stats
columns on `model_years`, and [[Architecture/Security]] for the row-level security rules.
