---
tags: [decision, database, search]
---

# Search in Postgres

**Decision:** the search box calls one database function, `search_vehicles(query)`, instead of
using a search service (Algolia, Elasticsearch…).

**How it works:**

1. Normalise: lower-case, drop punctuation → `"MX-5"` becomes `mx5`, so "mx5", "MX-5" and
   "mx 5" all work.
2. A word that looks like a year (`2014`) becomes a year filter.
3. Each model has a pre-computed `search_text` ("mazda mx5 miata"). A model matches if its
   `search_text` contains the words. More words matched rank first, then exact or prefix name
   matches, then the most-owned models.
4. Results: makes ("Mazda"), models ("Mazda MX-5 · 2000–2026") or, with a year,
   model-years ("2014 Mazda MX-5").

**Why:** the catalogue is a few thousand models, small enough that Postgres answers in
milliseconds. One less service to pay for and keep in sync. A trigram index (`pg_trgm`) is in
place for when it grows.

**Aliases:** nicknames go in `models.aliases` (e.g. `{miata}` on the MX-5), set by the seed
script's alias list.
