---
tags: [decision, auth, nextjs]
---

# Full page load after sign-in and sign-out

**Decision:** after you log in, sign up or sign out, the browser does a full page load
(`window.location.assign(...)`) instead of Next.js's usual instant client-side navigation.

**Why:** Next.js 16 keeps pages you've visited alive in memory (so going back is instant and
form inputs survive) and prefetches pages ahead of time. That's great until the account changes:
a page fetched while you were signed out could still show "Log in", or worse, after signing out
a kept page could still show the previous person's settings. The Next.js docs recommend a full
reload for logout for exactly this reason; we do the same for sign-in so the whole app starts
fresh as the new user.

**Trade-off:** a slightly slower moment (a real page load) at sign-in and sign-out, which happen
rarely. ESLint warns about `window.location` navigation in Next.js apps; the one place that
navigates to a fixed path has a comment explaining why the warning is switched off there.

**Without JavaScript** the forms still work: the server signs you in and the page shows a
"Continue" link.

Related: [[Features/Auth]] · [[Learning/Next.js 16.5 cheat sheet]]
