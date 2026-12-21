---
tags: [decision, database]
---

# Saving a log in one transaction

**Problem:** a log is two things: the `ownerships` row _and_ its rows in `ownership_problems`.
Saving them with two separate requests risks a half-save (the log saved, the tags lost) if the
second request fails.

**Decision:** the app calls one database function, `save_ownership(...)`, which inserts or
updates the log and replaces its problem tags inside a single **transaction**: everything
succeeds or nothing does.

**Still safe:** the function is `security invoker`, meaning it runs _as the signed-in user_, so
the [[Architecture/Security|row-level security]] rules still apply. Trying to update someone
else's log simply finds nothing ("Log not found").

**Where the rules live:** the date rules (no future dates, can't own a 2014 car before 2013) are
a trigger on the `ownerships` table rather than inside this function, and signed-in users may
only write the columns the form fills in. So the rules hold however a log is written: through
this function, a script, a future mobile app, or someone calling the API directly with their
own login ([[Architecture/Security]]).
