# Digital Franchise Manager HQ

Digital Franchise Manager (DFM) is an NRL fantasy and fictional franchise stadium-building game. The original MVP prioritises salary-cap Classic, 2D stadium construction and virtual progression. Draft, DRLW and advanced commercial features are retained for later releases. See docs/PHASE_0.md.

## Repository structure

- `frontend/` — React and Vite TypeScript application; `frontend/cloudflare/` — website Worker and static assets configuration.
- `apps/api/` — authenticated API Worker (Phase 0 health and session routes); `apps/api/wrangler.jsonc` defines the proposed reproducible deployment configuration.
- `packages/contracts/` — shared domain contracts and DTO types.
- `packages/platform-core/` — shared identity, franchise and league boundaries.
- `backend/dfm/sports/drl/classic/core/` — independent Classic Odds, Awards, Newsroom and Ladder engines.
- `backend/dfm/sports/drl/draft/core/` — independent Draft Odds, Awards, Newsroom and Ladder engines.
- `backend/dfm/sports/drl/classic/packages/` and `backend/dfm/sports/drl/draft/packages/` — mode-specific TypeScript package boundaries.
- `backend/dfm/sports/drl/core/` — shared DRL foundations only; no Classic or Draft competition engines.
- `backend/dfm/sports/drl/packages/` — DRL sport-specific packages, including the Rugby League fantasy engine.
- `supabase/migrations/` — versioned JARVIS database migrations.

Classic and Draft engine implementations, calculations, histories, publication feeds and standings are deliberately isolated. Neither mode imports or reads the other's engine package.

## Database security

Any future engine persistence adapter must use verified live schema, least-privilege grants and Row Level Security. This engine foundation does not invent database tables or apply migrations. Never commit credentials, service-role keys, tokens or private user data. Browser code may use only publishable keys; privileged operations belong server-side. Maintain the $0 AUD operating constraint.

## Development

Requirements: Node.js 24 LTS (Node.js 22.17 or newer is accepted by the package engine), npm 12.2.2 and Python 3.12 for DRL tests.

```sh
npm ci
npm run dev
npm run typecheck
npm test
npm run build
npm run check
python -m unittest discover -s backend/dfm/sports/drl/tests -t . -p "test_*.py"
```

## Foundation release procedure

See [DFM-001 deployment traceability](docs/architecture/dfm-001-deployment.md). A green CI run is not a production deployment. Production changes require separate owner approval.
