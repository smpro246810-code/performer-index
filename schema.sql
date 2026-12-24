--
-- PostgreSQL database dump
--

\restrict 2w6HZodsV15d6P4xC8QsfGM2uiBk6kOH2cddacuWVyMpkKz6WWN7K8DxnUlOskO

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


SET default_tablespace = '';

SET default_table_access_method = heap;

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


--
-- Name: Pornstars Pornstars_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."Pornstars"
    ADD CONSTRAINT "Pornstars_pkey" PRIMARY KEY ("ID");


--
-- Name: Pornstars; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public."Pornstars" ENABLE ROW LEVEL SECURITY;

--
-- PostgreSQL database dump complete
--

\unrestrict 2w6HZodsV15d6P4xC8QsfGM2uiBk6kOH2cddacuWVyMpkKz6WWN7K8DxnUlOskO

