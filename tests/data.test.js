import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  clockAmounts,
  calculate,
  time,
  link,
  codes,
  compareScore,
} from "../src/model.js";
import { pearson } from "../src/babel.js";
import { daily, rolling } from "../src/feed.js";
const read = (k) => JSON.parse(readFileSync("data/" + k + ".json", "utf8"));
test("annual reports and scenarios reconcile", () => {
  for (let k of ["US", "MX", "CA", "BR"]) {
    let p = read(k);
    for (let [rows, target] of [
      [p.levels, p.total],
      [p.categories, p.total],
      [p.spending.items, p.spending.total],
    ]) {
      let diff = rows.reduce((s, v) => s + v[1], 0) - target;
      assert.ok(Math.abs(diff) < target * 0.0001, k + " " + diff);
    }
    assert.equal(Object.keys(p.products).length, 7);
    assert.ok(
      p.sources.every(([t, h]) => t && new URL(h).protocol === "https:"),
    );
  }
});
test("progressive rates, payroll caps, regional credits and consumption", () => {
  let us = calculate("US", read("US").personal, 100000, 3500, 0.6);
  assert.equal(us.income, 13170);
  assert.equal(us.payroll, 7650);
  assert.equal(us.indirect.toFixed(2), "1482.35");
  let ca = calculate("CA", read("CA").personal, 80000, 3000, 0.6);
  assert.equal((ca.income + ca.payroll).toFixed(2), "19302.50");
  let br = (g) => calculate("BR", read("BR").personal, g, 3500, 0.6);
  assert.equal(br(60000).income.toFixed(2), "0.00");
  assert.equal(br(72000).income.toFixed(2), "3387.01");
  assert.equal(br(72000).payroll.toFixed(2), "7698.17");
  assert.equal(br(72000).indirect.toFixed(2), "4536.00");
  const mx = calculate("MX", read("MX").personal, 360000, 16000, 0.6);
  assert.ok(mx.income > 40000 && mx.income < 70000);
});
test("matched Treasury reporting windows and malformed input", () => {
  let d = read("daily");
  assert.throws(() => daily({ data: [] }));
  for (let n of [1, 30, 49])
    for (let b of [true, false]) {
      let rows = rolling(d, n, b);
      assert.ok(rows.every(([, v, prior]) => Number.isFinite(v + prior)));
      let expected = d
        .filter(([x], i) =>
          n === 1 ? !i : Date.parse(d[0][0]) - Date.parse(x) < n * 86400000,
        )
        .flatMap((r) => (b ? r.slice(10) : r.slice(1, 10)))
        .reduce((a, v) => a + v, 0);
      assert.equal(
        rows.reduce((s, r) => s + r[1], 0),
        expected,
      );
    }
});
test("country routes and local time", () => {
  assert.equal(new Set(codes.map(link)).size, codes.length);
  for (let k of codes) assert.ok(Number.isFinite(time(Date.now(), k).elapsed));
  assert.equal(time(Date.parse("2024-01-01T05:00:00Z"), "US").seconds, 0);
  assert.equal(time(Date.parse("2024-01-01T05:00:00Z"), "US").days, 366);
  for (let r of Object.values(read("clocks")))
    assert.ok(r.total > 0 && r.currency.length === 3 && r.year >= 2015);
});
test("correlation and rank ties", () => {
  assert.equal(pearson([1, 2, 3], [3, 2, 1]), -1);
  assert.equal(pearson([1, 1, 1], [1, 2, 3]), null);
  let a = [{ v: 2 }, { v: 2 }, { v: 1 }];
  assert.equal(compareScore(a, "v", a[0], false), 75);
});
test("clock advances through the repeated local hour", () => {
  let a = Date.parse("2026-11-01T05:59:59Z");
  assert.ok(time(a + 1000, "US").seconds > time(a, "US").seconds);
});

test("Per capita uses the same year-to-date estimate as This year, resetting at local midnight on January 1", () => {
  const record = { total: 366000, population: 100 };
  const at = (t) =>
    clockAmounts(record, Date.parse(t), Date.parse(t) - 1000, "BR").amounts;
  const mid = at("2024-07-02T03:00:00Z");
  assert.equal(mid.today, 0);
  assert.equal(mid.year, 183000);
  assert.equal(mid.capita, mid.year / 100);
  assert.equal(at("2025-01-01T02:59:59Z").capita.toFixed(2), "3660.00");
  assert.equal(at("2025-01-01T03:00:00Z").capita, 0);
  assert.equal(clockAmounts({ total: 1 }, 0, 0, "US").amounts.capita, null);
});
test("Clock GDP percentages match the same revenue series and year", () => {
  const clocks = read("clocks"),
    world = read("world");
  for (const [code, clock] of Object.entries(clocks)) {
    assert.ok(clock.taxGDP > 0 && clock.taxGDP < 100, code);
    const row = world.data[code]?.[clock.year];
    if (row) {
      assert.equal(row[world.keys.indexOf("source")], clock.source, code);
      assert.ok(
        Math.abs(row[world.keys.indexOf("tax")] - clock.taxGDP) < 0.00001,
        code,
      );
    }
  }
  const { BR } = clocks;
  assert.equal(BR.taxGDP.toFixed(2), "33.68");
  assert.equal(((BR.total * 100) / BR.taxGDP / 1e12).toFixed(2), "11.74");
});

test("Brazil uses Receita annual offsets, relief limits and separate IBPT benchmark", () => {
  const p = read("BR").personal;
  const at = (gross) => calculate("BR", p, gross, 3500, 0.6);
  assert.equal(at(60000).income, 0);
  assert.equal(at(72000).federal.credit, 1548.33);
  assert.equal(at(88200).federal.credit, 0);
  assert.equal(at(96000).taxable, 78360);
  assert.equal(at(96000).income, 10644.34);
  assert.equal(at(96000).federal.rate, 0.275);
  assert.equal(Math.round(at(96000).burden * 365), 100);
  const result = at(96000);
  assert.equal(result.federal.before, 78360 * 0.275 - 10904.66);
  assert.equal(result.total, result.income + result.payroll + result.indirect);
  const { income, property, consumption, rate } = p.benchmark;
  assert.equal((income + property + consumption).toFixed(2), rate.toFixed(2));
  assert.equal(Math.round(rate * 3.65), 150);
});
test("IRS standard deduction and 2026 marginal tax thresholds", () => {
  const at = (g) => calculate("US", read("US").personal, g, 0, 0);
  assert.equal(at(16100).income, 0);
  assert.equal(at(28500).income, 1240);
  assert.equal(at(66500).income, 5800);
  assert.equal(at(66501).income, 5800.22);
  assert.equal(at(656701).federal.rate, 0.37);
});
test("Canada deducts enhanced CPP before applying federal and Alberta schedules", () => {
  const at = (g) => calculate("CA", read("CA").personal, g, 0, 0);
  assert.equal(at(80000).taxable, 79073);
  assert.equal(at(60000).federal.tax, 5338.3);
  assert.equal(at(60000).regional.tax, 2631.3);
  assert.equal(at(100000).federal.tax, 13301.6);
  assert.equal(at(100000).regional.tax, 6470.38);
  assert.equal(at(300000).federal.rate, 0.33);
  assert.equal(at(300000).regional.rate, 0.14);
});
test("Mexico uses fixed quotas and an inclusive monthly subsidy ceiling", () => {
  const at = (g) => calculate("MX", read("MX").personal, g, 0, 0);
  assert.equal(at(360000).income, 54235.91);
  assert.equal(at(210403.7).income, 22282.14);
  assert.equal(at(137911.92).federal.credit, 6428.36);
  assert.equal(at(137911.93).federal.credit, 0);
  assert.equal(at(5107703.93).income, 1601862.46);
});

test("Only show tax days when monthly expenses fit take-home pay", () => {
  const personal = read("BR").personal;
  const budget = calculate("BR", personal, 1000, 3500, 0.53);
  assert.equal(budget.monthlyBudget, 77.08);
  assert.equal(budget.burden, null);
  assert.equal(calculate("BR", personal, 1000, 77.09, 0).burden, null);
  assert.equal(calculate("BR", personal, 0, 0, 0).burden, null);
  for (const code of ["BR", "US", "MX", "CA"]) {
    const p = read(code).personal;
    const over = calculate(code, p, p.income, p.income, 1);
    assert.equal(over.burden, null);
    const valid = calculate(code, p, p.income, over.monthlyBudget, 1);
    assert.ok(valid.burden > 0 && valid.burden <= 1);
  }
});

test("Brazil defaults to Treasury 2025 expenditure types and keeps the separate 2024 functional breakdown", () => {
  const { spending, byFunction } = read("BR");
  assert.equal(spending.period, "Calendar 2025");
  assert.equal(spending.tax + spending.other, 5032498000000);
  assert.equal(spending.total - spending.tax - spending.other, 946323000000);
  assert.equal(byFunction.period, "Calendar 2024");
  for (const s of [spending, byFunction])
    assert.equal(
      s.items.reduce((sum, [, n]) => sum + n, 0),
      s.total,
    );
});
