BEGIN;

INSERT INTO auth.users(id) VALUES
 ('10000000-0000-4000-8000-000000000001'),
 ('10000000-0000-4000-8000-000000000002'),
 ('10000000-0000-4000-8000-000000000003');

DO $$
BEGIN
  IF has_function_privilege('anon', 'public.dfm_get_starter_franchise(uuid)', 'EXECUTE')
    OR has_function_privilege('anon', 'public.dfm_create_starter_franchise(uuid,text,text,text,text,text,text,text,text)', 'EXECUTE')
    OR has_table_privilege('authenticated', 'dfm_private.franchise_wallet_ledger', 'INSERT')
    OR has_table_privilege('authenticated', 'dfm_private.franchise_wallet_ledger', 'SELECT')
    OR has_table_privilege('authenticated', 'public.franchises', 'INSERT')
    OR has_table_privilege('authenticated', 'public.franchises', 'DELETE')
    OR NOT has_function_privilege('authenticated', 'public.dfm_get_starter_franchise(uuid)', 'EXECUTE')
  THEN RAISE EXCEPTION 'Invalid onboarding privileges'; END IF;
END;
$$;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
DO $$
DECLARE first_response jsonb; retry_response jsonb;
BEGIN
  first_response := public.dfm_create_starter_franchise(
    '20000000-0000-4000-8000-000000000001', 'Synthetic Harbour', 'Falcons', 'SHF',
    '#173753', '#ffdb52', 'NSW', 'falcon', 'shield'
  );
  retry_response := public.dfm_create_starter_franchise(
    '20000000-0000-4000-8000-000000000001', 'Synthetic Harbour', 'Falcons', 'SHF',
    '#173753', '#ffdb52', 'NSW', 'falcon', 'shield'
  );
  IF first_response IS NULL OR first_response IS DISTINCT FROM retry_response
    OR first_response IS DISTINCT FROM public.dfm_get_starter_franchise()
    OR (first_response#>>'{wallet,balance}')::int IS DISTINCT FROM 1000
    OR (first_response#>>'{venue,tier}') IS DISTINCT FROM 'community-ground'
    OR (first_response#>>'{progression,level}')::int IS DISTINCT FROM 1
  THEN RAISE EXCEPTION 'Incomplete or non-idempotent starter state: %', first_response; END IF;
  PERFORM set_config('dfm.test_franchise',first_response->>'id',true);
  BEGIN
    PERFORM public.dfm_create_starter_franchise(
      '20000000-0000-4000-8000-000000000001', 'Changed Harbour', 'Falcons', 'SHF',
      '#173753', '#ffdb52', 'NSW', 'falcon', 'shield'
    );
    RAISE EXCEPTION 'Changed payload was accepted for an existing key';
  EXCEPTION WHEN SQLSTATE 'DF409' THEN NULL;
  END;
  BEGIN
    PERFORM public.dfm_create_starter_franchise(
      '20000000-0000-4000-8000-000000000002', 'Synthetic Harbour', 'Falcons', 'SHF',
      '#173753', '#ffdb52', 'NSW', 'falcon', 'shield'
    );
    RAISE EXCEPTION 'New key was accepted for an existing club';
  EXCEPTION WHEN SQLSTATE 'DF409' THEN NULL;
  END;
END;
$$;

SELECT set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
DO $$
BEGIN
  IF public.dfm_get_starter_franchise(current_setting('dfm.test_franchise')::uuid) IS NOT NULL
    OR public.dfm_get_starter_franchise() IS NOT NULL
  THEN RAISE EXCEPTION 'Another user can see private starter state'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.franchise_public_profiles
                 WHERE franchise_id = current_setting('dfm.test_franchise')::uuid)
  THEN RAISE EXCEPTION 'Existing authenticated branding projection did not synchronize'; END IF;
END;
$$;
SELECT set_config('request.jwt.claim.sub','',true);
DO $$
BEGIN
  BEGIN
    PERFORM public.dfm_get_starter_franchise();
    RAISE EXCEPTION 'Call without a principal was accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END;
$$;
RESET ROLE;

CREATE FUNCTION dfm_private.test_abort_starter_progression() RETURNS trigger
LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'simulated final write failure' USING ERRCODE = 'DF599'; END; $$;
CREATE TRIGGER test_abort_starter_progression BEFORE INSERT ON dfm_private.franchise_starter_progression
FOR EACH ROW EXECUTE FUNCTION dfm_private.test_abort_starter_progression();

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',true);
DO $$
BEGIN
  BEGIN
    PERFORM public.dfm_create_starter_franchise(
      '20000000-0000-4000-8000-000000000003', 'Synthetic Coast', 'Orcas', 'SCO',
      '#173753', '#ffdb52', 'QLD', 'orca', 'roundel'
    );
    RAISE EXCEPTION 'Injected failure did not propagate';
  EXCEPTION WHEN SQLSTATE 'DF599' THEN NULL;
  END;
END;
$$;
RESET ROLE;

DO $$
BEGIN
  IF (SELECT count(*) FROM public.franchises WHERE user_id::text LIKE '10000000-0000-4000-8000-%') <> 1
    OR (SELECT count(*) FROM public.franchise_public_profiles WHERE primary_name IN ('Synthetic Harbour','Synthetic Coast')) <> 1
    OR (SELECT count(*) FROM dfm_private.franchise_starter_venues) <> 1
    OR (SELECT count(*) FROM dfm_private.franchise_wallets) <> 1
    OR (SELECT count(*) FROM dfm_private.franchise_wallet_ledger) <> 1
    OR (SELECT count(*) FROM dfm_private.franchise_starter_progression) <> 1
  THEN RAISE EXCEPTION 'Starter records were duplicated or a failed transaction leaked writes'; END IF;
END;
$$;

ROLLBACK;
