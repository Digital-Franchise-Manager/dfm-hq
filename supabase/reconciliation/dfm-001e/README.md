# DFM-001E — Canonical recovery register and reproducible candidate (review only)

Baseline main: da1d8f15b4d9898906859d519cbdd04edec72957. DFM-001D CI run 47820102351 passed, including the expected canonical-chain failure and isolated candidate tests. PR #63 was already merged at task start. No hosted write, merge or deployment authorised.

## Evidence and classifications

- JARVIS: 44 ledger versions; repository: 19 migration files; shared: 15; hosted-only: 29; repository-only: four. All existing canonical files and hosted versions are preserved.
- `manifest.json` records every hosted version's fingerprint, source classification and screening flags (metadata only), and each canonical file's Git blob hash. The candidate plan is explicit and ordered. `verify_and_replay.py` refuses drift, unclassified files and input hash mismatches, and permits replay only in the isolated CI candidate database.
- Exact hosted text for the initial franchise migration is recovered in `historical/`. Two exact newsroom/security texts already exist in DFM-001C. Twelve shared inputs are expected to match after trimming outer whitespace; the rights-removal migration is represented in candidate replay by the DFM-001D catalog-derived final state, not a claim of original DDL recovery. No historical migration is edited. Neither an MD5 nor Git blob fingerprint is a signature or semantic equivalence proof.
- Hosted-only history: Universe, Genesis, AION, unified login and cleanup. The cleanup removed those experimental schemas and two public functions; current catalog has no tables in those schemas. Retain historical statements in the protected hosted ledger; exclude from active candidate. Screening found no obvious UUID/email/secret patterns among the 29, but this is not a complete privacy review. Several contain DML and auth references. Raw retired SQL is deliberately not copied to the public repository.
- Four unapplied November profile drafts remain in canonical files pending an owner-approved supersession strategy. They are excluded from the candidate, not marked applied or deleted.

## Missing photo-assets origin

The read-only ledger search finds only the rights-removal migration referencing the existing photo-assets table; no creation statement in the original 42 recorded versions. A targeted GitHub photo-commit search found the rights-removal recovery commit 2b33e36d167aef4fd9a60989d15b507a7c5b8861 and the separate player-media workflow, but not the original creation SQL. This is a bounded search, not proof no backup exists. The catalog-derived DFM-001D snapshot is still a test substitute, not canonical historical SQL. Do not invent a historical migration ID.

## Player identity correction

Live aggregate verification: 588 archive rows, 588 verified master identities, 588 consistent verified seasonal mappings, zero missing/mismatched source maps. The old ingestion document lists 416 verified season mappings and is stale as of this audit. The proposal now requires both master and seasonal verification and one unique linked archive record. Fixtures cover unverified masters, ambiguous archive matches, unverified season mapping, wrong-season/missing map and mismatched master. Current internal verification does not establish external source accuracy or publication rights.

## Private historical export and release prerequisites

If an authorised operator needs a restricted historical archive, use read-only export of the ledger from JARVIS in an approved private location, not public GitHub. Query:
```sql
SELECT version, name, statements,
       md5(array_to_string(statements, E'\\n')) AS sql_md5
FROM supabase_migrations.schema_migrations
ORDER BY version;
```
Preserve order, original text and version, compare hashes with manifest, inspect literals and dependencies privately, and never execute exported statements. No private export is created by this PR. Do not restore retired experiments.

**Recommendation:** approve a forward-only migration/baseline strategy in a separate review. Existing JARVIS must retain every applied ledger entry; new isolated databases should use a verified baseline and subsequently versioned changes. Before making a canonical migration, confirm original SQL or formally approve a replacement baseline, reconcile unapplied drafts and verify full local Supabase bootstrap and upgrade from live-equivalent schema. Generate new migration IDs using Supabase CLI; do not mark unapplied drafts as applied or replay hosted versions. Snapshot backup/recovery, actual Data API exposure, privilege verification, licensing, authenticated preview and deployment provenance all remain release gates. No hosted changes are authorised. This PR improves reconstruction evidence, but canonical production readiness remains BLOCKED.

## December 8 player-card metadata reconciliation

Both new migrations (`20261208090929` and `20261208092335`) match hosted ledger SQL after outer whitespace trimming. All 42 prior hosted fingerprints match. The logo migration is copied unchanged from PR #82 for candidate parity; no image files, licensing approval or squad assignments are added. Inventory assertions cover the two new private tables and their seed counts and access controls. Canonical production migration release remains BLOCKED.
