---
tags: [feature, auth]
---

# Auth: sign up, log in, Google

Part of the v1 [[Plan]]. People create an account with an email and password, or with Google,
and log in again later. **Supabase Auth** does the hard parts (hashing passwords, issuing login
tokens, talking to Google). The app supplies the pages, checks the form input, and keeps the
login session in a cookie.

## Where the code lives

| File                                                | What it does                                                                 |
| --------------------------------------------------- | ---------------------------------------------------------------------------- |
| `src/app/login/page.tsx`, `src/app/signup/page.tsx` | The two pages                                                                |
| `src/app/auth/actions.ts`                           | Server Actions: `logIn`, `signUp`, `signInWithGoogle`, `signOut`             |
| `src/app/auth/callback/route.ts`                    | `GET /auth/callback`: finishes Google and email-link sign-ins                |
| `src/components/auth/`                              | The forms, the Google button, the shared card (`AuthShell`)                  |
| `src/lib/auth-providers.ts`                         | `isGoogleAuthEnabled()`: asks Supabase whether Google is on                  |
| `src/lib/auth.ts`                                   | Who is signed in now (`getSessionUser`, `getViewer`, `requireUser`)          |
| `src/proxy.ts`                                      | Keeps the session fresh; sends signed-in people away from /login and /signup |

A **Server Action** is a function that runs on the server when a form is submitted. Anyone can
call it, so each action checks its input again even though the form checks some of it too.

## Sign up (`/signup`)

1. Fields: display name (optional, up to 50 characters), username, email, password (8+).
2. `signUp` checks them with zod (username rules live in `src/lib/validation/username.ts`) and
   looks up whether the username is free, so it can say "That username is taken" up front.
3. It calls `supabase.auth.signUp(...)` with the username and display name as **user
   metadata**. A database trigger, `handle_new_user`, turns that into a row in `profiles`
   (see [[Architecture/Database schema]]).
4. Then one of two things happens:
   - **Signed straight in** (email confirmation off, as in local development): a full page load
     to "log your first car" (`/log`), or to wherever the visitor was heading (`?next=`).
   - **"Check your inbox"** (email confirmation on): nobody is signed in until they click the
     link in the email. See [[#Email confirmation]].

If the email already has an account, the form offers a link to log in instead. With email
confirmation on, Supabase deliberately answers "check your inbox" for new _and_ existing
emails, so nobody can use the form to find out who has an account. That's fine: the existing
account isn't touched.

## Log in (`/login`)

`logIn` calls `supabase.auth.signInWithPassword(...)`.

- Wrong email or password → "Wrong email or password." (Supabase doesn't say which, for the
  same reason as above.)
- Email not confirmed yet → asks them to open the confirmation link first.
- Success → a full page load to `?next=` or the home page.

`?next=` is how a page sends someone to log in and back again: `/log` redirects signed-out
visitors to `/login?next=/log`. The log in and sign up pages pass it along to each other.

## Google sign-in

Google uses **OAuth**: we never see the Google password. Google tells Supabase who the person
is, and Supabase gives us a session. The one-time secret in step 2 is **PKCE**: it proves that
the browser finishing the sign-in is the same one that started it.

```mermaid
sequenceDiagram
    actor U as Browser
    participant A as Server Action (signInWithGoogle)
    participant S as Supabase Auth
    participant G as Google
    participant C as /auth/callback

    U->>A: Click "Continue with Google" (form post with next)
    A->>A: signInWithOAuth makes a one-time secret and saves it in a cookie
    A-->>U: Redirect to Supabase's Google sign-in address
    U->>S: GET /auth/v1/authorize?provider=google
    S-->>U: Redirect to Google
    U->>G: Choose an account, allow access
    G-->>U: Redirect back to Supabase with a code
    U->>S: GET /auth/v1/callback
    Note over S: New user? Supabase adds them to auth.users<br/>and the trigger creates their profile
    S-->>U: Redirect to /auth/callback?code=...
    U->>C: GET /auth/callback?code=...
    C->>S: exchangeCodeForSession(code + the secret from the cookie)
    S-->>C: Session (access token and refresh token)
    C-->>U: Set the session cookie, redirect to next
```

The button only appears when Google is switched on in Supabase. `isGoogleAuthEnabled()` asks
Supabase's public `/auth/v1/settings` endpoint and caches the answer for an hour (`'use cache'`
with `cacheLife("hours")`). When it's off, development shows a small note instead of the button
and production shows nothing, because the button would only lead to an error page.

If someone already has an account with the same (confirmed) email, Supabase links Google to
that account instead of creating a second one.

## Why sign-in ends with a full page load

After a successful log in or sign-up the form runs `window.location.assign(...)`, a full page
load, instead of a quick client-side navigation. The Next.js router keeps pages in memory:
prefetched pages, pages for the Back button, and hidden pages kept alive with their form state.
All of them were rendered for a signed-out visitor (a header that says "Log in", no "Edit"
buttons). A full page load throws them away and starts fresh with the new login cookie. It
costs one page load per sign-in, which is worth not showing a stale view. Sign-out does the
same, and Google sign-in gets it for free because it ends with a normal redirect. Without
JavaScript the form shows a "Continue" link instead.

## How Google users get a username

Google gives Supabase a name, an email and a photo; Supabase stores them as user metadata. The
`handle_new_user` trigger then makes a username from the name (or the part of the email before
the @): lower case, anything that isn't a letter, number or underscore becomes `_`, at most 15
characters, at least 3 (otherwise `driver`). If that's taken it adds a number, for example
`mel_turner_4821`; reserved names such as `admin` get a number too. The display name comes from
the Google name and the avatar from the Google photo. The avatar is only ever taken from a Google
sign-in: what a browser sends along with an email sign-up could point anywhere, so it's ignored
([[Architecture/Security]]). People can change their username later in Settings
([[Features/Profile and home]]).

## Email confirmation

"Confirm email" means Supabase won't sign anyone in until they click a link sent to their
address, which proves the address is theirs.

- **Locally it's off** (`"enable_confirmations": false` in `supabase/config.jsonc`), so sign-up
  signs you straight in. Any emails the local stack sends appear at http://127.0.0.1:54324.
- **In a hosted Supabase project it's on by default.** The link goes to Supabase, which marks
  the address confirmed and sends the browser to `/auth/callback?code=...`. The callback swaps
  the code for a session, using the PKCE secret saved in a cookie at sign-up, so this only
  signs you in when the link is opened **in the same browser**. Opened anywhere else, the
  address is still confirmed, and the login page says so ("If you've just confirmed your email,
  log in below").
- That same-browser rule is deliberate. A link that worked in any browser (a "token hash" link)
  could also be sent to someone else, and clicking it would sign _them_ in to the sender's
  account without them noticing. So the callback only accepts the code.
- An account that never confirms its email keeps its username, and there's no "send the email
  again" button yet. If someone loses the email, they can sign up with another username, or you
  can delete the unconfirmed user in the Supabase dashboard (Authentication → Users).
- Supabase's built-in email service only sends a few emails an hour (and only to your team's
  addresses), so a real launch needs your own email (SMTP) provider. See [[Manual steps]].

## Turning on Google

It needs a Google Cloud OAuth client, then switching the provider on in Supabase (the local
stack and the hosted project are set up separately). The hosted project must also list your
site under Authentication → URL Configuration (Site URL, and `https://your-site/**` under
Redirect URLs). If an address is missing from Redirect URLs (a `www.` version, say), Supabase
sends people to the Site URL instead, with the sign-in code attached; `src/proxy.ts` spots a
code arriving on the home page and passes it to `/auth/callback`, so the sign-in still
finishes, just on the home page. Step by step: [[Manual steps]].

## Safety notes

- **No open redirects.** `next` comes from the URL, so a crafted link could try to bounce
  people to a look-alike site after they log in. Only paths on this site are accepted
  (`safeNextPath` in `src/lib/url.ts`, which reads the path the way a browser would; its unit
  tests run with `npm test`); anything else falls back to the default.
- **Two Supabase clients.** The username check uses the public client (the `profiles` table is
  public anyway); everything that signs someone in uses the session client, which reads and
  writes the login cookie. See [[Decisions/Two Supabase clients]].
- **Who may change what** is enforced by the database, not these pages. See
  [[Architecture/Security]].

## Not in v1: password reset

There's no "Forgot password?" yet. Follow-up plan:

1. A `/forgot-password` page whose action calls
   `supabase.auth.resetPasswordForEmail(email, { redirectTo: "<site>/auth/callback?next=/reset-password" })`.
2. The emailed link signs the person in through `/auth/callback` (it already accepts these
   links), which sends them to `next`.
3. A `/reset-password` page (signed-in only) whose action calls
   `supabase.auth.updateUser({ password })`.
