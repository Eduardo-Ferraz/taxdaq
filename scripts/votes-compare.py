"""Compare every ballot in data/votes.json with the pages the chambers publish for readers.

scripts/votes.py reads the House XML file and the Chamber API. This reads the
HTML pages instead. Pass a directory to read saved copies named house.html and
camara.html instead of downloading.
"""

from difflib import get_close_matches
from html import unescape
import json
from pathlib import Path
import re
import sys
import unicodedata
import urllib.request

HOUSE = "https://clerk.house.gov/Votes/2025190"
CAMARA = "https://www.camara.leg.br/presenca-comissoes/votacao-portal?reuniao=79532&itemVotacao=13187"
WORDS = {"Aye": "yes", "No": "no", "Sim": "yes", "Art. 17": "presiding"}
# The Chamber page shortens three party names.
SHORT = {"podemos": "pode", "republican": "republicanos", "solidaried": "solidariedade"}
saved = Path(sys.argv[1]) if len(sys.argv) > 1 else None


def get(name, url):
    if saved:
        return (saved / name).read_text(encoding="utf-8")
    request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    return urllib.request.urlopen(request).read().decode("utf-8")


def plain(name):
    letters = unicodedata.normalize("NFD", unescape(name).lower())
    return re.sub("[^a-z]", "", letters)


votes = {
    v["id"]: v["ballots"]
    for v in json.loads(Path("data/votes.json").read_text(encoding="utf-8"))["votes"]
}

# House: each row links the member by the ID the XML file uses.
page = get("house.html", HOUSE)
rows = {}
for row in re.findall(r"<tr>(.*?)</tr>", page[page.index('id="member-votes"') :], re.S):
    who = "US-" + re.search(r"(?:/Members/|index=)(\w+)", row)[1]
    assert who not in rows, who
    rows[who] = WORDS[re.search(r'data-label="vote">([^<]+)<', row)[1]]
ballots = votes["US-H-2025-190"]
for who, name, _, _, code in ballots:
    assert rows.pop(who) == code, name
assert not rows, rows
print("US House roll call 190: all %d ballots match the Clerk page" % len(ballots))

# Chamber: the page has no IDs and shortens some names, so match inside each
# state by exact name, then by the first 12 letters, then by the closest name.
# Each page row is used once.
page = get("camara.html", CAMARA)
rows = {}
for name, party, state, word in re.findall(
    r'<span class="nome">([^<]+)</span>\s*<span class="nomePartido">\(([^)]*)-(\w\w)\)</span>'
    r'\s*(?:<span class="votou">-votou<span class="voto[^"]*">([^<]+)</span>)?',
    page,
):
    assert plain(name) not in rows.setdefault(state, {}), name
    rows[state][plain(name)] = (word, party.lower())
ballots = votes["BR-CD-2487436-169"]
steps = [
    lambda want, names: [n for n in names if n == want],
    lambda want, names: [n for n in names if want.startswith(n[:12]) or n.startswith(want[:12])],
    lambda want, names: get_close_matches(want, names, 1, 0.6),
]
pending, other_party = ballots, 0
for number, step in enumerate(steps, 1):
    rest = []
    for ballot in pending:
        _, name, party, state, code = ballot
        found = step(plain(name), rows[state])
        if len(found) != 1:
            rest.append(ballot)
            continue
        word, shown = rows[state].pop(found[0])
        assert WORDS[word] == code, name
        other_party += SHORT.get(shown, shown) != party.lower()
    print("Chamber vote 2487436-169: step %d matched %d ballots" % (number, len(pending) - len(rest)))
    pending = rest
assert not pending, [ballot[1] for ballot in pending]
left = [word for names in rows.values() for word, _ in names.values()]
assert not any(left), left
print("All %d ballots match the session page" % len(ballots))
print("The page lists %d more deputies without a vote" % len(left))
print("The page shows another party for %d of the %d deputies" % (other_party, len(ballots)))
