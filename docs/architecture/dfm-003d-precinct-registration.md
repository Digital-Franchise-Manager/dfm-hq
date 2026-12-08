# DFM-003D — Precinct registration sequence (design preview)

Owner decisions: verified account (1), region (2), full name then existing Colour Studio then logo (3), fixed regional precinct selection (4), review (5), establish (6), dashboard (7). Seven regions with three layouts each. No player placement/rotation of buildings or fields. Existing accounts remain unaffected.

This branch stages an ordered authenticated onboarding preview, reusing existing name/palette validation and twelve-type procedural logo renderer. A logo preview is required before choosing a precinct. Changing identity invalidates logo and layout; changing region invalidates layout. The 21 catalogue entries are design-review concepts with three schematic arrangements per region, not 21 final independent 3D masterplans. No new dependency or service.

Release gate: no creation request from this wizard, even if previous build flag is true. Existing RPC does not accept or securely persist a layout or approved logo pack. No hosted SQL, Auth, storage, deployment or existing franchise update. Old service and SQL proposal remain unchanged; do not enable legacy creation RPC before the replacement approved workflow. UI gate is not authorisation.

Before release: individually design and approve all 21 fixed 3D masterplans including rank progression, starter quantities and protected access; reconcile district classifications and bus eligibility; validate region/layout ID and version server-side; allocate starter inventory once under verified owner; publish validated logo assets; enforce fixed coordinates and immutable selection on server; preserve legacy owners; inspect live JARVIS schema and migration ledger; test auth, concurrent retries, mobile rendering and cost. Accessible 2D/list fallback required. Current schematics are not dimensional plans. No generated pack persisted; no real registration completion.

Stacked base PR #75 includes merged #76 and depends on open #68/#69. No main merge or deployment. Rollback: revert feature commit; no hosted data change. Run npm ci and npm run check; verify CI and isolated preview before release.
