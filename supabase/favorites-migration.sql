-- Shared favorites for performers and scenes. Run in the Supabase SQL Editor.
alter table public."Performers"
  add column if not exists "Favorite" boolean not null default false;

alter table public."Scenes"
  add column if not exists "Favorite" boolean not null default false;

update public."Performers" set "Favorite" = false where "Favorite" is null;
update public."Scenes" set "Favorite" = false where "Favorite" is null;

alter table public."Performers" alter column "Favorite" set default false;
alter table public."Performers" alter column "Favorite" set not null;
alter table public."Scenes" alter column "Favorite" set default false;
alter table public."Scenes" alter column "Favorite" set not null;
