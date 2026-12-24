# Performer Index

A private, read-only directory built with Next.js and Supabase. The app reads performer records from the `performer_directory` view and requires a Supabase Auth account to use the directory.

## Requirements

- Node.js 22.18 or newer and npm
- A Supabase project

## Supabase setup

### New database

1. In the Supabase SQL Editor, run [`schema.sql`](./schema.sql) to create the tables and initial schema.
2. Run [`supabase/performer-access.sql`](./supabase/performer-access.sql). It configures the read-only view and search function, removes anonymous access, enables row level security (RLS) on all three performer tables, and grants signed-in users read access.

### Existing database

Run [`supabase/performer-access.sql`](./supabase/performer-access.sql) in the SQL Editor. It can be run again to reapply the access rules and policies.

### Create a private sign-in

1. In Supabase, open **Authentication → Providers → Email** and disable **Allow new users to sign up**.
2. In **Authentication → Users**, create the account you will use to sign in to this app. Do not create accounts for people who should not see the directory.
3. Keep the Supabase project URL and publishable key handy for the environment setup below. The publishable key (or legacy anon key) is intended for client apps; never put a `service_role` or secret key in this project.

## Database access model

- Anonymous database access is revoked.
- RLS is enabled on `Pornstars`, `OF Models`, and `Celebs`.
- The RLS policies allow `SELECT` for the `authenticated` role. No insert, update, or delete access is granted by the setup script.
- The policy allows **every signed-in Supabase user** to read all performer rows. Keep public sign-ups disabled and only create accounts for trusted users.
- For a single-account allowlist, replace each policy's `using (true)` condition with `using (auth.uid() = 'YOUR-USER-UUID'::uuid)`. Get the UUID from **Authentication → Users** and apply the same condition to all three tables. This makes the database enforce the account restriction even if another account is created later.

The app also checks the signed-in session before querying Supabase. Keep both the app auth check and the database RLS rules in place; the database rules protect data even if a request bypasses the UI.

## Environment variables

Copy [`.env.example`](./.env.example) to `.env.local` and enter your project values:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR-PUBLISHABLE-KEY
```

In PowerShell:

```powershell
Copy-Item .env.example .env.local
```

`.env.local` is ignored by Git. For a hosted deployment, add the same variables in the host's environment-variable settings instead of committing them.

## Run and verify locally

```powershell
npm.cmd ci
npm.cmd run dev
```

Open <http://localhost:3000/login> and sign in with the account created in Supabase Auth.

Formatting and validation commands:

```powershell
npm.cmd run format
npm.cmd run lint
npm.cmd run format:check
npm.cmd run typecheck
npm.cmd run build
npm.cmd run check
```

`npm.cmd run check` runs lint, formatting validation, TypeScript route/type checks, and the production build in sequence.

## Deploy

Deploy this repository to a platform that supports the project's Next.js version. Add the two Supabase environment variables in the deployment settings, then deploy. The directory remains behind Supabase authentication; do not enable public sign-ups unless you intend to give every new account read access under the default RLS policies.

## Images and privacy

Profile images load directly from the HTTPS URLs stored in Supabase; this app does not copy them into Supabase Storage. The image host can receive a visitor's network request when a profile is viewed. Only store and link to images you have permission to use.
