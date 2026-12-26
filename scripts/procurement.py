"""Rebuild latest OECD general-government procurement shares in GDP."""

import csv
import json
from pathlib import Path
import sys
import urllib.request

URL = "https://sdmx.oecd.org/public/rest/data/OECD.GOV.GIP,DSD_GOV@DF_GOV_PPROC_YU,1.0/A..GPROC....?startPeriod=2007&format=csvfilewithlabels"
raw = (
    Path(sys.argv[1]).read_bytes()
    if len(sys.argv) > 1
    else urllib.request.urlopen(URL).read()
)
shares = {}
for r in csv.DictReader(raw.decode("utf-8-sig").splitlines()):
    if r["UNIT_MEASURE"] != "PT_B1GQ" or r["SECTOR"] != "S13" or not r["OBS_VALUE"]:
        continue
    year, value, code = int(r["TIME_PERIOD"]), float(r["OBS_VALUE"]), r["REF_AREA"]
    assert 0 < value < 100 and r["UNIT_MULT"] == "0"
    if year > shares.get(code, [0])[0]:
        shares[code] = [year, value]
assert all(k in shares for k in ("USA", "CAN", "MEX", "BRA"))
Path("data/procurement.json").write_text(
    json.dumps(shares, sort_keys=True, indent=2) + "\n"
)
