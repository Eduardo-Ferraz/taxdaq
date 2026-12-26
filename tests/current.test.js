import { revenueGap } from "../src/gap.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCounter, counterAt, gdpToDate } from "../src/current.js";
import { historyFor, indicator, taxDays, scenario } from "../src/insights.js";
import { codes, time } from "../src/model.js";
import gdp from "../data/gdp.json" with { type: "json" };
import clocks from "../data/clocks.json" with { type: "json" };
test("ACSP applies the local per-second increment exactly once and expires at midnight", () => {
  const at = Date.parse("2026-12-26T16:12:14Z");
  const observation = {
    Midnight: "2026-12-26T00:00:00",
    Data: "2026-12-26T13:12:14",
    Valor: 4047227493674.12,
    Incremento: 145455.7576054282,
  };
  const row = parseCounter(observation, at);
  assert.equal(
    counterAt(row, at),
    row.base + row.rate * (13 * 3600 + 12 * 60 + 14),
  );
  assert.equal(counterAt(row, Date.parse("2026-12-27T03:00:00Z")), null);
  for (const patch of [
    { Valor: -1 },
    { Incremento: Infinity },
    { Midnight: "2026-12-25T00:00:00" },
  ])
    assert.throws(() => parseCounter({ ...observation, ...patch }, at));
});
test("GDP uses only completed quarters and prorates the residual through the local day", () => {
  const row = gdp.BR[2026];
  const at = (date) => gdpToDate(row, time(Date.parse(date), "BR"));
  assert.equal(at("2026-01-01T03:00:00Z").total, 0);
  assert.equal(at("2026-09-30T12:00:00Z").count, 2);
  const start = at("2026-10-01T03:00:00Z");
  assert.equal(start.count, 3);
  assert.equal(start.reported, 10176150000000);
  assert.equal(start.estimated, 0);
  assert.equal(
    at("2026-11-16T03:00:00Z").total,
    (row.forecast + start.reported) / 2,
  );
  assert.equal(
    gdpToDate(
      { observed: [], forecast: 366 },
      { year: 2028, days: 366, elapsed: 59, seconds: 43200 },
    ).total,
    59.5,
  );
});
test("Every seeded GDP estimate matches clock units and yields a finite positive amount", () => {
  assert.deepEqual(Object.keys(gdp).sort(), Object.keys(clocks).sort());
  for (const [code, years] of Object.entries(gdp)) {
    for (const [year, row] of Object.entries(years)) {
      assert.equal(clocks[code].currency, row.currency, code);
      const period = time(Date.UTC(+year, 11, 30), code);
      const value = gdpToDate(row, period);
      assert.ok(value.total > 0 && Number.isFinite(value.total), code);
      assert.ok(value.estimated >= 0, code);
    }
  }
});
test("Domestic and OECD observations stay separate, with matched HDI years", () => {
  const domestic = historyFor("BR", true);
  assert.equal(domestic.ratios.at(-1).value, 32.4 / 0.798);
  assert.equal(historyFor("BR").ratios.at(-1).value, 33.67751 / 0.796);
  assert.equal(indicator("BR", 2025, "effort"), null);
  assert.equal(domestic.scores.at(-1).value, 35);
  assert.equal(domestic.survey[1], 9.83236);
  for (const code of codes) {
    const history = historyFor(code);
    for (const row of history.ratios) {
      assert.equal(row.source, history.tax.source);
      assert.equal(row.value, indicator(code, row.year, "effort"));
    }
  }
});
test("Tax days distinguish unavailable observations from real zeroes", () => {
  assert.equal(taxDays(null), null);
  assert.equal(taxDays(0), 0);
  assert.equal(Math.round(taxDays(32.4)), 118);
  assert.equal(indicator("BR", 2025, "workerDays"), null);
  assert.equal(Math.round(indicator("US", 2025, "workerDays")), 89);
});
test("Hypothetical losses require an explicit valid input and support decimal commas", () => {
  for (const invalid of ["", " ", "%", "-1", "100.1", "1e2", "1.2.3"])
    assert.equal(scenario(invalid), null);
  assert.equal(scenario("1,5"), 0.015);
  assert.equal(scenario("100"), 1);
  assert.equal(scenario("0"), 0);
});

test("Modeled revenue gaps use income peers, preserve gaps and separate percentages from scores", () => {
  const br = revenueGap("BR");
  assert.equal(br.year, 2025);
  assert.equal(br.group, "UMC");
  assert.equal(br.rank, (br.wgi + br.cpi) / 2);
  assert.equal(br.fraction, 0.04 * ((0.875 - br.rank) / 0.75));
  assert.equal(revenueGap("NU"), null);
  assert.equal(revenueGap("CK"), null);
  let paired = 0,
    single = 0;
  for (const code of Object.keys(clocks)) {
    const model = revenueGap(code);
    if (!model) continue;
    if (model.cpi != null) paired++;
    else {
      single++;
      assert.equal(model.rank, model.wgi);
    }
    assert.ok(
      model.trend.every((v) => Number.isFinite(v) && v >= 0 && v <= 0.04),
    );
    assert.equal(model.fraction, model.trend.at(-1));
    if (model.rank >= 0.875) assert.equal(model.fraction, 0);
  }
  assert.ok(paired >= 170 && single > 0);
});
