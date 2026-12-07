-- PROPOSAL ONLY. Not a registered migration; no hosted execution authorised.
-- Atomic A package: protect franchise fields and contain existing photo RPC.
-- Does not install the player-profile RPC or modify any application rows.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';
-- Require expected baseline. The separate ledger preflight is also mandatory
-- before any future approved hosted release.
DO $$
BEGIN
  IF NOT has_column_privilege('authenticated','public.franchises','regeneration_count','UPDATE')
    OR has_schema_privilege('service_role','dfm_private','USAGE')
    OR to_regprocedure('public.drl_nrl_player_profiles_read(smallint)') IS NOT NULL
    OR NOT has_function_privilege('service_role','public.drl_register_player_photo_asset(jsonb)','EXECUTE')
    OR EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
       WHERE n.nspname IN ('public','dfm_private','drl_archive') AND c.relkind='r' AND NOT c.relrowsecurity)
  THEN RAISE EXCEPTION 'DFM-001F unexpected baseline; stop and review'; END IF;
END $$;
REVOKE ALL PRIVILEGES ON TABLE public.franchises FROM PUBLIC, anon, authenticated;
REVOKE ALL PRIVILEGES (id,user_id,primary_name,secondary_name,abbreviated_name,
  primary_colour,secondary_colour,tertiary_colour,accent_colour,wizard_config,
  primary_logo_url,wordmark_logo_url,simplified_logo_url,regeneration_count,is_locked,created_at)
  ON TABLE public.franchises FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.franchises TO authenticated;
GRANT INSERT (user_id,primary_name,secondary_name,abbreviated_name,
  primary_colour,secondary_colour,tertiary_colour,accent_colour,wizard_config,
  primary_logo_url,wordmark_logo_url,simplified_logo_url)
  ON TABLE public.franchises TO authenticated;
GRANT UPDATE (primary_name,secondary_name,abbreviated_name,
  primary_colour,secondary_colour,tertiary_colour,accent_colour,wizard_config,
  primary_logo_url,wordmark_logo_url,simplified_logo_url)
  ON TABLE public.franchises TO authenticated;
REVOKE ALL ON FUNCTION public.drl_register_player_photo_asset(jsonb)
  FROM PUBLIC,anon,authenticated,service_role;
DO $$
BEGIN
  IF has_column_privilege('authenticated','public.franchises','regeneration_count','UPDATE')
     OR has_column_privilege('authenticated','public.franchises','is_locked','UPDATE')
     OR has_table_privilege('authenticated','public.franchises','DELETE')
     OR has_function_privilege('service_role','public.drl_register_player_photo_asset(jsonb)','EXECUTE')
     OR has_schema_privilege('service_role','dfm_private','USAGE')
     OR NOT has_column_privilege('authenticated','public.franchises','primary_name','UPDATE')
  THEN RAISE EXCEPTION 'DFM-001F postcondition failed'; END IF;
END $$;
COMMIT;
