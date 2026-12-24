create or replace view public.performer_directory
with (security_invoker = true)
as
select
  p."ID"::text as id,
  'pornstars'::text as category,
  coalesce(nullif(btrim(p."Pornstar"), ''), p."ID"::text) as name,
  p."Other Names" as other_names,
  p."Nationality" as nationality,
  p."Ethnicity" as ethnicity,
  p."Body Type" as body_type,
  p."Age Group" as age_group,
  p."Image URL" as image_url,
  to_jsonb(p) || jsonb_build_object('ID', p."ID"::text) as fields,
  p."Body Shape" as body_shape,
  p."Breast Type" as breast_type,
  p."Breast Size" as breast_size,
  p."Breast Shape" as breast_shape,
  p."Booty Type" as booty_type,
  p."Booty Size" as booty_size,
  p."Booty Shape" as booty_shape,
  p."Breast Implant Type" as breast_implant_type,
  case upper(btrim(coalesce(p."Age Group", '')))
    when 'TEEN (18-19)' then 18
    when 'YOUNG_ADULT (20-25)' then 20
    when 'ADULT (26-34)' then 26
    when 'MILF (35+)' then 35
    else 999
  end as age_sort
from public."Pornstars" as p;

create extension if not exists pg_trgm with schema extensions;

create index if not exists "Pornstars_name_trgm_idx"
  on public."Pornstars"
  using gin (
    lower(coalesce(nullif(btrim("Pornstar"), ''), "ID"::text))
    extensions.gin_trgm_ops
  );

create index if not exists "Pornstars_other_names_trgm_idx"
  on public."Pornstars"
  using gin (lower(coalesce("Other Names", '')) extensions.gin_trgm_ops);

create or replace function public.search_performers(search_term text)
returns setof public.performer_directory
language sql
stable
security invoker
set search_path = ''
as $function$
  with query as (
    select lower(btrim(search_term)) as term
  )
  select directory.*
  from public.performer_directory as directory
  cross join query
  where lower(directory.name) like '%' || query.term || '%'
     or lower(coalesce(directory.other_names, '')) like '%' || query.term || '%'
     or (
       pg_catalog.char_length(query.term) >= 3
       and (
         lower(directory.name) operator(extensions.%) query.term
         or extensions.word_similarity(query.term, lower(directory.name)) >= 0.42
         or exists (
           select 1
           from pg_catalog.regexp_split_to_table(
             coalesce(directory.other_names, ''),
             E'[,;\\n]+'
           ) as aliases(alias)
           where lower(pg_catalog.btrim(aliases.alias))
                   operator(extensions.%) query.term
              or extensions.word_similarity(
                   query.term,
                   lower(pg_catalog.btrim(aliases.alias))
                 ) >= 0.42
         )
       )
     );
$function$;

revoke all on table public."Pornstars", public.performer_directory from anon;
grant select on table public."Pornstars", public.performer_directory to authenticated;

revoke all on function public.search_performers(text) from public, anon;
grant execute on function public.search_performers(text) to authenticated;

drop policy if exists "Authenticated users can read Pornstars"
  on public."Pornstars";
create policy "Authenticated users can read Pornstars"
  on public."Pornstars"
  for select
  to authenticated
  using (true);
