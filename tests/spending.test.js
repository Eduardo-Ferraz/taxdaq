import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  spendingToDate,
  budgets,
  spendingRows,
  spendingSeries,
  spendingAmounts,
} from "../src/spending.js";
import { projectClock } from "../src/projection.js";
import { brazilClock } from "../src/brazil.js";
import { forLanguage } from "../src/locale.js";
const data = (name) => JSON.parse(readFileSync("data/" + name + ".json"));
const profiles = Object.fromEntries(
  ["US", "BR", "CA", "MX"].map((k) => [k, data(k)]),
);
const clocks = data("clocks"),
  gdp = data("gdp"),
  feed = data("spending");
function inputs(code, year = 2026) {
  const record = projectClock(
    code,
    code === "BR" ? brazilClock : clocks[code],
    gdp[code],
    year,
  );
  return {
    code,
    year,
    record,
    gdp: gdp[code],
    feed: feed[code],
    profile: profiles[code],
  };
}
const near = (a, b) =>
  assert.ok(Math.abs(a - b) < Math.max(0.01, b * 1e-10), a + " != " + b);
test("Each clock starts spending at zero and reconciles categories and financing independently", () => {
  let count = 0;
  for (const code of Object.keys(clocks)) {
    const base = inputs(code);
    assert.equal(spendingToDate({ ...base, fraction: 0 }).total, 0, code);
    const { total, items, funding } = spendingToDate({
      ...base,
      fraction: 0.72,
    });
    assert.ok(total > 0 && Number.isFinite(total), code);
    if (items.length) {
      count++;
      near(
        items.reduce((a, [, v]) => a + v, 0),
        total,
      );
      for (const [name, value] of items) {
        assert.ok(value >= 0 && Number.isFinite(value), code + name);
        assert.notEqual(forLanguage("pt-BR").tr(name), name);
      }
    }
    if (funding?.length)
      near(
        funding.reduce((a, [name, v]) => a + (name === "Surplus" ? -v : v), 0),
        total,
      );
  }
  assert.ok(count >= 100);
});
test("Brazil uses the same tax receipts and spending total across views", () => {
  const base = { ...inputs("BR"), fraction: 0.6 };
  const a = spendingToDate(base),
    b = spendingToDate({ ...base, byService: true });
  assert.equal(a.total, b.total);
  assert.notDeepEqual(a.items, b.items);
  near(a.funding[0][1], base.record.total * base.fraction);
  near(
    b.total,
    ((profiles.BR.spending.total * base.record.forecast) /
      base.gdp[2025].forecast) *
      base.fraction,
  );
});
test("July fiscal years and missing data are handled explicitly", () => {
  for (const code of ["NU", "CK"]) {
    const base = inputs(code),
      [a, b] = budgets[code].totals;
    near(
      spendingToDate({ ...base, fraction: 181 / 365 }).total,
      (a * 181) / 365,
    );
    near(
      spendingToDate({ ...base, fraction: 182 / 365 }).total,
      (a * 181 + b) / 365,
    );
  }
  const de = inputs("DE");
  assert.equal(spendingToDate({ ...de, feed: null, fraction: 1 }), null);
  assert.equal(
    spendingToDate({
      ...de,
      feed: { years: { 2022: { pct: 35 } } },
      fraction: 1,
    }),
    null,
  );
  const imf = spendingToDate({ ...de, fraction: 0.5 });
  near(imf.total, (de.record.forecast * de.feed.years[2026].pct) / 200);
});
test("Only groups multiple categories below one percent and preserves the full spending total", () => {
  const items = [
    ["Defense", 0.1],
    ["Education", 0.1],
    ["Healthcare", 0.1],
    ["Transport", 1],
    ["Environment", 0.4],
    ["Culture", 0.3],
    ["Pensions", 98],
  ];
  const rows = spendingRows(items, 100);
  assert.deepEqual(rows.at(-1), ["Others", 0.7, items.slice(4, 6)]);
  assert.deepEqual(
    rows.slice(0, -1).map(([k]) => k),
    ["Pensions", "Transport", "Defense", "Education", "Healthcare"],
  );
  assert.equal(spendingRows(items.slice(0, 5), 100).length, 5);
  for (const code of Object.keys(clocks)) {
    for (const byService of [true, false]) {
      const { items, total } = spendingToDate({
        ...inputs(code),
        fraction: 0.87,
        byService,
      });
      if (items.length)
        near(
          spendingRows(items, total).reduce((s, [, v]) => s + v, 0),
          total,
        );
    }
  }
});
test("Category forecasts combine federal changes and national totals", () => {
  for (const [code, mode] of [
    ["US", "items"],
    ["BR", "services"],
    ["BR", "items"],
  ]) {
    const data = inputs(code);
    const { rows, total } = spendingSeries(data, mode);
    near(
      rows.reduce((sum, r) => sum + r.annual, 0),
      total,
    );
    near(
      rows.reduce((sum, r) => sum + r.previous, 0),
      data.profile.spending.total,
    );
    const changes = new Set(
      rows.map((r) => (r.annual / r.previous).toFixed(4)),
    );
    assert.ok(changes.size >= 4, code + " " + mode);
    if (mode !== "items" || code === "US") {
      const health = rows.find((r) => r.name === "Healthcare");
      const defense = rows.find((r) => r.name === "Defense");
      assert.notEqual(
        (health.annual / health.previous).toFixed(4),
        (defense.annual / defense.previous).toFixed(4),
      );
    }
  }
});
test("Years after the last federal report keep its spending mix", () => {
  for (const code of ["BR", "US"]) {
    for (const year of [2027, 2028]) {
      const growth = gdp[code][year].forecast / gdp[code][year - 1].forecast;
      for (const mode of ["services", "items"]) {
        const { rows } = spendingSeries(inputs(code, year), mode);
        for (const { name, annual, previous } of rows)
          assert.ok(
            Math.abs(annual / previous - growth) < 1e-9,
            [code, year, mode, name, annual / previous, growth].join(" "),
          );
      }
    }
  }
});
test("All country windows reconcile to local calendar-year estimates", () => {
  for (const code of Object.keys(clocks)) {
    const props = inputs(code);
    const seconds = 36000,
      days = 365,
      frac = (181 + seconds / 86400) / days;
    const when = {
      seconds,
      days,
      fractions: { current: frac, previous: frac },
    };
    const { rows, fund, total } = spendingSeries(props, "services");
    assert.ok(rows.length, code);
    for (const period of ["today", "1", "30", "ytd"]) {
      let sum = 0;
      for (const row of rows) {
        const { amount, pace, ytd, prior } = spendingAmounts(row, period, when);
        assert.ok(Number.isFinite(amount) && amount >= 0, code);
        assert.ok(pace == null || Number.isFinite(pace));
        if (period === "ytd") {
          near(amount, ytd);
          assert.equal(pace, prior);
        }
        if (period === "today") near(amount, pace * seconds);
        sum += row.name === "Surplus" ? -amount : amount;
      }
      const elapsed =
        period === "today"
          ? seconds / 86400
          : period === "ytd"
            ? frac * days
            : +period;
      const value = (f) =>
        spendingToDate({ ...props, fraction: f, byService: true }).total;
      near(sum, value(frac) - value(frac - elapsed / days));
    }
  }
});
