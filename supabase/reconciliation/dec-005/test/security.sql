\set ON_ERROR_STOP on
BEGIN;
DO $$
DECLARE r record; role_name text;
BEGIN
 FOR r IN SELECT n.nspname AS s,c.relname AS t,c.relrowsecurity AS rls FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname IN ('public','dfm_private','drl_archive') AND c.relkind IN ('r','p')
 LOOP
  IF NOT r.rls THEN RAISE EXCEPTION 'Missing RLS %.%',r.s,r.t; END IF;
  IF r.s<>'public' THEN
   FOREACH role_name IN ARRAY ARRAY['anon','authenticated','service_role'] LOOP
    IF has_schema_privilege(role_name,r.s,'USAGE') OR has_table_privilege(role_name,format('%I.%I',r.s,r.t),'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') THEN RAISE EXCEPTION 'Private exposure %.% to %',r.s,r.t,role_name; END IF;
   END LOOP;
  END IF;
 END LOOP;
 IF has_table_privilege('authenticated','public.franchises','INSERT,UPDATE,DELETE') OR has_table_privilege('anon','public.franchise_public_profiles','SELECT') THEN RAISE EXCEPTION 'Public grants incorrect'; END IF;
 IF (SELECT array_agg(column_name::text ORDER BY ordinal_position) FROM information_schema.columns WHERE table_schema='public' AND table_name='franchise_public_profiles') IS DISTINCT FROM ARRAY['franchise_id','primary_name','secondary_name','abbreviated_name','primary_colour','secondary_colour','tertiary_colour','accent_colour','primary_logo_url','wordmark_logo_url','simplified_logo_url'] THEN RAISE EXCEPTION 'Projection contract drift'; END IF;
 FOR r IN SELECT p.oid,p.proname,p.prosecdef,p.proconfig,n.nspname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname IN ('dfm_private','drl_archive','public') AND p.prokind='f'
 LOOP
  IF has_function_privilege('anon',r.oid,'EXECUTE') OR has_function_privilege('authenticated',r.oid,'EXECUTE') THEN RAISE EXCEPTION 'Unexpected browser RPC %',r.proname; END IF;
  IF r.prosecdef AND r.proconfig IS DISTINCT FROM ARRAY['search_path=""'] THEN RAISE EXCEPTION 'Unsafe search_path %',r.proname; END IF;
  IF has_function_privilege('service_role',r.oid,'EXECUTE') IS DISTINCT FROM (r.nspname='public' AND r.proname IN ('dfm_drl_classic_list_member_leagues','dfm_drl_classic_list_news','dfm_drl_draft_list_member_leagues','dfm_drl_draft_list_news')) THEN RAISE EXCEPTION 'Unexpected service RPC ACL %',r.proname; END IF;
 END LOOP;
END $$;
INSERT INTO auth.users VALUES ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');
INSERT INTO public.franchises(id,user_id,primary_name,secondary_name,abbreviated_name,primary_colour,secondary_colour,wizard_config,primary_logo_url,wordmark_logo_url,simplified_logo_url)
VALUES ('00000000-0000-0000-0000-000000000011','00000000-0000-0000-0000-000000000001','Synthetic','One','SO','#123456','#FFFFFF','{}','/test.svg','/test.svg','/test.svg'),
('00000000-0000-0000-0000-000000000012','00000000-0000-0000-0000-000000000002','Synthetic','Two','ST','#123456','#FFFFFF','{}','/test.svg','/test.svg','/test.svg');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
DO $$ BEGIN
 IF (SELECT count(*) FROM public.franchises)<>1 OR EXISTS(SELECT 1 FROM public.franchises WHERE user_id<>'00000000-0000-0000-0000-000000000001') THEN RAISE EXCEPTION 'Owner isolation failed'; END IF;
 IF (SELECT count(*) FROM public.franchise_public_profiles)<>2 THEN RAISE EXCEPTION 'Projection failed'; END IF;
 BEGIN UPDATE public.franchises SET is_locked=false; RAISE EXCEPTION 'Direct write unexpectedly succeeded'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
INSERT INTO dfm_private.drl_classic_leagues(id,name,visibility,commissioner_user_id) VALUES('00000000-0000-0000-0000-000000000021','Synthetic Classic','public','00000000-0000-0000-0000-000000000001');
INSERT INTO dfm_private.drl_classic_league_memberships(league_id,user_id) VALUES('00000000-0000-0000-0000-000000000021','00000000-0000-0000-0000-000000000001');
INSERT INTO dfm_private.drl_draft_leagues(id,name,visibility,commissioner_user_id) VALUES('00000000-0000-0000-0000-000000000021','Synthetic Draft','public','00000000-0000-0000-0000-000000000002');
INSERT INTO dfm_private.drl_draft_league_memberships(league_id,user_id) VALUES('00000000-0000-0000-0000-000000000021','00000000-0000-0000-0000-000000000002');
SET LOCAL ROLE service_role;
DO $$ BEGIN
 IF (SELECT count(*) FROM public.dfm_drl_classic_list_member_leagues('00000000-0000-0000-0000-000000000001'))<>1 OR (SELECT count(*) FROM public.dfm_drl_draft_list_member_leagues('00000000-0000-0000-0000-000000000001'))<>0 THEN RAISE EXCEPTION 'Mode isolation failed'; END IF;
 BEGIN PERFORM public.dfm_drl_draft_list_news('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000021',25); RAISE EXCEPTION 'Nonmember read succeeded'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
ROLLBACK;
