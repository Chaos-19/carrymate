# CarryMate

A peer-to-peer delivery marketplace: travelers monetize spare luggage capacity by carrying small, non-restricted packages for people who need fast, affordable delivery.

Live concept: senders post what they need delivered, travelers post trips they are already taking, and the app handles discovery, booking requests, chat, notifications and reviews.

## Features

Sender side
- Browse traveler trips with search and filters
- Request a booking with item details and weight
- Chat with the traveler inside the app
- Track booking status and leave a review after handoff

Traveler side
- Post a trip (route, date, available weight)
- Accept or decline booking requests
- See remaining capacity update on the server, not the client
- Notifications on new requests, messages and reviews

Platform
- Email auth with protected routes and an auth callback page
- Profile management with trust signals
- Installable as a PWA
- Row Level Security on every table

## Tech stack

Frontend: React 18, TypeScript, Vite 6, Tailwind CSS, shadcn/ui (Radix), React Router 6, React Hook Form + Zod, Recharts, Sonner.

Backend: Supabase (Postgres, Auth, Realtime, Storage).

Database: versioned SQL migrations in `carrymate/supabase/migrations`.

## Architecture

```
carrymate/
  src/
    pages/        # 14 screens: home, search, trip details, booking, chat, profile...
    components/   # shared UI (ErrorBoundary, TripCard, GlassCard...)
    contexts/     # AuthContext
    hooks/        # notifications, responsive helpers
    lib/          # supabase client, validation, utils
    types/        # generated database types
  supabase/
    migrations/   # RLS policies, triggers, indexes, integrity checks
    tables/       # table definitions for reference
docs/             # PRD, software documentation, design spec, API guide
```

Data integrity lives in the database where possible:
- A unique constraint blocks duplicate open booking requests for the same trip
- Server-side validation of booking state transitions
- `get_trip_remaining_weight` RPC replaces client-side capacity math

## Getting started

Requirements: Node 18+, pnpm, a Supabase project.

```bash
git clone https://github.com/Chaos-19/carrymate.git
cd carrymate/carrymate
pnpm install
```

Create `.env` in `carrymate/`:

```bash
VITE_SUPABASE_URL=your-project-url
VITE_SUPABASE_ANON_KEY=your-anon-key
```

Then:

```bash
pnpm dev       # development server
pnpm build     # type-check and build
pnpm lint      # eslint
pnpm preview   # preview the build
```

Note: the anon key is safe in the browser as long as RLS is enabled (it is), but this repo should read both values from env only. Do not commit them.

## Database

Apply migrations with the Supabase CLI:

```bash
supabase db push
```

Key migrations: RLS and policies, realtime messages, notifications triggers, booking weight capacity validation, booking integrity hardening.

## Documentation

- `docs/PRD.md`: product requirements
- `docs/SOFTWARE_DOCUMENTATION.md`: architecture details
- `docs/BACKEND_REST_API_GUIDE.md`: API usage
- `docs/design-specification.md`: UI spec and tokens

## Status

Portfolio project, fully working web app. Native mobile apps, multi-currency and AI route optimization are out of scope for v1.

## Author

Kalkidan Getachew, [GitHub](https://github.com/Chaos-19)
