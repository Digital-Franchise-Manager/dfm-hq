# DFM-001F — Forward-only baseline and release preparation (review only)

Baseline main: 887496caf68cb01a0f189a3cd707fdde36c4febb. PR #64 CI 47821235719 passed all five jobs; merged before this assignment. Historical read-only inspection: 42 ledger fingerprints unchanged; 22 application tables all RLS; 1 account, 0 franchises, 1,106 master players, 588 2026 archive rows and zero photo asset rows. No hosted SQL changes, production changes, merge or spend authorised.

## Two paths, not one migration replay

**Fresh isolated database:** DFM-001E manifest and verified replay plan are the reproducible candidate. The plan intentionally excludes four unapplied drafts and 29 retired versions, and substitutes the catalog-derived photo table for the missing origin. DFM-001D diagnostic remains in CI. This is a disposable PostgreSQL candidate, not a clean production Supabase baseline. A new actual local Supabase stack must be verified before adoption.

**Existing JARVIS:** never run the candidate replay against it. Preserve all 44 applied versions and current records. Use only newly reviewed forward changes. Do not run linked db pull (it can alter migration history), db push, repair, reset, or migration replay while ledger drift remains. Read-only preflight checks exact version, name and SQL fingerprints, exact application table identities and RLS, and observed security conditions; stop on false/error. Recheck full catalog, exposure, grant ownership, backup availability and application compatibility before approval.

Current reconciliation (11 December 2026): 44 hosted migration versions, names and SQL fingerprints match DFM-001E; 24 application tables match DFM-001D and all have RLS enabled. The preflight is review-only. The existing migration readiness CI verifies its inventories against both sources. Production remains blocked.

## Proposed release packages

A — `proposed/security_package_a.sql`: atomic transaction combining existing franchise column restrictions and photo registration quarantine. Short lock/statement timeouts; baseline and postcondition checks; no data DML. No new profile RPC. CI seeds existing synthetic rows, runs package A, compares full row snapshots, checks legitimate owner read and protected lock denial, then runs independent profile proposal and existing security tests. Not a migration yet; no hosted execution.

B — `supabase/reconciliation/dfm-001c/proposed/player_profile_read.sql`: separate release only after independent data publication rights, secure service integration, rate limits, source verification and authenticated preview. Media, statistics and achievements stay unavailable until independently verified. Existing private schema remains closed.

Franchise direct deletion is intentionally denied by package A; confirm the owner's lifecycle/recovery design and all client write payloads (including legacy clients) before release. Inspected current App, DFMDash and franchise service source did not show direct franchise insert/update calls; this does not prove end-to-end compatibility. Quarantining photo registration intentionally makes ingestion unavailable until a replacement is approved. Never widen schema usage to restore it.

## Release gates — all must be evidenced
1. Latest PR CI and reviewed source hashes.
2. Explicit owner baseline/supersession decision for the four unapplied drafts and 29 retired records; no history deletion or false applied markers. Recover original photo creation if available, otherwise formally approve replacement baseline for fresh environments.
3. Full local Supabase bootstrap and upgrade rehearsal, catalog/grant comparison, actual API exposure and authenticated smoke tests. Verify backups/recovery with existing free tier; no expenditure without approval.
4. Read-only hosted preflight matching the 44-version snapshot and fresh evidence of exact affected ACLs, owner/function definitions and dependency inventory. Do not apply if drift.
5. Generate a new migration with reviewed Supabase CLI in local environment, review its exact SQL and checksums. Establish a supported forward-only release procedure that does not accidentally replay pending history; obtain separate owner approval for merge, hosted SQL, and deployment. A successful test is not approval.
6. After approved release, verify expected new migration only, unchanged protected data, secure ownership and revoked RPC access, then authenticated UI smoke tests.

Rollback: capture exact original grants and current backup/recovery capability before any change; transaction failure rolls back all package A changes. After commit, prefer fail-closed and forward correction; restoring browser write/deletion grants reintroduces the vulnerability and requires a separate explicit decision. No automatic rollback, reset, data delete or ledger repair. Production release is BLOCKED pending these gates. Reference: https://supabase.com/docs/guides/local-development/cli-workflows (linked db pull can record a baseline as applied; not authorised here).
