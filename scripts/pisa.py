"""Rebuild PISA 2025 mathematics scores from Our World in Data's OECD extract."""

import csv
import json
from pathlib import Path
import sys
import urllib.request

URL = "https://ourworldindata.org/grapher/pisa-test-score-mean-performance-on-the-mathematics-scale.csv?csvType=full&useColumnShortNames=true"
YEAR = 2025
# The OECD asks for caution where a sample missed one or more PISA standards.
CAUTION = ["AL", "CA", "NL", "NO", "NZ", "US"]
# Ukraine tested 17 of its 27 regions.
PARTIAL = ["UA"]

if len(sys.argv) > 1:
    raw = Path(sys.argv[1]).read_text(encoding="utf-8-sig")
else:
    request = urllib.request.Request(URL, headers={"User-Agent": "Mozilla/5.0"})
    raw = urllib.request.urlopen(request, timeout=60).read().decode("utf-8-sig")
catalog = json.loads(Path("data/catalog.json").read_text())
codes = {row["iso3"]: code for code, row in catalog.items()} | {"OWID_KOS": "XK"}
scores = {}
for row in csv.DictReader(raw.splitlines()):
    if row["year"] != str(YEAR) or not row["pisa_math_all_average"]:
        continue
    score = float(row["pisa_math_all_average"])
    assert 200 < score < 700
    if row["code"] in codes:
        scores[codes[row["code"]]] = round(score, 1)
assert len(scores) > 75 and all(k in scores for k in ("BR", "US", "JP"))
assert all(k in scores for k in CAUTION + PARTIAL)
Path("data/pisa.json").write_text(
    json.dumps(
        {
            "year": YEAR,
            "source": URL,
            "caution": CAUTION,
            "partial": PARTIAL,
            "scores": dict(sorted(scores.items())),
        },
        indent=2,
    )
    + "\n"
)
