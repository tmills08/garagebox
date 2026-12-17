---
tags: [decision, database, performance]
---

# Stats stored on model_years

**Decision:** `model_years` has `rating_count`, `rating_avg`, `owner_count`, `review_count` and
`rating_score` columns. A trigger recalculates them for the affected model-year whenever a log is
added, edited or deleted.

**Why:** pages _read_ stats far more often than people _write_ logs. Storing them means the home
page's "highest rated" list is a simple sorted query using an index, instead of averaging every
review in the database on every visit.

**How it stays correct:** the trigger doesn't do `count + 1` arithmetic (which drifts if
anything goes wrong). It recounts from scratch for that one model-year. It also locks the row
first, so two people saving at the same moment queue up rather than overwriting each other.

**Alternative:** a database view that computes stats on the fly. Always correct, zero
maintenance, but slower as data grows. A fine choice at small scale; this one scales further.
