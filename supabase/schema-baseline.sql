-- Schema-only reference captured from the linked Supabase database on 2026-11-29.
-- Not a pending migration: do not apply this file to the existing database.
-- Includes public schema and its application triggers; requires Supabase's
-- managed auth schema, roles and PostgreSQL 17. No table data is included.
--
-- PostgreSQL database dump
--

\restrict X822Am7B4aLiv7A8svujqIRYnwKqHm8na1YCo9jqcoeB28Pk2CK4N9DuxePWapo

-- Dumped from database version 17.12
-- Dumped by pg_dump version 17.12 (Homebrew)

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
-- Name: public; Type: SCHEMA; Schema: -; Owner: pg_database_owner
--

CREATE SCHEMA "public";


ALTER SCHEMA "public" OWNER TO "pg_database_owner";

--
-- Name: SCHEMA "public"; Type: COMMENT; Schema: -; Owner: pg_database_owner
--

COMMENT ON SCHEMA "public" IS 'standard public schema';


--
-- Name: app_role; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE "public"."app_role" AS ENUM (
    'admin'
);


ALTER TYPE "public"."app_role" OWNER TO "postgres";

--
-- Name: handle_quickscan_admin(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION "public"."handle_quickscan_admin"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
BEGIN
  IF NEW.email_confirmed_at IS NOT NULL AND public.quickscan_admin_allowed(NEW.email) THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin') ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."handle_quickscan_admin"() OWNER TO "postgres";

--
-- Name: has_role("uuid", "public"."app_role"); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION "public"."has_role"("_user_id" "uuid", "_role" "public"."app_role") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  SELECT _user_id IS NOT NULL
    AND _user_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;


ALTER FUNCTION "public"."has_role"("_user_id" "uuid", "_role" "public"."app_role") OWNER TO "postgres";

--
-- Name: quickscan_admin_allowed("text"); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION "public"."quickscan_admin_allowed"("_email" "text") RETURNS boolean
    LANGUAGE "sql" IMMUTABLE
    SET "search_path" TO 'public'
    AS $$
  SELECT lower(coalesce(_email, '')) = ANY (ARRAY['info@sky-lens.be'])
$$;


ALTER FUNCTION "public"."quickscan_admin_allowed"("_email" "text") OWNER TO "postgres";

--
-- Name: quickscan_register("text", "jsonb", "jsonb", "jsonb", "jsonb"); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION "public"."quickscan_register"("p_report_number" "text", "p_lead" "jsonb", "p_responses" "jsonb", "p_report" "jsonb", "p_events" "jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql"
    SET "search_path" TO 'public'
    AS $$
DECLARE
  v_existing jsonb;
  v_lead_id uuid;
BEGIN
  -- Serialiseer gelijktijdige indieningen met hetzelfde rapportnummer binnen deze transactie.
  PERFORM pg_advisory_xact_lock(hashtextextended('quickscan:' || p_report_number, 0));

  SELECT report_snapshot INTO v_existing FROM public.quickscan_reports WHERE report_number = p_report_number;
  IF v_existing IS NOT NULL THEN
    RETURN jsonb_build_object('duplicate', true, 'snapshot', v_existing);
  END IF;

  BEGIN
    INSERT INTO public.quickscan_leads (first_name, last_name, email, phone, municipality, postal_code, situation, property_type,
      construction_period, decision_timing, marketing_consent, consent_version, consent_timestamp)
    SELECT r.first_name, r.last_name, r.email, r.phone, r.municipality, r.postal_code, r.situation, r.property_type,
      r.construction_period, r.decision_timing, coalesce(r.marketing_consent, false), r.consent_version, r.consent_timestamp
    FROM jsonb_populate_record(NULL::public.quickscan_leads, p_lead) r
    RETURNING id INTO v_lead_id;

    INSERT INTO public.quickscan_responses (lead_id, question_id, answer_value, question_version)
    SELECT v_lead_id, x->>'question_id', x->'answer_value', x->>'question_version'
    FROM jsonb_array_elements(coalesce(p_responses, '[]'::jsonb)) x;

    INSERT INTO public.quickscan_reports (lead_id, report_number, rule_version, report_version, barometer_score_internal,
      barometer_category, information_coverage, domain_scores, safety_flags, attention_points, unknown_information,
      combination_advice, recommended_package, drone_recommendation, report_snapshot, delivery_status)
    SELECT v_lead_id, p_report_number, r.rule_version, r.report_version, r.barometer_score_internal,
      r.barometer_category, r.information_coverage, r.domain_scores, r.safety_flags, r.attention_points, r.unknown_information,
      r.combination_advice, r.recommended_package, coalesce(r.drone_recommendation, false), r.report_snapshot, coalesce(r.delivery_status, 'aangemaakt')
    FROM jsonb_populate_record(NULL::public.quickscan_reports, p_report) r;

    INSERT INTO public.quickscan_events (lead_id, event_type, detail)
    SELECT v_lead_id, x->>'event_type', x->>'detail'
    FROM jsonb_array_elements(coalesce(p_events, '[]'::jsonb)) x;
  EXCEPTION WHEN unique_violation THEN
    -- Alle inserts van deze poging zijn teruggedraaid; geef het reeds bestaande rapport terug indien aanwezig.
    SELECT report_snapshot INTO v_existing FROM public.quickscan_reports WHERE report_number = p_report_number;
    IF v_existing IS NOT NULL THEN
      RETURN jsonb_build_object('duplicate', true, 'snapshot', v_existing);
    END IF;
    RAISE;
  END;

  RETURN jsonb_build_object('duplicate', false, 'snapshot', p_report->'report_snapshot');
END;
$$;


ALTER FUNCTION "public"."quickscan_register"("p_report_number" "text", "p_lead" "jsonb", "p_responses" "jsonb", "p_report" "jsonb", "p_events" "jsonb") OWNER TO "postgres";

--
-- Name: rls_auto_enable(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION "public"."rls_auto_enable"() RETURNS "event_trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'pg_catalog'
    AS $$
DECLARE
  cmd record;
  tbl name;
BEGIN
  FOR cmd IN
    SELECT *
    FROM pg_event_trigger_ddl_commands()
    WHERE command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      AND object_type IN ('table','partitioned table')
  LOOP
     IF cmd.schema_name IS NOT NULL AND cmd.schema_name IN ('public') AND cmd.schema_name NOT IN ('pg_catalog','information_schema') AND cmd.schema_name NOT LIKE 'pg_toast%' AND cmd.schema_name NOT LIKE 'pg_temp%' THEN
      BEGIN
        SELECT c.relname INTO tbl FROM pg_catalog.pg_class c WHERE c.oid = cmd.objid;
        EXECUTE format('alter table if exists %I.%I enable row level security', cmd.schema_name, tbl);
        RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
      EXCEPTION
        WHEN OTHERS THEN
          RAISE LOG 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
      END;
     ELSE
        RAISE LOG 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)', cmd.object_identity, cmd.schema_name;
     END IF;
  END LOOP;
END;
$$;


ALTER FUNCTION "public"."rls_auto_enable"() OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";

--
-- Name: contact_submissions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE "public"."contact_submissions" (
    "id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "form_type" "text" NOT NULL,
    "name" "text" NOT NULL,
    "email" "text" NOT NULL,
    "payload" "jsonb" NOT NULL,
    "owner_status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "confirmation_status" "text" DEFAULT 'pending'::"text" NOT NULL,
    CONSTRAINT "contact_submissions_form_type_check" CHECK (("form_type" = ANY (ARRAY['contact'::"text", 'renovation'::"text", 'woningscan'::"text"])))
);


ALTER TABLE "public"."contact_submissions" OWNER TO "postgres";

--
-- Name: quickscan_events; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE "public"."quickscan_events" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "lead_id" "uuid",
    "event_type" "text" NOT NULL,
    "detail" "text"
);


ALTER TABLE "public"."quickscan_events" OWNER TO "postgres";

--
-- Name: quickscan_leads; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE "public"."quickscan_leads" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "first_name" "text" NOT NULL,
    "last_name" "text" NOT NULL,
    "email" "text" NOT NULL,
    "phone" "text",
    "municipality" "text" NOT NULL,
    "postal_code" "text",
    "situation" "text",
    "property_type" "text",
    "construction_period" "text",
    "decision_timing" "text",
    "status" "text" DEFAULT 'nieuw'::"text" NOT NULL,
    "marketing_consent" boolean DEFAULT false NOT NULL,
    "consent_version" "text",
    "consent_timestamp" timestamp with time zone,
    "notes" "text"
);


ALTER TABLE "public"."quickscan_leads" OWNER TO "postgres";

--
-- Name: quickscan_rate_limits; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE "public"."quickscan_rate_limits" (
    "ip_hash" "text" NOT NULL,
    "window_start" timestamp with time zone NOT NULL,
    "count" integer DEFAULT 0 NOT NULL
);


ALTER TABLE "public"."quickscan_rate_limits" OWNER TO "postgres";

--
-- Name: quickscan_reports; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE "public"."quickscan_reports" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "lead_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "report_number" "text" NOT NULL,
    "rule_version" "text" NOT NULL,
    "barometer_score_internal" numeric,
    "barometer_category" "text" NOT NULL,
    "information_coverage" "text" NOT NULL,
    "domain_scores" "jsonb" NOT NULL,
    "safety_flags" "jsonb" NOT NULL,
    "attention_points" "jsonb" NOT NULL,
    "unknown_information" "jsonb" NOT NULL,
    "combination_advice" "jsonb" NOT NULL,
    "recommended_package" "text",
    "drone_recommendation" boolean DEFAULT false NOT NULL,
    "report_snapshot" "jsonb" NOT NULL,
    "report_version" "text" NOT NULL,
    "delivery_status" "text" DEFAULT 'aangemaakt'::"text" NOT NULL
);


ALTER TABLE "public"."quickscan_reports" OWNER TO "postgres";

--
-- Name: quickscan_responses; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE "public"."quickscan_responses" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "lead_id" "uuid" NOT NULL,
    "question_id" "text" NOT NULL,
    "answer_value" "jsonb" NOT NULL,
    "question_version" "text" NOT NULL
);


ALTER TABLE "public"."quickscan_responses" OWNER TO "postgres";

--
-- Name: user_roles; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE "public"."user_roles" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "role" "public"."app_role" NOT NULL
);


ALTER TABLE "public"."user_roles" OWNER TO "postgres";

--
-- Name: contact_submissions contact_submissions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."contact_submissions"
    ADD CONSTRAINT "contact_submissions_pkey" PRIMARY KEY ("id");


--
-- Name: quickscan_events quickscan_events_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."quickscan_events"
    ADD CONSTRAINT "quickscan_events_pkey" PRIMARY KEY ("id");


--
-- Name: quickscan_leads quickscan_leads_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."quickscan_leads"
    ADD CONSTRAINT "quickscan_leads_pkey" PRIMARY KEY ("id");


--
-- Name: quickscan_rate_limits quickscan_rate_limits_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."quickscan_rate_limits"
    ADD CONSTRAINT "quickscan_rate_limits_pkey" PRIMARY KEY ("ip_hash", "window_start");


--
-- Name: quickscan_reports quickscan_reports_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."quickscan_reports"
    ADD CONSTRAINT "quickscan_reports_pkey" PRIMARY KEY ("id");


--
-- Name: quickscan_reports quickscan_reports_report_number_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."quickscan_reports"
    ADD CONSTRAINT "quickscan_reports_report_number_key" UNIQUE ("report_number");


--
-- Name: quickscan_responses quickscan_responses_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."quickscan_responses"
    ADD CONSTRAINT "quickscan_responses_pkey" PRIMARY KEY ("id");


--
-- Name: user_roles user_roles_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."user_roles"
    ADD CONSTRAINT "user_roles_pkey" PRIMARY KEY ("id");


--
-- Name: user_roles user_roles_user_id_role_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."user_roles"
    ADD CONSTRAINT "user_roles_user_id_role_key" UNIQUE ("user_id", "role");


--
-- Name: contact_submissions_created_at_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX "contact_submissions_created_at_idx" ON "public"."contact_submissions" USING "btree" ("created_at" DESC);


--
-- Name: quickscan_events quickscan_events_lead_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."quickscan_events"
    ADD CONSTRAINT "quickscan_events_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "public"."quickscan_leads"("id") ON DELETE CASCADE;


--
-- Name: quickscan_reports quickscan_reports_lead_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."quickscan_reports"
    ADD CONSTRAINT "quickscan_reports_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "public"."quickscan_leads"("id") ON DELETE CASCADE;


--
-- Name: quickscan_responses quickscan_responses_lead_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."quickscan_responses"
    ADD CONSTRAINT "quickscan_responses_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "public"."quickscan_leads"("id") ON DELETE CASCADE;


--
-- Name: user_roles user_roles_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY "public"."user_roles"
    ADD CONSTRAINT "user_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;


--
-- Name: quickscan_events Admins add events; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Admins add events" ON "public"."quickscan_events" FOR INSERT TO "authenticated" WITH CHECK ("public"."has_role"("auth"."uid"(), 'admin'::"public"."app_role"));


--
-- Name: quickscan_leads Admins delete leads; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Admins delete leads" ON "public"."quickscan_leads" FOR DELETE TO "authenticated" USING ("public"."has_role"("auth"."uid"(), 'admin'::"public"."app_role"));


--
-- Name: contact_submissions Admins read contact submissions; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Admins read contact submissions" ON "public"."contact_submissions" FOR SELECT TO "authenticated" USING ("public"."has_role"("auth"."uid"(), 'admin'::"public"."app_role"));


--
-- Name: quickscan_events Admins read events; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Admins read events" ON "public"."quickscan_events" FOR SELECT TO "authenticated" USING ("public"."has_role"("auth"."uid"(), 'admin'::"public"."app_role"));


--
-- Name: quickscan_leads Admins read leads; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Admins read leads" ON "public"."quickscan_leads" FOR SELECT TO "authenticated" USING ("public"."has_role"("auth"."uid"(), 'admin'::"public"."app_role"));


--
-- Name: quickscan_reports Admins read reports; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Admins read reports" ON "public"."quickscan_reports" FOR SELECT TO "authenticated" USING ("public"."has_role"("auth"."uid"(), 'admin'::"public"."app_role"));


--
-- Name: quickscan_responses Admins read responses; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Admins read responses" ON "public"."quickscan_responses" FOR SELECT TO "authenticated" USING ("public"."has_role"("auth"."uid"(), 'admin'::"public"."app_role"));


--
-- Name: quickscan_leads Admins update leads; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Admins update leads" ON "public"."quickscan_leads" FOR UPDATE TO "authenticated" USING ("public"."has_role"("auth"."uid"(), 'admin'::"public"."app_role")) WITH CHECK ("public"."has_role"("auth"."uid"(), 'admin'::"public"."app_role"));


--
-- Name: user_roles Users read own roles; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Users read own roles" ON "public"."user_roles" FOR SELECT TO "authenticated" USING (("user_id" = "auth"."uid"()));


--
-- Name: contact_submissions; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE "public"."contact_submissions" ENABLE ROW LEVEL SECURITY;

--
-- Name: quickscan_events; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE "public"."quickscan_events" ENABLE ROW LEVEL SECURITY;

--
-- Name: quickscan_leads; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE "public"."quickscan_leads" ENABLE ROW LEVEL SECURITY;

--
-- Name: quickscan_rate_limits; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE "public"."quickscan_rate_limits" ENABLE ROW LEVEL SECURITY;

--
-- Name: quickscan_reports; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE "public"."quickscan_reports" ENABLE ROW LEVEL SECURITY;

--
-- Name: quickscan_responses; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE "public"."quickscan_responses" ENABLE ROW LEVEL SECURITY;

--
-- Name: user_roles; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE "public"."user_roles" ENABLE ROW LEVEL SECURITY;

--
-- Name: SCHEMA "public"; Type: ACL; Schema: -; Owner: pg_database_owner
--

GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";


--
-- Name: FUNCTION "handle_quickscan_admin"(); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION "public"."handle_quickscan_admin"() TO "anon";
GRANT ALL ON FUNCTION "public"."handle_quickscan_admin"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."handle_quickscan_admin"() TO "service_role";


--
-- Name: FUNCTION "has_role"("_user_id" "uuid", "_role" "public"."app_role"); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION "public"."has_role"("_user_id" "uuid", "_role" "public"."app_role") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."has_role"("_user_id" "uuid", "_role" "public"."app_role") TO "authenticated";
GRANT ALL ON FUNCTION "public"."has_role"("_user_id" "uuid", "_role" "public"."app_role") TO "service_role";


--
-- Name: FUNCTION "quickscan_admin_allowed"("_email" "text"); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION "public"."quickscan_admin_allowed"("_email" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."quickscan_admin_allowed"("_email" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."quickscan_admin_allowed"("_email" "text") TO "service_role";


--
-- Name: FUNCTION "quickscan_register"("p_report_number" "text", "p_lead" "jsonb", "p_responses" "jsonb", "p_report" "jsonb", "p_events" "jsonb"); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION "public"."quickscan_register"("p_report_number" "text", "p_lead" "jsonb", "p_responses" "jsonb", "p_report" "jsonb", "p_events" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."quickscan_register"("p_report_number" "text", "p_lead" "jsonb", "p_responses" "jsonb", "p_report" "jsonb", "p_events" "jsonb") TO "service_role";


--
-- Name: FUNCTION "rls_auto_enable"(); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION "public"."rls_auto_enable"() TO "anon";
GRANT ALL ON FUNCTION "public"."rls_auto_enable"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."rls_auto_enable"() TO "service_role";


--
-- Name: TABLE "contact_submissions"; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE "public"."contact_submissions" TO "anon";
GRANT ALL ON TABLE "public"."contact_submissions" TO "authenticated";
GRANT ALL ON TABLE "public"."contact_submissions" TO "service_role";


--
-- Name: TABLE "quickscan_events"; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE "public"."quickscan_events" TO "anon";
GRANT ALL ON TABLE "public"."quickscan_events" TO "authenticated";
GRANT ALL ON TABLE "public"."quickscan_events" TO "service_role";


--
-- Name: TABLE "quickscan_leads"; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE "public"."quickscan_leads" TO "anon";
GRANT ALL ON TABLE "public"."quickscan_leads" TO "authenticated";
GRANT ALL ON TABLE "public"."quickscan_leads" TO "service_role";


--
-- Name: TABLE "quickscan_rate_limits"; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE "public"."quickscan_rate_limits" TO "anon";
GRANT ALL ON TABLE "public"."quickscan_rate_limits" TO "authenticated";
GRANT ALL ON TABLE "public"."quickscan_rate_limits" TO "service_role";


--
-- Name: TABLE "quickscan_reports"; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE "public"."quickscan_reports" TO "anon";
GRANT ALL ON TABLE "public"."quickscan_reports" TO "authenticated";
GRANT ALL ON TABLE "public"."quickscan_reports" TO "service_role";


--
-- Name: TABLE "quickscan_responses"; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE "public"."quickscan_responses" TO "anon";
GRANT ALL ON TABLE "public"."quickscan_responses" TO "authenticated";
GRANT ALL ON TABLE "public"."quickscan_responses" TO "service_role";


--
-- Name: TABLE "user_roles"; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE "public"."user_roles" TO "anon";
GRANT ALL ON TABLE "public"."user_roles" TO "authenticated";
GRANT ALL ON TABLE "public"."user_roles" TO "service_role";


--
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: public; Owner: postgres
--

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "service_role";


--
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: public; Owner: supabase_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE "supabase_admin" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "supabase_admin" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "supabase_admin" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "supabase_admin" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "service_role";


--
-- Name: DEFAULT PRIVILEGES FOR FUNCTIONS; Type: DEFAULT ACL; Schema: public; Owner: postgres
--

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "service_role";


--
-- Name: DEFAULT PRIVILEGES FOR FUNCTIONS; Type: DEFAULT ACL; Schema: public; Owner: supabase_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE "supabase_admin" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "supabase_admin" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "supabase_admin" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "supabase_admin" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "service_role";


--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: public; Owner: postgres
--

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "service_role";


--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: public; Owner: supabase_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE "supabase_admin" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "supabase_admin" IN SCHEMA "public" GRANT ALL ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "supabase_admin" IN SCHEMA "public" GRANT ALL ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "supabase_admin" IN SCHEMA "public" GRANT ALL ON TABLES TO "service_role";


--
-- PostgreSQL database dump complete
--

-- Application triggers outside the public-schema pg_dump selection.
CREATE TRIGGER on_auth_user_quickscan_admin
AFTER INSERT OR UPDATE OF email_confirmed_at ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_quickscan_admin();

CREATE EVENT TRIGGER ensure_rls ON ddl_command_end
WHEN TAG IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
EXECUTE FUNCTION public.rls_auto_enable();

\unrestrict X822Am7B4aLiv7A8svujqIRYnwKqHm8na1YCo9jqcoeB28Pk2CK4N9DuxePWapo

