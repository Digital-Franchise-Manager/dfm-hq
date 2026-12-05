-- Used only in the disposable PostgreSQL CI service, not a Supabase migration.
GRANT USAGE ON SCHEMA auth TO authenticated, anon;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
  SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
-- Existing migration relocates the Supabase-provided function. The fixture
-- supplies that dependency without pretending to verify the hosted event trigger.
CREATE FUNCTION public.rls_auto_enable() RETURNS event_trigger LANGUAGE plpgsql AS $$ BEGIN END; $$;
