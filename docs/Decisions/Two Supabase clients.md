---
tags: [decision, architecture, caching]
---

# Two Supabase clients

**Decision:** the app has two ways to talk to Supabase, and every query uses exactly one:

|                       | `createPublicClient()`                      | `createSessionClient()`                     |
| --------------------- | ------------------------------------------- | ------------------------------------------- |
| File                  | `src/lib/supabase/public.ts`                | `src/lib/supabase/server.ts`                |
| Acts as               | an anonymous visitor                        | the signed-in user (reads the login cookie) |
| Used for              | public data: cars, reviews, garages, search | your own data and every write               |
| Inside `'use cache'`? | yes, that's the point                       | never                                       |

**Why:** Next.js 16 caches public data with `'use cache'`: the first visitor's result is stored
and served to everyone after them. That's only safe if the result can't depend on who's asking.
The public client never reads cookies, so the database answers every query as "anon" and
the result really is the same for everyone. Next.js also refuses to run `cookies()` inside a
cache scope, so the rule is enforced for us.

The session client sends the user's login token, so row-level security knows who they are:
"update this log" only works on your own logs ([[Architecture/Security]]).

**Trade-off:** you have to pick the right one. The rule of thumb: if the page would look the
same for every visitor, use the public client in a cached function; if it says "you", use the
session client inside `<Suspense>` (see [[Architecture/How a page gets its data]]).

**Alternative considered:** one client for everything, no caching. Simpler, but every page
view would hit the database, and pages couldn't be pre-rendered.
