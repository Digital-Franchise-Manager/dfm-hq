-- CI synthetic candidate only. Stable rows and selected effective grants.
SELECT 'users|' || coalesce(jsonb_agg(to_jsonb(u) ORDER BY u.id),'[]')::text FROM auth.users u;
SELECT 'franchises|' || coalesce(jsonb_agg(to_jsonb(f) ORDER BY f.id),'[]')::text FROM public.franchises f;
SELECT 'profiles|' || coalesce(jsonb_agg(to_jsonb(f) ORDER BY f.franchise_id),'[]')::text FROM public.franchise_public_profiles f;
SELECT 'masters|' || coalesce(jsonb_agg(to_jsonb(m) ORDER BY m.drl_player_id),'[]')::text FROM dfm_private.drl_nrl_player_master m;
SELECT 'archive|' || coalesce(jsonb_agg(to_jsonb(a) ORDER BY a.drl_player_2026_id),'[]')::text FROM dfm_private.drl_nrl_players_2026 a;
SELECT 'crosswalk|' || coalesce(jsonb_agg(to_jsonb(s) ORDER BY s.season,s.season_player_id),'[]')::text FROM dfm_private.drl_nrl_player_source_map s;
SELECT 'ledger|' || coalesce(jsonb_agg(to_jsonb(l) ORDER BY l.version),'[]')::text FROM supabase_migrations.schema_migrations l;
SELECT 'buckets|' || coalesce(jsonb_agg(to_jsonb(b) ORDER BY b.id),'[]')::text FROM storage.buckets b;
SELECT 'rls|' || n.nspname || '.' || c.relname || '|' || c.relrowsecurity::text
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname IN ('public','dfm_private','drl_archive') AND c.relkind='r' ORDER BY n.nspname,c.relname;
SELECT 'grants|' || has_column_privilege('authenticated','public.franchises','regeneration_count','UPDATE')::text || '|' ||
 has_column_privilege('authenticated','public.franchises','primary_name','UPDATE')::text || '|' ||
 has_schema_privilege('service_role','dfm_private','USAGE')::text || '|' ||
 has_function_privilege('service_role','public.drl_register_player_photo_asset(jsonb)','EXECUTE')::text || '|' ||
 has_function_privilege('authenticated','public.drl_nrl_player_profiles_read(smallint)','EXECUTE')::text;
