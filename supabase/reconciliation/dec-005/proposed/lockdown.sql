-- B07: candidate-only ACL finalisation. Existing public RPCs limited to newsroom.
BEGIN;
DO $$
DECLARE r record;
BEGIN
 FOR r IN SELECT n.nspname AS s,c.relname AS t FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname IN ('dfm_private','drl_archive') AND c.relkind IN ('r','p')
 LOOP EXECUTE format('ALTER TABLE %I.%I ENABLE ROW LEVEL SECURITY',r.s,r.t); END LOOP;
END $$;
REVOKE ALL ON SCHEMA dfm_private,drl_archive FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON ALL TABLES IN SCHEMA dfm_private,drl_archive FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA dfm_private,drl_archive FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA dfm_private,drl_archive FROM PUBLIC,anon,authenticated,service_role;
-- Global default PUBLIC EXECUTE must be revoked globally for the creating role;
-- this is a disposable cluster, not a change to hosted managed defaults.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA dfm_private,drl_archive REVOKE ALL ON TABLES FROM PUBLIC,anon,authenticated,service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA dfm_private,drl_archive REVOKE ALL ON SEQUENCES FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON public.franchises,public.franchise_public_profiles FROM PUBLIC,anon,authenticated,service_role;
GRANT SELECT ON public.franchises,public.franchise_public_profiles TO authenticated;
GRANT SELECT ON public.franchise_public_profiles TO service_role;
COMMIT;
