BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000301',true);
SELECT set_config('request.jwt.claims','{"session_id":"00000000-0000-4000-8000-000000000311"}',true);
DO $$
DECLARE payload jsonb := '{"primary_name":"Synthetic","secondary_name":"Club","abbreviated_name":"SYN","primary_colour":"#123456","secondary_colour":"#FFFFFF","tertiary_colour":null,"accent_colour":null,"region":"Regional"}';
 first_result jsonb; repeated jsonb;
BEGIN
 BEGIN PERFORM public.dfm_create_franchise(payload||'{"user_id":"00000000-0000-4000-8000-000000000302"}'); RAISE EXCEPTION 'Forged owner accepted'; EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
 BEGIN PERFORM public.dfm_create_franchise(payload||'{"primary_colour":"<script>"}'); RAISE EXCEPTION 'Invalid colour accepted'; EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
 BEGIN PERFORM public.dfm_create_franchise(payload||'{"region":"Invalid"}'); RAISE EXCEPTION 'Invalid region accepted'; EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
 BEGIN PERFORM public.dfm_create_franchise(payload||'{"primary_logo_url":"https://example.invalid"}'); RAISE EXCEPTION 'Caller asset URL accepted'; EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
 first_result:=public.dfm_create_franchise(payload);
 repeated:=public.dfm_create_franchise(payload||'{"primary_name":"Overwrite"}');
 IF first_result->>'created'<>'true' OR repeated->>'created'<>'false' OR first_result->>'franchise_id' IS DISTINCT FROM repeated->>'franchise_id' THEN RAISE EXCEPTION 'Idempotency failed'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.franchises WHERE primary_name='Synthetic' AND is_locked AND regeneration_count=0 AND wizard_config->>'region'='Regional') THEN RAISE EXCEPTION 'Owner record incorrect'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.franchise_public_profiles WHERE franchise_id=(first_result->>'franchise_id')::uuid AND primary_name='Synthetic') THEN RAISE EXCEPTION 'Projection missing'; END IF;
 BEGIN UPDATE public.franchises SET primary_name='Direct'; RAISE EXCEPTION 'Direct update accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN INSERT INTO public.franchises(user_id,primary_name) VALUES(auth.uid(),'Direct'); RAISE EXCEPTION 'Direct insert accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000302',true);
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM public.franchises) THEN RAISE EXCEPTION 'Cross-account private read'; END IF;
 BEGIN PERFORM public.dfm_create_franchise('{}'); RAISE EXCEPTION 'Cross-account session accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000303',true);
SELECT set_config('request.jwt.claims','{"session_id":"00000000-0000-4000-8000-000000000313"}',true);
DO $$ BEGIN BEGIN PERFORM public.dfm_create_franchise('{}'); RAISE EXCEPTION 'Unconfirmed account accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END; END $$;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000304',true);
SELECT set_config('request.jwt.claims','{"session_id":"00000000-0000-4000-8000-000000000314"}',true);
DO $$ BEGIN BEGIN PERFORM public.dfm_create_franchise('{}'); RAISE EXCEPTION 'Anonymous account accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END; END $$;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000301',true);
SELECT set_config('request.jwt.claims','{"session_id":"00000000-0000-4000-8000-000000000315"}',true);
DO $$ BEGIN BEGIN PERFORM public.dfm_create_franchise('{}'); RAISE EXCEPTION 'Expired session accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END; END $$;
RESET ROLE;
SET LOCAL ROLE anon;
DO $$ BEGIN BEGIN PERFORM public.dfm_create_franchise('{}'); RAISE EXCEPTION 'Anonymous role executed RPC'; EXCEPTION WHEN insufficient_privilege THEN NULL; END; END $$;
RESET ROLE;
ROLLBACK;
