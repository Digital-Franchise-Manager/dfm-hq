# DFM-004 — Consolidated release candidate

Status: integration branch only; no production merge, deployment or hosted database changes authorised by this preparation.

## Source and scope
- Production source baseline: e8d092d573791fe36cce30ccd2378d3f72e8fd44 (PR #78 realistic procedural graphics).
- Integrate the full stacked identity/navigation branch 5c9a0d04332838fdb01b8b26ef4271d72fe06bed (PRs #68, #69, #70–77).
- Integrate backup preparation 2720cf6f461941faa484d94569d369db60524348 (PR #67), including synthetic restore checks only.
- Three-way tree comparison: no deleted files, no canonical migration changes, only one overlapping change (readiness runner). Run the synthetic restore rehearsal after Package A and before the separate identity creation proposal. This preserves both test suites without conflating grant expectations. No runtime security restrictions bypassed.
- Preserve the four PR #78 graphics files from main unchanged. No new dependencies or external services.
- PR #57/#58 Blueprint V2 retained on its existing branch, not incorporated: it contains a competing creation route, different starter allocations and a canonical migration not reconciled with the current JARVIS ledger or revised registration. Review reusable pieces separately; do not merge as-is.
- Original feature branches/PRs remain intact. Do not merge the old stack independently over this candidate.

## Release gates
1. Verify npm ci and npm run check on Node 24/npm 12.2.2, all GitHub Actions jobs, disposable SQL tests and clean source diff; no failed check bypass.
2. Confirm current JARVIS backup and compatible isolated restore, migration ledger, forward-only security package, unresolved potential credential exposure and least-privilege grants. Synthetic restore is not production backup. Canonical replay remains blocked. No hosted SQL during this task.
3. Keep franchise establishment disabled. Registration includes 21 schematic concepts only; approved 3D masterplans, layout persistence, final logo publication and atomic starter allocations are separate work. Do not enable VITE_DFM_FRANCHISE_CREATE_ENABLED or legacy creation RPC. Do not imply complete gameplay.
4. Review authentication configuration and allowed redirects on both approved origins, public/publishable key only, email confirmation, PKCE, session verification, recovery, rate limits, quotas, and privacy/caching. No actual signup or hosted Auth changes without approval.
5. Review isolated preview with synthetic identities: mobile navigation, back/forward, direct routes, Classic/Draft data isolation, name/colour/logo and three regional choices, ownership read failure, establishment gate, 3D rendering/camera/selection and mobile fallback. Test both domains after release. No live preview bound to production JARVIS or dfm-api.
6. Confirm Cloudflare free-tier usage, exact existing bindings, build provenance and rollback versions. Use existing Wrangler workflow and pinned reviewed version; no auto-deploy workflow. Follow docs/architecture/dfm-001-deployment.md. Record clean SHA, artifact hashes and version IDs; deploy approved API before frontend if API release is approved. Never overwrite unrelated configuration or disclose credentials.
7. Require explicit owner approval for main merge and separate production deployment, permissions and any hosted changes. No spending. Recheck exact source SHA and CI after merge.
8. Verify /api/v1/health reports matching release identifiers and configuration flags; confirm signed-out/authorised smoke tests and actual visual rendering. A merged PR or successful upload is not deployment proof. If regression occurs, owner-approved rollback to recorded previous Worker versions and recheck; do not reset databases.

## Known limits
No final 21 realistic 3D precincts, no verified mobile browser results, no live backup, no hosted schema changes, no production activation or end-to-end registration in this candidate. PR #57/#58 and any advanced features are retained, not deleted. Release preparation is not release approval.
