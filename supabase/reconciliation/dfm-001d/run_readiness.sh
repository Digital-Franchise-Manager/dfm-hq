#!/usr/bin/env bash
# Only the isolated GitHub Actions PostgreSQL service; never a hosted database.
set -euo pipefail
if [[ "${GITHUB_ACTIONS:-}" != "true" || "${PGHOST:-}" != "localhost" || "${PGDATABASE:-}" != "dfm_readiness_test" ]]; then
  echo "Refusing to run outside the isolated readiness CI service" >&2
  exit 1
fi
root=supabase/reconciliation/dfm-001d
python3 supabase/reconciliation/dfm-001e/verify_and_replay.py
migrations=supabase/migrations
psql_cmd=(psql -X -v ON_ERROR_STOP=1)
"${psql_cmd[@]}" -c 'CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN;'
"${psql_cmd[@]}" -f "$root/managed_fixtures.sql"
# Run the existing ordered migration chain until the documented missing-object error.
# A pass here is evidence of the blocker, not evidence of a clean canonical replay.
log="$(mktemp)"
trap 'rm -f "$log"' EXIT
failed=""
for f in "$migrations"/*.sql; do
  if ! "${psql_cmd[@]}" -f "$f" >"$log" 2>&1; then
    failed="$(basename "$f")"
    cat "$log"
    break
  fi
done
if [[ "$failed" != "20261125121936_remove_photo_usage_rights_enforcement.sql" ]] ||
   ! grep -Fq 'relation "dfm_private.drl_nrl_player_photo_assets" does not exist' "$log"; then
  echo "Canonical replay behavior changed; review the migration readiness plan (failure: $failed)" >&2
  exit 1
fi
echo 'EXPECTED BLOCKER reproduced: canonical migration chain is not clean.'
# A second empty DB reconstructs the current application structure using the
# shared applied SQL versions, excluding four unapplied drafts and representing
# the missing photo origin + rights-removal final state with catalog evidence.
createdb -h localhost -U postgres dfm_readiness_candidate
export PGDATABASE=dfm_readiness_candidate
"${psql_cmd[@]}" -f "$root/managed_fixtures.sql"
python3 supabase/reconciliation/dfm-001e/verify_and_replay.py --replay
"${psql_cmd[@]}" -f "$root/inventory_assertions.sql"
# Reject drift and rehearse transaction failure before the actual package.
bash supabase/reconciliation/dfm-001g/test_failure_paths.sh
# Package A: upgrade pre-existing synthetic data without installing the publication RPC.
"${psql_cmd[@]}" -f supabase/reconciliation/dfm-001f/test/seed_existing.sql -f supabase/reconciliation/dfm-001f/proposed/security_package_a.sql -f supabase/reconciliation/dfm-001f/test/assert_preservation.sql
# Package B is tested separately, not included in Package A or authorised for release.
"${psql_cmd[@]}" -f supabase/reconciliation/dfm-001c/proposed/player_profile_read.sql
"${psql_cmd[@]}" -f "$root/security_full_schema.sql"
# Rehearse restoring Package A before the separate identity proposal alters grants.
bash supabase/reconciliation/dfm-001h/test/run_synthetic_restore.sh
"${psql_cmd[@]}" -f supabase/reconciliation/dfm-003b/test/auth_fixtures.sql -f supabase/reconciliation/dfm-003b/proposed/create_franchise.sql -f supabase/reconciliation/dfm-003b/test/creation_security.sql
echo 'Candidate structure, synthetic backup rehearsal and proposal assertions passed; canonical migration gate remains BLOCKED.'
