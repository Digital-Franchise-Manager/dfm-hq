-- Synthetic fixtures, not copied from JARVIS or the real migration ledger.
CREATE SCHEMA supabase_migrations;
CREATE TABLE supabase_migrations.schema_migrations (version text PRIMARY KEY,name text,statements text[]);
INSERT INTO supabase_migrations.schema_migrations VALUES
 ('synthetic-001','test_only',ARRAY['SELECT 1;']),
 ('synthetic-002','test_only',ARRAY['SELECT 2;']);
REVOKE ALL ON SCHEMA supabase_migrations FROM PUBLIC,anon,authenticated;
INSERT INTO dfm_private.drl_nrl_players_2026 (drl_player_2026_id,drl_player_id,first_name,last_name,source_record)
VALUES (900,900,'Existing','Synthetic','{}');
INSERT INTO dfm_private.drl_nrl_player_source_map (season,season_player_id,drl_player_id,identity_status)
VALUES (2026,900,900,'verified');
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
VALUES ('synthetic-private-backup-test','synthetic-private-backup-test',false,1024,ARRAY['image/png']);
