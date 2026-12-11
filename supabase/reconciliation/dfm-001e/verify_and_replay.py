"""Review-only migration inventory verification and CI candidate replay."""
import argparse
import hashlib
import json
import os
import re
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[3]
MANIFEST = Path(__file__).with_name("manifest.json")

def blob_sha(data):
    return hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()

def md5(data):
    return hashlib.md5(data).hexdigest()

def verify_preflight(manifest):
    """Keep the review-only SQL inventory aligned with existing canonical evidence."""
    preflight = (ROOT / "supabase/reconciliation/dfm-001f/preflight_read_only.sql").read_text()
    rows = [(x["version"], x["name"], x["sql_md5"]) for x in manifest["hosted_versions"]]
    if len(rows) != len({row[0] for row in rows}):
        raise SystemExit("Duplicate migration version in manifest")
    expected = ",\n".join("  ('%s','%s','%s')" % row for row in rows)
    ledger_block = "WITH expected(version,name,sql_md5) AS (VALUES\n" + expected + "\n), actual AS ("
    if ledger_block not in preflight:
        raise SystemExit("DFM-001F ledger inventory differs from manifest")
    inventory = (ROOT / "supabase/reconciliation/dfm-001d/inventory_assertions.sql").read_text()
    inventory_array = inventory.split("expected text[] := ARRAY[", 1)[1].split("];", 1)[0]
    table_names = re.findall(r"'((?:dfm_private|drl_archive|public)\.[a-z0-9_]+)'", inventory_array)
    if not table_names or len(table_names) != len(set(table_names)):
        raise SystemExit("Invalid DFM-001D application inventory")
    expected_tables = ",\n".join("  ('%s','%s')" % tuple(name.split(".")) for name in table_names)
    if "), expected_tables(schema_name,table_name) AS (VALUES\n" + expected_tables + "\n), actual_tables AS (" not in preflight:
        raise SystemExit("DFM-001F table inventory differs from DFM-001D")
    if f"(SELECT count(*)={len(rows)} FROM actual)" not in preflight or f"(SELECT count(*)={len(table_names)} FROM actual_tables)" not in preflight:
        raise SystemExit("DFM-001F preflight counts differ from inventory")
    print("Verified DFM-001F ledger and table inventory consistency.")

def verify():
    m = json.loads(MANIFEST.read_text())
    verify_preflight(m)
    canonical = {x["path"]: x for x in m["canonical_files"]}
    actual = {str(p.relative_to(ROOT)) for p in (ROOT / "supabase/migrations").glob("*.sql")}
    if actual != set(canonical):
        raise SystemExit("Canonical file inventory changed; review ledger before running")
    for path, record in canonical.items():
        if blob_sha((ROOT / path).read_bytes()) != record["blob_sha"]:
            raise SystemExit(f"Canonical source changed: {path}")
    hosted = {x["version"]: x for x in m["hosted_versions"]}
    repo_versions = {x["version"] for x in canonical.values()}
    shared = set(hosted) & repo_versions
    retired = set(hosted) - repo_versions
    unapplied = repo_versions - set(hosted)
    plan = m["candidate_plan"]
    if len(hosted) != 44 or len(shared) != 15 or len(retired) != 29 or len(unapplied) != 4:
        raise SystemExit("Migration classification changed; review required")
    if [x["version"] for x in plan] != sorted(shared):
        raise SystemExit("Candidate must include shared versions once, in order")
    if {x["version"] for x in m["repository_only"]} != unapplied:
        raise SystemExit("Unapplied drafts not fully classified")
    for x in plan:
        entry = hosted[x["version"]]
        data = (ROOT / x["path"]).read_bytes()
        mode = x["mode"]
        if mode == "exact_hosted_text":
            good = x["path"] == entry["archived_exact_sql"] and md5(data) == entry["sql_md5"] == x["expected_hash"]
        elif mode == "trimmed_text_match":
            good = x["path"] == entry["repository_path"] and md5(data.strip(b" \n\r\t")) == entry["trimmed_md5"] == x["expected_hash"]
        elif mode == "substitute_catalog_final_state":
            good = x["version"] == "20261125121936" and x["path"] == "supabase/reconciliation/dfm-001d/photo_assets_final_state.sql" and blob_sha(data) == x["expected_hash"]
        else:
            good = False
        if not good:
            raise SystemExit(f"Candidate input integrity mismatch: {x['version']}")
    if m["release_gate"] != "BLOCKED":
        raise SystemExit("Unapproved canonical release gate change")
    print("Verified 19 canonical paths, 44 hosted entries, 15 ordered candidate steps, 29 retired and 4 unapplied versions.")
    return plan

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--replay", action="store_true")
    args = parser.parse_args()
    plan = verify()
    if args.replay:
        if (os.environ.get("GITHUB_ACTIONS") != "true" or os.environ.get("PGHOST") != "localhost"
                or os.environ.get("PGDATABASE") != "dfm_readiness_candidate"):
            raise SystemExit("Replay restricted to isolated CI candidate database")
        for step in plan:
            print(f"Candidate step {step['version']}: {step['mode']}", flush=True)
            subprocess.run(["psql", "-X", "-v", "ON_ERROR_STOP=1", "-f", str(ROOT / step["path"])], check=True)
        print("Candidate replay finished; canonical production migration gate remains BLOCKED.")

if __name__ == "__main__":
    main()
