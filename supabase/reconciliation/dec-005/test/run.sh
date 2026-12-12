#!/usr/bin/env bash
set -euo pipefail
if [[ "${GITHUB_ACTIONS:-}" != true || "${PGHOST:-}" != localhost || "${PGDATABASE:-}" != dfm_dec005_test || "${PGUSER:-}" != postgres || -n "${PGSERVICE:-}" ]]; then
  echo 'Refusing to run outside isolated DEC-005 CI' >&2; exit 1
fi
root=supabase/reconciliation/dec-005
psql -X -v ON_ERROR_STOP=1 -f "$root/test/fixture.sql" -f "$root/proposed/bootstrap.sql" -f "$root/test/security.sql" -f "$root/test/integrity.sql"
echo 'DEC-005 synthetic foundation security and integrity assertions passed; hosted rebuild remains BLOCKED.'
