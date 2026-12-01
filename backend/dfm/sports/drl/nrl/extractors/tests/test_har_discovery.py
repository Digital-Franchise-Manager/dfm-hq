from __future__ import annotations

import base64
import json
import tempfile
import unittest
from pathlib import Path

from backend.dfm.sports.drl.nrl.extractors.har_discovery import discover_har_directory

PAYLOAD = {
    "match": {
        "matchId": "HAR-1998-001", "roundNumber": 1, "roundTitle": "Round 1",
        "startTime": "1998-03-13T19:30:00+11:00", "matchState": "FullTime",
        "venue": "Test Stadium", "venueCity": "Sydney",
        "homeTeam": {"teamId": 1, "name": "Home", "score": 20, "players": []},
        "awayTeam": {"teamId": 2, "name": "Away", "score": 10, "players": []},
        "stats": {"players": {"homeTeam": [], "awayTeam": []}, "groups": []},
    }
}


def make_har(body: str, *, encoded: bool = False) -> dict:
    content = {"mimeType": "text/html; charset=utf-8", "text": body}
    if encoded:
        content["text"] = base64.b64encode(body.encode()).decode()
        content["encoding"] = "base64"
    return {"log": {"version": "1.2", "entries": [{
        "request": {"url": "https://www.nrl.com/draw/nrl-premiership/1998/round-1/home-v-away/"},
        "response": {"content": content},
    }]}}


class HarDiscoveryTests(unittest.TestCase):
    def test_extracts_json_payload_from_official_har_response(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root / "source.har").write_text(json.dumps(make_har(json.dumps(PAYLOAD), encoded=True)), encoding="utf-8")
            output = root / "out"
            result = discover_har_directory(root, output)
            self.assertEqual(result["unique_match_ids_extracted"], 1)
            self.assertTrue((output / "1998" / "round-1" / "HAR-1998-001.html").exists())
            manifest = json.loads((output / "har_discovery_manifest.json").read_text())
            self.assertEqual(manifest["records"][0]["status"], "extracted")
            self.assertFalse(manifest["network_requests_performed"])

    def test_ignores_non_official_hosts(self):
        har = make_har(json.dumps(PAYLOAD))
        har["log"]["entries"].append({
            "request": {"url": "https://example.com/draw/1998/round-1/"},
            "response": {"content": {"mimeType": "text/html", "text": json.dumps(PAYLOAD)}},
        })
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root / "source.har").write_text(json.dumps(har), encoding="utf-8")
            result = discover_har_directory(root, root / "out")
            self.assertEqual(result["unique_match_ids_extracted"], 1)

    def test_reports_invalid_har_shape(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root / "bad.har").write_text("{}", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "log.entries"):
                discover_har_directory(root, root / "out")


if __name__ == "__main__":
    unittest.main()
