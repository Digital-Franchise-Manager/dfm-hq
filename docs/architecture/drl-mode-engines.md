# DRL Classic and Draft Engine Boundaries

## Ownership

Classic and Draft independently own their Odds, Awards, Newsroom and Ladder engines under their respective mode directories. No mode engine, calculation service, award history, odds history, newsroom feed or standings implementation is shared. The packages do not import one another.

- Classic: `backend/dfm/sports/drl/classic/core/{odds_engine,awards_engine,newsroom,ladder_engine}/`
- Draft: `backend/dfm/sports/drl/draft/core/{odds_engine,awards_engine,newsroom,ladder_engine}/`

## Awards

MOTR has priority over MOTM. The MOTR fixture does not receive a separate MOTM, yielding one MOTR plus six MOTM awards in a seven-fixture round. Finalisation waits until every assigned fixture is complete and verified. Classic shared-player ownership is resolved by full fantasy team total for the award period; tied totals share the award. Draft ownership is independent.

Player points: MOTM 2, MOTR 3, and Draft-only TOTW 1. Achievements remain recorded, but only the highest-value award per player per round earns points. Coach credits snapshot the coach and franchise at award time, so transfers never rewrite earlier credits. Play of the Week is recorded as an achievement only until its criteria and points are confirmed.

Draft MOTM, MOTR and TOTW candidates must have contributed points to their owning franchise's final team total. Bench and emergency scores excluded from the team total are ineligible for these weekly awards. Award ranking always uses the player's original base_score before Captain or Vice-Captain multipliers; the multiplied team contribution remains separate. Draft TOTW and TOTY use a positional XIII: WFB 3, CTR 2, HLF 2, EDG 2, MID 3, HOK 1. DPP primary positions are filled before secondary positions. The final-slot tie-break is player base score, franchise weekly total, then the player's real-world NRL team points; a complete tie shares selection.

## Odds

Markets are DRL fantasy-competition probabilities and fair decimal prices, not bookmaker markets or NRL club win markets. H2H uses supplied fantasy-score projections. Premiership and award winner markets use supplied projections. Finals and Grand Final qualification are separate yes/no markets per franchise. Parameters are transparent heuristics and require historical backtesting before production-grade forecasts are claimed.

## Newsroom and ladders

Each mode has a separate article repository boundary and feed. Classic covers real-world NRL news and Tuesday matchups/team lists, plus DRL player and team awards. Draft covers the same player developments translated into current DRL franchise context and must never publish an NRL club name. Draft Tuesday reports map verified NRL team-list inputs through verified player identity crosswalks and current DRL ownership onto actual DRL fixtures. Match reports require completed fixtures and verified statistics. Weekly award coverage is published together only after the whole round is finalised. The separate DRL HQ newsroom publishes platform updates, NRL individual awards and the highest-scoring DRL team. Each mode calculates its own competition ladder, player-awards ladder and coach-awards ladder. Competition points are supplied by the configured competition rules; this engine does not assume a points schedule. Award ladders retain category columns and totals; player ladders support positional filtering.

## Persistence and deployment

Persistence is represented by injected repository interfaces. The Supabase source layer now includes isolated Classic and Draft league membership tables and newsroom read RPCs under `supabase/dfm/sports/drl/{classic,draft}/`, with shared JWT-verified Edge Function source under `core/functions/`. The frontend invokes this read service using the current Supabase Auth session. These files remain un-applied drafts: no hosted JARVIS schema, Edge Function deployment, credentials, Cloudflare settings or production mutation is included. League creation and joining still require their own approved implementation.


See [DRL Newsroom Operating Specification](drl-newsroom.md) for the publication surfaces, Tuesday workflow, matchup presentation and award eligibility rules.
