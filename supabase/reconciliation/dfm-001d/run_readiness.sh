#!/usr/bin/env bash
# Only the isolated GitHub Actions PostgreSQL service; never a hosted database.
set -euo pipefail
if [[ "${GITHUB_ACTIONS:-}" != "true" || "${PGHOST:-}" != "localhost" || "${PGDATABASE:-}" != "dfm_readiness_test" ]]; then
  echo "Refusing to run outside the isolated readiness CI service" >&2
  exit 1
fi
root=supabase/reconciliation/dfm-001d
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
for f in "$migrations"/*.sql; do
  case "$(basename "$f")" in
    20261123090000_*|20261123100000_*|20261123120000_*|20261123130000_*) continue ;;
    20261125121936_*) "${psql_cmd[@]}" -f "$root/photo_assets_final_state.sql"; continue ;;
    *) "${psql_cmd[@]}" -f "$f" ;;
  esac
done
"${psql_cmd[@]}" -f "$root/inventory_assertions.sql"
for f in supabase/reconciliation/dfm-001c/proposed/franchise_field_permissions.sql supabase/reconciliation/dfm-001c/proposed/player_profile_read.sql supabase/reconciliation/dfm-001c/proposed/quarantine_photo_registration.sql; do
  "${psql_cmd[@]}" -f "$f"
done
"${psql_cmd[@]}" -f "$root/security_full_schema.sql"
echo 'Candidate structure and proposal assertions passed; canonical migration gate remains BLOCKED.'
