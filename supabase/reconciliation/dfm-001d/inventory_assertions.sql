-- Before proposals, assert the candidate has the observed application table inventory.
DO $$
DECLARE actual text[]; expected text[] := ARRAY[
  'dfm_private.drl_classic_league_memberships',
  'dfm_private.drl_classic_leagues',
  'dfm_private.drl_classic_news_articles',
  'dfm_private.drl_draft_league_memberships',
  'dfm_private.drl_draft_leagues',
  'dfm_private.drl_draft_news_articles',
  'dfm_private.drl_nrl_player_master',
  'dfm_private.drl_nrl_player_photo_assets',
  'dfm_private.drl_nrl_player_positions',
  'dfm_private.drl_nrl_player_seasons',
  'dfm_private.drl_nrl_player_source_map',
  'dfm_private.drl_nrl_players_1998',
  'dfm_private.drl_nrl_players_2020',
  'dfm_private.drl_nrl_players_2021',
  'dfm_private.drl_nrl_players_2022',
  'dfm_private.drl_nrl_players_2023',
  'dfm_private.drl_nrl_players_2024',
  'dfm_private.drl_nrl_players_2026',
  'dfm_private.drl_nrl_players_legacy_archive',
  'dfm_private.drl_player_card_role_definitions',
  'dfm_private.drl_team_logo_catalog',
  'drl_archive.season_datasets',
  'public.franchise_public_profiles',
  'public.franchises'
];
BEGIN
  SELECT array_agg(n.nspname||'.'||c.relname ORDER BY n.nspname||'.'||c.relname) INTO actual
  FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE n.nspname IN ('dfm_private','drl_archive','public') AND c.relkind='r';
  IF actual IS DISTINCT FROM expected THEN
    RAISE EXCEPTION 'application table inventory mismatch: %',actual;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
     WHERE n.nspname IN ('dfm_private','drl_archive','public') AND c.relkind='r' AND NOT c.relrowsecurity) THEN
    RAISE EXCEPTION 'application table missing RLS';
  END IF;
  IF has_schema_privilege('anon','dfm_private','USAGE')
     OR has_schema_privilege('authenticated','dfm_private','USAGE')
     OR has_schema_privilege('service_role','dfm_private','USAGE')
     OR has_schema_privilege('anon','drl_archive','USAGE')
     OR has_schema_privilege('authenticated','drl_archive','USAGE') THEN
    RAISE EXCEPTION 'private schema access mismatch';
  END IF;
  IF (SELECT count(*) FROM dfm_private.drl_player_card_role_definitions) <> 3
     OR (SELECT count(*) FROM dfm_private.drl_team_logo_catalog) <> 42
     OR EXISTS (SELECT 1 FROM dfm_private.drl_team_logo_catalog WHERE asset_status <> 'source_identified' OR rights_status <> 'unverified')
     OR has_table_privilege('anon','dfm_private.drl_player_card_role_definitions','SELECT')
     OR has_table_privilege('authenticated','dfm_private.drl_player_card_role_definitions','SELECT')
     OR has_table_privilege('anon','dfm_private.drl_team_logo_catalog','SELECT')
     OR has_table_privilege('authenticated','dfm_private.drl_team_logo_catalog','SELECT') THEN
    RAISE EXCEPTION 'player-card metadata inventory or access mismatch';
  END IF;
  IF to_regprocedure('public.drl_nrl_player_profiles_read(smallint)') IS NOT NULL THEN
    RAISE EXCEPTION 'unexpected pre-existing profile RPC';
  END IF;
  IF NOT has_function_privilege('service_role','public.drl_register_player_photo_asset(jsonb)','EXECUTE') THEN
    RAISE EXCEPTION 'legacy RPC grants do not match observed baseline';
  END IF;
END $$;
