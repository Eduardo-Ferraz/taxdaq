"""Score guesses of how each deputy votes in recorded floor votes of Brazil's Chamber.

Downloads the Chamber's yearly bulk files to work/votes and prints the share of
ballots in the last year that each guess gets right. A guess uses only votes
from earlier months, the deputy's party and the orientations that leaders give
for the vote itself. Pass --model to also fit a logistic regression per deputy
with scikit-learn.
"""

from collections import defaultdict
import csv
from pathlib import Path
import random
import re
import sys
import urllib.request

YEARS = range(2023, 2027)
FILES = "https://dadosabertos.camara.leg.br/arquivos/%s/csv/%s-%d.csv"
SIDE = {"Sim": 1, "Não": -1}
TAX = re.compile("tribut|imposto|al[ií]quota", re.I)
STATED = re.compile(r"Sim:\s*(\d+)(?:\s*[;,]\s*[Nn]ão:\s*(\d+))?")
# Earlier ballots that a deputy, or a party, needs with a label before it is used.
DEPUTY, PARTY = 60, 200
HINDSIGHT = "rest of the deputy's party on the same vote (hindsight)"
MODEL = "logistic regression per deputy"
with_model = "--model" in sys.argv
work = Path("work/votes")
work.mkdir(parents=True, exist_ok=True)
csv.field_size_limit(10**9)


def table(name):
    for year in YEARS:
        path = work / ("%s-%d.csv" % (name, year))
        if not path.exists():
            urllib.request.urlretrieve(FILES % (name, name, year), path)
        with open(path, encoding="utf-8-sig", newline="") as file:
            yield from csv.DictReader(file, delimiter=";")


floor = {v["id"]: v for v in table("votacoes") if v["siglaOrgao"] == "PLEN"}
ballots, words = defaultdict(list), defaultdict(lambda: defaultdict(int))
for row in table("votacoesVotos"):
    vote = row["idVotacao"]
    if vote in floor:
        words[vote][row["voto"]] += 1
        if row["voto"] in SIDE:
            ballots[vote].append(
                (row["deputado_id"], row["deputado_siglaPartido"], SIDE[row["voto"]])
            )
leaders = defaultdict(dict)
for row in table("votacoesOrientacoes"):
    if row["idVotacao"] in ballots and row["orientacao"] in SIDE:
        leaders[row["idVotacao"]][row["siglaBancada"]] = SIDE[row["orientacao"]]
taxes = {
    row["idVotacao"]
    for row in table("votacoesProposicoes")
    if row["idVotacao"] in ballots and TAX.search(row["proposicao_ementa"])
}

columns = lambda v: (int(floor[v]["votosSim"]), int(floor[v]["votosNao"]))
stated = {v: STATED.search(floor[v]["descricao"]) for v in words}
differ = [
    v
    for v, found in stated.items()
    if found and (int(found[1]), int(found[2] or columns(v)[1])) != columns(v)
]
print("recorded floor votes", len(words), "with", sum(sum(w.values()) for w in words.values()), "ballots")
print("count columns equal the ballots in", sum(columns(v) == (w["Sim"], w["Não"]) for v, w in words.items()))
print("descriptions that state a count", sum(map(bool, stated.values())), "and differ from the columns", differ)

order = sorted(ballots, key=lambda vote: (floor[vote]["dataHoraRegistro"], vote))
last = str(YEARS[-1])
test = {vote for vote in order if floor[vote]["data"] >= last}
groups = defaultdict(list)
for vote in order:
    if vote in test:
        groups[vote.split("-")[0]].append(vote)
tax_groups = {group for group, votes in groups.items() if taxes.intersection(votes)}
print("votes with a yes or no ballot", len(order), "from", floor[order[0]]["data"], "to", floor[order[-1]]["data"])
print("yes or no ballots", sum(map(len, ballots.values())))
print("votes in", last, len(test), "filed under", len(groups), "proposition IDs, with", sum(len(ballots[v]) for v in test), "yes or no ballots")
print("of those, on bills whose summary names a tax", len(test & taxes), "votes under", len(tax_groups), "proposition IDs")
print("votes in", last, "where the Government gives a yes or a no", sum("Governo" in leaders[v] for v in test))

# agreed[key][label] = [ballots on the side of the label, ballots] in earlier months
agreed = defaultdict(lambda: defaultdict(lambda: [0, 0]))
before = [side for vote in order if vote not in test for _, _, side in ballots[vote]]
usual = 1 if sum(before) > 0 else -1


def counted(vote, deputy, party):
    """Vote with, or against, the label whose past agreement is farthest from half."""
    for key, enough in ((deputy, DEPUTY), ("party " + party, PARTY)):
        best = None
        for label, side in leaders[vote].items():
            agree, total = agreed[key][label]
            if total >= enough and (best is None or abs(agree / total - 0.5) > abs(best[0])):
                best = (agree / total - 0.5, side)
        if best:
            return best[1] if best[0] >= 0 else -best[1]
    return usual


def learn(votes):
    for vote in votes:
        for deputy, party, side in ballots[vote]:
            for key in (deputy, "party " + party):
                for label, said in leaders[vote].items():
                    agreed[key][label][0] += said == side
                    agreed[key][label][1] += 1


def fit(votes):
    """One logistic regression per deputy on the orientations of every label."""
    from sklearn.linear_model import LogisticRegression

    labels = sorted({label for vote in votes for label in leaders[vote]})
    row = lambda vote: [leaders[vote].get(label, 0) for label in labels]
    seen = defaultdict(lambda: ([], []))
    for vote in votes:
        for deputy, _, side in ballots[vote]:
            seen[deputy][0].append(row(vote))
            seen[deputy][1].append(side)
    models = {
        deputy: LogisticRegression(max_iter=500).fit(x, y)
        for deputy, (x, y) in seen.items()
        if len(y) >= 100 and len(set(y)) > 1
    }

    def guess(vote, deputy, party):
        own[deputy in models] += 1
        if deputy in models:
            return int(models[deputy].predict([row(vote)])[0])
        return counted(vote, deputy, party)

    return guess


guesses = {
    "always the commonest ballot": lambda vote, deputy, party: usual,
    "the Government's orientation": lambda vote, deputy, party: leaders[vote].get("Governo", usual),
    "counting rule": counted,
}
month = lambda vote: floor[vote]["data"][:7]
right = {name: defaultdict(int) for name in [*guesses, HINDSIGHT] + [MODEL] * with_model}
own = [0, 0]
learned = 0
for position, vote in enumerate(order):
    if vote not in test:
        continue
    if month(vote) != month(order[position - 1]):
        # A new month: learn from every vote before it.
        learn(order[learned:position])
        learned = position
        if with_model:
            guesses[MODEL] = fit(order[:position])
    party_sum = defaultdict(int)
    for _, party, side in ballots[vote]:
        party_sum[party] += side
    for deputy, party, side in ballots[vote]:
        for name, guess in guesses.items():
            right[name][vote] += guess(vote, deputy, party) == side
        # A tie in the rest of the party counts as wrong.
        right[HINDSIGHT][vote] += (party_sum[party] - side) * side > 0


def share(chosen, name, other=None):
    votes = [vote for group in chosen for vote in groups[group]]
    hit = sum(right[name][v] - (right[other][v] if other else 0) for v in votes)
    return 100 * hit / sum(len(ballots[v]) for v in votes)


# Votes filed under one proposition resemble each other, so the interval draws
# proposition IDs, not votes.
random.seed(0)
draws = [random.choices(list(groups), k=len(groups)) for _ in range(2000)]


def interval(name, other=None):
    shares = sorted(share(draw, name, other) for draw in draws)
    return "95%% interval %.1f to %.1f" % (shares[50], shares[1949])


for name in right:
    print("%-58s %.1f%%  %s" % (name, share(groups, name), interval(name)))
    print("%-58s %.1f%%" % ("  on tax bills", share(tax_groups, name)))
if with_model:
    print("model minus counting rule, percentage points:", interval(MODEL, "counting rule"))
    print("share of ballots guessed by the deputy's own model: %.1f%%" % (100 * own[1] / sum(own)))
