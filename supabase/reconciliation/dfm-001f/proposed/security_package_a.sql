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
-- Reject unexpected ACL, ownership policy or function configuration drift.
DO $$
DECLARE c text;
BEGIN
  IF (SELECT count(*) FROM pg_attribute WHERE attrelid='public.franchises'::regclass AND attnum>0 AND NOT attisdropped) <> 16
     OR (SELECT count(*) FROM pg_policies WHERE schemaname='public' AND tablename='franchises') <> 1
     OR NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='franchises'
       AND policyname='Owners have full control over their franchise data'
       AND roles=ARRAY['authenticated'::name] AND cmd='ALL'
       AND qual='(( SELECT auth.uid() AS uid) = user_id)' AND with_check='(( SELECT auth.uid() AS uid) = user_id)')
     OR (SELECT pg_get_userbyid(relowner) FROM pg_class WHERE oid='public.franchises'::regclass) <> 'postgres'
     OR (SELECT pg_get_userbyid(proowner) FROM pg_proc WHERE oid='public.drl_register_player_photo_asset(jsonb)'::regprocedure) <> 'postgres'
     OR EXISTS (SELECT 1 FROM pg_proc WHERE oid='public.drl_register_player_photo_asset(jsonb)'::regprocedure
                AND (prosecdef OR proconfig IS DISTINCT FROM ARRAY['search_path=""']::text[]))
     OR has_function_privilege('anon','public.drl_register_player_photo_asset(jsonb)','EXECUTE')
     OR has_function_privilege('authenticated','public.drl_register_player_photo_asset(jsonb)','EXECUTE')
  THEN RAISE EXCEPTION 'DFM-001G baseline ACL or policy drift'; END IF;
  FOREACH c IN ARRAY ARRAY['id','user_id','primary_name','secondary_name','abbreviated_name',
     'primary_colour','secondary_colour','tertiary_colour','accent_colour','wizard_config',
     'primary_logo_url','wordmark_logo_url','simplified_logo_url','regeneration_count','is_locked','created_at']
  LOOP
    IF NOT has_column_privilege('authenticated','public.franchises',c,'INSERT')
       OR NOT has_column_privilege('authenticated','public.franchises',c,'UPDATE')
       OR has_column_privilege('anon','public.franchises',c,'SELECT')
       OR has_column_privilege('anon','public.franchises',c,'INSERT')
       OR has_column_privilege('anon','public.franchises',c,'UPDATE')
    THEN RAISE EXCEPTION 'DFM-001G baseline column privilege drift: %',c; END IF;
  END LOOP;
  IF NOT has_table_privilege('authenticated','public.franchises','DELETE')
     OR has_table_privilege('anon','public.franchises','DELETE')
     OR has_table_privilege('authenticated','public.franchises','TRUNCATE')
     OR EXISTS (SELECT 1 FROM pg_attribute WHERE attrelid='public.franchises'::regclass AND attnum>0 AND NOT attisdropped AND attacl IS NOT NULL)
  THEN RAISE EXCEPTION 'DFM-001G baseline table privilege drift'; END IF;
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
-- Verify the complete column allowlist and RPC restrictions before commit.
DO $$
DECLARE c text;
  writable text[] := ARRAY['primary_name','secondary_name','abbreviated_name',
   'primary_colour','secondary_colour','tertiary_colour','accent_colour','wizard_config',
   'primary_logo_url','wordmark_logo_url','simplified_logo_url'];
BEGIN
  FOREACH c IN ARRAY ARRAY['id','user_id','primary_name','secondary_name','abbreviated_name',
    'primary_colour','secondary_colour','tertiary_colour','accent_colour','wizard_config',
    'primary_logo_url','wordmark_logo_url','simplified_logo_url','regeneration_count','is_locked','created_at']
  LOOP
    IF has_column_privilege('authenticated','public.franchises',c,'UPDATE') IS DISTINCT FROM (c=ANY(writable))
       OR has_column_privilege('authenticated','public.franchises',c,'INSERT') IS DISTINCT FROM (c=ANY(writable) OR c='user_id')
       OR NOT has_column_privilege('authenticated','public.franchises',c,'SELECT')
       OR has_column_privilege('anon','public.franchises',c,'SELECT')
       OR has_column_privilege('anon','public.franchises',c,'INSERT')
       OR has_column_privilege('anon','public.franchises',c,'UPDATE')
    THEN RAISE EXCEPTION 'DFM-001G unexpected effective permission: %',c; END IF;
  END LOOP;
  IF has_table_privilege('authenticated','public.franchises','DELETE,TRUNCATE,REFERENCES,TRIGGER')
     OR has_table_privilege('anon','public.franchises','DELETE,TRUNCATE,REFERENCES,TRIGGER')
     OR has_function_privilege('anon','public.drl_register_player_photo_asset(jsonb)','EXECUTE')
     OR has_function_privilege('authenticated','public.drl_register_player_photo_asset(jsonb)','EXECUTE')
     OR has_function_privilege('service_role','public.drl_register_player_photo_asset(jsonb)','EXECUTE')
     OR NOT has_table_privilege('authenticated','public.franchise_public_profiles','SELECT')
     OR has_table_privilege('authenticated','public.franchise_public_profiles','INSERT,UPDATE,DELETE')
  THEN RAISE EXCEPTION 'DFM-001G postcondition failed'; END IF;
END $$;
COMMIT;
