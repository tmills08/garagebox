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

**One vote per owner:** you can log the same model-year twice (two MX-5s), but the average
counts you once, using the average of your ratings. Otherwise one account could log a car ten
times with five stars and push it up "Highest rated". So `rating_count` is the number of owners
who rated it (today always the same as `owner_count`, because every log has a rating), and the
rating chart and "Rust: 2 of 3 owners" count people the same way. The written-review count still
counts reviews, since each one is worth reading.

**Alternative:** a database view that computes stats on the fly. Always correct, zero
maintenance, but slower as data grows. A fine choice at small scale; this one scales further.
