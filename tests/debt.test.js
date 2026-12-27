import test from "node:test";
import assert from "node:assert/strict";
import data from "../data/debt.json" with { type: "json" };
import {
  projection,
  householdRows,
  rateLabel,
  pearson,
  dollarCorrelations,
  exchangeChange,
} from "../src/debt.js";
import { parseNews } from "../src/debt-news.js";
import { codes } from "../src/model.js";

test("Year-end balances interpolate in local time, including decreases and missing data", () => {
  const rows = { 2023: [50, 2000], 2024: [20, 4000], 2025: [null, 5000] };
  const at = (ms) => projection(rows, "BR", ms);
  const start = Date.parse("2024-01-01T03:00:00Z");
  assert.equal(at(start).total, 1000);
  assert.equal(at(start + 183 * 86400000).total, 900);
  assert.equal(at(start).speed, -200 / (366 * 86400));
  assert.equal(at(start + 366 * 86400000).total, null);
  assert.equal(at(start - 1).speed, null);
});
test("Every picker option has a snapshot and debt never uses an unrelated country", () => {
  const { countries, banks } = data;
  const year = data.date.slice(0, 4);
  let covered = 0;
  for (const code of codes) {
    const { annual, bank, cpi, reserves } = countries[code];
    const model = projection(annual, code, Date.parse(year + "-06-01"));
    if (model.total != null) {
      assert.ok(Number.isFinite(model.total) && model.total >= 0, code);
      covered++;
    }
    for (const series of [
      cpi,
      reserves,
      banks[bank]?.rates || [],
      banks[bank]?.decisions || [],
    ]) {
      series.forEach(([date, v, link], i) => {
        if (i) assert.ok(date > series[i - 1][0], code + " " + date);
        assert.ok(v == null || Number.isFinite(v));
        if (typeof link === "string") assert.ok(link.startsWith("https://"));
      });
    }
  }
  assert.ok(covered >= 180);
});
test("Central bank records preserve holds, the Fed range and Copom meeting numbers", () => {
  const { BR, US, XM } = data.banks;
  assert.equal(
    new Set(BR.decisions.map((r) => r[2])).size,
    BR.decisions.at(-1)[2],
  );
  for (const bank of [BR, US, XM]) {
    assert.ok(
      bank.decisions.some((r, i) => i && r[1] === bank.decisions[i - 1][1]),
    );
    assert.equal(
      bank.decisions.filter((r) => r[0].startsWith("2025")).length,
      8,
    );
  }
  assert.equal(
    rateLabel("US", "2025-01-29", 4.375, (n, d) => n.toFixed(d)),
    "4.25–4.50%",
  );
  assert.equal(
    rateLabel("US", "2007-01-31", 5.25, (n, d) => n.toFixed(d)),
    "5.25%",
  );
});
test("RSS and Atom headlines accept secure links, ignore invalid dates and scripts", () => {
  const feed =
    '<item><title>Rates &amp; bonds</title><link><![CDATA[https://example.org/news]]></link><pubDate>Tue, 02 Dec 2025 12:00:00 GMT</pubDate></item><entry><title type="text">Selic</title><updated>2025-12-02T11:00:00Z</updated><link rel="alternate" href="https://example.org/br" /></entry>';
  assert.equal(parseNews(feed)[0].title, "Rates & bonds");
  assert.equal(parseNews(feed)[1].link, "https://example.org/br");
  assert.equal(parseNews(feed.replaceAll("https://", "javascript:")).length, 0);
  assert.equal(parseNews(feed.replace("2025-12-02", "not-a-date")).length, 1);
});

test("A dollar quote measures the price of one USD and preserves missing prior periods", () => {
  const rows = [
    ["2024-03", 4],
    ["2025-03", 5],
  ];
  assert.equal(exchangeChange({ rows }).change, 25);
  assert.equal(exchangeChange({ rows: rows.slice(-1) }), null);
  const fx = data.countries;
  assert.equal(fx.BR.fx.unit, "BRL");
  assert.equal(fx.US.fx.source, "Fed");
  assert.equal(fx.PT.fx.unit, "EUR");
  assert.equal(fx.EC.fx.rows.length, 0);
  assert.ok(Object.values(fx).filter((c) => c.fx.rows.length).length >= 195);
  for (const country of Object.values(fx))
    country.fx.rows.forEach(([date, value], i, rows) => {
      assert.ok(value > 0 && Number.isFinite(value));
      assert.ok(date <= data.date && (!i || date > rows[i - 1][0]));
    });
});
test("Correlations require variation and match only complete adjacent months", () => {
  assert.equal(
    pearson([
      [0, 1],
      [1, 3],
      [2, 5],
    ]),
    1,
  );
  assert.equal(
    pearson([
      [1, 1],
      [2, 0],
      [3, -1],
    ]),
    -1,
  );
  assert.equal(
    pearson([
      [0, 1],
      [0, 3],
    ]),
    null,
  );
  const sample = { ...data.countries.US, ...data.banks.US, date: data.date };
  const r = dollarCorrelations(sample);
  assert.equal(r.n, 36);
  assert.ok(Math.abs(r.rate) <= 1 && Math.abs(r.inflation) <= 1);
  assert.ok(r.to < data.date.slice(0, 7));
  assert.equal(
    dollarCorrelations({ ...sample, cpi: sample.cpi.slice(-18) }),
    null,
  );
});

test("Household credit balances reconcile without counting card components twice", () => {
  for (const code of ["BR", "US"]) {
    const { balances, total, month, card } = data.countries[code].credit;
    assert.match(month, /^\d{4}-(0[1-9]|1[012])$/);
    assert.ok(month <= data.date.slice(0, 7));
    assert.ok(total > 0 && balances.mortgage > 0 && balances.card > 0);
    assert.ok(
      Object.values(balances).every((v) => Number.isFinite(v) && v >= 0),
    );
    assert.equal(
      Object.values(balances).reduce((a, b) => a + b, 0),
      total,
    );
    if (code === "BR") {
      const { revolving, installment, noInterest } = card;
      assert.ok(
        Math.abs(revolving + installment + noInterest - balances.card) <= 2e6,
      );
    } else {
      assert.equal(card, undefined);
      assert.ok(balances.heloc > 0);
    }
  }
});

test("Comparison covers the entire household balance in either country order", () => {
  const { BR, US } = data.countries;
  for (const pair of [
    [BR.credit, US.credit],
    [US.credit, BR.credit],
  ]) {
    const rows = householdRows(pair);
    assert.equal(rows.at(-1).key, "other");
    pair.forEach(({ balances }, i) => {
      const reported = rows.filter((row) => row.shares[i] != null);
      assert.deepEqual(
        reported.map((row) => row.key).sort(),
        Object.keys(balances).sort(),
      );
      assert.ok(
        Math.abs(reported.reduce((sum, row) => sum + row.shares[i], 0) - 100) <
          1e-8,
      );
    });
  }
});
test("Missing household data is distinct from a reported zero", () => {
  const credit = { total: 10, balances: { card: 0, mortgage: 10 } };
  assert.deepEqual(householdRows([undefined, credit]), [
    { key: "mortgage", shares: [null, 100] },
    { key: "card", shares: [null, 0] },
  ]);
  assert.deepEqual(householdRows([undefined, undefined]), []);
});
