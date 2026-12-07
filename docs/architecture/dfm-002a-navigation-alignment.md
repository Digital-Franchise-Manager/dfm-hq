# DFM-002A — Website and repository alignment (first navigation slice)

Baseline main: 6c99aa4791138ab0ac7b87e3062b1ba787ade392. PR #67 remains open; manual backup and actual restoration deferred by owner, not waived. No hosted database, Cloudflare deployment, credential, permission, cost or main changes authorised.

## Verified repository and hosting observations

- frontend/src/main.tsx renders App. App previously bypassed existing DFMDash and showed only Franchise HQ and Classic entry buttons. DrlDashboard and DRLWDashboard existed but were unreachable from this root.
- Both digitalfranchisemanager.com and drl.digitalfranchisemanager.com route to dfm-hq Worker. Read-only Cloudflare metadata: site deployment 991b63b6-cacd-468d-b579-fad2c1a2185b, version b8f77144-344a-4f70-b6b1-caea9729c449, 100%, created 2026-12-07T12:54:42.948444Z. Binding names ASSETS, CF_VERSION_METADATA, DFM_API. API deployment 73714f1d-6e4e-49d1-8cb3-e578349e2467, version 08d07edc-3c44-43cf-96e1-59fec0710122. No verified source SHA. Public site/health retrieval failed in inspection tool; actual rendering, gateway health and deployed commit remain unverified. No claim of production parity.
- Existing Worker SPA fallback and /api routing remain untouched.

## Implemented top-level route map

| Path | Existing destination | State |
| --- | --- | --- |
| / (also /dashboard) | DFMDash | navigation foundation |
| /newsroom | DFMExperience Newsroom | content service disconnected |
| /franchise-hq | existing FranchiseDevelopment via DFMExperience | local preview only |
| /drl | DrlDashboard | competition hub |
| /drl/classic-cup | DRLClassicCup | MVP priority, services incomplete |
| /drl/draft-premiership | DRLDraftPremiership | deferred gameplay, archive retained |
| /drlw | DRLWDashboard | deferred gameplay, independent preview |

Use same route map on both existing domains; no host-specific redirect introduced. Browser history and refresh at top-level routes supported by existing SPA fallback (actual hosted refresh still needs testing). Existing Classic, Draft, DRLW and facility modules retained. No new dependencies or database access. Unknown route shows recovery link, not fake content. Navigation grants no authority; future authenticated pages require server-side access checks. Existing user rank, news, roster, construction and account placeholders remain explicitly disconnected or local preview. The existing 3D development preview is preserved, not the approved 2D MVP.

## Sitemap follow-up (not implemented)

First slice maps DFM dashboard, Newsroom, Franchise HQ, DRL Classic and Draft. Owner's sitemap includes deeper franchise overview, management (competitions/finances/staff), development (grounds/facilities/assets), settings, Classic newsroom/roster/marketplace/leagues/rankings, active/create/join league flows and league-specific news/chat/roster/market/fixture/standings/awards/settings; Draft league-specific newsroom/chat/roster/fixture/standings/market (F2F/RFA/FA)/settings. Retain mode isolation and existing league selection; do not fabricate league IDs or implement new routes without actual service/ownership checks. Full sitemap approval and detailed route mapping are follow-up scope. Existing in-module navigation stays intact; top-level routes only are URL-addressable now.

## Verification and release

CI existing npm ci, npm run check, DRL engine and SQL jobs plus route unit tests. Real Android/desktop browser smoke tests required: root, each top-level route refresh, browser back/forward, drawer keyboard and touch, module exit, unknown route, API health/session separately. No authenticated preview performed. Do not deploy while backup recovery, potential credential exposure assessment, hosted Package A, canonical forward migration and release approval are outstanding. Rollback before release is reverting the focused feature branch/PR only; no database changes. After approved future deployment, restore prior verified Worker version per deployment runbook if needed. No automatic release.
