-- Run in the Supabase SQL Editor for the target project.
-- This defines the four shared tables used by the current application and
-- applies the supplied viewer/editor row-level security policy.

create table if not exists public."Performers" (
  id uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  "Name" text not null,
  "Aliases" text[] null,
  "Category" text not null,
  "Rating" numeric null,
  "Rank" integer null,
  "Age" integer null,
  "Born" date null,
  "Years active" text null,
  "Birthplace" text null,
  "Nationality" text[] null,
  "Ethnicity" text[] null,
  "Professions" text[] null,
  "Sexuality" text null,
  "Hair Color" text[] null,
  "Eye Color" text null,
  "Height" numeric null,
  "Weight" numeric null,
  "Measurements" text null,
  "Bra/Cup Size" text null,
  "Tattoos" text[] null,
  "Piercings" text[] null,
  "Pubic Hair" text[] null,
  "Performances" text[] null,
  "Body Type" text null,
  "Body Shape" text null,
  "Breast Type" text null,
  "Breast Implant Type" text null,
  "Breast Size" text null,
  "Breast Shape" text null,
  "Booty Type" text null,
  "Booty Size" text null,
  "Booty Shape" text null,
  "Age Group" text null,
  "SimpCity(XXX)" text null,
  "SimpCity(OF)" text null,
  "SimpCity(Insta)" text null,
  "SimpCity(Celeb)" text null,
  "Babepedia" text null,
  "Boobpedia" text null,
  "Porn Pics" text null,
  "TW Pornstars" text null,
  "Profile Image URLs" text[] null,
  "Picture Sets" text[] null,
  "Leakshaven" text null,
  "Bunkr" text[] null,
  "WatchPorn" text null,
  "FoxPrn" text null,
  "HQporner" text null,
  "WhoresHub" text null,
  "Eporner" text null,
  "Perverzija" text null,
  "PornTrex" text null,
  "TNAFlix" text null,
  "Other Sites" text[] null,
  "Last Simp Seen?" text null,
  "TeleSave?" boolean null,
  "Died" text null,
  "Favorite" boolean not null default false,
  constraint "Performers_pkey" primary key (id)
);

alter table public."Performers"
  add column if not exists "Died" text null;

create table if not exists public."Scenes" (
  id uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  "Name" text not null,
  "Release Date" date null,
  "Duration" integer null,
  "Female Tag Partners" text[] null,
  "Trans Tag Partners" text[] null,
  "Male Tag Partners" text[] null,
  "Network/Studio" text null,
  "Site/Webserie" text null,
  "Title" text not null,
  "Thumbnail URLs" text[] null,
  "Video Stills URLs" text[] null,
  "Video Quality" text[] null,
  "Picture Sets" text[] null,
  "Video Links" text[] null,
  "Source URL" text null,
  "Data18/IAFD URL" text[] null,
  "Data18 Scene Id" text null,
  "TeleLabel" text null,
  "Is VR Video?" boolean null,
  "TeleSave?" boolean null,
  "Telegram Link" text null,
  "Favorite" boolean not null default false,
  constraint "Scenes_pkey" primary key (id)
);

alter table public."Scenes"
  add column if not exists "Trans Tag Partners" text[] null;

create table if not exists public."ScenePerformers" (
  scene_id uuid not null,
  performer_id uuid not null,
  constraint "ScenePerformers_pkey" primary key (scene_id, performer_id),
  constraint "ScenePerformers_performer_id_fkey"
    foreign key (performer_id) references public."Performers" (id) on delete cascade,
  constraint "ScenePerformers_scene_id_fkey"
    foreign key (scene_id) references public."Scenes" (id) on delete cascade
);

create index if not exists "ScenePerformers_performer_id_idx"
  on public."ScenePerformers" using btree (performer_id);

create table if not exists public."Custom Options" (
  "ID" bigint not null,
  "Quality" text null,
  "Ethnicity" text null,
  "Nationality (North America)" text null,
  "Nationality (South America)" text null,
  "Nationality (Asia)" text null,
  "Nationality (Europe)" text null,
  "Nationality (Africa)" text null,
  "Nationality (Oceania)" text null,
  "Body Type" text null,
  "Body Shape" text null,
  "Breast Type" text null,
  "Breast Implant Type" text null,
  "Breast Size" text null,
  "Breast Shape" text null,
  "Booty Type" text null,
  "Booty Size" text null,
  "Booty Shape" text null,
  "Age" text null,
  constraint "Custom Options_pkey" primary key ("ID")
);

-- Both accounts may read option values; only the Editor may change performer/scene data.
alter table public."Custom Options" enable row level security;
revoke all on table public."Custom Options" from anon, authenticated;
grant select on table public."Custom Options" to authenticated;
do $$
declare
  existing_policy record;
begin
  for existing_policy in
    select policyname from pg_catalog.pg_policies
    where schemaname = 'public' and tablename = 'Custom Options'
  loop
    execute format('drop policy %I on public.%I', existing_policy.policyname, 'Custom Options');
  end loop;
end $$;
create policy "Custom Options_read_allowed_users"
  on public."Custom Options"
  for select to authenticated
  using ((select auth.uid()) in (
    '9fa0357c-3d94-41a7-8ee4-cc37aeda10e0'::uuid,
    '50c2375a-dc35-423c-94d8-951d0318b443'::uuid
  ));

do $$
declare
  viewer_id uuid := '9fa0357c-3d94-41a7-8ee4-cc37aeda10e0';
  editor_id uuid := '50c2375a-dc35-423c-94d8-951d0318b443';
  target_table text;
  existing_policy record;
begin
  if viewer_id = editor_id then
    raise exception 'Viewer and editor must be different users';
  end if;

  foreach target_table in array array['Performers', 'Scenes', 'ScenePerformers']
  loop
    execute format('alter table public.%I enable row level security', target_table);
    for existing_policy in
      select p.policyname from pg_catalog.pg_policies as p
      where p.schemaname = 'public' and p.tablename = target_table
    loop
      execute format('drop policy %I on public.%I', existing_policy.policyname, target_table);
    end loop;

    execute format('revoke all on table public.%I from anon, authenticated', target_table);
    execute format('grant select, insert, update, delete on table public.%I to authenticated', target_table);
    execute format(
      'create policy %I on public.%I for select to authenticated using ((select auth.uid()) in (%L::uuid, %L::uuid))',
      target_table || '_read_allowed_users', target_table, viewer_id, editor_id
    );
    execute format(
      'create policy %I on public.%I for insert to authenticated with check ((select auth.uid()) = %L::uuid)',
      target_table || '_insert_editor_only', target_table, editor_id
    );
    execute format(
      'create policy %I on public.%I for update to authenticated using ((select auth.uid()) = %L::uuid) with check ((select auth.uid()) = %L::uuid)',
      target_table || '_update_editor_only', target_table, editor_id, editor_id
    );
    execute format(
      'create policy %I on public.%I for delete to authenticated using ((select auth.uid()) = %L::uuid)',
      target_table || '_delete_editor_only', target_table, editor_id
    );
  end loop;
end $$;

-- Keep timestamps current for every update, including updates made outside the app.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
begin
  drop trigger if exists "Performers_set_updated_at" on public."Performers";
  create trigger "Performers_set_updated_at"
    before update on public."Performers"
    for each row execute function public.set_updated_at();

  drop trigger if exists "Scenes_set_updated_at" on public."Scenes";
  create trigger "Scenes_set_updated_at"
    before update on public."Scenes"
    for each row execute function public.set_updated_at();
end $$;
