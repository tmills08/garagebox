---
tags: [feature, seed, data]
---

# Vehicle seed

`npm run seed:vehicles` fills the catalogue (makes → models → model-years) from the free
**NHTSA vPIC API** (the US government's vehicle database). Code: `scripts/seed-vehicles.ts`,
settings: `scripts/data/vehicle-config.ts`.

## What it loads

- **45 makes** popular in the US from 2000 on (Acura to Volvo, including Tesla, Rivian, Polestar,
  and gone-but-loved brands like Saab, Saturn, Pontiac and Oldsmobile).
- For each make and each year from 2000 to next year, the models NHTSA lists as cars, SUVs/MPVs
  or trucks.
- Result: **975 models and 8,862 model-years**.

```mermaid
flowchart LR
  A[GetAllMakes] --> B["GetModelsForMakeIdYear<br/>make × year × body type"]
  B --> C["Tidy up<br/>merge spellings, drop<br/>commercial chassis, pick<br/>a body style"]
  C --> D[("makes / models /<br/>model_years")]
  B -. cached in .-> E[scripts/.cache/vpic/]
```

## Tidying (why it's more than a download)

NHTSA's lists are written for regulators, not car buyers, so the script cleans them up:

- **Same model, different spellings across years** ("CR-V" / "CRV") are merged into one model;
  the newest spelling wins.
- **Commercial and incomplete vehicles** are skipped (cutaway chassis, F-650 trucks, motorhome
  chassis, Volvo's heavy trucks, Isuzu N-series…): 174 rows in all. The patterns are in
  `EXCLUDED_MODEL_PATTERNS`.
- **Body style** (car / SUV / truck / van) is whichever type NHTSA used most for that model,
  with a hand-made list of vans (NHTSA calls most of them "MPV"). It picks the silhouette on
  the placeholder artwork.
- **Nicknames** for search ("miata" for the MX-5, "vette", "bug", "rangie") come from
  `MODEL_ALIASES`. See [[Decisions/Search in Postgres]].

## Running it

- Safe to re-run: rows are matched on slug and year and updated, never duplicated.
- The first run makes ~3,000 requests (about two minutes, six at a time, with retries).
  Responses are cached in `scripts/.cache/vpic/`, so later runs take a second.
- Flags: `--makes mazda,honda`, `--from 2010 --to 2015`, `--dry-run` (download and tidy without
  touching the database), `--refresh` (ignore the cache), `--prune` (delete models that
  disappeared from the import, but never ones somebody has logged).
- It uses `SUPABASE_SECRET_KEY` because only the service role may write the catalogue
  ([[Architecture/Security]]).

## Known gaps

- **US market only**: European-only cars are missing.
- **BMW by variant** (328i, 335i, M3…) instead of "3 Series", and Saturn by trim, because NHTSA
  names them that way. Grouping them would need a hand-made mapping.
- Future model years appear as soon as NHTSA lists them (next year's cars are often there by
  the summer).

Related: [[Architecture/Database schema]] · [[Features/Demo data]] · [[Plan]]
