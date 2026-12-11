-- Read-only preflight. Expected output: one row, all checks true.
-- This query does not authorise any release or write.
-- Ledger inventory: dfm-001e/manifest.json; table inventory: dfm-001d/inventory_assertions.sql.
WITH expected(version,name,sql_md5) AS (VALUES
  ('20261117024400','create_franchises_and_public_profiles','a094fd3d7a1cccc4570b42424d8e4c98'),
  ('20261117194130','security_baseline_lockdown','b4992eb975f8d5736b830e47700201c3'),
  ('20261117194151','public_franchise_profiles_projection','98981c7d028cbe4a63258ea44577743f'),
  ('20261119171617','create_private_drl_nrl_players_archive','ac8dac13f4fa6cce4a923255f21d63c6'),
  ('20261119184757','split_drl_player_archive_by_season_and_add_master','9a7e6134601a202452f2b6a459a276a0'),
  ('20261119185151','verify_cross_season_drl_player_identities','a77e46c65c153345ddaa88cfa815e6de'),
  ('20261119185251','isolate_conflicting_player_identity_source_records','3df3f72ed013d9f52416b1329832412d'),
  ('20261125121936','remove_photo_usage_rights_enforcement','3de72afc8b7dec2ec1dd207f81082f33'),
  ('20261129015834','create_drl_archive_season_datasets','3b2767ac82f59f67bd92d8fa66a247b5'),
  ('20261201154949','create_1998_nrl_player_season_archive','5b5b0ae510a2ad5a7fbc8993b149fa8a'),
  ('20261201163100','create_historical_player_season_and_fantasy_positions','486cdda58a4d038e8c130e2270ae77cb'),
  ('20261204053906','activate_drl_classic_draft_league_newsrooms','e4a26eae47dfff6eb50f6fba444dcc00'),
  ('20261204054030','lock_down_drl_private_schema_usage','dca19b418481863bcfc6f02535c04099'),
  ('20261205184120','dfm_universe_private_foundation','2f06f290023db5db1e4c6ba82f8ced90'),
  ('20261205184242','dfm_universe_fixtures_and_weather','8e756229ec38a008551d26896553b2cc'),
  ('20261205184301','dfm_universe_basic_match_and_vote','7d8dd2c6dd5d24c565695b83bd2bcff6'),
  ('20261205185309','dfm_universe_global_civilisation','f094783ffdf9b541699990245f1b1d78'),
  ('20261205190657','dfm_universe_v7_historical_engine','258098a5f43258579ed4582f66b0751d'),
  ('20261205191112','dfm_universe_creator_reset_pause','dbab905761274b46ef7fbc263af84493'),
  ('20261205193824','dfm_genesis_planetary_geography','1bb14bba673e23cbcaa65192ebcba818'),
  ('20261205193926','dfm_genesis_real_time_ratio','e77168c29056ca3e7ba28422c2d436f6'),
  ('20261205194008','dfm_genesis_creator_time_authority','2c3765137d7017dfb147ec90657b90f1'),
  ('20261205194112','dfm_genesis_demographics','4b706bad662c43c84fd5669951fcccdf'),
  ('20261205194216','dfm_genesis_continental_configuration','de9b9db1b9e2e66466d861f2477e849c'),
  ('20261205194507','dfm_genesis_natural_laws','30aef8ab8bcb8c159bce4db4818eea22'),
  ('20261205194720','dfm_genesis_resident_policy','015d5ab786b5818704dba228bea7969a'),
  ('20261205194959','dfm_genesis_civilisation_policy','febdf9e7d9a559dcb21a0cc09466cae5'),
  ('20261205195145','dfm_genesis_autonomy_policy','b8fb0e5757ec31d72acb5d50eb3762b1'),
  ('20261205195513','dfm_genesis_foundation_012','4a6e5ec0284bed99fe488725f8ead82d'),
  ('20261205195834','dfm_genesis_aggregate_millennium','159dd52f2f8bc659d86c622dc37f8564'),
  ('20261205200044','dfm_genesis_engine_prototypes','761bcd0ff8ccc7cc9d040c744d1626b3'),
  ('20261205200303','dfm_genesis_integrated_preview','8e80a489bbb7376cccaea6ba3681d845'),
  ('20261205200411','dfm_genesis_persistent_annual','78660037da86b62fa2e47e6df33f5831'),
  ('20261205200455','dfm_genesis_creator_time_security','a701f522822a087007746f04fe8e0ba2'),
  ('20261205200557','dfm_genesis_daily_guarded','a3725cff91bf9da8d3a1603631b6ccce'),
  ('20261205200952','dfm_genesis_daily_integration','35b6293989a2fd33c0bda2dc6563161e'),
  ('20261205201048','dfm_genesis_resident_identity_extension','c8ccf034fe75277151b4693bf350efb5'),
  ('20261205201228','dfm_genesis_cultural_autonomy','b488c62a5a2b3907acbec104e5ead034'),
  ('20261205201349','aion_private_reporting','661fff848080c8a6cdbdb1da35ca7cce'),
  ('20261205201441','aion_creator_enrollment','8b22d38148d23fa87dcc25837ef2bb16'),
  ('20261205202204','dfm_unified_login_rpc','36339743277ac7e910940756e8d36641'),
  ('20261205202526','remove_abandoned_dfm_experiments','1118c0d919e48bf9d0b214ec546af643'),
  ('20261208090929','drl_team_logo_catalog','f08be0f9c9eda39707e6b1cc0457b77b'),
  ('20261208092335','drl_player_card_role_definitions','dae5b4b0853d11a9eb3c5e70ddf900cf')
), actual AS (
  SELECT version::text AS version,name::text AS name,md5(array_to_string(statements,E'\n')) AS sql_md5
  FROM supabase_migrations.schema_migrations
), differences AS (
  SELECT coalesce(e.version,a.version) AS version
  FROM expected e FULL JOIN actual a USING(version)
  WHERE e.version IS NULL OR a.version IS NULL
     OR e.name IS DISTINCT FROM a.name OR e.sql_md5 IS DISTINCT FROM a.sql_md5
), expected_tables(schema_name,table_name) AS (VALUES
  ('dfm_private','drl_classic_league_memberships'),
  ('dfm_private','drl_classic_leagues'),
  ('dfm_private','drl_classic_news_articles'),
  ('dfm_private','drl_draft_league_memberships'),
  ('dfm_private','drl_draft_leagues'),
  ('dfm_private','drl_draft_news_articles'),
  ('dfm_private','drl_nrl_player_master'),
  ('dfm_private','drl_nrl_player_photo_assets'),
  ('dfm_private','drl_nrl_player_positions'),
  ('dfm_private','drl_nrl_player_seasons'),
  ('dfm_private','drl_nrl_player_source_map'),
  ('dfm_private','drl_nrl_players_1998'),
  ('dfm_private','drl_nrl_players_2020'),
  ('dfm_private','drl_nrl_players_2021'),
  ('dfm_private','drl_nrl_players_2022'),
  ('dfm_private','drl_nrl_players_2023'),
  ('dfm_private','drl_nrl_players_2024'),
  ('dfm_private','drl_nrl_players_2026'),
  ('dfm_private','drl_nrl_players_legacy_archive'),
  ('dfm_private','drl_player_card_role_definitions'),
  ('dfm_private','drl_team_logo_catalog'),
  ('drl_archive','season_datasets'),
  ('public','franchise_public_profiles'),
  ('public','franchises')
), actual_tables AS (
  SELECT n.nspname::text AS schema_name,c.relname::text AS table_name,c.relrowsecurity AS rls
  FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE n.nspname IN ('public','dfm_private','drl_archive') AND c.relkind IN ('r','p')
), table_differences AS (
  SELECT coalesce(e.schema_name,a.schema_name) AS schema_name,
         coalesce(e.table_name,a.table_name) AS table_name
  FROM expected_tables e FULL JOIN actual_tables a USING(schema_name,table_name)
  WHERE e.table_name IS NULL OR a.table_name IS NULL OR a.rls IS DISTINCT FROM true
)
SELECT NOT EXISTS(SELECT 1 FROM differences) AS ledger_matches,
  (SELECT count(*)=44 FROM actual) AS ledger_count_matches,
  (SELECT count(*)=24 FROM actual_tables)
    AND NOT EXISTS(SELECT 1 FROM table_differences) AS app_rls_matches,
  has_column_privilege('authenticated','public.franchises','regeneration_count','UPDATE') AS original_counter_grant_present,
  NOT has_schema_privilege('service_role','dfm_private','USAGE') AS private_schema_blocked,
  to_regprocedure('public.drl_nrl_player_profiles_read(smallint)') IS NULL AS profile_not_installed,
  has_function_privilege('service_role','public.drl_register_player_photo_asset(jsonb)','EXECUTE') AS original_photo_grant_present;
