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
from public."Pornstars" as p
where nullif(btrim(p."Pornstar"), '') is not null
union all
select
  m."ID"::text as id,
  'of-models'::text as category,
  coalesce(nullif(btrim(m."Model"), ''), m."ID"::text) as name,
  m."Other Names" as other_names,
  m."Nationality" as nationality,
  m."Ethnicity" as ethnicity,
  m."Body Type" as body_type,
  m."Age Group" as age_group,
  coalesce(nullif(m."Image URL", ''), m."Profile Pic (180 x 240)") as image_url,
  to_jsonb(m) || jsonb_build_object('ID', m."ID"::text) as fields,
  m."Body Shape" as body_shape,
  m."Breast Type" as breast_type,
  m."Breast Size" as breast_size,
  m."Breast Shape" as breast_shape,
  m."Booty Type" as booty_type,
  m."Booty Size" as booty_size,
  m."Booty Shape" as booty_shape,
  m."Breast Implant Type" as breast_implant_type,
  case upper(btrim(coalesce(m."Age Group", '')))
    when 'TEEN (18-19)' then 18
    when 'YOUNG_ADULT (20-25)' then 20
    when 'ADULT (26-34)' then 26
    when 'MILF (35+)' then 35
    else 999
  end as age_sort
from public."OF Models" as m
where nullif(btrim(m."Model"), '') is not null
union all
select
  c."ID"::text as id,
  'celebrities'::text as category,
  coalesce(nullif(btrim(c."Celebrity"), ''), c."ID"::text) as name,
  c."Other Names" as other_names,
  c."Nationality" as nationality,
  c."Ethnicity" as ethnicity,
  c."Body Type" as body_type,
  c."Age Group" as age_group,
  coalesce(nullif(c."Image URL", ''), c."Profile Pic (180 x 270)") as image_url,
  to_jsonb(c) || jsonb_build_object('ID', c."ID"::text) as fields,
  c."Body Shape" as body_shape,
  c."Breast Type" as breast_type,
  c."Breast Size" as breast_size,
  c."Breast Shape" as breast_shape,
  c."Booty Type" as booty_type,
  c."Booty Size" as booty_size,
  c."Booty Shape" as booty_shape,
  c."Breast Implant Type" as breast_implant_type,
  case upper(btrim(coalesce(c."Age Group", '')))
    when 'TEEN (18-19)' then 18
    when 'YOUNG_ADULT (20-25)' then 20
    when 'ADULT (26-34)' then 26
    when 'MILF (35+)' then 35
    else 999
  end as age_sort
from public."Celebs" as c
where nullif(btrim(c."Celebrity"), '') is not null;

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

create index if not exists "OF Models_name_trgm_idx"
  on public."OF Models"
  using gin (
    lower(coalesce(nullif(btrim("Model"), ''), "ID"::text))
    extensions.gin_trgm_ops
  );

create index if not exists "OF Models_other_names_trgm_idx"
  on public."OF Models"
  using gin (lower(coalesce("Other Names", '')) extensions.gin_trgm_ops);

create index if not exists "Celebs_name_trgm_idx"
  on public."Celebs"
  using gin (
    lower(coalesce(nullif(btrim("Celebrity"), ''), "ID"::text))
    extensions.gin_trgm_ops
  );

create index if not exists "Celebs_other_names_trgm_idx"
  on public."Celebs"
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

revoke all on table public."Pornstars", public."OF Models", public."Celebs", public.performer_directory from anon, authenticated;
grant select on table public."Pornstars", public."OF Models", public."Celebs", public.performer_directory to authenticated;

revoke all on function public.search_performers(text) from public, anon;
grant execute on function public.search_performers(text) to authenticated;

-- RLS must be enabled for the policies below to take effect.
alter table public."Pornstars" enable row level security;
alter table public."OF Models" enable row level security;
alter table public."Celebs" enable row level security;

drop policy if exists "Authenticated users can read Pornstars"
  on public."Pornstars";
create policy "Authenticated users can read Pornstars"
  on public."Pornstars"
  for select
  to authenticated
  using (true);

drop policy if exists "Authenticated users can read OF Models"
  on public."OF Models";
create policy "Authenticated users can read OF Models"
  on public."OF Models"
  for select
  to authenticated
  using (true);

drop policy if exists "Authenticated users can read Celebs"
  on public."Celebs";
create policy "Authenticated users can read Celebs"
  on public."Celebs"
  for select
  to authenticated
  using (true);
