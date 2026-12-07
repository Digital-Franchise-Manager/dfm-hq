"""Review-only migration inventory verification and CI candidate replay."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[3]
MANIFEST = Path(__file__).with_name("manifest.json")

def blob_sha(data):
    return hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()

def md5(data):
    return hashlib.md5(data).hexdigest()

def verify():
    m = json.loads(MANIFEST.read_text())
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
    if len(hosted) != 42 or len(shared) != 13 or len(retired) != 29 or len(unapplied) != 4:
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
    print("Verified 17 canonical paths, 42 hosted entries, 13 ordered candidate steps, 29 retired and 4 unapplied versions.")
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
