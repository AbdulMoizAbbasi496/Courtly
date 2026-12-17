# Engineering decisions (for the report)

## Next.js 16 Cache Components

The project uses Next.js 16.5 with `cacheComponents: true` (the create-next-app default).
Data is dynamic unless we opt in with `"use cache"`, `cacheLife` and `cacheTag`, and
request-time values (`params`, `searchParams`, `cookies()`, `usePathname()`, `useSearchParams()`)
must be read inside `<Suspense>`. The page shell is prerendered; the rest streams in.

Consequences we designed around:

- Pages pass the `params` / `searchParams` promise into a child component inside `<Suspense>`
  instead of awaiting it in the page itself.
- `NavLink` (active-link highlighting) wraps its `usePathname()` call in `<Suspense>`, with a
  plain link as the fallback, so the header stays in the static shell.
- The header search box (`useSearchParams()`) is inside `<Suspense>`, with a plain GET form as
  the fallback. That fallback also makes search work without JavaScript.
- A redirect from a page with no content of its own (`/owner` to `/owner/dashboard`) lives in
  `next.config.ts`, not in a page with `redirect()`, so it happens before rendering.

## 404 status codes with streaming

With Cache Components the response starts with the prerendered shell, which fixes the HTTP
status at `200`. A `notFound()` that runs later, inside `<Suspense>` at request time, still
shows the `not-found.tsx` UI and Next.js adds `<meta name="robots" content="noindex">`, but the
status stays `200` (a "soft 404"). This is documented Next.js behaviour
(`node_modules/next/dist/docs/app/api-reference/file-conventions/loading.md`, "Status codes").

- Search engines do not index these pages because of the `noindex` tag.
- The visitor sees the correct not-found page, and a booking that belongs to someone else
  looks exactly like one that does not exist (brief scenario 4), so nothing leaks.
- Where a real `404` status matters, the check must run before streaming starts. Step 8 adds
  such checks in `proxy.ts` (for example malformed ids), and pages pre-built at build time
  return a real `404` for paths that call `notFound()` during prerendering.

## Error boundaries

Next.js 16 passes `error` (typed `unknown`) and `retry()` to `error.tsx`. `retry()` re-fetches
and re-renders the segment, so the "Try again" button recovers from temporary failures such
as a database timeout. Each area has its own `error.tsx` below its layout, so the header or
sidebar stays visible when a page fails. `global-error.tsx` covers the root layout.
