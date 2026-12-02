# DRL persistence and league membership integration

## Live JARVIS baseline — read-only inspection, 2026-12-02

The connected JARVIS project uses PostgreSQL 17.12. The migration ledger contained eleven applied migrations at the time of inspection, including the private NRL player archive, season-separated player identity records, archive datasets and historical player/fantasy-position datasets.

The application has no H2H league or league-membership tables and no deployed DRL Edge Functions. The existing archive tables are separate from H2H league membership. No live database objects, migration records, Edge Functions or production data were changed by this implementation work.

## Persistence boundaries

The 14 existing Classic/Draft odds, awards, newsroom and ladder tables remain in the non-exposed `dfm_private` schema. Direct API-role table access is revoked and RLS is enabled as defence in depth.

PostgREST persistence uses narrowly scoped `public.dfm_*` RPC wrappers. Existing write/read wrappers are SECURITY DEFINER with an empty search_path and EXECUTE granted only to `service_role`. The server-side persistence adapter remains in `backend/dfm/sports/drl/persistence/supabase/drl-persistence.ts`; it does not embed credentials or run in browser code.

## H2H league membership and newsroom reads

The new source design adds separate Classic and Draft league and membership tables:

- `dfm_private.drl_classic_leagues`
- `dfm_private.drl_classic_league_memberships`
- `dfm_private.drl_draft_leagues`
- `dfm_private.drl_draft_league_memberships`

Each mode has its own member-league listing and newsroom read RPCs. The newsroom RPC checks that the authenticated user is an active member of the requested league before returning published articles. Classic and Draft membership and article tables are never joined across modes.

The shared Edge Function is registered as `drl-league-newsroom` and its source is located at `supabase/dfm/sports/drl/core/functions/league-newsroom/index.ts`. Supabase JWT verification remains enabled. The function validates the bearer token using Supabase Auth, derives the user ID from the verified user, and calls the service-role-only RPC. The client cannot supply a trusted user ID. The service-role key is held only as an Edge Function runtime secret and is never included in browser code.

The frontend client is `frontend/src/utils/drlNewsroomClient.ts`. Classic and Draft active-league screens use it to load authenticated memberships, and their newsroom panels request articles for the selected league. The Draft 2026 archive remains a separate historical destination.

## DRL Supabase source layout

New DRL-specific Supabase assets are grouped under `supabase/dfm/sports/drl/`:

- `classic/league_membership.sql` — Classic membership tables and newsroom read RPCs.
- `draft/league_membership.sql` — Draft membership tables and newsroom read RPCs.
- `core/drl_mode_persistence.sql` and `core/drl_mode_persistence_rpc.sql` — shared mode-separated persistence drafts.
- `core/functions/league-newsroom/index.ts` — authenticated Edge Function source.
- `test/` — persistence security/integration tests and Classic/Draft membership-isolation tests.

Registered timestamped migration sources remain in the root `supabase/migrations/` directory. Supabase CLI and the JARVIS migration ledger depend on that canonical location; those files must not be moved, duplicated, renamed, replayed or marked applied as part of this folder reorganisation.

## Validation and deployment status

- Repository CI is configured to apply the draft SQL to disposable PostgreSQL 17 and run persistence, security and mode-isolation tests.
- The Edge Function and SQL files are source-only and have not been deployed or applied to hosted JARVIS.
- No real H2H league memberships currently exist in JARVIS; active-league screens will remain empty until approved schema changes and valid membership records are in place.
- League creation and joining are not implemented by this newsroom read integration.
- A separate review and explicit approval are required before applying SQL to hosted JARVIS or deploying the Edge Function.
- No Cloudflare changes, credentials, paid services or production mutations are part of this work.
