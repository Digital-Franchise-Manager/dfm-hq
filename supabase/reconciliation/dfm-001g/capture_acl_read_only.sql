-- Read-only capture of affected catalog metadata, no user data or credentials.
SELECT n.nspname,c.relname,pg_get_userbyid(c.relowner) AS owner,c.relacl::text AS acl,c.relrowsecurity,c.relforcerowsecurity
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE (n.nspname,c.relname) IN (('public','franchises'),('public','franchise_public_profiles'),('dfm_private','drl_nrl_player_photo_assets')) ORDER BY 1,2;
SELECT attname,attacl::text AS acl FROM pg_attribute
WHERE attrelid='public.franchises'::regclass AND attnum>0 AND NOT attisdropped ORDER BY attnum;
SELECT p.proname,pg_get_userbyid(p.proowner) AS owner,p.proacl::text AS acl,p.prosecdef,p.proconfig,md5(pg_get_functiondef(p.oid)) AS definition_md5
FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
WHERE (n.nspname='public' AND p.proname='drl_register_player_photo_asset')
OR (n.nspname='dfm_private' AND p.proname='sync_franchise_public_profile') ORDER BY 1;
SELECT schemaname,tablename,policyname,roles,cmd,qual,with_check FROM pg_policies
WHERE (schemaname,tablename) IN (('public','franchises'),('public','franchise_public_profiles'),('dfm_private','drl_nrl_player_photo_assets')) ORDER BY 1,2,3;
