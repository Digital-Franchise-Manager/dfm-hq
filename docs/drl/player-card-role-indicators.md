# DRL player card role indicators
Approved: orange C (#FF9500), light blue VC (#56B9F2), purple E (#9333EA). Equal circular sizes and white outlines, white bold text centered using CSS grid, with smaller VC letters. Unassigned or unknown: render null (no circle, no placeholder). Position immediately beside the player name. The badge applies independently of card rarity, statistics and availability.

The shared component is integrated into the milestone/achievement card collection and Classic player profile panel. The general player profile takes optional explicitly scoped squadRoles; the Classic profile accepts an optional role from a connected authenticated roster. Do not populate either from a player's public NRL attributes, achievements, or other users' squads. Classic and Draft roster feeds currently report not connected; no live role assignments are stored or fabricated by this change. Draft will reuse the same component when its roster/card feed is implemented. The private Supabase table stores only the three visual definitions, not squad assignments. The frontend constants mirror the database; this change does not add a database read to the player feed.

Tests cover exact role codes, palette, and invalid/unassigned inputs. Visual alignment and connected-roster end-to-end verification remain release checks. Deploy through existing dfm-hq Workers build after quality checks and merge; no new Worker needed.

## Cloudflare build configuration

The `dfm-api` Workers Builds trigger runs from `/apps/api`, with production command `npx wrangler deploy --config wrangler.jsonc`; the branch preview resolves that workspace's Wrangler configuration and its `previews` block. Preview bindings must use isolated resources, not production credentials. This change fixes the previous invalid `apps/api/wrangler.jsoncpq` path and missing preview configuration. It does not deploy the production Worker or change API runtime secrets. The `dfm-hq` frontend trigger remains unchanged.
