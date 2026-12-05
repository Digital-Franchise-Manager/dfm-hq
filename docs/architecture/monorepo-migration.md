# DFM TypeScript Monorepo Foundation

## Objective

Establish a shared TypeScript workspace for the Digital Franchise Manager platform while preserving the existing application until each replacement module passes regression testing.

## Workspace boundaries

- `frontend/`: sole React/Vite workspace (`@dfm/web`). `frontend/src/main.tsx` mounts the application and `frontend/src/App.tsx` owns top-level navigation. Vite emits `frontend/dist/`. The blueprint's proposed `apps/web/` does not exist and is not a second workspace.
- `frontend/cloudflare/`: Worker entry point (`worker.ts`) and Wrangler config (`wrangler.jsonc`). The Worker dispatches `/api/drl/nrl/players` and serves the SPA from the built `frontend/dist/` assets binding.
- `apps/api`: authenticated TypeScript request-handler boundary. The Worker delegates versioned application requests to the handler; the first route exposes only authenticated session identity.
- `packages/contracts`: shared domain contracts and DTO types.
- `packages/platform-core`: shared identity, franchise, league and platform-level contracts.
- `backend/dfm/sports/drl/classic/core`: Classic-specific backend logic.
- `backend/dfm/sports/drl/classic/packages`: Classic TypeScript package boundary.
- `backend/dfm/sports/drl/classic/manifest.json`: Classic module registration and configuration.
- `backend/dfm/sports/drl/draft/core`: Draft-specific backend logic and integrations.
- `backend/dfm/sports/drl/draft/packages`: Draft TypeScript package boundary.
- `backend/dfm/sports/drl/draft/manifest.json`: Draft module registration and configuration.
- `backend/dfm/sports/drl/core`: shared DRL backend functionality.
- `backend/dfm/sports/drl/packages`: shared DRL-specific packages, including `@dfm/sport-drl` and the Rugby League fantasy engine.
- `backend/dfm/sports/drl/packages/fantasy-engine`: Rugby League scoring, ranking and competition primitives.
- `backend/dfm/assets/drl`: DRL identity and sport assets.

The DRL-specific npm workspaces are discovered from the `packages/` directories inside Classic, Draft and the shared DRL domain. The Fantasy Engine is Rugby League-specific and therefore resides within the DRL domain. Only genuinely sport-neutral contracts and platform services remain in the root `packages/` directory.

Authentication, user identity, franchise ownership and league identity remain shared platform concerns. Classic and Draft are separate game-mode modules and must not create duplicate users, franchises or leagues.

## API security boundary

The API handler accepts an injected authentication function. A production adapter must validate the Supabase JWT and derive the principal from verified claims; never trust a client-supplied user ID or user-editable metadata. The Worker delegates `/api/v1/profile` and unknown versioned application paths to this handler. It serves `/api/v1/nrl/players` through the existing DRL player adapter, retaining the legacy URL. These are repository changes only; no account, hosting or deployment configuration is changed.

## Preservation rule

Keep `frontend/` and `backend/` canonical for the code they own today. Add features there rather than copying the app into the blueprint's illustrative `apps/web/` path. Move only one bounded module at a time, update imports and build configuration together, and verify parity before retiring the old path. The [Blueprint V2 delivery checklist](blueprint-v2-delivery.md) records the remaining boundaries and release gates.

## Runtime and package policy

- GitHub Actions uses Node.js 24; the root package accepts Node.js >=22.17.0 and <25.
- npm is pinned to 12.2.2.
- Workspace manifests declare direct dependencies; CI resolves them from the committed lockfile.
- The exact `package-lock.json` is committed. CI installs with `npm ci` against the committed lockfile.
- No paid services, hosted build products or paid dependencies are introduced.

## Database security sequence

1. `20261117194130_security_baseline_lockdown.sql` removes excess public grants, tightens default privileges and relocates the RLS event-trigger function.
2. `20261117194151_public_franchise_profiles_projection.sql` replaces the writable view with an RLS-protected, read-only public branding projection and a private synchronisation trigger.
3. Run `supabase/tests/database/security_baseline.sql` after migration changes.
4. Run `supabase/tests/database/rls_auto_enable.sql` to verify the relocated event trigger and future default grants. Its temporary table is rolled back.
5. Run `supabase/tests/database/franchise_projection_trigger.sql` to verify projection insert/update synchronisation and cascade deletion. Its synthetic account and franchise are rolled back.
6. Run Supabase security advisors after every database security change.

The private `dfm_private` schema is deliberately excluded from the Data API schemas in `supabase/config.toml`.

## Development commands

```sh
npm ci
npm run dev
npm run typecheck
npm test
npm run build
npm run check
```

Do not place service-role keys, database passwords, private tokens or privileged endpoint configuration in browser code, committed environment files or build output. Only a publishable key may be used in the browser, and only after the application's authentication and RLS controls are implemented.
