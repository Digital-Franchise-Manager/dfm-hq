# DFM-001G — Security release validation (review only)

Baseline: ad73aebb3f3848107e6043e0575a2ab49701161b. PR #65 was already merged before this task; all five jobs passed in run 47822050272. No hosted writes, merge or deployment authorised.

## Observed live permissions

Read-only inspection: public.franchises owner postgres, authenticated SELECT/INSERT/UPDATE/DELETE, service_role all table grants; all 16 column ACLs null. Owner-only RLS policy FOR ALL uses auth.uid()=user_id in USING and WITH CHECK. Public branding projection owner postgres, authenticated and service_role SELECT only. Private photo assets owner postgres, service_role SELECT/INSERT/UPDATE/DELETE but no private schema USAGE. All three tables have RLS enabled, not forced. Photo registration RPC owner postgres, SECURITY INVOKER, fixed empty search_path, EXECUTE only postgres/service_role; definition fingerprint b424c278a1af3b88a3f9ace53b7af1a0. Projection trigger function owner postgres, SECURITY DEFINER, fixed empty search_path, EXECUTE only postgres; fingerprint f9e62f2a5be2af3c08c52c7affbeb434. No catalog-tracked dependents of photo RPC found; dynamic/application callers are not ruled out. Player-media bucket private, 10 MiB object limit.

Use capture_acl_read_only.sql to recheck immediately before approval. Fingerprints are comparisons, not signatures.

## Implementation

Package A remains a proposal outside canonical migrations. Adds baseline checks for owners, policy shape, column grants, function mode/config and unexpected anonymous access; exhaustive postconditions verify all 16 column permissions, browser deletion and direct RPC execution. CI injects an anonymous column grant into a disposable clone and a forced late exception into a temporary copy of Package A, then verifies original ACLs before running normal preservation and security tests. No hosted rollback or write. CI is not a full Supabase stack.

## Release blockers requiring external evidence

- Latest branch CI, full actual Supabase local-stack bootstrap and upgrade rehearsal.
- Hosted Data API schema list: local config.toml lists public/graphql_public; excludes private schemas. Connected SQL session does not establish hosted PostgREST configuration. Owner check Dashboard > Integrations > Data API > Settings, confirm private schemas excluded. Record only schema names, never keys.
- Backup/recovery: connector has no backup-list/download operation; project health does not prove recoverability. Review Dashboard > Database > Backups and use an approved private logical export and isolated restore rehearsal if needed. Supabase recommends manual logical backups on Free. Database backup alone does not preserve Storage objects. Never publish backups, user records or credentials to GitHub/chat. No paid PITR or upgrade authorised. https://supabase.com/docs/guides/platform/backups
- Advisor: leaked-password protection disabled; assess plan support without expenditure. https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection
- Confirm deletion/regeneration UX and legacy write payloads, authenticated preview with synthetic users, and Cloudflare provenance. Current franchise-service.js reads the branding projection; this does not prove all client writes.
- Canonical chain remains blocked by missing photo creation and four unapplied drafts; 29 retired hosted-only records retained. Agree supported forward-only migration procedure and baseline supersession. Do not repair/replay old ledger or run db push. Register exact approved forward migration via reviewed local CLI workflow and review rollback before hosted changes. Package B remains deferred.

ACCEPT review-only Package A and isolated validation. REJECT production release until the gates above are evidenced. No merge or hosted change authorised. Do not start another reconstruction-only phase to substitute for missing owner/dashboard/local environment evidence.
