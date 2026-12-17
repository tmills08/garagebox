---
tags: [decision, database]
---

# Half-star ratings from 1 to 5

**Decision:** ratings are 1, 1.5, 2 … 5, stored as `numeric(2,1)` with a check constraint
(`rating between 1 and 5 and rating * 2 = floor(rating * 2)`).

**Why:** that's the spec ("1–5 stars, half stars allowed"). `numeric` stores 4.5 exactly
(floating-point types can't always). The check means bad values are impossible, even if
some future client forgets to validate.

**Change it later?** Letterboxd allows ½ star as the minimum. To do the same, write a new
migration that changes the constraint to `rating between 0.5 and 5 …` and update the
`MIN_RATING` constant in the app.
