---
tags: [learning, nextjs]
---

# Next.js 16.5 cheat sheet

Garagebox runs next 16.5.2 and React 19.3, with the App Router in `src/` and `cacheComponents: true` plus `partialPrefetching: true` in `next.config.ts`. Everything below assumes both flags are on. It was written from the docs bundled in `node_modules/next/dist/docs/`, and every "Source:" path is relative to that folder. Each section starts with a one-line **Rule:** in plain words. Notes marked **Supabase (not from Next docs)** are inferences to check against the Supabase docs.

> [!warning] This is not the Next.js from older tutorials
> Synchronous `cookies()` and `params`, `middleware.ts`, `export const dynamic`/`revalidate`/`runtime`, and caching through `fetch` options are removed or unsupported here. When memory and the bundled docs disagree, the docs win.

## 1. Cache Components mental model

### 1.1 Static shell and dynamic holes

**Rule:** every page is split into a prerendered _static shell_ that is sent instantly, plus _holes_ that render on each request and stream in.

| Goes into the static shell                                       | Becomes a request-time hole                                                               |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Plain JSX, imports, synchronous code                             | `cookies()`, `headers()`, `connection()`                                                  |
| Results of `'use cache'` scopes (with a long enough `cacheLife`) | `searchParams`, and `params` not listed in `generateStaticParams`                         |
| The `fallback` of every `<Suspense>`                             | Uncached async IO: `fetch`, database/ORM/SDK calls, `await readFile`                      |
|                                                                  | `Date.now()`, `Math.random()`, `crypto.randomUUID()`, unless cached or after `await io()` |

- `<Suspense>` doesn't make anything dynamic; it gives a hole a fallback and limits how much of the page has to wait. Docs: "Reading cookies() here doesn't opt-in the whole route into dynamic rendering, the way the previous rendering model did."
- A cached scope is still a hole if `expire` is under 5 min, `stale` under 30 s, or `revalidate` is 0. Of the presets, only `seconds` does this.
- _Static shell_ = what a direct visit to one URL gets first. _App Shell_ = the part of a route that doesn't depend on the URL, used for prefetching and for params that weren't prerendered.

Source: `app/getting-started/caching.md`, `app/api-reference/functions/cacheLife.md`, `messages/blocking-prerender-runtime.md`

### 1.2 The Suspense rule and its error

**Rule:** request-time data must be read inside a `<Suspense>` boundary (or below a `loading.tsx`) or be cached, otherwise `next build` fails.

Exact build error:

```
Error: Route "/products/[id]": Next.js encountered uncached or runtime data during prerendering.

`fetch(...)`, `cookies()`, `headers()`, `params`, `searchParams`, or `connection()` accessed outside of `<Suspense>` prevents the route from being prerendered, blocking the page load and leading to a slower user experience.

Ways to fix this:
  - [stream] Provide a placeholder with `<Suspense fallback={...}>` around the data access
  - [cache] For uncached data (`fetch`, database calls): cache the access with `"use cache"` (does not apply to `connection()`)
  - [block] Set `export const instant = false` to allow a blocking route
```

In `next dev` the overlay calls it "Uncached data was accessed outside of `<Suspense>`". Prefer [stream] or [cache]; [block] is the escape hatch.

```tsx
export default function Page() {
  return (
    <main>
      <Announcements /> {/* 'use cache' component: part of the static shell */}
      <Suspense fallback={<p>Loading your dashboard…</p>}>
        <Dashboard /> {/* reads cookies(): streams at request time */}
      </Suspense>
    </main>
  );
}
```

> [!warning] Gotchas
>
> - A top-level `await` in a **layout** holds back `{children}`, and a segment's `loading.tsx` doesn't cover that segment's own layout. Move the read into a child component inside Suspense.
> - Fallbacks must be deterministic and must not render `{children}`.
> - If `/_not-found` fails to build and there is no `not-found.tsx`, the bad read is in the root layout.
> - `<html lang>` or a theme read from a cookie can't be suspended; the docs suggest a pre-paint script plus `suppressHydrationWarning`.
> - Debug with `next build --debug-prerender` (never deploy that build) and `--debug-build-paths`.

Source: `app/guides/building.md`, `messages/blocking-route.md`, `messages/blocking-prerender-dynamic.md`, `app/guides/authentication-with-cache-components.md`

### 1.3 `'use cache'`, `cacheLife`, `cacheTag`

**Rule:** `'use cache'` keeps an async function's or component's result across requests, keyed by its arguments; `cacheLife` says how long it lives and `cacheTag` names it so you can purge it.

```ts
import { cacheLife, cacheTag } from "next/cache";

export async function getMake(slug: string) {
  "use cache"; // first statement; the function must be async
  cacheLife("days"); // only inside a cache scope, never at module level
  const make = await db.makes.find(slug);
  cacheTag("makes", `make:${make.id}`); // tags can come from fetched data
  return make; // must be serializable
}
```

| Profile   | `stale` | `revalidate` | `expire` |
| --------- | ------- | ------------ | -------- |
| `default` | 5 min   | 15 min       | never    |
| `seconds` | 30 s    | 1 s          | 1 min    |
| `minutes` | 5 min   | 1 min        | 1 h      |
| `hours`   | 5 min   | 1 h          | 1 day    |
| `days`    | 5 min   | 1 day        | 1 week   |
| `weeks`   | 5 min   | 1 week       | 30 days  |
| `max`     | 5 min   | 30 days      | 1 year   |

- `stale`: how long the browser reuses it without asking. `revalidate`: after this, the next request triggers a background refresh. `expire`: after this with no requests, the next one waits for fresh data.
- Inline form: `cacheLife({ stale: 60, revalidate: 300, expire: 3600 })`; missing fields come from `default`. Named custom profiles go under `cacheLife` in `next.config.ts`. If it's called twice, the shortest values win.
- The docs recommend a `cacheLife` in every scope. A short-lived cache nested in a scope without an explicit `cacheLife` fails the build.
- Cache key = function id + arguments + captured outer variables + code hash. Allowed arguments: primitives, plain objects, arrays, `Date`, `Map`, `Set`. Not allowed: class instances, functions, `URL`, symbols.
- `cacheTag('a', 'b')` takes up to 128 tags per call, 256 characters each. A file-level `'use cache'` caches every export. Storage is in memory by default and usually isn't shared between serverless instances; `'use cache: remote'` is the durable option.

> [!warning] Gotchas
>
> - `cookies()`, `headers()`, `searchParams` and `connection()` are forbidden in `'use cache'`, and "the restriction follows the call stack", so helpers that read them fail too. On a dynamic route this "can pass next build and fail under next start".
> - Passing the unresolved `params`/`searchParams` promise into a cached function hangs the build, which then fails with: A "use cache" function took too long during prerendering. Await first and pass plain values.
> - Errors thrown inside lose their class and custom properties. Return `null` or `{ ok: false, code: 'NOT_FOUND' }` instead.

Source: `app/api-reference/directives/use-cache.md`, `app/api-reference/functions/cacheLife.md`, `app/api-reference/functions/cacheTag.md`

### 1.4 `connection()` and `io()`

**Rule:** both mean "stop prerendering here; what follows runs per request", and the docs prefer `io()`.

- `import { connection } from 'next/server'`, typed `connection(): Promise<void>`. Use it inside Suspense. It throws inside any cache scope, `'use cache: private'` included.
- `import { io } from 'next/cache'` (16.3+), typed `io(): Promise<void>`. Same effect outside cache scopes, but it resolves immediately inside one, so shared helpers can call it. In Client Components use `use(io())`. Docs: "Prefer `io()` over `connection()`, and reach for `connection()` only when you need to wait for a real user request."
- Call `await io()` before `Date.now()`, `new Date()` or `Math.random()` in an uncached component. Otherwise you get "Cannot access `Date.now()`, `Date()`, or `new Date()` before other uncached data or `connection()` in a Server Component", which a library can trigger too. `export const instant = false` does not clear these errors.

> [!warning] Partial Prefetching twist
> `cookies()` and `headers()` can resolve during a runtime prefetch, so "An uncached read of time or randomness after these APIs can still trigger a prerender error, even inside `<Suspense>`." Call `await io()` first, or do the work inside a cache scope.

Source: `app/api-reference/functions/connection.md`, `app/api-reference/functions/io.md`, `messages/next-prerender-runtime-current-time.md`, `app/guides/migrating-to-cache-components.md`

### 1.5 Dynamic params and `generateStaticParams`

**Rule:** `params` is a Promise and counts as request-time data, except for the values you list in `generateStaticParams`.

- `generateStaticParams` is optional for each dynamic segment. Without it, read `params` inside Suspense. The route still gets an App Shell but no ISR: "Removing the export opts the route out of ISR, so Next.js renders it on every request, even when it uses `use cache` for data."
- If you export it, it must return **at least one real** entry. `[]` fails the build (`empty-generate-static-params`), and a fake placeholder plus `notFound()` "prevents build time validation from working effectively".
- Unlisted params: "Paths you don't return are still served at request time." With Partial Prefetching the first visitor gets the App Shell (your fallbacks) at once. Next.js then renders the page for those params in the background and stores it in the ISR cache for later visitors.
- Awaiting `params` at the top of a page **without** `generateStaticParams` gives the build error from 1.2. With it, listed params pass, but keep the `await` inside Suspense so unlisted params can show a fallback.
- `dynamicParams` is not supported with Cache Components. Call `notFound()` for unknown values.
- Build validation only covers the listed params: "For runtime params not returned by generateStaticParams, validation occurs during the first request".
- A child segment's `generateStaticParams` receives the parent's params synchronously.

```tsx
// Docs pattern: don't await params at the top; resolve it inside the boundary
<Suspense fallback={<MakeSkeleton />}>
  {params.then(({ make }) => (
    <MakeHeading make={make} />
  ))}
</Suspense>
```

Source: `app/guides/migrating-to-cache-components.md`, `app/guides/incremental-static-regeneration-cache-components.md`, `app/api-reference/functions/generate-static-params.md`, `app/api-reference/file-conventions/dynamic-routes.md`, `app/getting-started/caching.md`

### 1.6 Database and SDK calls count as uncached

**Rule:** any async IO is uncached data, whether or not it uses `fetch`.

Docs: "When you access data using `fetch`, a database client, or any other module which does asynchronous IO, Next.js interprets your intent as expecting the data to load on every user request." So supabase-js using `fetch` internally changes nothing: each query needs `'use cache'` or a Suspense boundary.

> [!tip] Supabase (not from Next docs)
>
> - For public data in `'use cache'`, create a cookie-less `createClient` from `@supabase/supabase-js` **inside** the cached function. The `@supabase/ssr` `createServerClient` reads `cookies()`, which is forbidden there.
> - Never pass a Supabase client into a cached function (a class instance is not a valid argument).
> - RLS queries that need the user's JWT: keep them uncached behind Suspense, or in `'use cache: private'`. Never put tokens in keys or tags.

Source: `messages/blocking-route.md`, `app/getting-started/fetching-data.md`, `app/api-reference/directives/use-cache.md`

## 2. Auth with Cache Components

**Rule:** reading the session is request-time work, so it happens in small components behind Suspense while the public parts of the page stay in the shell.

The docs put session reading in one Data Access Layer (DAL) function:

```ts
// src/lib/auth.ts
import "server-only";
export async function getCurrentUser(): Promise<User> {
  "use cache: private"; // may read cookies(); result is kept in the browser only
  const { userId } = await getSession(); // reads cookies()
  if (!userId) redirect("/login"); // throws, so it isn't cached
  const user = await findUserById(userId);
  if (!user) redirect("/login");
  return { id: user.id, name: user.name }; // narrow and serializable
}
```

| Situation                          | What the docs recommend                                                                                                                                                                                                                 |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Layout (nav, avatar)               | Don't `await` the session at the top: it holds back `{children}`. Create the promise without awaiting, pass it through a client context (`<UserContext value={userPromise}>`) and unwrap it with `use()` in components behind Suspense. |
| Page                               | Public content renders directly; the user-specific part is a component inside its own `<Suspense>`.                                                                                                                                     |
| Any Server Component               | `await getCurrentUser()` inside an async component that sits behind Suspense.                                                                                                                                                           |
| Protecting a page                  | Call a redirecting DAL function where the data is used. Layouts don't re-render on navigation and don't stop child segments from rendering, so they are not a guard. Proxy is only an optimistic pre-check.                             |
| Server Actions, Route Handlers     | Re-verify the session in every one. "Trusting the client for authorization" is a listed pitfall.                                                                                                                                        |
| Per-user data cached on the server | The exported getter resolves the user, then calls an **unexported** `'use cache'` function with the user id and `cacheTag('notes:' + userId)`. Writes call `updateTag` with the same tag.                                               |

- `'use cache: private'` may read `cookies()`, `headers()` and `searchParams`, but not `connection()`. It is never stored in a server cache across production requests.
- "The stale time must be at least 30 seconds for per-link prefetching to work, and at least 5 minutes for the content to be included in the route's App Shell." The default profile has 5 min.

> [!warning] Gotchas
>
> - "cache keys and tags are stored in plain text". Key on the user id, never on tokens, passwords or raw emails.
> - Migrating a route that reads the session: the docs suggest `export const instant = false` first, then refactoring one route at a time.
> - React `<Activity>` keeps client state across sign-in and sign-out. Key user-scoped forms by user id; the docs suggest a full reload (`window.location.href`) on logout.
> - Supabase (not from Next docs): Server Components can't write cookies, so the session refresh belongs in `src/proxy.ts` (section 3) and the server client's `setAll` needs a `try/catch`. `getClaims()` may read the clock, one more reason to call it inside `'use cache: private'` or after `await io()`.

Source: `app/guides/authentication-with-cache-components.md`, `app/guides/authentication.md`, `app/api-reference/directives/use-cache-private.md`, `app/guides/preserving-ui-state.md`

## 3. `proxy.ts` (formerly middleware)

**Rule:** `proxy.ts` runs before each matched request; use it for cheap redirects and cookie refresh, never as the only auth check.

- Location: `src/proxy.ts`, next to `app/` (Garagebox uses `src/`). One per project.
- Export one function, `export default` or `export function proxy`, optionally `async`. It receives `(request: NextRequest, event: NextFetchEvent)`; or type it as `export const proxy: NextProxy = (request, event) => …`. Optional `export const config = { matcher }`.
- Runtime: "Proxy defaults to using the Node.js runtime. The runtime config option is not available in Proxy files. Setting the runtime config option in Proxy will throw an error."
- `request.cookies` has `get`, `getAll`, `set`, `delete`, `has`, `clear`. `response.cookies` has `get`, `getAll`, `set`, `delete`.
- Pass changed request headers on to the app with `NextResponse.next({ request: { headers } })`. `NextResponse.next({ headers })` sends them to the **browser** instead.

```ts
// src/proxy.ts - Supabase session refresh (shape from @supabase/ssr's types, not the Next docs)
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request: { headers: request.headers } });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(), // read request cookies
      setAll: (cookiesToSet, headers) => {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value)); // for the app
        response = NextResponse.next({ request: { headers: request.headers } });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        ); // for the browser
        Object.entries(headers).forEach(([k, v]) => response.headers.set(k, v)); // no-store cache headers
      },
    },
  });
  await supabase.auth.getClaims(); // refreshes an expired session
  return response;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)"],
};
```

- `request.cookies.set()` rewrites the request's `cookie` header (seen in Next's source, not the docs), so forwarding `request.headers` hands refreshed cookies to Server Components. Matchers can be a string, an array, regex-style strings, or `{ source, has, missing, locale }` objects whose `has`/`missing` items look like `{ type: 'header' | 'query' | 'cookie', key, value }`. They must be constants. Without a matcher, Proxy runs on everything, static files included.

> [!warning] Gotchas
>
> - `'use cache'` and `'use server'` do nothing in Proxy; `cacheLife` and `cacheTag` throw.
> - Server Actions POST to their page's URL, so a path excluded by the matcher also skips Proxy for its actions.
> - The Next docs want "optimistic checks" here (read the cookie, no database). A Supabase refresh is a network call when the access token has expired. The docs don't say how to reconcile the two; follow Supabase's current Next.js guide.
> - Codemod from middleware: `npx @next/codemod@canary middleware-to-proxy .`

Source: `app/api-reference/file-conventions/proxy.md`, `app/getting-started/proxy.md`, `app/guides/authentication.md`

## 4. Server Actions and forms

**Rule:** a Server Action is an async `'use server'` function that the browser calls with a POST, so treat it like a public API endpoint.

```ts
// actions.ts (imports omitted)
"use server";
export type FormState = { message?: string; errors?: { rating?: string[] } };

export async function rateCar(prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await getSessionUserId(); // re-check auth in every action
  if (!userId) redirect("/login");
  const parsed = Rating.safeParse({ rating: formData.get("rating") });
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors };
  await saveRating(userId, parsed.data);
  updateTag(`ratings:${userId}`); // invalidate first...
  redirect("/me"); // ...then redirect, which throws
}
```

- Client side: `const [state, formAction, pending] = useActionState(rateCar, {})`, then `<form action={formAction}>`, `<p aria-live="polite">{state.message}</p>` and `<button disabled={pending}>`. `useFormStatus` (from `react-dom`) helps a child submit button; `useOptimistic` gives instant UI.
- With `useActionState` the action receives the previous state as its first argument. Extra arguments go in front with `rateCar.bind(null, carId)`.
- Return expected errors as values instead of throwing. React resets uncontrolled fields after the action, so send values back and use `defaultValue`.
- Call `redirect()` outside `try/catch`, after invalidating. In an action it's a client-side navigation when JavaScript is available and a 303 for no-JS form posts; elsewhere it's a 307 (`permanentRedirect` gives 308).
- Actions can't be defined in a `'use client'` file, only imported into one.

Invalidation APIs, all from `next/cache`:

```ts
updateTag(tag: string): void                                            // Server Actions only
revalidateTag(tag: string, profile: string | { expire?: number }): void // Server Actions and Route Handlers
revalidatePath(path: string, type?: 'page' | 'layout'): void            // Server Actions and Route Handlers
refresh(): void                                                         // Server Actions only
```

| Situation                                                       | Use                                                                                                      |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| The user just changed data and must see it on the next render   | `updateTag`                                                                                              |
| A webhook or background job changed data; briefly stale is fine | `revalidateTag(tag, 'max')`, or `{ expire: 0 }` to expire at once                                        |
| No tags; purge by URL                                           | `revalidatePath('/cars/toyota')`. A route pattern needs `type`: `revalidatePath('/cars/[make]', 'page')` |
| Only uncached data changed                                      | `refresh()`, which leaves cached data alone                                                              |

> [!warning] Gotchas
>
> - Outside an action, `updateTag` throws "updateTag can only be called from within a Server Action". It re-renders the current route into the action response and clears every prefetched route in the browser.
> - One-argument `revalidateTag(tag)` is deprecated (a TypeScript error) and acts like `expire: 0`.
> - `revalidatePath` with a route pattern but no `type` does nothing. From actions it "Currently … causes all previously visited pages to refresh when navigated to again". `revalidatePath('/', 'layout')` purges everything.
> - Setting or deleting a cookie in an action re-renders the page.

Source: `app/getting-started/mutating-data.md`, `app/guides/forms.md`, `app/getting-started/error-handling.md`, `app/api-reference/functions/updateTag.md`, `app/api-reference/functions/revalidateTag.md`, `app/api-reference/functions/revalidatePath.md`, `app/api-reference/functions/refresh.md`, `app/api-reference/functions/redirect.md`

## 5. Route handlers

**Rule:** with Cache Components a `GET` handler behaves like a page: it is prerendered at build time if it touches nothing request-specific, and otherwise runs on each request.

```ts
// src/app/api/search/route.ts
import type { NextRequest } from "next/server";
import { cacheLife } from "next/cache";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q") ?? ""; // request data: runs per request
  return Response.json(await searchModels(q));
}

async function searchModels(q: string) {
  "use cache"; // "use cache cannot be used directly inside a Route Handler body"
  cacheLife("minutes");
  return db.search(q);
}
```

- Prerendering stops (and defers to request time) at network or database calls, async file reads, `request.url`/`headers`/`cookies`/`body`, `cookies()`/`headers()`/`connection()`, and random values or timestamps.
- The `dynamic`, `revalidate`, `dynamicParams`, `fetchCache` and `runtime` exports are not supported. Only `GET` can be cached.
- Dynamic segment: `GET(_req: NextRequest, ctx: RouteContext<'/api/cars/[id]'>)`, then `const { id } = await ctx.params`.
- A `route.ts` can't sit next to a `page.tsx`. Link to handlers with `<a>`, not `<Link>`, because prefetching would call them.

Source: `app/getting-started/route-handlers.md`, `app/api-reference/file-conventions/route.md`, `app/api-reference/components/link.md`

## 6. Pages, layouts and special files

**Rule:** `params` and `searchParams` are Promises, and global helper types give each route correctly typed props.

| Type (global, no import)         | Used in                         | Provides                                 |
| -------------------------------- | ------------------------------- | ---------------------------------------- |
| `PageProps<'/cars/[make]'>`      | `page.tsx`, `generateMetadata`  | `params`, `searchParams` (both Promises) |
| `LayoutProps<'/cars'>`           | `layout.tsx`                    | `children`, named slots, `params`        |
| `RouteContext<'/api/cars/[id]'>` | 2nd argument of a route handler | `params` (a Promise)                     |

- The types are generated by `next dev`, `next build` or `next typegen`. Route groups are left out: `app/(shop)/layout.tsx` takes `LayoutProps<'/'>`. Static routes get `params` as `{}`.
- `searchParams` is a plain object, not `URLSearchParams`, and layouts never get it. Client Component pages unwrap with `use(params)`.
- `notFound()` from `next/navigation` throws (its type is `never`). Call it during render, not in a promise nobody awaits. Inside `try/catch`, rethrow it with `unstable_rethrow`.

```tsx
export async function generateMetadata({ params }: PageProps<"/cars/[make]">): Promise<Metadata> {
  const { make } = await params;
  const data = await getMake(make); // a 'use cache' function
  return { title: data?.name ?? "Unknown make" };
}
```

- With Cache Components, metadata that reads `params` or uncached data errors only when the rest of the page is fully prerenderable. Then add `'use cache'` inside `generateMetadata` (with `generateStaticParams` for params) or a Suspense-wrapped component that awaits `connection()`. If the page already has a dynamic part inside Suspense, metadata simply streams. Don't export both `metadata` and `generateMetadata`.

| File            | Key facts                                                                                                                                                                                                                                                                                                                                                                       |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `loading.tsx`   | Server Component, no props. Wraps `page`, `not-found` and nested layouts in Suspense, but not its own segment's layout.                                                                                                                                                                                                                                                         |
| `error.tsx`     | Must be `'use client'`. Props: `error: unknown` and `retry: () => void` (`reset` exists, but "In most cases, you should use retry() instead"). Narrow with `instanceof Error`; server errors arrive with a generic message and `error.digest`. Doesn't catch errors from its own segment's layout; the root layout needs `global-error.tsx` with its own `<html>` and `<body>`. |
| `not-found.tsx` | No props, may be async, rendered by `notFound()`. Prefer a Server Component, because it ships with every route below it.                                                                                                                                                                                                                                                        |

> [!warning] Status codes under streaming
> The shell is sent first, with status 200. A `notFound()` that runs after streaming has started gives 200 plus `noindex`; it's a real 404 only when it runs before the response starts. For a guaranteed 404, the docs say to check in Proxy.

Source: `app/api-reference/file-conventions/page.md`, `app/api-reference/file-conventions/layout.md`, `app/api-reference/file-conventions/error.md`, `app/api-reference/file-conventions/loading.md`, `app/api-reference/file-conventions/not-found.md`, `app/api-reference/functions/not-found.md`, `app/api-reference/functions/generate-metadata.md`, `messages/blocking-prerender-metadata-dynamic.md`

## 7. Fonts, images and links

**Fonts. Rule:** `next/font/google` downloads fonts at build time and self-hosts them; expose each one as a CSS variable and map it in Tailwind's `@theme`.

```tsx
const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-inter" });
// <html className={inter.variable}>
```

In CSS: `@theme inline { --font-sans: var(--font-inter); }`. Garagebox already does this with `Geist` and `Geist_Mono` in `src/app/layout.tsx` and `src/app/globals.css`. Variable fonts need no `weight`.

**Images. Rule:** `next/image` only loads external images from hosts allowed in `images.remotePatterns`; anything else fails with a 400.

```ts
// next.config.ts
images: {
  remotePatterns: [
    new URL('https://example.com/account123/**'),
    { protocol: 'https', hostname: 'example.com', port: '', pathname: '/account123/**', search: '' },
  ],
},
```

- `*` matches one path segment or subdomain; `**` matches any number, only at the end of a path or the start of a hostname. Omitted fields imply `**`, which the docs advise against.
- `width` and `height` are required unless the image is statically imported or uses `fill`. In v16 `priority` is deprecated (use `preload` or `loading="eager"`), `qualities` defaults to `[75]`, and `images.domains` is deprecated.
- Supabase (not from Next docs): public Storage URLs look like `https://<project-ref>.supabase.co/storage/v1/object/public/<bucket>/…`.

**Links. Rule:** the `prefetch` prop on `<Link>` decides how much of the target page is fetched before the click (production only).

| `prefetch`                           | With Partial Prefetching on                                                                                 |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| omitted, `null`, `"auto"`, `"shell"` | The route's App Shell, shared by every link to that route.                                                  |
| `true`, `"prefetch"`                 | App Shell plus cached content that depends on this link's URL; one server invocation per link.              |
| `"navigation"` (16.5)                | Also renders content deferred with `navigation()`; if that reads cookies, it is a per-user render per link. |
| `false`                              | Never, neither when the link enters the viewport nor on hover.                                              |

Source: `app/api-reference/components/font.md`, `app/getting-started/fonts.md`, `app/api-reference/components/image.md`, `app/api-reference/components/link.md`, `app/api-reference/config/next-config-js/partialPrefetching.md`

## 8. Partial Prefetching and instant navigation

**Rule:** Partial Prefetching prefetches one reusable App Shell per route, and instant-navigation validation warns you in dev when a click wouldn't show useful UI right away.

- The App Shell holds output that doesn't depend on the link's URL. URL-specific content (`params`, `searchParams`) resolves after the click unless the link uses `prefetch={true}`.
- A route that reads `cookies()` or `headers()` gets a per-session App Shell, cached per session in the browser. Prefetching it costs server work.
- `partialPrefetching` requires `cacheComponents`. Left unset, it behaves like `false` and logs a warning. "Both features will be enabled everywhere in the next major release, and the options will be removed."
- Per segment: `export const prefetch = 'partial'` or `'force-disabled'` (`'auto'` is the default; don't write it).
- `await navigation()` from `next/cache` (16.4+) keeps what follows out of the App Shell and out of per-link prefetches.

| Check                                                                                    | When it runs           | If it fails                            |
| ---------------------------------------------------------------------------------------- | ---------------------- | -------------------------------------- |
| Prerender and static shell: uncached or runtime data outside Suspense, or an empty shell | `next build` (and dev) | **Build error**                        |
| Instant navigation: does a client navigation show UI immediately?                        | `next dev` only        | Dev overlay; "the build is unaffected" |

```ts
export const instant = false; // in a page or layout: this segment is allowed to block
```

- By default every page is validated in dev (`instant = true` or `{ level: 'warning' }` opt in explicitly). `instant = false` turns off instant-navigation validation for that segment; child segments are still validated. If it's the highest `instant` in the route's tree, it also turns off the non-empty static shell check (the route shows as ƒ). "The route still uses prerendering and streaming."
- `false` on the root layout disables static shell validation for the whole app, so put it as low as possible.
- It can't be exported from a `'use client'` file (it throws). App-wide alternative: `experimental.instantInsights.validationLevel: 'manual-warning'` validates only segments that export `instant`. For tests, `@next/playwright` has an `instant()` helper.

> [!tip] What a normal app needs
> Nothing by default. Fix warnings with Suspense or `'use cache'`. Add `export const instant = false` only to routes you knowingly let block. Bulk codemod: `npx @next/codemod@canary cache-components-instant-false ./src/app` (a "0 ok" result means a wrong path).

Source: `app/api-reference/config/next-config-js/partialPrefetching.md`, `app/api-reference/file-conventions/route-segment-config/instant.md`, `app/api-reference/file-conventions/route-segment-config/prefetch.md`, `app/guides/instant-navigation.md`, `app/guides/building.md`, `app/api-reference/functions/navigation.md`

## 9. Gotchas if you learned Next 13–15

**Rule:** anything that relied on implicit caching, or on reading request data synchronously, has changed.

- Synchronous `cookies()`, `headers()`, `draftMode()`, `params` and `searchParams` are **removed**, not just deprecated. Codemod: `npx @next/codemod@canary next-async-request-api .`
- `fetch` isn't cached by default and fetch options aren't the caching tool any more; use `'use cache'`. `unstable_noStore` becomes `connection()` or `io()` inside Suspense; `unstable_cache` still works.
- The segment exports `dynamic`, `revalidate`, `fetchCache`, `dynamicParams` and `runtime` aren't supported with Cache Components (remove `runtime` even when it's `'nodejs'`). `force-static` becomes `'use cache'` + `cacheLife('max')`.
- `revalidateTag` needs a second argument, `updateTag` and `refresh` are new, and `cacheLife`/`cacheTag` lost their `unstable_` prefix.
- `experimental.ppr`, `experimental.dynamicIO` and `experimental.useCache` are gone; `cacheComponents` "is not a rename-only change".
- `middleware.ts` is now `proxy.ts`, and it runs on Node.js only.
- Turbopack is the default for dev and build (a custom `webpack` config fails the build unless you pass `--webpack`). `next lint` is removed, `next build` no longer lints, and ESLint uses flat config.
- Parallel route slots need an explicit `default.tsx`, or the build fails.
- Hidden pages stay mounted with React `<Activity>`: `useState`, input values and `useActionState` results survive navigation, while effects are cleaned up and re-run.
- Next.js no longer overrides your CSS `scroll-behavior` during navigation; add `data-scroll-behavior="smooth"` to `<html>` to get the old override back.
- `serverRuntimeConfig`, `publicRuntimeConfig` and AMP are removed. Use environment variables, and call `connection()` before reading one that must come from the runtime environment.
- Requires Node.js 20.9+ and TypeScript 5.1+.

Source: `app/guides/upgrading/version-16.md`, `app/guides/migrating-to-cache-components.md`, `app/api-reference/config/next-config-js/cacheComponents.md`, `app/guides/preserving-ui-state.md`

## 10. Unclear or inconsistent in the docs

**Rule:** where the docs disagree or say nothing, this sheet says so instead of guessing.

- The auth guide says reading `cookies()` outside a boundary "is a build error", while `instant.md` says "the build is unaffected". Both are true: they describe the two different checks in section 8.
- 30 s vs 5 min stale times: 30 s makes a cache usable by per-link prefetch, 5 min puts it in the App Shell.
- `page.md`, `layout.md`, `cookies.md` and `dynamic-routes.md` still say synchronous access works "in Next.js 15"; `version-16.md` says it is removed.
- The example in `functions/not-found.md` awaits `params` at the top of a page with no Suspense or `generateStaticParams`, which fails the build under Cache Components.
- `guides/forms.md` uses Zod 3 syntax (`invalid_type_error`, `error.flatten()`). The installed zod 4.6.7 marks `.flatten()` deprecated and has `z.flattenError()`.
- `link.md` describes the default `prefetch` in the older, `loading.js`-based terms; `partialPrefetching.md` says it fetches the App Shell.
- Not documented: whether `notFound()` or `redirect()` thrown inside a plain `'use cache'` function works (only `redirect` inside `'use cache: private'` is shown). The safe pattern is to return `null` and call `notFound()` in the component.
- Not documented: whether a sign-in or sign-out cookie change drops the per-session App Shell already in the browser. The docs only suggest a full reload on logout.

Source: `app/guides/authentication-with-cache-components.md`, `app/api-reference/file-conventions/route-segment-config/instant.md`, `app/api-reference/directives/use-cache-private.md`, `app/guides/upgrading/version-16.md`, `app/api-reference/functions/not-found.md`, `app/guides/forms.md`, `app/api-reference/components/link.md`, `app/guides/preserving-ui-state.md`
