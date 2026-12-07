-- Disposable fixture tests only. No production data or accounts.
BEGIN;
DO $$
DECLARE col text;
BEGIN
  FOREACH col IN ARRAY ARRAY['id','regeneration_count','is_locked','created_at'] LOOP
    IF has_column_privilege('authenticated','public.franchises',col,'INSERT')
      OR has_column_privilege('authenticated','public.franchises',col,'UPDATE') THEN
      RAISE EXCEPTION 'protected column writable: %',col;
    END IF;
  END LOOP;
  IF has_column_privilege('authenticated','public.franchises','user_id','UPDATE')
    OR has_table_privilege('authenticated','public.franchises','DELETE')
    OR has_table_privilege('anon','public.franchises','SELECT') THEN
    RAISE EXCEPTION 'unexpected franchise privilege';
  END IF;
  IF has_schema_privilege('service_role','dfm_private','USAGE')
    OR has_function_privilege('authenticated','public.drl_nrl_player_profiles_read(smallint)','EXECUTE')
    OR has_function_privilege('anon','public.drl_nrl_player_profiles_read(smallint)','EXECUTE')
    OR NOT has_function_privilege('service_role','public.drl_nrl_player_profiles_read(smallint)','EXECUTE')
    OR has_function_privilege('service_role','public.drl_register_player_photo_asset(jsonb)','EXECUTE') THEN
    RAISE EXCEPTION 'unexpected player RPC privilege';
  END IF;
END $$;
INSERT INTO auth.users VALUES ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
INSERT INTO public.franchises(user_id,primary_name,secondary_name,abbreviated_name,primary_colour,secondary_colour,wizard_config,primary_logo_url,wordmark_logo_url,simplified_logo_url)
VALUES ('00000000-0000-4000-8000-000000000001','Test','Franchise','TEST','#112233','#445566','{}','a','b','c');
UPDATE public.franchises SET primary_name='Updated';
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.franchises WHERE primary_name='Updated' AND is_locked AND regeneration_count=0) THEN
    RAISE EXCEPTION 'legitimate owner insert/update failed';
  END IF;
  BEGIN
    UPDATE public.franchises SET regeneration_count=999;
    RAISE EXCEPTION 'protected mutation unexpectedly permitted';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN
    DELETE FROM public.franchises;
    RAISE EXCEPTION 'delete unexpectedly permitted';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  IF NOT EXISTS (SELECT 1 FROM public.franchise_public_profiles WHERE primary_name='Updated') THEN
    RAISE EXCEPTION 'branding projection failed';
  END IF;
END $$;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM public.franchises) THEN RAISE EXCEPTION 'cross-owner read'; END IF;
  UPDATE public.franchises SET primary_name='Forbidden';
  IF FOUND THEN RAISE EXCEPTION 'cross-owner write'; END IF;
  BEGIN
    INSERT INTO public.franchises(user_id,primary_name,secondary_name,abbreviated_name,primary_colour,secondary_colour,wizard_config,primary_logo_url,wordmark_logo_url,simplified_logo_url)
    VALUES ('00000000-0000-4000-8000-000000000001','Forged','Franchise','TEST','#112233','#445566','{}','a','b','c');
    RAISE EXCEPTION 'forged ownership accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
INSERT INTO dfm_private.drl_nrl_player_master (drl_player_id,first_name,last_name,identity_status,source_season,source_player_id) OVERRIDING SYSTEM VALUE VALUES (1,'Synthetic','Verified','verified',2026,1),(2,'Synthetic','Unverified','unverified',2026,2),(3,'Synthetic','Ambiguous','verified',2026,3),(4,'Synthetic','Unlinked','verified',2026,4),(5,'Synthetic','SeasonUnverified','verified',2026,5),(6,'Synthetic','NoSeasonMap','verified',2026,6),(7,'Synthetic','MapMismatch','verified',2026,7);
INSERT INTO dfm_private.drl_nrl_players_2026 (drl_player_2026_id,drl_player_id,first_name,last_name,source_record) VALUES (1,1,'Synthetic','Verified','{}'),(2,2,'Synthetic','Unverified','{}'),(3,3,'Synthetic','Ambiguous','{}'),(4,3,'Synthetic','Ambiguous','{}'),(5,5,'Synthetic','SeasonUnverified','{}'),(6,6,'Synthetic','NoSeasonMap','{}'),(7,7,'Synthetic','MapMismatch','{}');
INSERT INTO dfm_private.drl_nrl_player_source_map (season,season_player_id,drl_player_id,identity_status) VALUES
  (2026,1,1,'verified'),(2026,2,2,'verified'),(2026,3,3,'verified'),(2026,4,3,'verified'),
  (2026,5,5,'unverified'),(2026,7,4,'verified'),(2025,6,6,'verified');
SET LOCAL ROLE service_role;
DO $$ BEGIN
  IF (SELECT count(*) FROM public.drl_nrl_player_profiles_read(2026::smallint)) <> 1 THEN
    RAISE EXCEPTION 'identity or archive filter failed';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.drl_nrl_player_profiles_read(2026::smallint)
      WHERE drl_player_id=1 AND points IS NULL AND appearances IS NULL AND storage_object_path IS NULL
      AND career_appearances IS NULL AND achievement_cards='[]'::jsonb) THEN
    RAISE EXCEPTION 'unexpected profile data';
  END IF;
  IF EXISTS (SELECT 1 FROM public.drl_nrl_player_profiles_read(2025::smallint)) THEN
    RAISE EXCEPTION 'unsupported season leaked data';
  END IF;
END $$;
RESET ROLE;
ROLLBACK;
