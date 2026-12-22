# App folder tree (for the report, M1.3)

```
src/app/
├── layout.tsx                      Root layout: <html>, <body>, fonts, metadata template
├── globals.css
├── (marketing)/                    Group: home + help. Header without search, footer
│   ├── layout.tsx
│   ├── page.tsx                    /
│   └── help/[[...slug]]/page.tsx   /help, /help/bookings, /help/bookings/cancellation (optional catch-all, SSG)
├── (shop)/                         Group: catalogue. Header with search box, footer
│   ├── layout.tsx
│   ├── courts/
│   │   ├── page.tsx                /courts?q=&sport=&city=&date=&min=&max=&sort=&page=
│   │   └── [id]/                   /courts/:id (dynamic segment)
│   │       ├── template.tsx        Remounts per court: view logging, state reset, enter animation
│   │       ├── page.tsx
│   │       └── _components/        Private folder (not a route)
│   │           └── court-view-tracker.tsx
│   ├── explore/[...path]/page.tsx  /explore/lahore/dha/padel (catch-all)
│   └── venues/
│       ├── page.tsx                /venues
│       └── [slug]/page.tsx         /venues/:slug (also /v/:slug via rewrite)
├── (auth)/                         Group: minimal centred layout, no site header
│   ├── layout.tsx
│   ├── login/page.tsx              /login
│   └── register/page.tsx           /register
└── (dashboard)/                    Group: signed-in areas, each with its own sidebar layout
    ├── account/                    Player area (protected)
    │   ├── layout.tsx
    │   ├── page.tsx                /account
    │   ├── bookings/page.tsx       /account/bookings
    │   ├── bookings/[bookingId]/page.tsx
    │   └── favourites/page.tsx     /account/favourites
    ├── owner/                      Venue owner area (role = owner)
    │   ├── layout.tsx
    │   ├── dashboard/page.tsx
    │   ├── courts/page.tsx
    │   ├── courts/new/page.tsx
    │   ├── courts/[id]/edit/page.tsx
    │   └── bookings/page.tsx
    └── admin/                      Admin area (role = admin)
        ├── layout.tsx
        ├── page.tsx                /admin
        ├── venues/page.tsx
        ├── moderation/page.tsx     Unpublish listings, delete reviews
        └── reports/page.tsx
```

## Notes

- Route groups (names in brackets) change layouts without changing URLs: `/login` uses the
  centred `(auth)` layout while `/courts` uses the `(shop)` layout with a search box.
- Pages that read `params` or `searchParams` do it inside `<Suspense>`. With Cache Components
  (Next.js 16) these are request-time values; reading them outside a boundary would block the
  static shell.
- Shared UI lives in `src/components/` (`SiteHeader`, `SiteFooter`, `DashboardShell`,
  `NavLink`). Only `NavLink` and `CourtViewTracker` are Client Components so far.
