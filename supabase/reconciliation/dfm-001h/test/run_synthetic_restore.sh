#!/usr/bin/env bash
# Synthetic CI only. Never read or restore a hosted JARVIS database.
set -euo pipefail
umask 077
if [[ "${GITHUB_ACTIONS:-}" != "true" || "${PGHOST:-}" != "localhost" || "${PGDATABASE:-}" != "dfm_readiness_candidate" || "${PGUSER:-}" != "postgres" ]]; then
  echo "Refusing backup rehearsal outside disposable candidate" >&2
  exit 1
fi
# Explicit loopback connection and fresh target. No remote credentials or URI.
export PGHOST=localhost PGPORT=5432 PGUSER=postgres
unset PGSERVICE PGSERVICEFILE PGHOSTADDR PGOPTIONS
p=(psql -X -v ON_ERROR_STOP=1)
scratch=$(mktemp -d)
trap 'rm -rf -- "$scratch"' EXIT
root=supabase/reconciliation/dfm-001h
"${p[@]}" -f "$root/test/seed_backup_fixture.sql"
"${p[@]}" -At -f "$root/test/restore_evidence.sql" > "$scratch/before.txt"
pg_dump --format=custom --file="$scratch/synthetic.dump" --dbname=dfm_readiness_candidate
test -s "$scratch/synthetic.dump"
(cd "$scratch" && sha256sum synthetic.dump > SHA256SUMS && sha256sum -c SHA256SUMS)
pg_restore --list "$scratch/synthetic.dump" > "$scratch/archive_inventory.txt"
createdb --template=template0 dfm_backup_restore_test
pg_restore --exit-on-error --single-transaction --dbname=dfm_backup_restore_test "$scratch/synthetic.dump"
PGDATABASE=dfm_backup_restore_test "${p[@]}" -At -f "$root/test/restore_evidence.sql" > "$scratch/after.txt"
diff -u "$scratch/before.txt" "$scratch/after.txt"
# Confirm the restored owner's row is visible and protected fields remain denied.
PGDATABASE=dfm_backup_restore_test "${p[@]}" <<'SQL'
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000900',false);
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM public.franchises WHERE primary_name='Existing' AND regeneration_count=3)
 THEN RAISE EXCEPTION 'Restored owner cannot read franchise'; END IF;
 BEGIN
   UPDATE public.franchises SET regeneration_count=99;
   RAISE EXCEPTION 'Restored protected field writable';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
SQL
echo 'DFM-001H synthetic PostgreSQL dump/restore and permission evidence matched; real JARVIS recovery remains unverified.'
