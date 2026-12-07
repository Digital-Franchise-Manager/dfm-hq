# DFM-001H — Private backup and recovery preparation

Baseline main: 6c99aa4791138ab0ac7b87e3062b1ba787ade392. PR #66 CI 47822913041: all five jobs passed. Owner confirmed Data API private schemas excluded and Free Plan scheduled backups unavailable. Read-only inventory at preparation: 35,509,939 database bytes, 42 migration entries, one account, zero franchises, 1,106 master players, 588 2026 archive rows, one bucket, zero Storage objects, zero photo asset rows. These are aggregate observations, not a backup.

## Status and boundary

No real backup was created or downloaded. The connected tools do not provide a private dump/download path. The owner must use a trusted computer and encrypted private local storage; never public GitHub, CI artifacts, chat, SQL Editor output containing private rows, or an unencrypted shared folder. Do not reset credentials, create a hosted project, change settings or incur charges. Production restore is expressly prohibited. Keep at least two encrypted copies in separate owner-controlled locations if available within existing resources.

## Owner procedure (private workstation)

Use Supabase CLI and Docker on a trusted computer, following the official [backup and restore guide](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore). Check installed version and `supabase db dump --help` before proceeding; verify compatible flags. Use JARVIS Dashboard > Connect > Session pooler (port 5432), or direct connection if supported. Use existing database password; never send credentials to chat. Enter the complete connection URL privately, with proper URL encoding, via a hidden terminal prompt; avoid shared machines, terminal recording, shell tracing, and command logs. The CLI uses the URL in process arguments; a trusted single-user machine is necessary. Require TLS (SSL mode require or stronger with trusted certificate). Do not use transaction pooler or service-role API key as DB credentials.

In a Bash terminal, choose an existing encrypted directory **outside the repository**; enter it before running these commands. Do not proceed if any command fails. Export close together during a quiet interval; separate dumps are not guaranteed to share a transaction snapshot. If changes occur, repeat in a coordinated read-only/maintenance window only with owner approval; no maintenance change authorised here.

```bash
set -euo pipefail
umask 077
supabase --version
supabase db dump --help
backup_dir="jarvis-$(date -u +%Y%m%dT%H%M%SZ)"
mkdir "$backup_dir"
cd "$backup_dir"
read -r -s -p 'JARVIS database connection URL: ' JARVIS_DB_URL
printf '\n'
trap 'unset JARVIS_DB_URL' EXIT
supabase db dump --db-url "$JARVIS_DB_URL" -f roles.sql --role-only
supabase db dump --db-url "$JARVIS_DB_URL" -f schema.sql
supabase db dump --db-url "$JARVIS_DB_URL" -f data.sql --use-copy --data-only -x 'storage.buckets_vectors' -x 'storage.vector_indexes'
supabase db dump --db-url "$JARVIS_DB_URL" -f history_schema.sql --schema supabase_migrations
supabase db dump --db-url "$JARVIS_DB_URL" -f history_data.sql --use-copy --data-only --schema supabase_migrations
unset JARVIS_DB_URL
for file in roles.sql schema.sql data.sql history_schema.sql history_data.sql; do test -s "$file"; done
sha256sum roles.sql schema.sql data.sql history_schema.sql history_data.sql > SHA256SUMS
sha256sum -c SHA256SUMS
```

On macOS use `shasum -a 256` and `shasum -a 256 -c SHA256SUMS` instead. Checksums verify bytes, not completeness. Keep files encrypted at rest; never upload. Compare inventory before and after and record a UTC timestamp, source version, tool versions and counts privately. The official data dump excludes some managed vector tables; verify whether any excluded objects contain records before certifying coverage. Inspect custom auth/storage triggers, policies, extensions and publications separately; standard Supabase internals are filtered. Do not assume standard CLI dump includes all project configuration, secrets, Vault keys, or Storage bytes. Record separate private recovery requirements for settings, Auth provider configuration, Edge Function deployment, encryption keys, DNS and Cloudflare configuration (never secret values in Git). As of inspection no Storage objects exist; recheck at backup time, and securely export any objects separately if present. Historical SQL is sensitive and must stay private.

## Restore rehearsal

Real restore requires a fresh isolated, local compatible Supabase stack (PostgreSQL 17 and compatible Auth/Storage versions), no JARVIS connection, no outgoing email/webhooks, no public network exposure, and protected local storage. Inspect official restore instructions and adapt to local stack version. Verify dump checksums, then restore roles, schema and data in a transaction with stop-on-error, preserving managed objects and separate migration history. Use only the isolated local connection, explicitly verify host/database; never run against JARVIS. Do not blindly restore managed schema changes, replay historical migrations, disable production RLS, drop roles or overwrite existing data. Handle migration ledger separately; compare all 42 version fingerprints rather than executing their historical SQL. Verify exact aggregate counts, key constraints, RLS, protected ACLs, sequence values, source mappings, account preservation and synthetic authenticated smoke tests. Check storage object completeness and settings recreation separately. Only report restore passed after evidence. Full private dump and local restore remain owner-environment tasks.

## CI rehearsal

`test/run_synthetic_restore.sh` executes only inside the existing loopback disposable candidate. It creates explicitly synthetic ledger records and a private bucket fixture, dumps the PostgreSQL database, checks SHA-256, restores to a separate fresh disposable database, compares stable row contents and ACL evidence and tests owner read/forbidden write. No production data or credentials, no uploaded artifacts. Test uses raw pg_dump for disposable PostgreSQL, not the real Supabase CLI filtered backup path. Same CI cluster roles are reused; actual role restoration, managed Auth/Storage integration, full JARVIS dump and actual Supabase restore are **not** verified by this test.

## Release decision

Package A remains BLOCKED until private backup creation and isolated real restore are verified, forward-only migration method approved, and authenticated preview confirmed. Owner may supply redacted counts/checksum verification summary only, never the backup or connection URL. No hosted changes, merge, spend or production restore authorised.
