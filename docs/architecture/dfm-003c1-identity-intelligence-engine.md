# DFM-003C.1 — DFM Identity Intelligence Engine (DFM-IIE)
Status: design contract implemented, rendering/generative AI/storage not implemented. Owner approved the 11 original types plus Minimalist, full asset pack, $0 AUD, feature branch only. Base 1afe0f403d8908e2296c556a42c2d8af43d6ca54; PR #74 merged into sitemap development branch and CI passed (run 47861067980). Main and hosted environment untouched.

## Existing evidence and boundaries
- backend/dfm/franchises/models.py: legacy seven archetypes; legacy request has client user_id and old abbreviation field. Kept compatibility for the fail-closed legacy API; not authoritative for creation.
- backend/dfm/franchises/services.py: prompt compiler, not an AI model or renderer; legacy owner/lockout helpers not verified against current persistence.
- backend/dfm/franchises/router.py: onboard/regenerate return 501; do not activate them.
- frontend/src/dfm/franchise-hq/identity-policy.ts, colour-studio.ts and FranchiseIdentity.tsx: names, colours and local preview. Preserve approved 48 named colours, 96 expanded swatches, 12 presets, custom HEX. Do not duplicate palette catalogue.
- supabase/reconciliation/dfm-003b/proposed/create_franchise.sql: unapplied owner-derived creation proposal, three neutral logo references. No upload or asset generation.
- packages/contracts/src/identity-engine.ts is canonical shared v1 design contract. Existing public projection remains unchanged. Do not invent database tables or modify migrations in this stage.

## Design catalogue (12)
| Type | Design choices | Rule |
|---|---|---|
| Mascot | animal, human-character, mythical-creature, object-character | Distinct silhouette, no imitation of existing clubs. |
| Wordmark | stacked, horizontal, arched, custom-lettering | Both full names must remain legible. |
| Lettermark | interlocking, stacked, side-by-side, woven | First initial of each name only; never auto-selected. |
| Numerical | establishment-year, significant-number, number-emblem | Never fabricate a founding date or historical significance. |
| Geometrical | angular, symmetrical, interlocking, radial | Readable silhouette at small sizes. |
| Geographical | mountain, river, coast, landmark, landscape | Use original artwork; no unverified local or cultural claims. |
| Hybrid | mascot-wordmark, symbol-wordmark, geography-symbol, mixed | One dominant focal point and consistent visual language. |
| Heraldic Crest | traditional-shield, quartering, supporters, banner | Avoid copying official coats of arms or restricted cultural symbols. |
| Heritage Emblem | roundel, retro-badge, heritage-banner, vintage-seal | No invented historical claims. |
| Silhouette | animal-profile, character-profile, landmark-profile, object-profile | Must remain recognisable in a single colour. |
| Symbolic | nature, sporting-equipment, celestial, industrial, abstract-symbol | Original, legible symbol; no unauthorised marks. |
| Minimalist | single-shape, negative-space, line-mark, flat-icon | Prioritise simplicity and strong recognition. |

Independent settings: badge shape (none, shield, European crest, circle, oval, diamond, hexagon, custom crest), badge pattern (solid, vertical/horizontal/diagonal split, stripes, chevrons, quartered), artistic style (modern, realistic, aggressive, traditional, retro, minimalist, futuristic), typography (athletic, block, serif, gothic, italic, industrial, script), name placement (above, below, surrounding, integrated, symbol-only), subject and creative direction. Minimalist is both independent type and optional style. Full primary and secondary names by default; never abbreviate in gameplay or wordmark. Symbol-only requires explicit selection. Initials only when explicitly requested, derived from first letter of each name, not a unique key. Any selected lettermark must obey this. No fabricated dates or numbers. Respect cultural permissions, trademark and asset licence; no copying professional team marks. Realistic style may require optional AI provider; procedural support matrix to be determined in C.2, never advertise unsupported output.

## Asset pack
| Role | Requirement | Intended use | Target raster width (px, proposed) |
|---|---|---|---|
| Primary logo | required | Official franchise identity | 1024 |
| Secondary logo | required | Alternative composition from the same master | 1024 |
| Wordmark | required | Full franchise name | 1600 |
| Simplified logo | required | Fixtures, standings and small screens | 512 |
| Mascot icon | conditional | Mascot artwork only when a mascot is selected | 512 |
| Lettermark | conditional | Two initials only on explicit request | 512 |
| Monochrome logo | required | One-colour artwork, with light and dark variants | 1024 |
| Watermark | required | Media and stadium overlays | 1024 |
| Jersey crest | required | Compact uniform branding | 512 |
| Social media icon | required | Square communications artwork | 512 |
Eight baseline roles; mascot only where selected, lettermark only by explicit request. Monochrome needs light and dark variants. Use one coherent master and deterministic derivatives, not independent unrelated designs. Prefer safe original SVG (true vector when procedural); raster AI output remains raster and must not be labelled vector unless actually vectorised and reviewed. Transparent PNG/WebP for raster display; no arbitrary SVG scripts, external refs, embedded HTML or unsafe fonts. Proposed dimensions are targets not proof of rendering, adapt width to mobile payload budgets. Full name wordmark always required even if symbol-only primary. Actual jersey design/persistence is later work; jersey crest is an asset only.

## Proposed architecture and separation
1. Franchise Identity draft/authorised persisted identity supplies full name and approved colour palette. No second identity record.
2. Design wizard collects typed recipe, explicit opt-ins and descriptions. Shared contracts provide catalogue and preliminary option consistency helper. Server will parse untrusted runtime JSON, reject extra fields and validate identity, palette and recipe independently; current helper is not a trust boundary.
3. Creative director produces structured rendering plan. No model needed for deterministic rules. Treat free text as data, never instructions for tool privileges. If AI is approved later, isolate provider, no private account data or unreviewed external assets.
4. Procedural vector engine (C.2): plan in existing backend/dfm/assets/identity boundary; TypeScript/shared platform integration through existing apps/api, no new service. Pure deterministic renderer with seeded variation and versioned original asset primitives. No paid calls.
5. Optional generative AI adapter (C.3): disabled by default. No provider selected, no key requested, no external inference, no paid fallback. Verify current Cloudflare free tier, allowed model licence, input/output rights, quotas and data retention before enabling. Owner approval for any costs or hosted configuration. If no safe $0 provider exists, keep procedural path only; label it honestly.
6. Asset processor (C.4): generate related variants, sanitize, verify dimensions/byte sizes, hashes and decode, detect unsupported colours/spelling and apply deterministic text overlay where needed. Store method, engine/recipe version and provenance. Verify full-name legibility at 24/48/96 px where applicable; tiny icons need recognisability rather than text. Quality review cannot guarantee trademark clearance; require manager review and reporting.
7. Logo Studio (C.5): previews, selection, editable recipe and approval. No live game records modified by preview. C.6 adds quality gates/regeneration. Regeneration count and lockout server-owned; proposed quotas to be reviewed before coding. No deletion or overwritten approved pack.
8. Storage/confirmation (C.7): Supabase JARVIS only. Inspect live schema/buckets/migration ledger first. Stage private objects, owner/session verification, server-generated object keys, approved mime/size, RLS, limited uploads, no external URLs. Publish manifest/projection only after owner approval and successful validation. Object storage and SQL are not one transaction: use idempotent staged writes, transactional DB pointer switch, compensating cleanup for abandoned objects after policy approval. Preserve last approved pack on failure. Existing three projection URLs map only to approved primary/wordmark/simplified assets; other assets need reviewed schema proposal. Do not expose draft assets or owner credentials. No public caching of private previews.

## Workflow and security
Proposed states draft → validated → generating → quality-review → awaiting-approval → approved → persisting → published; failed/cancelled terminal for an attempt. Server controls transitions and authorization, idempotency keys scoped to authenticated principal + design revision, rate limiting, bounded complexity/memory, no unlimited regeneration. Approval references exact content hash and version, no mutation after confirmation. Revalidate ownership, account session and league lockout on privileged lifecycle changes; fail closed if unable to verify. Never trust client user_id, ownership, lock flags, regeneration counts, budgets, object keys or quality result. No browser secret or service role key. Restrict uploads to allowed decoded image formats and sanitized vectors, no arbitrary network fetches. All logs redact private data/credentials; retain audit IDs, engine version, state, timestamps and safe failure codes. Separate platform branding from Classic/Draft private competition data; no game-engine cross-imports. Keep owner CONFIRM gates for hosted changes, permissions, migration/deployment.

## Delivery gates
C.1: versioned catalogue, typed recipe and manifest, preliminary rule helper, unit tests and architecture. C.2: deterministic procedural renderer and supported-style matrix, deterministic fixtures and malicious input tests. C.3: optional AI feasibility, current provider/quota/licence check, no integration without approval. C.4: coherent asset processing. C.5: mobile studio. C.6: quality, regeneration, lockout and concurrency. C.7: staged persistence, migration/backup, authenticated smoke tests, rollout/rollback. This stage does not implement logo selection UI, actual generation, asset processor, lifecycle state machine, AI calls, storage or production endpoints. No new dependencies, migration or external costs. Previous backup/credential/security gates remain outstanding. CI runs existing npm check and regression suites; tests here verify catalogue and recipe rules only. Rollback: revert focused feature commit; no data changes.
