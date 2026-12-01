# DFM NRL Historical Extraction Tools

This package combines a public-page collector, saved-HAR discovery, the existing match-centre parser, and auditable archive coverage reporting.

## Scope and safeguards

- Target archive window: NRL premiership seasons 1998–2026.
- The public collector starts from an official NRL season draw page and follows only same-season links discovered in the returned HTML.
- It uses sequential HTTPS page requests to `nrl.com` / `www.nrl.com`, with a default one-second pause between requests.
- It does not construct match URLs, call undocumented APIs, use cookies or credentials, bypass authentication, or defeat rate limits.
- A match is counted only when a recognised `#vue-match-centre[q-data]` payload is extracted and accepted by the existing production parser.
- Historical pages may expose different levels of detail. Missing fields and parser validation warnings are preserved; they are not invented or silently repaired.
- Missing games are reported only when an official expected-fixture inventory is supplied. The tools do not invent season totals or infer a full draw from round numbers.
- No JARVIS/Supabase, Cloudflare, DNS, or deployment writes occur.
- Python standard library only; suitable for Termux/Python on Android 13.

## 1. Collect directly from NRL public pages

Open the official NRL draw for the season in a browser, copy its URL, and pass it to the collector. Repeat `--season-url` for each season. The collector discovers round and match links from the page HTML; it does not guess match URLs.

Example for the 1998 season:

```bash
python -m backend.dfm.sports.drl.nrl.extractors.nrl_public_collector \
  --season-url https://www.nrl.com/draw/nrl-premiership/1998/ \
  --output-dir /storage/emulated/0/Download/nrl-html
```

Multiple seasons can be supplied in one run:

```bash
python -m backend.dfm.sports.drl.nrl.extractors.nrl_public_collector \
  --season-url https://www.nrl.com/draw/nrl-premiership/1998/ \
  --season-url https://www.nrl.com/draw/nrl-premiership/1999/ \
  --output-dir /storage/emulated/0/Download/nrl-html
```

Optional controls:

- `--delay-seconds 1.0` — pause between requests; keep this at or above the default.
- `--timeout-seconds 25` — per-page network timeout.
- `--max-pages-per-season 1500` — safety cap to prevent an unexpectedly broad crawl.

The collector writes:

- `nrl_public_collection_manifest.json` — every visited match source, saved match ID, score, source URL, content hashes, validation warnings, and request errors.
- `<season>/round-<round>/<match_id>.html` — original NRL page response bodies containing recognised match-centre payloads.

The collector is deliberately conservative: it only follows links found on the official NRL season/round pages, and only within that same season's official draw path. If the NRL page does not expose all round or match links in its HTML, those matches will remain undiscovered and must be reported as a coverage limitation.

## 2. Parse collected HTML

```bash
python -m backend.dfm.sports.drl.nrl.extractor \
  --input-dir /storage/emulated/0/Download/nrl-html \
  --output-dir /storage/emulated/0/Download/nrl-data
```

This produces match summaries, player match statistics, team statistics, top-performer callouts, timeline events, raw JSON payloads, validation warnings, and a resumable extraction manifest.

## 3. Discover from saved HAR files (alternative source workflow)

Saved official NRL HAR response bodies can also be processed offline:

```bash
python -m backend.dfm.sports.drl.nrl.extractors.har_discovery \
  --input-dir /storage/emulated/0/Download/nrl-har \
  --output-dir /storage/emulated/0/Download/nrl-html-from-har
```

HAR discovery performs no network requests. A HAR with request metadata but no saved response body cannot yield a match record.

## 4. Measure archive coverage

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
python -m unittest \
  backend.dfm.sports.drl.nrl.extractors.tests.test_har_discovery \
  backend.dfm.sports.drl.nrl.extractors.tests.test_coverage \
  backend.dfm.sports.drl.nrl.extractors.tests.test_nrl_public_collector
```

## Data-quality interpretation

- `saved` means the public NRL page contained a match payload accepted by the existing parser. It does not certify that every statistic was historically collected or that the match is the complete season record.
- Duplicate match IDs are reported; conflicting payloads are recorded as errors and are not silently treated as identical.
- Coverage without an expected-fixture inventory is a lower-bound inventory, not a completeness percentage.
- The original NRL page response is retained as source evidence. The parser's normalized exports are derivatives.
