"""Rebuild the votes in data/votes.json from the House Clerk and the Chamber API.

Coverage, measures and articles in that file are written by hand and kept.
Pass a directory to read saved copies named roll190.xml, <vote id>.json and
<vote id>-votos.json instead of downloading.
"""

from collections import Counter
from datetime import datetime
import json
from pathlib import Path
import re
import sys
import time
import urllib.request
import xml.etree.ElementTree as ET

HOUSE = "https://clerk.house.gov/evs/2025/roll190.xml"
CAMARA = "https://dadosabertos.camara.leg.br/api/v2/votacoes/"
saved = Path(sys.argv[1]) if len(sys.argv) > 1 else None


def get(name, url):
    if saved:
        return (saved / name).read_bytes()
    time.sleep(2)
    request = urllib.request.Request(url, headers={"Accept": "application/json"})
    return urllib.request.urlopen(request).read()


# Ballot words this build accepts. Any other word, such as an abstention in
# the Chamber, stops the build.
CODES = {
    "Aye": "yes",
    "Sim": "yes",
    "No": "no",
    "Não": "no",
    "Present": "present",
    "Not Voting": "absent",
    "Artigo 17": "presiding",
}

# Stage and bill version are set by hand. The text of the final vote is the
# rapporteur's opinion that the vote record cites.
BRAZIL = [
    ("2487436-155", "procedural", None),
    ("2487436-165", "amendment", None),
    (
        "2487436-169",
        "final",
        "https://www.camara.leg.br/proposicoesWeb/prop_mostrarintegra?codteor=3011792",
    ),
    ("2487436-172", "procedural", None),
]
votes = []


def add(vote):
    cast = Counter(ballot[4] for ballot in vote["ballots"])
    for code, count in (vote["tally"] or {}).items():
        assert cast[code] == count, (vote["id"], code, cast[code], count)
    votes.append(vote)


root = ET.fromstring(get("roll190.xml", HOUSE))
meta = root.find("vote-metadata")
total = meta.find("vote-totals/totals-by-vote")
assert meta.findtext("rollcall-num") == "190"
assert meta.findtext("legis-num") == "H R 1"
assert meta.findtext("vote-type") == "RECORDED VOTE"
add(
    {
        "id": "US-H-2025-190",
        "measure": "US-HR-1-119",
        "chamber": "US House of Representatives",
        "date": datetime.strptime(meta.findtext("action-date"), "%d-%b-%Y")
        .date()
        .isoformat(),
        "question": meta.findtext("vote-question"),
        "stage": "final",
        "result": {"Passed": "approved", "Failed": "rejected"}[
            meta.findtext("vote-result")
        ],
        "record": "https://clerk.house.gov/Votes/2025190",
        "text": "https://www.govinfo.gov/content/pkg/BILLS-119hr1eas/html/BILLS-119hr1eas.htm",
        "tally": {
            "yes": int(total.findtext("yea-total")),
            "no": int(total.findtext("nay-total")),
            "present": int(total.findtext("present-total")),
            "absent": int(total.findtext("not-voting-total")),
        },
        "ballots": [
            [
                "US-" + who.get("name-id"),
                who.text,
                who.get("party"),
                who.get("state"),
                CODES[row.findtext("vote")],
            ]
            for row in root.iter("recorded-vote")
            for who in [row.find("legislator")]
        ],
    }
)

for key, stage, text in BRAZIL:
    vote = json.loads(get(key + ".json", CAMARA + key))["dados"]
    cast = json.loads(get(key + "-votos.json", CAMARA + key + "/votos"))["dados"]
    assert vote["id"] == key and vote["siglaOrgao"] == "PLEN"
    assert any(p["id"] == 2487436 for p in vote["proposicoesAfetadas"])
    # The description states the official count only for a recorded vote.
    stated = re.search(r"Sim: (\d+); (?:Não: (\d+); )?Total: (\d+)\.$", vote["descricao"])
    assert bool(stated) == bool(cast), key
    assert not stated or int(stated[1]) + int(stated[2] or 0) == int(stated[3]), key
    add(
        {
            "id": "BR-CD-" + key,
            "measure": "BR-PL-1087-2025",
            "chamber": "Câmara dos Deputados",
            "date": vote["data"],
            "question": vote["descUltimaAberturaVotacao"],
            "stage": stage,
            "result": {1: "approved", 0: "rejected"}[vote["aprovacao"]],
            "record": CAMARA + key,
            "text": text,
            "tally": stated and {"yes": int(stated[1]), "no": int(stated[2] or 0)},
            "ballots": [
                [
                    "BR-%d" % who["id"],
                    who["nome"],
                    who["siglaPartido"],
                    who["siglaUf"],
                    CODES[row["tipoVoto"]],
                ]
                for row in cast
                for who in [row["deputado_"]]
            ],
        }
    )

path = Path("data/votes.json")
old = json.loads(path.read_text(encoding="utf-8"))
old["votes"] = sorted(votes, key=lambda v: (v["date"], v["id"]))
# One ballot per line keeps the file reviewable.
text = re.sub(
    r'\[\n\s+("(?:US|BR)-[^"]+"),\n\s+("[^"]*"),\n\s+("[^"]*"),\n\s+("[^"]*"),\n\s+("[^"]*")\n\s+\]',
    r"[\1, \2, \3, \4, \5]",
    json.dumps(old, ensure_ascii=False, indent=1),
)
path.write_text(text + "\n", encoding="utf-8", newline="\n")
