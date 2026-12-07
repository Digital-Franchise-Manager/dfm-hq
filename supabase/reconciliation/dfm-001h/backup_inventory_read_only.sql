-- Read-only, aggregate only. Capture immediately before/after private export.
SELECT (SELECT count(*) FROM supabase_migrations.schema_migrations) AS ledger_versions,
 (SELECT count(*) FROM auth.users) AS accounts,
 (SELECT count(*) FROM public.franchises) AS franchises,
 (SELECT count(*) FROM dfm_private.drl_nrl_player_master) AS player_master,
 (SELECT count(*) FROM dfm_private.drl_nrl_players_2026) AS archive_2026,
 (SELECT count(*) FROM storage.buckets) AS buckets,
 (SELECT count(*) FROM storage.objects) AS storage_objects,
 (SELECT count(*) FROM dfm_private.drl_nrl_player_photo_assets) AS photo_assets,
 pg_database_size(current_database()) AS database_bytes;
SELECT version,name,md5(array_to_string(statements,E'\n')) AS sql_md5
FROM supabase_migrations.schema_migrations ORDER BY version;
SELECT n.nspname AS schema_name,c.relname AS table_name,c.relrowsecurity AS rls
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname IN ('public','dfm_private','drl_archive') AND c.relkind='r' ORDER BY 1,2;
