# DRL Newsroom Operating Specification

## 1. Publication surfaces

The newsroom is split into three independent publication surfaces.

### DRL Classic Newsroom

This is the competition-wide newsroom inside the DRL Classic Cup dashboard. It is not a separate DRL HQ destination and is not a per-league H2H feed.

It publishes:
- NRL Man of the Match and NRL Man of the Round recognition after verified results.
- NRL news, injuries, transfers, team announcements, disciplinary matters, player form and match analysis.
- NRL Player Awards recognition, with the award publication schedule kept independent of Classic and Draft H2H award finalisation.

NRL Man of the Match is scheduled for 7:00 am on the day after the individual game ends. NRL Man of the Round is scheduled for 7:00 am on the day after the final game of the round ends. The NRL Player Awards ladder is a separate overall-ranking feature and is not implemented by this newsroom change. NRL MOTM and MOTR articles currently use the existing Classic `round_awards` persistence category, with the specific award type retained in the article title and content; this avoids a database schema change in this PR.

### DRL Classic H2H Newsroom

This newsroom is attached to an individual Classic Head-to-Head league and is displayed using the selected league name followed by “Newsroom”. It covers league-specific Classic matchup publications, real-world NRL news and match reporting:
- Injuries, injury updates and return timelines.
- Transfers, recruitment, contract negotiations and clearly labelled contract rumours.
- Disciplinary matters, suspensions and off-field incidents, with allegations attributed and not presented as findings.
- Player form, standout performances, debuts, milestones and retirements.
- NRL weekly matchups and official team lists, with the main Tuesday publication and verified late changes.
- Pre-game previews, head-to-head analysis, team-list analysis and predictions clearly labelled as opinion.
- Live updates only when a verified live source is available.
- Full-time results, post-game analysis, player ratings and round reviews.
- DRL Man of the Match, DRL Man of the Round and highest-scoring DRL team of the round.

NRL Man of the Match and NRL Man of the Round recognition belongs to the competition-wide DRL Classic Newsroom, not an individual H2H league feed.

### DRL Draft H2H Newsroom

The Draft newsroom is attached to an individual Draft Head-to-Head league and is displayed using the selected league name followed by “Newsroom”. It covers the same real-world developments as Classic, but every public article is translated into the selected player's current DRL franchise context.

Draft public copy must not identify an NRL club. This restriction applies to headlines, summaries, article bodies and public metadata. Real-world club identity may be used internally to verify source material and selection status, but it must not be copied into Draft output.

Draft publishes:
- DRL weekly matchups and DRL franchise team-list reports.
- Pre-game analysis, verified results and post-game analysis for DRL fixtures.
- Player injuries, availability, transfers, suspensions, retirements, form and standout performances, written around the player and their owning DRL franchise.
- Man of the Match and Man of the Round independently for each Draft league.

Draft does not publish the HQ NRL individual awards.

## 2. Tuesday matchup and team-list workflow

### Classic

The Tuesday Classic report uses the official NRL weekly matchup schedule and official team lists. The NRL team-list topic is the primary discovery page:

https://www.nrl.com/news/topic/team-lists/

The Classic publication must not proceed until both the round schedule and team lists have been verified. Subsequent official late mail and team changes are published as dated updates.

### Draft conversion

Draft uses the verified NRL team-list input as research material, then maps players through a verified NRL-to-DRL player identity crosswalk and current DRL franchise ownership.

The actual DRL fixture schedule and registered DRL franchise rosters determine the published Draft matchup. An NRL selection is an availability/selection signal only; it does not automatically make that player a selected DRL starter.

The conversion contract requires:
- Verified NRL team-list input.
- Verified DRL fixtures.
- Verified player identity crosswalks.
- Verified current franchise ownership and roster membership.

If any of those inputs is missing, Draft publication must be withheld or clearly marked incomplete. Draft output contains DRL franchise names and players only.

## 3. Weekly matchup presentation

Each matchup uses one number column in the centre, shared by both teams. There must not be separate left and right number columns.

| Reference | Positional slot | Reference | Positional slot |
|---:|---|---:|---|
| 01 | WFB | 02 | WFB |
| 03 | CTR | 04 | CTR |
| 05 | WFB | 06 | HLF |
| 07 | HLF | 08 | MID |
| 09 | HOK | 10 | MID |
| 11 | EDG | 12 | EDG |
| 13 | MID | 14 | INT1 |
| 15 | INT2 | 16 | INT3 |
| 17 | INT4 | 18 | EMG1 |
| 19 | EMG2 | 20 | EMG3 |
| 21 | EMG4 |  |  |

Classic displays:
- 13 starting comparison rows (01–13).
- Four interchange rows (14–17).
- Four emergency rows (18–21).
- Both coaches after the emergency section.
- Ins and outs underneath.

Draft displays:
- 13 starting comparison rows (01–13).
- Four interchange rows (14–17).
- Both coaches immediately after interchange.
- No emergency section.
- Ins and outs underneath.

Each row displays the availability symbol, player photograph and player identity in the requested left/right orientation. The single centre number is the only reference-number column. A missing player photo is represented as pending; another player's image must never be substituted.

Player primary position is shown separately from DPP. DPP is blank when the player has no secondary position. The centre reference slot does not change to match a player's actual primary position.

Odds are optional and must only be displayed when supplied by a verified market source. No prices are fabricated.

## 4. Award scoring and eligibility

### Base-score rule

The award candidate score is the player's original base score before Captain or Vice-Captain multipliers. A multiplied team contribution must never be used as the player's award score.

Example: a Captain with a base score of 42 contributes 84 to the franchise total when the Captain multiplier applies. Their award score remains 42.

The implementation must use the stored base score and multiplier/selection metadata. It must not blindly divide an arbitrary score by two.

### Draft eligibility

Draft Man of the Match and Man of the Round are awarded only to players whose score actually contributed to their owning franchise's final team total.

- A starting player whose score counted is eligible.
- A Captain whose multiplied score counted is eligible, ranked on base score.
- A Vice-Captain whose replacement multiplier was applied and whose score counted is eligible, ranked on base score.
- An interchange player is eligible only if their score counted.
- A bench or emergency player whose score was excluded is ineligible, even if their individual base score is higher than every eligible player.
- Each Draft league calculates its awards independently using its own roster ownership and scoring records.

### Finalisation

Match awards require a completed fixture and verified statistics. Round awards require every assigned fixture to be completed and verified. Team-of-round reporting requires finalised and verified team totals. Ties must be reported transparently; the system must not invent a sole winner.

## 5. Editorial verification

All newsroom publication paths require verified source material. Editorial status must distinguish:
- Confirmed / officially announced.
- Reported by a named credible source.
- Rumour / unconfirmed reporting.
- Unverified / withheld from publication.

Allegations must be attributed and not presented as proven facts. Match results, statistics, team lists, player availability and award winners must not be invented. Predictions must be labelled as opinion. Post-game analysis is withheld until the result and relevant statistics are verified.

## 6. Implementation and integration status

The current implementation provides:
- Separate Classic and Draft newsroom article categories and publishing engines.
- Tuesday publication gates for verified Classic and Draft team-list coverage.
- Draft NRL-to-DRL selection mapping through a required player identity crosswalk.
- Draft public-copy validation against known NRL club names.
- Draft award eligibility filtering using the existing `score_contributed` flag and raw `base_score`.
- NRL Man of the Match and Man of the Round publication methods within the Classic newsroom boundary, using a dedicated Classic Cup-wide feed scope.
- Mobile-first matchup presentation components with one central reference-number column.

The current NRL match-centre extractor is an offline parser for operator-saved official HTML. It does not discover or download weekly team-list pages, and it does not constitute an automated news-research service. The Tuesday publication methods are validation gates; a scheduled source-acquisition and publication worker is not yet connected.

Classic and Draft retain separate newsroom persistence boundaries. The Classic Cup-wide NRL award feed uses the existing Classic newsroom persistence boundary with its dedicated competition scope; individual Classic and Draft H2H feeds are scoped to the selected league and authenticated membership.

The league-to-newsroom source implementation now includes separate Classic and Draft membership tables, mode-specific server-only read RPCs, and one JWT-verified Supabase Edge Function. The function validates the access token, derives the user ID server-side, and checks membership again inside the mode-specific newsroom RPC before returning articles. Browser code never receives a service-role credential and cannot submit a trusted user ID.

The frontend active-league screens call the function for the signed-in user's memberships. Selecting a league opens its own newsroom feed. The Draft 2026 historical archive remains a separate read-only destination and is not treated as an active H2H league.

The SQL and Edge Function are repository drafts only. The hosted JARVIS schema has not been changed and the Edge Function has not been deployed. No active leagues will appear until the membership SQL is separately approved and applied and valid membership records exist. League creation and joining remain outside this newsroom connection and are still marked as pending. No Cloudflare changes or paid services are required.

No paid LLM or paid data service is required or introduced by this specification.
