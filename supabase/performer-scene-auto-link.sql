-- Link a newly created performer to scenes already stored in the shared table.
-- Names are matched case-insensitively after trimming whitespace. The scenes'
-- main performer name and all tag partner arrays are included.

create or replace function public.link_scenes_for_new_performer()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  insert into public."ScenePerformers" (scene_id, performer_id)
  select scene.id, new.id
  from public."Scenes" as scene
  where lower(pg_catalog.btrim(scene."Name")) =
          lower(pg_catalog.btrim(new."Name"))
     or exists (
          select 1
          from pg_catalog.unnest(
            coalesce(scene."Female Tag Partners", array[]::text[])
              || coalesce(scene."Trans Tag Partners", array[]::text[])
              || coalesce(scene."Male Tag Partners", array[]::text[])
          ) as tag_partner(name)
          where lower(pg_catalog.btrim(tag_partner.name)) =
                lower(pg_catalog.btrim(new."Name"))
        )
  on conflict (scene_id, performer_id) do nothing;

  return new;
end;
$function$;

revoke all on function public.link_scenes_for_new_performer() from public, anon, authenticated;

drop trigger if exists "Performers_link_existing_scenes" on public."Performers";
create trigger "Performers_link_existing_scenes"
  after insert on public."Performers"
  for each row
  execute function public.link_scenes_for_new_performer();

-- Repair links for profiles created before this trigger was installed.
insert into public."ScenePerformers" (scene_id, performer_id)
select distinct scene.id, performer.id
from public."Performers" as performer
join public."Scenes" as scene
  on lower(pg_catalog.btrim(scene."Name")) =
       lower(pg_catalog.btrim(performer."Name"))
  or exists (
       select 1
       from pg_catalog.unnest(
         coalesce(scene."Female Tag Partners", array[]::text[])
           || coalesce(scene."Trans Tag Partners", array[]::text[])
           || coalesce(scene."Male Tag Partners", array[]::text[])
       ) as tag_partner(name)
       where lower(pg_catalog.btrim(tag_partner.name)) =
             lower(pg_catalog.btrim(performer."Name"))
     )
on conflict (scene_id, performer_id) do nothing;
