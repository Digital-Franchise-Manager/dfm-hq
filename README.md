# Digital Franchise Manager HQ

Digital Franchise Manager (DFM) combines fictional franchise ownership, stadium building and NRL fantasy. Digital Rugby League (DRL) is the sport domain for Blueprint V2.

## Repository structure

- `frontend/` — canonical React/Vite app (`@dfm/web`); browser entry: `frontend/src/main.tsx`.
- `frontend/cloudflare/worker.ts` — Cloudflare runtime for static assets and the current authenticated player feed; configuration: `frontend/cloudflare/wrangler.jsonc`.
- `apps/api/` — shared application API handler for verified session identity; Cloudflare remains the runtime entry point.
- `packages/contracts/` — shared domain contracts and DTO types.
- `packages/platform-core/` — shared identity, franchise and league boundaries.
- `backend/dfm/sports/drl/classic/core/` — independent Classic Odds, Awards, Newsroom and Ladder engines.
- `backend/dfm/sports/drl/draft/core/` — independent Draft Odds, Awards, Newsroom and Ladder engines.
- `backend/dfm/sports/drl/classic/packages/` and `backend/dfm/sports/drl/draft/packages/` — mode-specific TypeScript package boundaries.
- `backend/dfm/sports/drl/core/` — shared DRL foundations only; no Classic or Draft competition engines.
- `backend/dfm/sports/drl/packages/` — DRL sport-specific packages, including the Rugby League fantasy engine.
- `supabase/migrations/` — versioned JARVIS database migrations.

Classic and Draft engine implementations, calculations, histories, publication feeds and standings are deliberately isolated. Neither mode imports or reads the other's engine package.

See [the workspace map](docs/architecture/monorepo-migration.md) and [the Blueprint V2 delivery checklist](docs/architecture/blueprint-v2-delivery.md).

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
