import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  agencyFor,
  answerDue,
  channels,
  coins,
  costYear,
  functions,
  holidays,
  measured,
  minimumPeers,
  outcome,
  pisa,
  portfolio,
  requestText,
  returns,
  reviewCounts,
  reviews,
  suggestions,
} from "../src/public-outcomes.js";
import { indicator } from "../src/insights.js";
import { codes } from "../src/model.js";

const spending = JSON.parse(readFileSync("data/spending.json"));
const sum = (values) => values.reduce((a, b) => a + b, 0);
const verdicts = (peers) =>
  ["better", "worse"].map((v) => peers.filter((p) => p.verdict === v).length);

test("PISA scores and program reviews use known countries and areas", () => {
  const scores = Object.entries(pisa.scores);
  assert.equal(scores.length, 87);
  for (const [code, score] of scores) {
    assert.ok(codes.includes(code), code);
    assert.ok(score > 200 && score < 700, code);
  }
  for (const code of [...pisa.caution, ...pisa.partial])
    assert.ok(pisa.scores[code], code);
  assert.equal(new Set(reviews.BR.map((r) => r.page)).size, 82);
  reviews.BR.forEach(({ area, name, year, page }, i) => {
    assert.ok(functions.includes(area), name);
    assert.match(page, /^[a-z0-9-]+$/);
    assert.ok(year >= 2020 && year <= (reviews.BR[i - 1]?.year ?? 2026), name);
  });
  for (const { area, open, date, report } of reviews.US) {
    assert.ok(functions.includes(area) && open > 0, area);
    assert.match(date, /^2026-0[67]-\d\d$/);
    assert.match(report, /^gao-26-\d{6}$/);
  }
});

test("Brazil and US comparisons match the reviewed costs, results and peers", () => {
  const rows = (code) =>
    portfolio(spending, code).areas.map(({ cost, value, year, peers }) => [
      cost,
      value,
      year,
      peers.length,
      ...verdicts(peers),
    ]);
  assert.deepEqual(rows("BR"), [
    [1122, 76, 2024, 14, 5, 0],
    [1138, 377, 2025, 12, 6, 0],
    [659, 19.3, 2023, 12, 9, 0],
  ]);
  assert.deepEqual(rows("US"), [
    [8418, 78.9, 2024, 27, 26, 0],
    [4582, 463, 2025, 26, 14, 2],
    [1474, 5.8, 2023, 27, 23, 0],
  ]);
});

test("Peers have a similar income and verdicts agree in both directions", () => {
  const all = Object.fromEntries(
    codes.map((k) => [k, portfolio(spending, k)]).filter(([, v]) => v),
  );
  const opposite = { better: "worse", worse: "better" };
  let compared = 0;
  for (const [code, { areas }] of Object.entries(all)) {
    const income = indicator(code, costYear, "gdpp");
    areas.forEach(({ area, peers }, i) => {
      if (peers.length >= minimumPeers) compared++;
      for (const peer of peers) {
        const label = [code, area, peer.code].join(" ");
        assert.notEqual(peer.code, code);
        assert.ok(peer.year >= 2020, label);
        assert.ok(
          Math.abs(indicator(peer.code, costYear, "gdpp") / income - 1) <= 0.4,
          label,
        );
        const back = all[peer.code].areas[i].peers.find((p) => p.code === code);
        if (back)
          assert.equal(back.verdict, opposite[peer.verdict] ?? null, label);
      }
    });
  }
  assert.ok(compared > 150, String(compared));
});

test("Missing data never becomes a comparison", () => {
  // Mexico reports spending by type of expense only.
  assert.equal(portfolio(spending, "MX"), null);
  assert.equal(portfolio({}, "BR"), null);
  assert.equal(outcome("VA", "Education"), null);
  for (const { peers } of portfolio(spending, "KE").areas)
    assert.ok(peers.length < minimumPeers);
});

test("Interest, replacement, new assets and the rest add up to all spending", () => {
  const shares = (code) =>
    returns(code).parts.map(({ key, share }) => [key, +share.toFixed(2)]);
  assert.deepEqual(shares("BR"), [
    ["rest", 75.17],
    ["interest", 21.09],
    ["wear", 2.95],
    ["added", 0.78],
  ]);
  assert.deepEqual(shares("US"), [
    ["rest", 76.65],
    ["interest", 13.46],
    ["wear", 7.58],
    ["added", 2.31],
  ]);
  assert.equal(returns("BR").ratio.toFixed(2), "27.03");
  assert.equal(returns("US").ratio.toFixed(2), "5.83");
  for (const code of ["BR", "US"])
    assert.ok(
      Math.abs(sum(returns(code).parts.map((p) => p.share)) - 100) < 1e-9,
    );
  assert.equal(returns("CA"), null);
});

test("A hundred coins stay a hundred after rounding", () => {
  const count = (shares) => {
    const all = coins(shares.map((share, key) => ({ key, share })));
    assert.equal(all.length, 100);
    return shares.map((_, key) => all.filter((k) => k === key).length);
  };
  assert.deepEqual(count([75.17, 21.09, 2.95, 0.78]), [75, 21, 3, 1]);
  assert.deepEqual(count([33.4, 33.3, 33.3]), [34, 33, 33]);
  assert.deepEqual(count([100, 0]), [100, 0]);
});

test("Program reviews are counted once per report and sorted", () => {
  const br = reviewCounts("BR"),
    us = reviewCounts("US");
  assert.equal(sum(br.map((r) => r.count)), 82);
  assert.equal(br.length, functions.length);
  assert.equal(sum(us.map((r) => r.count)), 191);
  for (const rows of [br, us])
    rows.reduce((a, b) => (assert.ok(a.count >= b.count), b));
  assert.equal(reviewCounts("CA"), null);
});

test("Due dates skip weekends and national holidays", () => {
  // Fala.BR registers a request sent on Sunday on Monday, December 28.
  // Day 1 is Tuesday, and day 20 falls on Sunday, January 17.
  assert.equal(answerDue("BR", "2026-12-27"), "2027-01-18");
  // Day 20 is April 21, a national holiday.
  assert.equal(answerDue("BR", "2027-04-01"), "2027-04-22");
  // A request sent on Friday starts counting on Monday.
  assert.equal(answerDue("BR", "2027-01-08"), "2027-02-01");
  // New Year’s Day and Martin Luther King Jr. Day do not count.
  assert.equal(answerDue("US", "2026-12-27"), "2027-01-27");
  assert.equal(answerDue("US", "2027-01-04"), "2027-02-02");
  assert.deepEqual(holidays("US", 2027).toSorted(), [
    "2027-01-01",
    "2027-01-18",
    "2027-02-15",
    "2027-05-31",
    "2027-06-18",
    "2027-07-05",
    "2027-09-06",
    "2027-10-11",
    "2027-11-11",
    "2027-11-25",
    "2027-12-24",
    "2027-12-31",
  ]);
});

test("Every area offers a program and the request asks its own government", () => {
  for (const code of Object.keys(channels))
    for (const area of functions) {
      const list = suggestions(code, area);
      assert.ok(list.length > 0, code + area);
      assert.equal(new Set(list.map((o) => o.name)).size, list.length);
      const years = list.map((o) => o.year ?? 0);
      assert.deepEqual(
        years,
        years.toSorted((a, b) => b - a),
      );
      assert.equal(!agencyFor(code, area), code === "BR");
    }
  const br = requestText("BR", "Programa Bolsa Família", 2025),
    us = requestText("US", "Superfund", 2025);
  assert.match(br, /^Programa: Programa Bolsa Família\n/);
  assert.match(br, /Lei nº 12\.527\/2011/);
  assert.match(us, /^Program: Superfund\n/);
  assert.match(us, /5 U\.S\.C\. § 552/);
  for (const text of [br, us]) {
    assert.equal(text.match(/^\d\. /gm).length, 4);
    assert.equal(text.match(/2025/g).length, 2);
  }
});
