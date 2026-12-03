-- DRL league membership/newsroom RPC security assertions.
DO $drl_league_security$
DECLARE
  table_name text;
  role_name text;
  expected_tables text[] := ARRAY[
    'drl_classic_leagues','drl_classic_league_memberships',
    'drl_draft_leagues','drl_draft_league_memberships'
  ];
  rpc_name text;
  expected_rpcs text[] := ARRAY[
    'public.dfm_drl_classic_list_member_leagues(uuid)',
    'public.dfm_drl_classic_list_news(uuid,uuid,integer)',
    'public.dfm_drl_draft_list_member_leagues(uuid)',
    'public.dfm_drl_draft_list_news(uuid,uuid,integer)'
  ];
  q text;
  oid_value oid;
BEGIN
  IF has_schema_privilege('anon','dfm_private','USAGE')
     OR has_schema_privilege('authenticated','dfm_private','USAGE')
     OR has_schema_privilege('service_role','dfm_private','USAGE') THEN
    RAISE EXCEPTION 'API roles must not have dfm_private schema USAGE';
  END IF;

  FOREACH table_name IN ARRAY expected_tables LOOP
    q := format('dfm_private.%I',table_name);
    oid_value := to_regclass(q);
    IF oid_value IS NULL THEN RAISE EXCEPTION 'Missing table: %',q; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_class WHERE oid=oid_value AND relrowsecurity) THEN
      RAISE EXCEPTION 'RLS disabled: %',q;
    END IF;

    FOREACH role_name IN ARRAY ARRAY['anon','authenticated','service_role'] LOOP
      IF has_table_privilege(role_name,q,'SELECT')
         OR has_table_privilege(role_name,q,'INSERT')
         OR has_table_privilege(role_name,q,'UPDATE')
         OR has_table_privilege(role_name,q,'DELETE')
         OR has_table_privilege(role_name,q,'TRUNCATE')
         OR has_table_privilege(role_name,q,'REFERENCES')
         OR has_table_privilege(role_name,q,'TRIGGER') THEN
        RAISE EXCEPTION 'Direct table privilege exposed to %: %',role_name,q;
      END IF;
    END LOOP;
  END LOOP;

  FOREACH rpc_name IN ARRAY expected_rpcs LOOP
    oid_value := to_regprocedure(rpc_name);
    IF oid_value IS NULL THEN RAISE EXCEPTION 'Missing RPC: %',rpc_name; END IF;
    IF has_function_privilege('anon',oid_value,'EXECUTE')
       OR has_function_privilege('authenticated',oid_value,'EXECUTE')
       OR NOT has_function_privilege('service_role',oid_value,'EXECUTE') THEN
      RAISE EXCEPTION 'RPC execute grants incorrect: %',rpc_name;
    END IF;
    IF NOT (SELECT p.prosecdef
              AND coalesce(p.proconfig @> ARRAY['search_path=""'],false)
            FROM pg_proc p WHERE p.oid=oid_value) THEN
      RAISE EXCEPTION 'RPC must be SECURITY DEFINER with empty search_path: %',rpc_name;
    END IF;
  END LOOP;
END;
$drl_league_security$;

SELECT 'drl_league_membership_security: PASS' AS result;
