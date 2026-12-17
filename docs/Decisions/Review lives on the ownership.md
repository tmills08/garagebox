---
tags: [decision, database]
---

# Review lives on the ownership

**Decision:** the star rating and written review are columns on `ownerships`, not a separate
`reviews` table.

**Why:** in Garagebox a review is an owner's verdict on _a car they owned_, so the two always
come together. One table means one insert, simpler queries, and no "review without an
ownership" edge cases. It's the same idea as a Letterboxd diary entry carrying its own rating.

**Alternative:** `reviews (ownership_id, rating, body)`. Worth it if you later want several
reviews per ownership ("6-month update", "2-year update"). That's an _add-on_ table
(`ownership_updates`) rather than a rewrite.

**Future features fit:** likes and comments reference `ownerships.id`; running costs go in
`ownership_costs (ownership_id, …)`.
