-- Read-only preflight. Expected output: one row, all checks true.
-- This query does not authorise any release or write.
WITH expected(version,sql_md5) AS (VALUES
  ('20261117024400','a094fd3d7a1cccc4570b42424d8e4c98'),
  ('20261117194130','b4992eb975f8d5736b830e47700201c3'),
  ('20261117194151','98981c7d028cbe4a63258ea44577743f'),
  ('20261119171617','ac8dac13f4fa6cce4a923255f21d63c6'),
  ('20261119184757','9a7e6134601a202452f2b6a459a276a0'),
  ('20261119185151','a77e46c65c153345ddaa88cfa815e6de'),
  ('20261119185251','3df3f72ed013d9f52416b1329832412d'),
  ('20261125121936','3de72afc8b7dec2ec1dd207f81082f33'),
  ('20261129015834','3b2767ac82f59f67bd92d8fa66a247b5'),
  ('20261201154949','5b5b0ae510a2ad5a7fbc8993b149fa8a'),
  ('20261201163100','486cdda58a4d038e8c130e2270ae77cb'),
  ('20261204053906','e4a26eae47dfff6eb50f6fba444dcc00'),
  ('20261204054030','dca19b418481863bcfc6f02535c04099'),
  ('20261205184120','2f06f290023db5db1e4c6ba82f8ced90'),
  ('20261205184242','8e756229ec38a008551d26896553b2cc'),
  ('20261205184301','7d8dd2c6dd5d24c565695b83bd2bcff6'),
  ('20261205185309','f094783ffdf9b541699990245f1b1d78'),
  ('20261205190657','258098a5f43258579ed4582f66b0751d'),
  ('20261205191112','dbab905761274b46ef7fbc263af84493'),
  ('20261205193824','1bb14bba673e23cbcaa65192ebcba818'),
  ('20261205193926','e77168c29056ca3e7ba28422c2d436f6'),
  ('20261205194008','2c3765137d7017dfb147ec90657b90f1'),
  ('20261205194112','4b706bad662c43c84fd5669951fcccdf'),
  ('20261205194216','de9b9db1b9e2e66466d861f2477e849c'),
  ('20261205194507','30aef8ab8bcb8c159bce4db4818eea22'),
  ('20261205194720','015d5ab786b5818704dba228bea7969a'),
  ('20261205194959','febdf9e7d9a559dcb21a0cc09466cae5'),
  ('20261205195145','b8fb0e5757ec31d72acb5d50eb3762b1'),
  ('20261205195513','4a6e5ec0284bed99fe488725f8ead82d'),
  ('20261205195834','159dd52f2f8bc659d86c622dc37f8564'),
  ('20261205200044','761bcd0ff8ccc7cc9d040c744d1626b3'),
  ('20261205200303','8e80a489bbb7376cccaea6ba3681d845'),
  ('20261205200411','78660037da86b62fa2e47e6df33f5831'),
  ('20261205200455','a701f522822a087007746f04fe8e0ba2'),
  ('20261205200557','a3725cff91bf9da8d3a1603631b6ccce'),
  ('20261205200952','35b6293989a2fd33c0bda2dc6563161e'),
  ('20261205201048','c8ccf034fe75277151b4693bf350efb5'),
  ('20261205201228','b488c62a5a2b3907acbec104e5ead034'),
  ('20261205201349','661fff848080c8a6cdbdb1da35ca7cce'),
  ('20261205201441','8b22d38148d23fa87dcc25837ef2bb16'),
  ('20261205202204','36339743277ac7e910940756e8d36641'),
  ('20261205202526','1118c0d919e48bf9d0b214ec546af643')
), actual AS (
  SELECT version,md5(array_to_string(statements,E'\n')) AS sql_md5
  FROM supabase_migrations.schema_migrations
), differences AS (
  SELECT coalesce(e.version,a.version) AS version
  FROM expected e FULL JOIN actual a USING(version)
  WHERE e.sql_md5 IS DISTINCT FROM a.sql_md5
)
SELECT NOT EXISTS(SELECT 1 FROM differences) AS ledger_matches,
  (SELECT count(*)=42 FROM actual) AS ledger_count_matches,
  (SELECT count(*)=22 AND bool_and(c.relrowsecurity) FROM pg_class c
     JOIN pg_namespace n ON n.oid=c.relnamespace
     WHERE n.nspname IN ('public','dfm_private','drl_archive') AND c.relkind='r') AS app_rls_matches,
  has_column_privilege('authenticated','public.franchises','regeneration_count','UPDATE') AS original_counter_grant_present,
  NOT has_schema_privilege('service_role','dfm_private','USAGE') AS private_schema_blocked,
  to_regprocedure('public.drl_nrl_player_profiles_read(smallint)') IS NULL AS profile_not_installed,
  has_function_privilege('service_role','public.drl_register_player_photo_asset(jsonb)','EXECUTE') AS original_photo_grant_present;
