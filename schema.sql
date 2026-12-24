--
-- PostgreSQL database dump
--

\restrict Tg7kYE6a5TKduLgni1xPMSe3UHcTfsaEqGz64I11K2AVECV3Mp9IaBjcjiAQqIM

-- Dumped from database version 17.12
-- Dumped by pg_dump version 19.0

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA public;


--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON SCHEMA public IS 'standard public schema';


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: OF Models; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."OF Models" (
    "ID" bigint NOT NULL,
    "Model" text,
    "Profile Pic (180 x 240)" text,
    "Other Names" text,
    "Nationality" text,
    "Ethnicity" text,
    "Body Type" text,
    "Body Shape" text,
    "Breast Type" text,
    "Breast Implant Type" text,
    "Breast Size" text,
    "Breast Shape" text,
    "Booty Type" text,
    "Booty Size" text,
    "Booty Shape" text,
    "Age Group" text,
    "Last Seen?" text,
    "TeleSave?" text,
    "SimpCity(OF)" text,
    "SimpCity(Insta)" text,
    "Boobpedia" text,
    "TW Pornstars" text,
    "Image URL" text,
    "Reviewer Notes" text,
    "Leakshaven" text,
    "Bunkr" text,
    "Others" text
);


--
-- Name: Pornstars; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."Pornstars" (
    "ID" bigint NOT NULL,
    "Pornstar" text,
    "Other Names" text,
    "Nationality" text,
    "Ethnicity" text,
    "Body Type" text,
    "Body Shape" text,
    "Breast Type" text,
    "Breast Implant Type" text,
    "Breast Size" text,
    "Breast Shape" text,
    "Booty Type" text,
    "Booty Size" text,
    "Booty Shape" text,
    "Age Group" text,
    "Last Seen?" text,
    "TeleSave?" text,
    "SimpCity(XXX)" text,
    "SimpCity(OF)" text,
    "Boobpedia" text,
    "Porn Pics" text,
    "Picture Sets" text,
    "Image URL" text,
    "Reviewer Notes" text,
    "Leakshaven" text,
    "Bunkr" text,
    "Others" text,
    "FoxPrn" text,
    "HQporner" text,
    "TNAFlix" text,
    "WatchPorn" text,
    "Eporner" text,
    "PornTrex" text,
    "WhoresHub" text,
    "Perverzija" text
);

-- Celebs must be defined before the normalized view below references it.
CREATE TABLE public."Celebs" (
    "ID" bigint NOT NULL,
    "Celebrity" text,
    "Profile Pic (180 x 270)" text,
    "Other Names" text,
    "Nationality" text,
    "Ethnicity" text,
    "Body Type" text,
    "Body Shape" text,
    "Breast Type" text,
    "Breast Implant Type" text,
    "Breast Size" text,
    "Breast Shape" text,
    "Booty Type" text,
    "Booty Size" text,
    "Booty Shape" text,
    "Age Group" text,
    "Last Seen?" text,
    "TeleSave?" text,
    "SimpCity(Celeb)" text,
    "Boobpedia" text,
    "Image URL" text,
    "Reviewer Notes" text,
    "Others" text
);


--
-- Name: performer_directory; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.performer_directory WITH (security_invoker='true') AS
 SELECT (p."ID")::text AS id,
    'pornstars'::text AS category,
    COALESCE(NULLIF(btrim(p."Pornstar"), ''::text), (p."ID")::text) AS name,
    p."Other Names" AS other_names,
    p."Nationality" AS nationality,
    p."Ethnicity" AS ethnicity,
    p."Body Type" AS body_type,
    p."Age Group" AS age_group,
    p."Image URL" AS image_url,
    (to_jsonb(p.*) || jsonb_build_object('ID', (p."ID")::text)) AS fields,
    p."Body Shape" AS body_shape,
    p."Breast Type" AS breast_type,
    p."Breast Size" AS breast_size,
    p."Breast Shape" AS breast_shape,
    p."Booty Type" AS booty_type,
    p."Booty Size" AS booty_size,
    p."Booty Shape" AS booty_shape,
    p."Breast Implant Type" AS breast_implant_type,
        CASE upper(btrim(COALESCE(p."Age Group", ''::text)))
            WHEN 'TEEN (18-19)'::text THEN 18
            WHEN 'YOUNG_ADULT (20-25)'::text THEN 20
            WHEN 'ADULT (26-34)'::text THEN 26
            WHEN 'MILF (35+)'::text THEN 35
            ELSE 999
        END AS age_sort
   FROM public."Pornstars" p
  WHERE NULLIF(btrim(p."Pornstar"), ''::text) IS NOT NULL
UNION ALL
 SELECT (m."ID")::text AS id,
    'of-models'::text AS category,
    COALESCE(NULLIF(btrim(m."Model"), ''::text), (m."ID")::text) AS name,
    m."Other Names" AS other_names,
    m."Nationality" AS nationality,
    m."Ethnicity" AS ethnicity,
    m."Body Type" AS body_type,
    m."Age Group" AS age_group,
    COALESCE(NULLIF(m."Image URL", ''::text), m."Profile Pic (180 x 240)") AS image_url,
    (to_jsonb(m.*) || jsonb_build_object('ID', (m."ID")::text)) AS fields,
    m."Body Shape" AS body_shape,
    m."Breast Type" AS breast_type,
    m."Breast Size" AS breast_size,
    m."Breast Shape" AS breast_shape,
    m."Booty Type" AS booty_type,
    m."Booty Size" AS booty_size,
    m."Booty Shape" AS booty_shape,
    m."Breast Implant Type" AS breast_implant_type,
        CASE upper(btrim(COALESCE(m."Age Group", ''::text)))
            WHEN 'TEEN (18-19)'::text THEN 18
            WHEN 'YOUNG_ADULT (20-25)'::text THEN 20
            WHEN 'ADULT (26-34)'::text THEN 26
            WHEN 'MILF (35+)'::text THEN 35
            ELSE 999
        END AS age_sort
   FROM public."OF Models" m
  WHERE NULLIF(btrim(m."Model"), ''::text) IS NOT NULL
UNION ALL
 SELECT (c."ID")::text AS id,
    'celebrities'::text AS category,
    COALESCE(NULLIF(btrim(c."Celebrity"), ''::text), (c."ID")::text) AS name,
    c."Other Names" AS other_names,
    c."Nationality" AS nationality,
    c."Ethnicity" AS ethnicity,
    c."Body Type" AS body_type,
    c."Age Group" AS age_group,
    COALESCE(NULLIF(c."Image URL", ''::text), c."Profile Pic (180 x 270)") AS image_url,
    (to_jsonb(c.*) || jsonb_build_object('ID', (c."ID")::text)) AS fields,
    c."Body Shape" AS body_shape,
    c."Breast Type" AS breast_type,
    c."Breast Size" AS breast_size,
    c."Breast Shape" AS breast_shape,
    c."Booty Type" AS booty_type,
    c."Booty Size" AS booty_size,
    c."Booty Shape" AS booty_shape,
    c."Breast Implant Type" AS breast_implant_type,
        CASE upper(btrim(COALESCE(c."Age Group", ''::text)))
            WHEN 'TEEN (18-19)'::text THEN 18
            WHEN 'YOUNG_ADULT (20-25)'::text THEN 20
            WHEN 'ADULT (26-34)'::text THEN 26
            WHEN 'MILF (35+)'::text THEN 35
            ELSE 999
        END AS age_sort
   FROM public."Celebs" c
  WHERE NULLIF(btrim(c."Celebrity"), ''::text) IS NOT NULL;


--
-- Name: search_performers(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.search_performers(search_term text) RETURNS SETOF public.performer_directory
    LANGUAGE sql STABLE
    SET search_path TO ''
    AS $$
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
$$;


--
-- Name: upsert_performers(jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.upsert_performers(records jsonb) RETURNS void
    LANGUAGE sql
    SET search_path TO ''
    AS $$
  insert into public.performers (
    category,
    performer_key,
    performer_id,
    performer_name,
    source_profile,
    classified_fields,
    profile_url,
    image_url,
    image_urls,
    review_status,
    review_reasons,
    updated_at
  )
  select
    incoming.category,
    incoming.performer_key,
    incoming.performer_id,
    incoming.performer_name,
    incoming.source_profile,
    coalesce(incoming.classified_fields, '{}'::jsonb),
    incoming.profile_url,
    incoming.image_url,
    coalesce(incoming.image_urls, '[]'::jsonb),
    incoming.review_status,
    coalesce(incoming.review_reasons, '[]'::jsonb),
    coalesce(incoming.updated_at, now())
  from pg_catalog.jsonb_to_recordset(records) as incoming(
    category text,
    performer_key text,
    performer_id text,
    performer_name text,
    source_profile jsonb,
    classified_fields jsonb,
    profile_url text,
    image_url text,
    image_urls jsonb,
    review_status text,
    review_reasons jsonb,
    updated_at timestamptz
  )
  on conflict (category, performer_key) do update set
    performer_id = excluded.performer_id,
    performer_name = excluded.performer_name,
    source_profile = coalesce(excluded.source_profile, public.performers.source_profile),
    classified_fields = coalesce(excluded.classified_fields, public.performers.classified_fields),
    profile_url = case
      when excluded.source_profile is null then public.performers.profile_url
      else excluded.profile_url
    end,
    image_url = case
      when excluded.source_profile is null then public.performers.image_url
      else excluded.image_url
    end,
    image_urls = case
      when excluded.source_profile is null then public.performers.image_urls
      else excluded.image_urls
    end,
    review_status = excluded.review_status,
    review_reasons = excluded.review_reasons,
    updated_at = excluded.updated_at;
$$;


--
-- Name: Celebs Celebs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Celebs"
    ADD CONSTRAINT "Celebs_pkey" PRIMARY KEY ("ID");


--
-- Name: OF Models OF Models_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."OF Models"
    ADD CONSTRAINT "OF Models_pkey" PRIMARY KEY ("ID");


--
-- Name: Pornstars Pornstars_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Pornstars"
    ADD CONSTRAINT "Pornstars_pkey" PRIMARY KEY ("ID");


--
-- Name: OF Models_name_trgm_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "OF Models_name_trgm_idx" ON public."OF Models" USING gin (lower(COALESCE(NULLIF(btrim("Model"), ''::text), ("ID")::text)) extensions.gin_trgm_ops);


--
-- Name: OF Models_other_names_trgm_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "OF Models_other_names_trgm_idx" ON public."OF Models" USING gin (lower(COALESCE("Other Names", ''::text)) extensions.gin_trgm_ops);


--
-- Name: Celebs_name_trgm_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Celebs_name_trgm_idx" ON public."Celebs" USING gin (lower(COALESCE(NULLIF(btrim("Celebrity"), ''::text), ("ID")::text)) extensions.gin_trgm_ops);


--
-- Name: Celebs_other_names_trgm_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Celebs_other_names_trgm_idx" ON public."Celebs" USING gin (lower(COALESCE("Other Names", ''::text)) extensions.gin_trgm_ops);


--
-- Name: Pornstars_name_trgm_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Pornstars_name_trgm_idx" ON public."Pornstars" USING gin (lower(COALESCE(NULLIF(btrim("Pornstar"), ''::text), ("ID")::text)) extensions.gin_trgm_ops);


--
-- Name: Pornstars_other_names_trgm_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "Pornstars_other_names_trgm_idx" ON public."Pornstars" USING gin (lower(COALESCE("Other Names", ''::text)) extensions.gin_trgm_ops);


--
-- Name: OF Models Authenticated users can read OF Models; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Authenticated users can read OF Models" ON public."OF Models" FOR SELECT TO authenticated USING (true);


--
-- Name: Celebs Authenticated users can read Celebs; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Authenticated users can read Celebs" ON public."Celebs" FOR SELECT TO authenticated USING (true);


--
-- Name: Pornstars Authenticated users can read Pornstars; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Authenticated users can read Pornstars" ON public."Pornstars" FOR SELECT TO authenticated USING (true);


--
-- Name: Celebs; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public."Celebs" ENABLE ROW LEVEL SECURITY;

--
-- Name: OF Models; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public."OF Models" ENABLE ROW LEVEL SECURITY;

--
-- Name: Pornstars; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public."Pornstars" ENABLE ROW LEVEL SECURITY;

--
-- PostgreSQL database dump complete
--

\unrestrict Tg7kYE6a5TKduLgni1xPMSe3UHcTfsaEqGz64I11K2AVECV3Mp9IaBjcjiAQqIM

