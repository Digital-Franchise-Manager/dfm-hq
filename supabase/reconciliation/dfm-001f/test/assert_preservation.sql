-- Same psql connection as seed and release package (temp snapshot persists).
DO $$
BEGIN
 IF EXISTS (
  WITH after_release AS (
    SELECT 'franchises' AS name,coalesce(jsonb_agg(to_jsonb(f) ORDER BY f.id),'[]'::jsonb) AS records FROM public.franchises f
    UNION ALL SELECT 'profiles',coalesce(jsonb_agg(to_jsonb(f) ORDER BY f.franchise_id),'[]'::jsonb) FROM public.franchise_public_profiles f
    UNION ALL SELECT 'masters',coalesce(jsonb_agg(to_jsonb(m) ORDER BY m.drl_player_id),'[]'::jsonb) FROM dfm_private.drl_nrl_player_master m
    UNION ALL SELECT 'users',coalesce(jsonb_agg(to_jsonb(u) ORDER BY u.id),'[]'::jsonb) FROM auth.users u
  )
  SELECT 1 FROM before_release b FULL JOIN after_release a USING(name)
  WHERE b.records IS DISTINCT FROM a.records
 ) THEN RAISE EXCEPTION 'Existing synthetic records changed'; END IF;
 IF to_regprocedure('public.drl_nrl_player_profiles_read(smallint)') IS NOT NULL
 THEN RAISE EXCEPTION 'Publication RPC installed in security-only package'; END IF;
END $$;
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000900',false);
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM public.franchises WHERE regeneration_count=3 AND is_locked)
 THEN RAISE EXCEPTION 'Existing owner cannot read own record'; END IF;
 BEGIN
  UPDATE public.franchises SET is_locked=false;
  RAISE EXCEPTION 'Owner changed protected lock';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
SELECT 'DFM-001F security package preserved synthetic existing records' AS result;
