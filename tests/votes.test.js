import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cast, effect, history, timeline } from "../src/votes.js";

const data = JSON.parse(readFileSync("data/votes.json", "utf8"));
const vote = (source, id) => source.votes.find((v) => v.id === id);
const house = vote(data, "US-H-2025-190");
const chamber = vote(data, "BR-CD-2487436-169");
const ballot = (v, id) => v.ballots.find((b) => b[0] === id)?.slice(1);
const none = { raises: 0, lowers: 0, mixed: 0, unverified: 0 };
const LIRA = "BR-160541";
const MASSIE = "US-M001184";
const JOHNSON = "US-J000299";

test("imported tallies match the official counts and the ballots", () => {
  assert.deepEqual(house.tally, { yes: 218, no: 214, present: 0, absent: 0 });
  assert.deepEqual(cast(house), { yes: 218, no: 214 });
  assert.deepEqual(chamber.tally, { yes: 493, no: 0 });
  assert.deepEqual(cast(chamber), { yes: 493, presiding: 1 });
  for (const v of data.votes) {
    assert.ok(data.measures[v.measure], v.id);
    assert.equal(new Set(v.ballots.map((b) => b[0])).size, v.ballots.length);
    // A vote without a recorded count has no ballots and no tally.
    assert.equal(v.tally === null, v.ballots.length === 0, v.id);
  }
  assert.equal(new Set(data.votes.map((v) => v.id)).size, data.votes.length);
});

test("individual ballots match the official records read by hand", () => {
  // https://clerk.house.gov/Votes/2025190
  assert.deepEqual(ballot(house, MASSIE), ["Massie", "R", "KY", "no"]);
  assert.deepEqual(ballot(house, "US-F000466"), [
    "Fitzpatrick",
    "R",
    "PA",
    "no",
  ]);
  assert.deepEqual(ballot(house, "US-J000294"), ["Jeffries", "D", "NY", "no"]);
  assert.deepEqual(ballot(house, JOHNSON), ["Johnson (LA)", "R", "LA", "yes"]);
  // https://www.camara.leg.br/presenca-comissoes/votacao-portal?reuniao=79532&itemVotacao=13187
  assert.deepEqual(ballot(chamber, LIRA), ["Arthur Lira", "PP", "AL", "yes"]);
  assert.deepEqual(ballot(chamber, "BR-204534"), [
    "Tabata Amaral",
    "PSB",
    "SP",
    "yes",
  ]);
  // The Speaker presided and did not vote.
  assert.equal(ballot(chamber, "BR-160674")[3], "presiding");
});

test("four votes and two articles about one bill count as one measure", () => {
  assert.deepEqual(
    timeline(data).map((r) => [r.measure, r.votes.length, r.articles.length]),
    [
      ["US-HR-1-119", 1, 0],
      ["BR-PL-1087-2025", 4, 2],
    ],
  );
  assert.deepEqual(history(data, LIRA), {
    rows: [
      {
        measure: "BR-PL-1087-2025",
        effect: "mixed",
        vote: chamber.id,
        ballot: "yes",
      },
    ],
    supported: { ...none, mixed: 1 },
  });
});

test("only the latest final vote with ballots decides", () => {
  const more = structuredClone(data);
  // A later recorded amendment that the lawmaker opposed.
  const amendment = vote(more, "BR-CD-2487436-165");
  amendment.date = "2025-10-02";
  amendment.ballots = [[LIRA, "Arthur Lira", "PP", "AL", "no"]];
  // An earlier final vote that the lawmaker opposed.
  more.votes.push({
    ...structuredClone(amendment),
    id: "BR-CD-earlier",
    stage: "final",
    date: "2025-09-30",
  });
  // A later final vote that was not recorded by name.
  more.votes.push({
    ...structuredClone(chamber),
    id: "BR-CD-later",
    date: "2025-10-03",
    ballots: [],
  });
  assert.equal(timeline(more)[1].decisive.id, chamber.id);
  assert.deepEqual(history(more, LIRA).supported, { ...none, mixed: 1 });
});

test("only a yes on a bill with an official basis counts for its effect", () => {
  assert.equal(effect(data.measures["BR-PL-1087-2025"]), "mixed");
  assert.equal(effect({ effect: "raises", basis: null }), "unverified");
  assert.equal(
    effect({ effect: "tax hike", basis: "https://x" }),
    "unverified",
  );
  const raises = structuredClone(data);
  raises.measures["US-HR-1-119"].effect = "raises";
  assert.deepEqual(history(raises, JOHNSON).supported, { ...none, raises: 1 });
  assert.deepEqual(history(raises, MASSIE).supported, none);
  // Without the official basis the same vote is unverified.
  raises.measures["US-HR-1-119"].basis = null;
  assert.deepEqual(history(raises, JOHNSON).supported, {
    ...none,
    unverified: 1,
  });
});

test("a missing ballot is not a no and stays in the lawmaker's chamber", () => {
  assert.deepEqual(
    history(data, MASSIE).rows.map((r) => [r.measure, r.ballot]),
    [["US-HR-1-119", "no"]],
  );
  // A second bill in the Chamber whose final vote has no ballot from Lira.
  const more = structuredClone(data);
  more.measures.second = { effect: "raises", basis: "https://x" };
  more.votes.push({
    ...structuredClone(chamber),
    id: "BR-CD-second",
    measure: "second",
    ballots: chamber.ballots.filter((b) => b[0] !== LIRA),
  });
  const lira = history(more, LIRA);
  assert.deepEqual(
    lira.rows.map((r) => [r.measure, r.ballot]),
    [
      ["BR-PL-1087-2025", "yes"],
      ["second", null],
    ],
  );
  assert.deepEqual(lira.supported, { ...none, mixed: 1 });
  // Someone with no ballot anywhere has no rows.
  assert.deepEqual(history(data, "BR-0").rows, []);
});
