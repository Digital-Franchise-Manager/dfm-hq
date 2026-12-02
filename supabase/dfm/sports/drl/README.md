# DRL Supabase workspace

All new DRL-specific Supabase source assets are organised here. The workspace is split by competition mode, shared foundations, and verification:

```text
supabase/dfm/sports/drl/
├── classic/   # Classic Cup league membership and newsroom data access
├── draft/     # Draft Premiership league membership and newsroom data access
├── core/      # Shared Classic/Draft persistence foundations and Edge Function
├── test/      # Database security and integration tests
└── README.md
```

## File ownership

- `core/drl_mode_persistence.sql` — private, mode-separated odds, award, newsroom and ladder tables.
- `core/drl_mode_persistence_rpc.sql` — server-only persistence RPCs and immutable-history triggers.
- `classic/league_membership.sql` — Classic-only league membership schema and authenticated newsroom read RPCs.
- `draft/league_membership.sql` — Draft-only league membership schema and authenticated newsroom read RPCs.
- `core/functions/league-newsroom/index.ts` — authenticated Edge Function entrypoint. It derives the user identity from the verified Supabase access token and never accepts a caller-supplied user ID.
- `test/` — database security and integration assertions. CI runs these against disposable PostgreSQL, not hosted JARVIS.

## Supabase migration rule

Supabase CLI recognises registered, timestamped migration files from the root `supabase/migrations/` directory. Those canonical migration sources are intentionally retained there so the local migration history can be reconciled with JARVIS. Do not move, duplicate, rename, replay, or mark any of those files as applied as part of this organisation change.

The existing DRL archive migration sources remain in that canonical directory, including the applied archive/player-history migrations and the four previously identified pending/unreconciled player-profile/media/card migrations. Their live status must be checked against the JARVIS migration ledger before any future migration operation.

## Local validation order

1. Apply `core/drl_mode_persistence.sql` to a disposable PostgreSQL 17/Supabase database.
2. Apply `core/drl_mode_persistence_rpc.sql`.
3. Apply `classic/league_membership.sql` and `draft/league_membership.sql`.
4. Run the security and integration SQL files under `test/`.
5. Run repository CI.

These files are source drafts for review and local validation only. This task does not apply migrations to hosted JARVIS or deploy the Edge Function.

## Security boundary

- Classic and Draft league tables, memberships, newsroom reads and feeds are isolated.
- Membership checks happen server-side against the authenticated Supabase user ID.
- Private database objects remain in `dfm_private`; no direct browser table access is granted.
- Public-schema RPC wrappers are executable only by `service_role` and are called only by the server-side Edge Function.
- Never commit service-role keys, database passwords, access tokens, or privileged URLs.
- A browser-facing function name or URL cannot be made secret; security comes from JWT verification, membership checks, least privilege and server-held secrets.
- No paid services or Cloudflare changes are required.
