#!/usr/bin/env bash
# CI only; never a hosted database.
set -euo pipefail
if [[ "${GITHUB_ACTIONS:-}" != "true" || "${PGHOST:-}" != "localhost" || "${PGDATABASE:-}" != "dfm_readiness_candidate" ]]; then
  echo "Refusing test outside disposable candidate" >&2; exit 1
fi
package=supabase/reconciliation/dfm-001f/proposed/security_package_a.sql
log=$(mktemp)
modified=$(mktemp)
trap 'rm -f "$log" "$modified"' EXIT
p=(psql -X -v ON_ERROR_STOP=1)
# Use a disposable clone so granting/revoking drift does not leave column ACL artifacts in candidate.
createdb -h localhost -U postgres -T dfm_readiness_candidate dfm_drift_test
PGDATABASE=dfm_drift_test "${p[@]}" -c 'GRANT UPDATE (primary_name) ON public.franchises TO anon'
if PGDATABASE=dfm_drift_test "${p[@]}" -f "$package" >"$log" 2>&1 || ! grep -Fq 'DFM-001G baseline column privilege drift' "$log"; then
  cat "$log"; echo 'Expected drift refusal missing' >&2; exit 1
fi
python3 - "$package" "$modified" <<'PY'
import sys
from pathlib import Path
source = Path(sys.argv[1]).read_text()
assert source.rstrip().endswith("COMMIT;")
Path(sys.argv[2]).write_text(source.rstrip()[:-len("COMMIT;")] + "DO $$ BEGIN RAISE EXCEPTION 'DFM-001G forced rollback'; END $$;\nCOMMIT;\n")
PY
if "${p[@]}" -f "$modified" >"$log" 2>&1 || ! grep -Fq 'DFM-001G forced rollback' "$log"; then
  cat "$log"; echo 'Expected late failure missing' >&2; exit 1
fi
"${p[@]}" <<'SQL'
DO $$ BEGIN
 IF NOT has_column_privilege('authenticated','public.franchises','regeneration_count','UPDATE')
 OR NOT has_table_privilege('authenticated','public.franchises','DELETE')
 OR NOT has_function_privilege('service_role','public.drl_register_player_photo_asset(jsonb)','EXECUTE')
 OR EXISTS (SELECT 1 FROM pg_attribute WHERE attrelid='public.franchises'::regclass AND attnum>0 AND NOT attisdropped AND attacl IS NOT NULL)
 THEN RAISE EXCEPTION 'Rollback failed to restore baseline grants'; END IF;
END $$;
SQL
echo 'DFM-001G drift refusal and late-failure rollback verified'
