-- Run once as the Supabase postgres role after performer_directory exists.
-- Existing scene tables are named <category-prefix>__<performer name>.
-- No owner_id column is needed: every scene table is readable only by this owner.
do $existing_tables$
declare
  performer record;
  existing_policy record;
  scene_table text;
  legacy_table text;
begin
  for performer in
    select category, name from public.performer_directory
  loop
    scene_table := case performer.category
      when 'pornstars' then 'pornstar__' || performer.name
      when 'of-models' then 'of_model__' || performer.name
      when 'celebrities' then 'celeb__' || performer.name
      else null
    end;

    if scene_table is null then
      continue;
    end if;

    legacy_table := performer.name;
    if legacy_table <> scene_table
      and pg_catalog.to_regclass(pg_catalog.format('public.%I', legacy_table)) is not null
      and exists (
        select 1
        from pg_catalog.pg_attribute as attribute
        where attribute.attrelid = pg_catalog.to_regclass(
          pg_catalog.format('public.%I', legacy_table)
        )
          and attribute.attname in ('Title', 'Video Label')
          and not attribute.attisdropped
      )
    then
      if (
        select count(*)
        from public.performer_directory as directory
        where directory.name = performer.name
      ) > 1 then
        raise exception 'Cannot infer category for legacy scene table %; rename it manually', legacy_table;
      end if;

      if pg_catalog.to_regclass(pg_catalog.format('public.%I', scene_table)) is not null then
        raise exception 'Both legacy table % and scene table % exist; merge or rename them manually',
          legacy_table, scene_table;
      end if;

      execute pg_catalog.format(
        'alter table public.%I rename to %I', legacy_table, scene_table
      );
    end if;

    if pg_catalog.to_regclass(pg_catalog.format('public.%I', scene_table)) is not null then
      execute pg_catalog.format(
        'alter table public.%I enable row level security', scene_table
      );
      execute pg_catalog.format(
        'revoke all on table public.%I from public, anon, authenticated', scene_table
      );
      execute pg_catalog.format(
        'grant select on table public.%I to authenticated', scene_table
      );
      for existing_policy in
        select policyname
        from pg_catalog.pg_policies
        where schemaname = 'public' and tablename = scene_table
      loop
        execute pg_catalog.format(
          'drop policy %I on public.%I', existing_policy.policyname, scene_table
        );
      end loop;
      execute pg_catalog.format(
        'create policy %I on public.%I for select to authenticated using ((select auth.uid()) = %L::uuid)',
        'Owner can read performer scenes', scene_table,
        '61284e26-0fc9-46e8-9010-557bd642cf8a'
      );
    end if;
  end loop;
end;
$existing_tables$;

-- Protect future performer scene tables automatically when created in public.
create or replace function public.secure_new_performer_scene_table()
returns event_trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  command record;
  scene_table text;
begin
  for command in
    select ddl.objid
    from pg_catalog.pg_event_trigger_ddl_commands() as ddl
    where ddl.command_tag = 'CREATE TABLE'
      and ddl.schema_name = 'public'
  loop
    select relation.relname
      into scene_table
    from pg_catalog.pg_class as relation
    where relation.oid = command.objid;

    if scene_table is not null and (
      left(scene_table, 10) = 'pornstar__'
      or left(scene_table, 10) = 'of_model__'
      or left(scene_table, 7) = 'celeb__'
    ) then
      execute pg_catalog.format(
        'alter table public.%I enable row level security', scene_table
      );
      execute pg_catalog.format(
        'revoke all on table public.%I from public, anon, authenticated', scene_table
      );
      execute pg_catalog.format(
        'grant select on table public.%I to authenticated', scene_table
      );
      execute pg_catalog.format(
        'drop policy if exists %I on public.%I',
        'Owner can read performer scenes', scene_table
      );
      execute pg_catalog.format(
        'create policy %I on public.%I for select to authenticated using ((select auth.uid()) = %L::uuid)',
        'Owner can read performer scenes', scene_table,
        '61284e26-0fc9-46e8-9010-557bd642cf8a'
      );
    end if;
  end loop;
end;
$function$;

revoke all on function public.secure_new_performer_scene_table() from public;
drop event trigger if exists secure_new_performer_scene_table;
create event trigger secure_new_performer_scene_table
  on ddl_command_end
  when tag in ('CREATE TABLE')
  execute function public.secure_new_performer_scene_table();

create or replace function public.performer_scene_filter_options(scene_table text)
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $function$
declare
  options jsonb;
begin
  if scene_table !~ '^(pornstar|of_model|celeb)__' then
    return '{}'::jsonb;
  end if;

  if pg_catalog.to_regclass(pg_catalog.format('public.%I', scene_table)) is null then
    return '{}'::jsonb;
  end if;

  execute pg_catalog.format($query$
    select jsonb_build_object(
      'maleTagPartner', coalesce(
        jsonb_agg(distinct nullif(btrim("Male Tag Partner"), ''))
          filter (where nullif(btrim("Male Tag Partner"), '') is not null),
        '[]'::jsonb
      ),
      'femaleTagPartner', coalesce(
        jsonb_agg(distinct nullif(btrim("Female Tag Partner"), ''))
          filter (where nullif(btrim("Female Tag Partner"), '') is not null),
        '[]'::jsonb
      ),
      'networkStudio', coalesce(
        jsonb_agg(distinct nullif(btrim("Network/Studio"), ''))
          filter (where nullif(btrim("Network/Studio"), '') is not null),
        '[]'::jsonb
      ),
      'siteWebserie', coalesce(
        jsonb_agg(distinct nullif(btrim("Site/Webserie"), ''))
          filter (where nullif(btrim("Site/Webserie"), '') is not null),
        '[]'::jsonb
      )
    )
    from public.%I
    where "ID" is not null
  $query$, scene_table) into options;

  return coalesce(options, '{}'::jsonb);
end;
$function$;

revoke all on function public.performer_scene_filter_options(text) from public, anon;
grant execute on function public.performer_scene_filter_options(text) to authenticated;
