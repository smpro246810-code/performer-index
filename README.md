# Performer Index

A private performer and scene directory built with Next.js and Supabase. The app reads from `Performers`, `Scenes`, `ScenePerformers`, and `Custom Options`, and requires a Supabase Auth account.

## Requirements

- Node.js 22.18 or newer and npm
- A Supabase project

## Supabase setup

### New database

1. In the Supabase SQL Editor, run [`supabase/three-table-schema.sql`](./supabase/three-table-schema.sql). It creates the four tables and applies the supplied Viewer/Editor RLS allowlist.
2. Confirm the Viewer and Editor UUIDs in that script match the users in Supabase Authentication. The SQL grants the second UUID full write access; the first UUID is read-only.

### Existing database

Run [`supabase/three-table-schema.sql`](./supabase/three-table-schema.sql) in the SQL Editor. It creates any missing tables and reapplies the access rules and policies.
If `Custom Options` already exists, you can apply only its read policy with [`supabase/custom-options-access.sql`](./supabase/custom-options-access.sql).

### Create a private sign-in

1. In Supabase, open **Authentication → Providers → Email** and disable **Allow new users to sign up**.
2. In **Authentication → Users**, create the account you will use to sign in to this app. Do not create accounts for people who should not see the directory.
3. Keep the Supabase project URL and publishable key handy for the environment setup below. The publishable key (or legacy anon key) is intended for client apps; never put a `service_role` or secret key in this project.

## Database access model

- Anonymous database access is revoked.
- RLS is enabled on `Performers`, `Scenes`, and `ScenePerformers`.
- The Viewer UUID can only read rows; the Editor UUID can read, insert, update, and delete rows. The Editor is the admin account for database access.
- Other authenticated users are denied access by these policies. Keep public sign-ups disabled and ensure the UUID allowlist matches the intended accounts.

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
