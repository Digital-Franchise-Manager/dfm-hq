# DFM Blueprint V2 delivery checklist

Baseline: `ed05a9e1bf8f3e587f9a793e60c1a12a31baa14e` on `main`. This is a source inventory, not a production audit. GitHub, Cloudflare and Supabase remain the only service platforms. The 30 December 2026 target is conditional on V2 release gates.

| Priority | Current path and evidence | Next acceptance gate |
| --- | --- | --- |
| P0: canonical workspace | `frontend/` is `@dfm/web` in root `package.json`, `tsconfig.json` and the CI build; `apps/web/` is absent. `frontend/cloudflare/worker.ts` is the configured Worker. `apps/api/src/index.ts` is a shared application handler, not a competing runtime. | From a clean checkout, run `npm ci` and `npm run check` on Node.js 24 with npm 12.2.2. Keep the existing path and build; do not duplicate the frontend. |
| P0: NRL player API contract | Worker calls `drl_nrl_player_profiles_read`; migrations `20261123100000`, `20261123120000` and `20261123130000` describe successive RPC shapes. The latest checked-in version supplies club, career totals and cards; deployment is unverified. | Validate RPC results before mapping/signing; verify the migration ledger and test the live-equivalent RPC in a disposable Supabase project or local test database before production. |
| P0: authenticated API and starting franchise | `apps/api/src/index.ts` returned 501 at the baseline; this branch adds read-only session identity and a versioned player feed. `supabase/migrations/20261117024400_create_franchises_and_public_profiles.sql` is a starting point, not proof of complete onboarding. | Use one route registry, verify JWTs and ownership, and prove one retry-safe transaction creates a club, venue and virtual wallet. |
| P1: private/public boundaries | Public branding projection and its SQL checks exist under `supabase/migrations/` and `supabase/tests/database/`. DRL membership/engine tests run separately; [PR #54](https://github.com/Digital-Franchise-Manager/dfm-hq/pull/54) is not assumed merged or deployed. | Verify migration history and role grants against a disposable Supabase environment; test own, other and anonymous access. Keep live migrations separately approved. |
| P1: stadium and fantasy gameplay | Franchise HQ 3D scene is in `frontend/src/components/dfm/FranchisePrecinct3D.tsx`; mode engines sit under `backend/dfm/sports/drl/{classic,draft}/`. These do not prove authoritative stadium, scoring, pricing or waiver persistence. | Prove the grid-based build/spend/upgrade flow and Classic and Draft isolation with deterministic, versioned rules and server-side transactions. Preserve the existing 3D view separately. |
| P1: CEO and AI operations | No dedicated `apps/ceo/` or `apps/ai-operations/` at baseline. | Ship owner-only authentication and MFA first. Register roles without granting autonomous production access. Bind approvals to exact operations and verify revocation and audit evidence. |
| Release | Local/GitHub build results do not prove staging, licensing, performance, backup restoration or production readiness. | Require rights-cleared NRL data and imagery, security and load checks, restoration/rollback rehearsal, and separate owner approval for production. If a gate fails, keep the release restricted. |

## Where new work belongs

- Browser routes and feature components: `frontend/src/`; preserve active DRL mode screens under `frontend/dfm/drl/`.
- Cloudflare runtime and static assets: `frontend/cloudflare/`; shared application routing and domain adapters: `apps/api/src/`.
- Shared wire types: `packages/contracts/src/`; DRL-specific game rules and persistence boundaries: `backend/dfm/sports/drl/`.
- Registered database changes: `supabase/migrations/`; database assertions: `supabase/tests/database/`; existing mode-isolation SQL and tests: `supabase/dfm/sports/drl/`.
- Build and release evidence: `.github/workflows/` and `docs/architecture/`. Do not promote previews or apply migrations as a side effect of repository cleanup.

## Player RPC contract

`frontend/cloudflare/drl-player-profile-rpc.ts` validates the database row before the Worker can sign media or emit a response. Player ID and names are required. Season metrics and storage/photo-alt fields are required keys with nullable values; zero is not treated as missing. Club and career values may be absent in older migrations and return null. Missing or null cards return an empty list; a malformed field yields a generic 503 and no signed media. Squad IDs and private storage paths do not appear in the browser response.

The latest checked-in SQL contract is `supabase/migrations/20261123130000_add_drl_player_card_milestones.sql`. The Worker retains the existing service-role RPC and session verification boundary. No migration, rights policy, deployment settings or live credentials change in this branch. Confirm the deployed Supabase ledger and verify the RPC against a disposable database before marking the database gate passed.

## Initial versioned API routes

- `GET /api/v1/profile`: returns the verified caller's user ID. Does not expose email, roles, tokens or persisted gameplay data. Unknown routes return 404; unsupported verbs return 405; unauthenticated calls return 401; an upstream authentication outage returns 503.
- `GET /api/v1/nrl/players?season=2026`: same authenticated feed as the legacy `/api/drl/nrl/players`. No change to its season coverage or database grants.
- Franchise reads/writes, per-user rate limits, atomic starter state and a disposable Supabase integration check remain open. Do not treat this as completion of Issue 03.

The 3D precinct loads on demand rather than shipping its rendering engine in the first page bundle. Measure mobile interaction, accessibility and loading performance on staging; build sizes alone are not a performance gate.

## Starter franchise vertical slice (stacked draft)

- Browser entry: `/onboarding/franchise` from DFM HQ. It uses an existing Supabase session or requests an email sign-in link for an existing account. Production account registration, recovery, and identity regeneration are out of scope.
- Application API: `POST /api/v1/franchises` accepts only the fictional identity plus a UUID `Idempotency-Key`. `GET /api/v1/franchises` and `GET /api/v1/franchises/:id` read only the verified caller's starter state. The Worker authenticates then calls Supabase with that same user JWT, never the service key.
- Persistence: `supabase/migrations/20261205205000_create_atomic_franchise_onboarding.sql` uses the existing franchise owner constraint and public branding trigger. It initializes a community ground (24 × 16), virtual wallet with a single opening entry (1,000 non-cash DFM credits, provisional), and level-one progression. Matching retries return the same franchise; users cannot issue their own balance, grants or ownership values.
- Compatibility: the migration does not backfill historic clubs or replace the existing precinct preview. Existing clubs without starter state receive a conflict and require a separately reviewed reconciliation. The cutover revokes ordinary direct franchise insert/delete to prevent bypassing the atomic entry point; verify legacy writers and account cleanup in staging. Release remains gated on hosted migration-ledger review, an approved Supabase auth redirect, staging end-to-end verification, and separate production approval.
