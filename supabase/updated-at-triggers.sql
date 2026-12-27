-- Run in the Supabase SQL Editor to keep profile and scene timestamps current.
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

drop trigger if exists "Performers_set_updated_at" on public."Performers";
create trigger "Performers_set_updated_at"
  before update on public."Performers"
  for each row execute function public.set_updated_at();

drop trigger if exists "Scenes_set_updated_at" on public."Scenes";
create trigger "Scenes_set_updated_at"
  before update on public."Scenes"
  for each row execute function public.set_updated_at();
