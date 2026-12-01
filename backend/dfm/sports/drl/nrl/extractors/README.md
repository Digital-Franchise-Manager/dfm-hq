# DFM NRL Historical Extraction Tools

This package adds **offline HAR discovery** and **auditable archive coverage** to the existing parser at `backend/dfm/sports/drl/nrl/extractor/`.

## Scope and safeguards

- Target archive window: NRL premiership seasons 1998–2026.
- Source evidence must come from saved official `nrl.com` match-centre HAR entries or supplied official fixture inventories.
- No network requests are made. The tools do not guess URLs, call undocumented endpoints, bypass authentication, or defeat rate limits.
- HAR entries are accepted only when their request URL is on `nrl.com` / `www.nrl.com` and its path resembles a draw or match-centre page.
- A match is counted only when a recognised match payload is extracted and validated by the existing production parser.
- Missing games are reported only when an expected-fixture CSV is supplied. The tools do not invent season totals or infer a full draw from round numbers.
- No JARVIS/Supabase, Cloudflare, DNS, or deployment writes occur.
- Python standard library only; suitable for Termux/Python on Android 13.

## 1. Extract match-centre responses from HAR files

Place saved `.har` files in an input folder, then run from the repository root:

```bash
python -m backend.dfm.sports.drl.nrl.extractors.har_discovery \
  --input-dir /storage/emulated/0/Download/nrl-har \
  --output-dir /storage/emulated/0/Download/nrl-html
```

The tool writes:

- `har_discovery_manifest.json` — source HAR, entry, URL, match ID, extracted file, digest and entry errors.
- `<season>/round-<round>/<match_id>.html` — parser-ready source pages for the existing batch extractor.

Only response bodies embedded in the HAR are read. A HAR with request metadata but no saved response body cannot yield a match record.

## 2. Parse extracted HTML

```bash
python -m backend.dfm.sports.drl.nrl.extractor \
  --input-dir /storage/emulated/0/Download/nrl-html \
  --output-dir /storage/emulated/0/Download/nrl-data
```

This produces the existing match, player, team-stat, top-performer, timeline, raw JSON and validation exports.

## 3. Measure archive coverage

Without an expected fixture inventory, coverage reports show only what has actually been extracted:

```bash
python -m backend.dfm.sports.drl.nrl.extractors.coverage \
  --summary-csv /storage/emulated/0/Download/nrl-data/match_summary.csv \
  --output-dir /storage/emulated/0/Download/nrl-coverage
```

For an auditable missing-match list, provide an official expected-fixtures CSV containing at minimum `match_id`; recommended fields are `season`, `round_number` or `round_title`, `home_team`, and `away_team`:

```bash
python -m backend.dfm.sports.drl.nrl.extractors.coverage \
  --summary-csv /storage/emulated/0/Download/nrl-data/match_summary.csv \
  --expected-fixtures-csv /storage/emulated/0/Download/nrl-official-fixtures.csv \
  --output-dir /storage/emulated/0/Download/nrl-coverage
```

Outputs: `season_coverage.json`, `season_coverage.csv`, `round_coverage.csv`, and `missing_expected_fixtures.csv`.

## Tests

Run from repository root:

```bash
python -m unittest backend.dfm.sports.drl.nrl.extractors.tests.test_har_discovery backend.dfm.sports.drl.nrl.extractors.tests.test_coverage
```

## Data-quality interpretation

- `extracted` means the HAR response contained a match payload accepted by the existing parser. It does not certify that every statistic was historically collected or that the match is the complete season record.
- `duplicate_identical` means the same match ID and same canonical payload appeared more than once.
- Conflicting payloads sharing a match ID are recorded as errors and are not silently treated as identical.
- Coverage without an expected-fixture inventory is a lower-bound inventory, not a completeness percentage.
- The original HAR should be retained as the primary source evidence. The generated HTML is a parser-ready derivative.
