\set ON_ERROR_STOP on
-- psql driver: synthetic fixture only. Not a Supabase migration.
DO $$
BEGIN
 IF current_database() <> 'dfm_dec005_test'
    OR NOT EXISTS (SELECT 1 FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='dec005_fixture' AND c.relname='marker')
    OR EXISTS (SELECT 1 FROM pg_catalog.pg_namespace WHERE nspname IN ('dfm_private','drl_archive'))
    OR EXISTS (SELECT 1 FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','v','m','f'))
 THEN RAISE EXCEPTION 'DEC-005 candidate requires empty synthetic database'; END IF;
END $$;
\ir foundation.sql
\ir ../../../dfm/sports/drl/core/drl_mode_persistence.sql
\ir ../../../dfm/sports/drl/classic/league_membership.sql
\ir ../../../dfm/sports/drl/draft/league_membership.sql
\ir modes.sql
\ir ../../../migrations/20261208092335_drl_player_card_role_definitions.sql
\ir lockdown.sql
