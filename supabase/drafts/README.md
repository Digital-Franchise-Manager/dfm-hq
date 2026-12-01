# DRL persistence migration drafts

The files in this directory are design drafts and must not be applied directly.

## Required generation sequence

1. Validate `drl_mode_persistence.sql` and `drl_mode_persistence_rpc.sql`
   together against a disposable local PostgreSQL 17 / Supabase stack.
2. Run the security and integration SQL tests under
   `supabase/tests/database/`.
3. Generate the registered migration filename using
   `supabase migration new drl_mode_persistence`.
4. Remove the outer `BEGIN;` and `COMMIT;` from both draft files, then place
   all schema and RPC statements inside one transaction in the generated
   migration. This ensures the schema and RPC layer succeed or fail together.
5. Review the exact diff and run repository CI.
6. Obtain separate approval before applying any migration to hosted JARVIS.

## Live JARVIS migration-history reconciliation — 2026-12-02

A read-only inspection of the live JARVIS migration ledger confirmed these
eleven migration versions are recorded as applied:

- `20261117024400_create_franchises_and_public_profiles`
- `20261117194130_security_baseline_lockdown`
- `20261117194151_public_franchise_profiles_projection`
- `20261119171617_create_private_drl_nrl_players_archive`
- `20261119184757_split_drl_player_archive_by_season_and_add_master`
- `20261119185151_verify_cross_season_drl_player_identities`
- `20261119185251_isolate_conflicting_player_identity_source_records`
- `20261125121936_remove_photo_usage_rights_enforcement`
- `20261129015834_create_drl_archive_season_datasets`
- `20261201154949_create_1998_nrl_player_season_archive`
- `20261201163100_create_historical_player_season_and_fantasy_positions`

Eight of those applied migrations had no corresponding SQL source file in the
repository. Their exact SQL statements were recovered read-only from
`supabase_migrations.schema_migrations.statements` in JARVIS and restored
under their original versioned filenames in `supabase/migrations/`. The
recovered files are:

- `20261119171617_create_private_drl_nrl_players_archive.sql`
- `20261119184757_split_drl_player_archive_by_season_and_add_master.sql`
- `20261119185151_verify_cross_season_drl_player_identities.sql`
- `20261119185251_isolate_conflicting_player_identity_source_records.sql`
- `20261125121936_remove_photo_usage_rights_enforcement.sql`
- `20261129015834_create_drl_archive_season_datasets.sql`
- `20261201154949_create_1998_nrl_player_season_archive.sql`
- `20261201163100_create_historical_player_season_and_fantasy_positions.sql`

The following four migration files are present in GitHub but are not recorded
as applied in the live JARVIS migration ledger at the time of this inspection:

- `20261123090000_add_private_drl_nrl_player_profiles.sql`
- `20261123100000_add_drl_player_profiles_read_rpc.sql`
- `20261123120000_add_drl_player_media_workflow.sql`
- `20261123130000_add_drl_player_card_milestones.sql`

Treat those four files as pending/unreconciled. Do not apply them or mark them
as applied as part of this recovery task. Their intended status and ordering
must be reviewed separately before any future migration operation.

**Do not replay any of the eleven already-applied versions, invent placeholder
migrations, rewrite the remote migration ledger, reset the hosted project, or
apply new hosted migrations as part of source-history recovery.** This work
restores the repository's record of what has already happened; it does not
change the live database.

## Design boundary

- All 14 mode-specific tables remain inside `dfm_private`.
- Classic and Draft have separate tables and separate server-only RPC wrappers
  for both writes and reads.
- The 20 `public.dfm_*` wrappers grant EXECUTE only to `service_role`;
  wrappers are not executable by PUBLIC, anon or authenticated.
- No API role receives direct access to the private schema or its tables.
- No service-role credential, database password or privileged URL belongs in
  source code or browser-visible configuration.
- The server adapter receives a preconfigured RPC executor from trusted server
  composition; it does not construct or expose credentials.
- No paid service or Cloudflare resource is required.
