# DFM NRL Match-Centre Extractor

Extracts match, player, team-statistic and timeline records from saved official
NRL.com match-centre HTML pages. Initial archive scope: NRL premiership seasons
1998 through the current season (2026 at the time this extractor was introduced).

## Important source and coverage rules

- NRL.com is the primary source. Each output match is tagged `source_provider=nrl.com`.
- This release parses saved HTML pages. It does **not** guess historical match URLs,
  call undocumented endpoints, bypass access controls, or attempt to defeat rate limits.
- The supplied 1998 Adelaide Rams v North Queensland Cowboys Round 1 page was used
  for local schema verification. The original uploaded HTML is not copied into this
  public repository; the tests use a compact synthetic fixture matching its observed
  `q-data` structure.
- A match is only covered after its official match-centre HTML has been obtained and
  successfully parsed. A season is not marked complete merely because its draw exists.
- Zero values are retained exactly as supplied. Missing fields remain absent/blank;
  the extractor does not infer that an unavailable statistic was zero.
- The full decoded `q-data` payload is retained as a per-match JSON file for audit.
- This tool writes local files only. It does not connect to Supabase/JARVIS, Cloudflare,
  or any production service.

## Run on Android / Python environment

The extractor uses only the Python standard library; no pip packages are required.

1. Save official NRL.com match-centre pages as `.html` files in one input folder.
2. Run from the repository root:

   ```bash
   python -m backend.dfm.sports.drl.nrl.extractor \
     --input-dir /path/to/nrl-match-html \
     --output-dir /path/to/nrl-extraction-output
   ```

   Or run `batch_extractor.py` directly from this directory with the same flags.

3. Review `validation_warnings.csv` and the extraction manifest before using the data.

## Outputs

- `match_summary.csv` — one row per parsed match.
- `player_match_stats.csv` — one row per player with a match-stat record.
- `team_match_stats.csv` — one row per team statistic per match.
- `match_top_performers.csv` — official match-centre top-performer callouts.
- `match_timeline.csv` — one row per timeline event.
- `validation_warnings.csv` — roster/stat count and identity consistency warnings.
- `raw/<match_id>.json` — complete decoded source payload for each parsed match.
- `extraction_manifest.json` — SHA-256 checkpoint, parser version and processing status.

## Resume and duplicate handling

By default, unchanged files are skipped using their SHA-256 hash and parser version.
The parser rebuilds the current CSV snapshot from retained raw payloads so resuming
does not erase earlier exports. Changed files are reprocessed. Identical duplicate
match payloads are counted once; conflicting payloads with the same match ID are
reported as failures rather than silently overwritten. Use `--no-resume` to reprocess
every source file.

## Known limitations

- Match discovery and bulk page acquisition are not part of this parser release.
  Historical match-centre URLs and the availability of complete player statistics
  must be established season by season from official NRL records.
- The source may contain zero-filled fields for older seasons where a statistic was
  not historically collected. Those source values are preserved and flagged for
  domain-level interpretation; this parser cannot prove that every zero is a real
  on-field zero.
- Player IDs are retained as provided by each match. Cross-season identity
  reconciliation is a separate step using the existing NRL player identity tools.
- No JARVIS migration or database ingestion is included.
