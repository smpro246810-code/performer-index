# Performer Index

A private, read-only directory backed by Supabase. The supplied `schema.sql` defines `public."Pornstars"`; the app currently reads that table through the normalized `public.performer_directory` view.

## Supabase setup

1. In the Supabase SQL Editor, run [`supabase/performer-access.sql`](./supabase/performer-access.sql). It creates a `security_invoker` view, enables trigram-based fuzzy name/alias search, grants authenticated read access, revokes anonymous access, and adds an RLS `SELECT` policy. If you already ran the setup, run the updated SQL again to add fuzzy search and the additional filter columns.
2. In Supabase Auth, enable Email, disable public sign-ups, then open **Authentication → Users → Add user → Create new user**. Set the user's email and password there; those are the credentials they enter at `/login`. These are Supabase Auth credentials—not your Supabase dashboard login, database password, or publishable key. The app currently has no invite-link acceptance or password-reset flow, so create the user with a password in the dashboard.
3. Copy `.env.example` to `.env.local` and fill in the project URL and publishable key from your Supabase project settings. Never use a service-role key in the app, and do not commit `.env.local`.

The browser never queries Supabase directly. Server-side queries use the signed-in user's cookie and are protected by RLS. The performer list uses database-side fuzzy name/alias search, filters, sorting, and pagination; only the current page is rendered.

Cards and profile galleries use the `Image URL` value from Supabase directly. Images load lazily from their HTTPS source and skip the Next.js optimizer so hosts from the data do not need a build-time allowlist.

The provided schema contains only the Pornstars table, so the UI currently shows **All profiles** and **Pornstars**. Add the other category tables/views and corresponding authenticated RLS policies before exposing more categories.

## Run locally

```powershell
npm run dev
```

Open `http://localhost:3000/login` and sign in with the email/password created in Supabase Auth. Run `npm run lint` and `npm run build` to validate the app.
