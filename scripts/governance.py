"""Pack a fixed set of World Bank income groups and annual WGI observations."""
import json
from pathlib import Path
from download import fetch

urls = {
'control':'https://api.worldbank.org/v2/country/all/indicator/GOV_WGI_CC.EST?format=json&per_page=20000&source=3',
'incomeGroups':'https://api.worldbank.org/v2/country?format=json&per_page=400',
}

for key in ("control", "incomeGroups"):
    fetch((key, urls[key]))
groups = {r["iso2Code"]:r["incomeLevel"]["id"]
          for r in json.loads(Path("work/incomeGroups").read_text())[1]
          if r["incomeLevel"]["id"] in {"HIC","UMC","LMC","LIC"}}
info, records = json.loads(Path("work/control").read_text())
data = {}
for r in records:
    code = r["country"]["id"]
    if code not in groups or r["value"] is None or int(r["date"]) < 2012:
        continue
    data.setdefault(code, {"group":groups[code], "control":{}})["control"][r["date"]] = r["value"]
assert len(data) >= 190 and data["BR"]["control"].get("2025") is not None
Path("data/governance.json").write_text(json.dumps(
    {"updated":info["lastupdated"], "countries":data}, sort_keys=True, separators=(",",":"))+"\n")
