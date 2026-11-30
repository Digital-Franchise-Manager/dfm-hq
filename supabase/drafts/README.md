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

Do not manually re-apply `20261117024400_create_franchises_and_public_profiles`;
it is already applied in the live project and is restored only to repair Git
migration history.

## Live migration-history reconciliation — 2026-11-30

A read-only inspection of the connected JARVIS project confirmed these nine
migration versions are recorded as applied remotely:

- `20261117024400_create_franchises_and_public_profiles`
- `20261117194130_security_baseline_lockdown`
- `20261117194151_public_franchise_profiles_projection`
- `20261119171617_create_private_drl_nrl_players_archive`
- `20261119184757_split_drl_player_archive_by_season_and_add_master`
- `20261119185151_verify_cross_season_drl_player_identities`
- `20261119185251_isolate_conflicting_player_identity_source_records`
- `20261125121936_remove_photo_usage_rights_enforcement`
- `20261129015834_create_drl_archive_season_datasets`

Only the first three migration source files are currently present in the
repository's `supabase/migrations/` directory. The six later versions are
recorded as applied in JARVIS but their corresponding source files are absent
from the repository.

**Do not invent placeholder migrations, replay these versions, repair the
remote migration ledger, or apply new hosted migrations until the exact SQL
definitions and resulting schema have been recovered and reviewed.** This
source-history gap must be resolved first so a future clean database rebuild
and the live project cannot silently diverge.

This is a source-control reconciliation issue, not evidence that the live
database should be reset. Do not run `db reset --linked` or otherwise reset
the hosted project.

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
