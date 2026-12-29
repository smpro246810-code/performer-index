-- Backfill scene-to-performer links from existing Female/Male Tag Partners.
-- Matches only public."Performers"."Name" (case-insensitive, trimmed), never Aliases.
-- Safe to run more than once: existing links are left unchanged.
insert into public."ScenePerformers" (scene_id, performer_id)
select distinct
  scene.id,
  performer.id
from public."Scenes" as scene
cross join lateral unnest(
  coalesce(scene."Female Tag Partners", array[]::text[])
    || coalesce(scene."Trans Tag Partners", array[]::text[])
  || coalesce(scene."Male Tag Partners", array[]::text[])
) as tag_name(name)
join public."Performers" as performer
  on lower(btrim(performer."Name")) = lower(btrim(tag_name.name))
where nullif(btrim(tag_name.name), '') is not null
on conflict (scene_id, performer_id) do nothing;
