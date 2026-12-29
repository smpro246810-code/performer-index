# Performer Index

Performer Index is a private, authenticated directory for performer profiles and scenes. It provides searchable profile grids, scene grids, scene details and collections, custom filters, favorites, and editor-only create/update flows.

The application uses:

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS and project CSS
- Supabase Auth and Postgres
- Supabase Row Level Security
- Zod and React Hook Form

## Features

### Performer directory

- Browse performers by Pornstar, OF Model, and Celebrity category.
- Search and sort performer profiles.
- Filter profiles by nationality, ethnicity, body, breast, age, and other custom fields.
- Open performer detail pages with images, aliases, metadata, scene galleries, and return navigation.
- Mark performers as favorites when signed in as the Editor.

### Scene directory

- Browse and search scenes.
- Filter by performers, studio/network, site/webserie, scene type, tags, and data availability.
- Open scene detail pages with video links, metadata, release details, and Telegram copy information.
- Browse Studio, Site, and Tag collection pages.
- Loading states and route skeletons are used while data is fetched.

### Scene partner fields

- `Female Tag Partners`
- `Male Tag Partners`
- `Trans Tag Partners`

Trans performers are shown inside the combined female-performer areas as `Name (Trans)`. The values remain separate in the database and can be filtered together under Female performers/tag partners.

### Editor tools

Only the configured Editor account can:

- Create performers.
- Edit performers.
- Create scenes.
- Edit scenes.
- Change favorites.
- Update records in Supabase.

Viewer accounts are read-only in the app and database policies.

## Requirements

- Windows, macOS, or Linux
- Node.js `22.18.0` or newer
- npm
- A Supabase project
- Supabase Auth enabled
- Two distinct Supabase user UUIDs, one Viewer and one Editor

## Quick start

1. Install dependencies:

```powershell
npm.cmd ci
```

2. Create the local environment file:

```powershell
Copy-Item .env.example .env.local
```

3. Set the Supabase values in `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR-PUBLISHABLE-KEY
```

4. Configure Supabase as described below.

5. Start the development server:

```powershell
npm.cmd run dev
```

6. Open `http://localhost:3000/login` and sign in with an allowed Supabase account.

On macOS or Linux, use `npm` instead of `npm.cmd`.

## Environment variables

| Variable                               | Required | Description                                                                                            |
| -------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------ |
| `NEXT_PUBLIC_SUPABASE_URL`             | Yes      | HTTPS URL of the Supabase project. HTTP is allowed only for `localhost` or `127.0.0.1`.                |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes      | Supabase publishable key. The legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` is also recognized as a fallback. |

Configuration validation is implemented in [`lib/supabase/config.ts`](./lib/supabase/config.ts):

- Both the URL and key must be present.
- The URL must be a valid URL.
- Production URLs must use HTTPS.
- `.env.local` must not be committed.
- Never add a Supabase `service_role` or secret key to an `NEXT_PUBLIC_*` variable.

For hosted deployments, add the same environment variables to the deployment platform instead of uploading `.env.local`.

## Supabase setup

### 1. Disable public sign-up

In the Supabase dashboard:

1. Open **Authentication → Providers → Email**.
2. Disable **Allow new users to sign up**.
3. Open **Authentication → Users** and create the Viewer and Editor accounts manually.
4. Record both account UUIDs.

Public sign-up should remain disabled unless public directory access is explicitly intended.

### 2. Configure Viewer and Editor UUIDs

Update the UUID allowlist in [`lib/auth/roles.ts`](./lib/auth/roles.ts) and in [`supabase/three-table-schema.sql`](./supabase/three-table-schema.sql).

The two UUIDs must be different:

- Viewer: read-only access.
- Editor: read, create, update, and delete access.

The app role check and database policies must use matching UUIDs. If they differ, users may authenticate but receive no app or database access.

### 3. Create or update the database

For a new database, run [`supabase/three-table-schema.sql`](./supabase/three-table-schema.sql) in the Supabase SQL Editor.

This script creates and configures:

- `Performers`
- `Scenes`
- `ScenePerformers`
- `Custom Options`
- Viewer and Editor RLS policies
- Updated-at triggers

For an existing database:

1. Run [`supabase/three-table-schema.sql`](./supabase/three-table-schema.sql) again to create missing objects and reapply policies.
2. If favorites do not exist, run [`supabase/favorites-migration.sql`](./supabase/favorites-migration.sql).
3. If updated-at triggers are missing, run [`supabase/updated-at-triggers.sql`](./supabase/updated-at-triggers.sql).
4. Run [`supabase/backfill-scene-performer-links.sql`](./supabase/backfill-scene-performer-links.sql) after the performer and scene data exists to populate `ScenePerformers`.

If `Scenes` already exists, ensure it contains the `Trans Tag Partners` text-array column:

```sql
alter table public."Scenes"
  add column if not exists "Trans Tag Partners" text[] null;
```

Optional or legacy SQL scripts:

- [`supabase/custom-options-access.sql`](./supabase/custom-options-access.sql): Custom Options read policy.
- [`supabase/performer-access.sql`](./supabase/performer-access.sql): Performer-specific access setup.
- [`supabase/scene-access.sql`](./supabase/scene-access.sql): Legacy performer scene-table access setup.
- [`supabase/scene-dropdown-options-access.sql`](./supabase/scene-dropdown-options-access.sql): Scene dropdown option setup.

Only run scripts that match your existing database structure. Do not run legacy scene-table migration scripts over a database that has already migrated to the shared `Scenes` table unless the migration is intentionally required.

### 4. Verify RLS

Supabase policies should enforce the following:

- Anonymous database access is revoked.
- Viewer and Editor can read allowed rows.
- Only the Editor can insert, update, or delete performer, scene, and scene-link rows.
- Other authenticated users receive no application role and are not granted data access.
- `Custom Options` is read-only for allowed authenticated users.

The app session check is also enforced in server actions and protected routes. Both application checks and RLS should remain enabled.

## Database model

### Performers

The app reads the normalized performer directory and supports:

- Main name and aliases
- Category
- Rating and rank
- Birth and age details
- Nationality and ethnicity
- Physical attributes
- Image and external source URLs
- Favorites
- Editor-managed profile fields

### Scenes

Scenes contain:

- Main performer name
- Title
- Release date and duration
- Network/studio and site/webserie
- Female, male, and trans tag partners
- Thumbnail and video still URLs
- Picture sets and video links
- Source and Data18/IAFD URLs
- TeleLabel and Telegram settings
- VR and favorite flags

The scene title stored in `Title` remains exactly as entered. TeleLabel generation uses the title formatter separately.

### ScenePerformers

`ScenePerformers` links scenes to performer profile records. It supports profile scene galleries and prevents scene-partner tags from being treated as duplicate profile links.

## Title formatter

Scene title formatting is configuration-driven through [`data/title-formatter-configurations.json`](./data/title-formatter-configurations.json).

It supports:

- Removal of filesystem-invalid characters
- Slash-to-ampersand and colon-to-dash normalization
- Extra whitespace cleanup
- Title casing
- Always-uppercase abbreviations
- Exact-word overrides
- Small words
- Roman numerals
- Ordinals
- Hyphenated words
- Possessives
- Alphanumeric terms
- Parenthesized text

Rules are applied when generating TeleLabel only. The original scene title is not modified or rewritten in the database or UI.

Edit `title-formatter-configurations.json` to add or change:

- `always_uppercase`
- `exact_words`
- `small_words`

## Form validation

### Performer forms

Performer creation and editing validates:

- A performer name is required.
- Category must be one of Pornstar, OF Model, or Celebrity.
- Rating, rank, age, height, and weight must be numeric when supplied.
- Rank and age must be whole numbers.
- Birth date must use a valid ISO date and cannot be in the future.
- Required profile fields are controlled by the server and form schemas.

### Scene forms

Scene creation and editing validates:

- A valid performer UUID is required.
- Scene title is required.
- Duration hours, minutes, and seconds must be whole numbers.
- Minutes and seconds must be between `0` and `59`.
- Duration totals must remain a safe integer.
- Release date, when supplied, must be a valid ISO date.
- `Source URL`, `Picture Sets`, `Video Links`, and `Data18/IAFD URL` entries must be valid HTTP(S) URLs.
- Thumbnail and video-still inputs must contain valid image URLs or valid BBCode image sources.
- Telegram URL, when TeleSave is enabled and a URL is supplied, must be valid HTTP(S).
- Network/studio must be an available configured distributor.
- Site/webserie must belong to the selected network/studio.
- Main and tagged performers must exist as performer profiles.

The UI and server validate the data. Server validation must remain in place because browser validation alone is not secure.

## Filtering behavior

Scene filters preserve the current URL query parameters and support:

- Full-text scene/title search
- Male, female, and trans partner filtering
- Network/studio and site/webserie filtering
- Scene tags
- Scene type
- Data-column presence or missing states
- Sorting and pagination
- Collection filters by studio, site, and tag

Trans tag partners appear in the Female Tag Partner filter as `Name (Trans)`. Existing Female values and trans values remain separate in storage.

## Authentication and routing

Public routes may render the login page, but protected page and server actions require a valid Supabase session.

The route matcher in [`proxy.ts`](./proxy.ts) refreshes Supabase sessions and delegates auth handling to [`lib/supabase/proxy.ts`](./lib/supabase/proxy.ts).

Main route groups include:

- `/` — Performer directory
- `/login` — Login
- `/pornstar/[slug]` — Pornstar profile
- `/model/[slug]` — OF Model profile
- `/celeb/[slug]` — Celebrity profile
- `/performers/new` — Create performer
- `/performers/[id]/edit` — Edit performer
- `/scenes/[slug]` — Scene detail
- `/scenes/new` — Create scene
- `/scenes/[slug]/edit` — Edit scene
- `/scenes/by/studio/[slug]` — Studio scene collection
- `/scenes/by/site/[slug]` — Site scene collection
- `/scenes/by/tags/[category]/[tag]` — Tag scene collection

Collection and detail pages use route-level loading states and shared scene/profile skeleton components until data arrives.

## Local development

Install and run:

```powershell
npm.cmd ci
npm.cmd run dev
```

Open `http://localhost:3000/login`.

Use the account created in Supabase Auth. Viewer and Editor behavior is determined by the UUID allowlists.

### Development checks

```powershell
npm.cmd run lint
npm.cmd run format:check
npm.cmd run typecheck
npm.cmd run build
npm.cmd run check
```

`npm.cmd run format` rewrites files with Prettier.

`npm.cmd run check` runs:

1. ESLint
2. Prettier validation
3. Next route type generation and TypeScript validation
4. Production build

Run `npm.cmd run check` before committing or deploying.

## Production build

```powershell
npm.cmd run build
npm.cmd run start
```

The production build validates route types and server output. Supabase environment variables must be available both at build time and runtime for server-side access.

## Deployment

Deploy with a platform that supports Next.js 16.

Before deployment:

1. Add `NEXT_PUBLIC_SUPABASE_URL`.
2. Add `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
3. Create the Viewer and Editor users in the production Supabase project.
4. Update Viewer and Editor UUIDs in application and SQL configuration.
5. Run the required SQL scripts in the production database.
6. Verify RLS with signed-out, Viewer, Editor, and unknown-user accounts.
7. Run `npm.cmd run check`.

Do not expose or bundle a Supabase service-role key.

## Images and external links

Profile and scene images load directly from HTTPS URLs stored in Supabase. The app does not copy images into Supabase Storage.

When a page loads remote images or links, the visitor's browser communicates with the external image or destination host. Only store URLs that are authorized for use and avoid exposing private or restricted images.

Scene metadata links open in a new tab with `noreferrer`.

## Security checklist

- Keep public Supabase sign-up disabled unless explicitly intended.
- Use distinct Viewer and Editor UUIDs.
- Never commit `.env.local`.
- Never commit service-role or secret keys.
- Keep RLS enabled on protected tables.
- Keep server-side role checks on create/update/delete actions.
- Validate every URL and numeric form field on the server.
- Revoke anonymous access to private tables.
- Verify database policies after changing UUIDs or adding tables.
- Use least-privilege access for deployed accounts.

## Troubleshooting

### Missing Supabase environment variables

Confirm `.env.local` exists and contains both required variables. Restart the Next.js development server after changing environment files.

### Supabase URL validation error

Use an HTTPS project URL in production. HTTP Supabase URLs are accepted only for `localhost` or `127.0.0.1`.

### Authentication works but queries are denied

Check:

- The user UUID is present in the app role allowlist.
- The UUID is present in the Supabase RLS policies.
- Email sign-in is enabled.
- Public sign-up is not required for existing accounts.
- The user is signed in with the correct project.

### Editor actions redirect to login or home

Confirm the signed-in account UUID exactly matches `editorUserId` in [`lib/auth/roles.ts`](./lib/auth/roles.ts).

### Viewer cannot read data

Confirm the signed-in UUID matches `viewerUserId` and the Supabase read policies grant that UUID.

### Unknown auth user can see no data

This is expected. Only configured Viewer and Editor UUIDs receive data access.

### Scene partner changes do not appear

Confirm the `Scenes` table includes `Female Tag Partners`, `Male Tag Partners`, and `Trans Tag Partners`, then verify `ScenePerformers` links contain the selected performer IDs.

### Existing database is missing Trans Tag Partners

Run:

```sql
alter table public."Scenes"
  add column if not exists "Trans Tag Partners" text[] null;
```

### TypeScript or route types fail

Run:

```powershell
npm.cmd run typecheck
```

Check that required Supabase columns exist and that generated route types have been created.

### Formatting or lint fails

Run:

```powershell
npm.cmd run format
npm.cmd run lint
npm.cmd run format:check
```
