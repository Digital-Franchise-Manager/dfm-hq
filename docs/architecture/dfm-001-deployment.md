# DFM-001 — Secure API integration and deployment traceability

Status: proposed feature-branch implementation; production has not been changed.

## Scope and architecture

- `frontend/cloudflare/worker.ts`: same-origin GET gateway for /api/v1/health and /api/v1/session, forwarding only Authorization, Origin and Cloudflare connection IP. No cookies or client-provided identity headers.
- `frontend/cloudflare/wrangler.jsonc`: DFM_API service binding to dfm-api and Worker version metadata. Existing assets and SPA handling remain.
- `apps/api/src/worker.ts`: canonical API Worker source; `apps/api/wrangler.jsonc` preserves existing rate-limit namespace 19001 (30 requests per 60 seconds per Cloudflare location). Both exact DFM origins are allowed. The existing standalone worker.mjs remains compatible for legacy rollback only; use the TypeScript entrypoint for future builds.
- The health response reports the API Git commit and Cloudflare version ID; the gateway adds X-DFM-Web-Commit and X-DFM-Web-Version. Missing metadata is explicitly unknown/null. Health is configuration visibility, not proof of database connectivity.
- Existing /api/drl/nrl/players endpoint remains in the website Worker, with missing URL configuration handled safely. Moving it and provisioning privileged credentials are blocked on live RPC/schema, licensing and subrequest quota review. No new privileged credentials are required for this assignment.
- Existing Supabase login, data, routes and gameplay remain intact; no migration or hosted changes are included.

## Validation and traceability

Run from a clean checkout of the reviewed commit using Node 24 and npm 12.2.2:

```sh
git status --porcelain
git rev-parse HEAD
npm ci
npm run check
```

Confirm git status is empty before building; record full SHA and successful CI run.
Use an explicitly reviewed/pinned Wrangler version (>=4.36.0 for ratelimits); it is not currently a project dependency. Validate config with dry-run builds only, not uploads. No automatic deploy workflow is introduced.

Before any hosted change, confirm the account, current Worker bindings and versions, isolated non-production Supabase/Worker resources, free-tier quotas, and separate owner approval. Never bind a preview to production JARVIS or production dfm-api. The production config is not a preview configuration. Preview requires explicit separate names, rate-limit namespace, allowed origin and bindings; do not run preview against the production config. Use synthetic test identities and no production data.

For an approved future deployment, record the clean checkout SHA as DFM_GIT_SHA on **both** Workers via Wrangler `--var DFM_GIT_SHA:<full SHA>` and version message/tag, after reviewing effective configuration and existing variables. Preserve the API SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY via the existing environment configuration (keep_vars); never commit keys. Build frontend/dist from the same checkout, deploy the API before the website, and record each resulting version ID and release SHA. Do not execute these steps without separate approval. A variable is an operator-supplied assertion, not cryptographic proof of build provenance; retain build logs and artifact hashes for verification.

## Smoke checks (isolated preview first)

- GET /api/v1/health: JSON 200, authConfigured and rateLimitConfigured true; both recorded commit/version identifiers match the approved build and deployment records.
- GET /api/v1/session without bearer or with invalid bearer: 401; with valid test-user JWT: 200 and only the verified user identity. No cache and no token logging.
- Cross-origin gateway requests: 403; POST: 405; unknown /api routes: 404; absent service/rate limit: 503; exhausted limit: 429.
- Both DFM domains, SPA navigation, PWA and existing auth/player-profile flows are regression checked. An authenticated player-profile failure remains a separate release blocker if the legacy RPC is required.
- Check CI, Cloudflare logs, and database access constraints. CI unit mocks do not prove hosted connectivity.

## Rollback

Before release record current deployments, effective binding settings and routing, and confirm rollback access. If the gateway or session integration regresses, revert the website Worker to its recorded previous version first, then the API Worker, after owner approval. Recheck routes, auth and cache headers; restore configuration if a version rollback does not restore it. No database reset or migration rollback is implied. No production deployment is authorised by this PR.

Audit baseline: GitHub 09f10c133288ede662e0686fe2761121f0f0bf7d; website version 0040580d-ad90-42aa-a420-a35df6d1bd1b; API version 08d07edc-3c44-43cf-96e1-59fec0710122. These version IDs were observed before implementation; their source equivalence is unverified.
