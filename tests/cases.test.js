import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ledger, replay } from "../src/cases.js";

const data = JSON.parse(readFileSync("data/cases.json", "utf8"));
const find = (id) => structuredClone(data.cases.find((c) => c.id === id));
const freepoint = find("BR-PETROBRAS-FREEPOINT");
const durant = find("BR-SAO-PAULO-DURANT");
const sum = (known, shared = 0) => ({ known, unknown: 0, shared });

test("every amount has a dated official source and every reference resolves", () => {
  assert.equal(new Set(data.cases.map((c) => c.id)).size, data.cases.length);
  for (const record of data.cases) {
    const ids = record.amounts.map((a) => a.id);
    assert.equal(new Set(ids).size, ids.length, record.id);
    for (const amount of record.amounts) {
      const where = `${record.id} ${amount.id}`;
      assert.ok(data.kinds[amount.kind], where);
      assert.match(amount.date, /^\d{4}-\d{2}-\d{2}$/, where);
      assert.ok(amount.value === null || amount.value > 0, where);
      // A news article never sets an amount.
      assert.match(data.sources[amount.source].type, /primary|official/, where);
      assert.ok(amount.quotes.length && amount.quotes.every(Boolean), where);
      if (amount.settles) {
        const loss = record.amounts.find((a) => a.id === amount.settles);
        assert.equal(loss?.kind, "loss", where);
        assert.equal(amount.kind, "returned", where);
      }
      if (amount.restates) {
        const loss = record.amounts.find((a) => a.id === amount.restates);
        assert.equal(loss?.kind, "loss", where);
        assert.equal(amount.kind, "ordered", where);
        assert.ok(amount.value >= loss.value, where);
      }
      for (const ruling of amount.rulings ?? []) {
        assert.equal(data.sources[ruling.source].type, "primary", where);
        assert.ok(ruling.date >= amount.date && ruling.quote, where);
      }
    }
    for (const report of record.reports) {
      assert.ok(ids.includes(report.about), `${record.id} ${report.about}`);
      assert.ok(data.sources[report.source] && report.quote, report.source);
    }
    // The first check asks for a news report on each case.
    assert.ok(
      record.reports.some((r) => data.sources[r.source].type === "news"),
      record.id,
    );
  }
});

test("the completed return closes the damage found and nothing else", () => {
  const { totals, outstanding } = ledger(freepoint);
  assert.deepEqual(totals.loss, { BRL: sum(22542907.62) });
  // One payment of R$ 70,334,610.16 to Petrobras, entered as its two parts.
  assert.deepEqual(totals.returned, { BRL: sum(70334610.16) });
  // The fine went to the Treasury. It is not money coming back.
  assert.deepEqual(totals.penalty, { BRL: sum(60919037.13) });
  // Up to $30,304,454.17 of the US amounts is the same money as payments
  // counted elsewhere, so the headline of $98 million is a ceiling.
  assert.deepEqual(totals.ordered, {
    USD: sum(98551150, 30304454.17),
    BRL: sum(131253647.29),
  });
  assert.deepEqual(outstanding, [
    {
      loss: "damage",
      currency: "BRL",
      lost: 22542907.62,
      owed: 22542907.62,
      returned: 22542907.62,
      balance: 0,
      approximate: false,
    },
  ]);
});

test("a later payment changes the balance once and a fine never does", () => {
  const balances = replay(freepoint).map((step) => [
    step.day,
    step.outstanding[0]?.balance,
  ]);
  assert.deepEqual(balances, [
    // The US resolution sets a headline of $98 million and no public loss.
    ["2023-12-14", undefined],
    ["2024-11-14", 22542907.62],
    ["2024-11-25", 0],
    ["2024-12-17", 0],
  ]);
  const before = ledger(freepoint, "2024-12-16").totals.returned;
  assert.deepEqual(ledger(freepoint, "2024-12-17").totals.returned, before);
});

test("a freeze adds no cash returned and no balance", () => {
  const { totals, outstanding } = ledger(durant, "2012-11-15");
  assert.deepEqual(totals, {
    frozen: { USD: { known: 0, unknown: 1, shared: 0 } },
  });
  assert.deepEqual(outstanding, []);
});

test("the ongoing case owes the judgment with interest, less two returns", () => {
  const balances = replay(durant).map((step) => [
    step.day,
    step.outstanding[0]?.owed,
    step.outstanding[0]?.balance,
  ]);
  assert.deepEqual(balances, [
    ["2009-03-30", undefined, undefined],
    ["2012-11-16", 10500055.35, 10500055.35],
    // The court adds compound interest to the sum it found.
    ["2013-01-24", 28344453.84, 28344453.84],
    // An appeal dismissed changes nothing.
    ["2013-04-11", 28344453.84, 28344453.84],
    ["2014-12-11", 28344453.84, 18344453.84],
    ["2015-08-03", 28344453.84, 18344453.84],
    ["2020-02-06", 28344453.84, 9944453.84],
    // An agreement in another currency, not shown as paid, changes nothing.
    ["2023-01-24", 28344453.84, 9944453.84],
  ]);
  const { totals, outstanding } = ledger(durant);
  assert.deepEqual(totals.loss, { USD: sum(10500055.35) });
  assert.deepEqual(totals.returned, { USD: sum(18400000) });
  // Both returns are rounded in their sources.
  assert.equal(ledger(durant, "2013-12-31").outstanding[0].approximate, false);
  assert.equal(outstanding[0].approximate, true);
  // What is claimed in Brazil and the budget of the works stay out of the
  // loss found in Jersey.
  assert.deepEqual(totals.exposure, { USD: sum(344000000) });
  assert.deepEqual(totals.contract, { BRL: sum(300000000) });
  assert.equal(outstanding.length, 1);
});

test("the latest order sets what is owed and any rounded part marks it", () => {
  // Not in the file: a later order that adds interest, listed before the
  // order of 2013.
  const later = find("BR-SAO-PAULO-DURANT");
  later.amounts.unshift({
    id: "later-order",
    kind: "ordered",
    date: "2016-01-01",
    currency: "USD",
    value: 30000000,
    restates: "bribes",
  });
  assert.equal(ledger(later, "2015-12-31").outstanding[0].owed, 28344453.84);
  assert.equal(ledger(later).outstanding[0].owed, 30000000);
  // No figure of the Petrobras case is rounded. A rounded loss or a rounded
  // order would mark the balance as much as a rounded return does.
  assert.equal(ledger(freepoint).outstanding[0].approximate, false);
  for (const id of ["bribes", "judgment"]) {
    const exact = find("BR-SAO-PAULO-DURANT");
    exact.amounts.find((a) => a.id === id).rounded = true;
    assert.equal(ledger(exact, "2013-12-31").outstanding[0].approximate, true);
  }
});

test("a missing figure or another currency leaves the balance unknown", () => {
  const unknown = (change) => {
    const record = find("BR-SAO-PAULO-DURANT");
    const amount = (id) => record.amounts.find((a) => a.id === id);
    change(amount);
    const [row] = ledger(record).outstanding;
    assert.deepEqual([row.owed, row.returned, row.balance], [null, null, null]);
  };
  // The first notice gives the 2020 return in reais. Entered that way, it
  // cannot be subtracted from a judgment in dollars.
  unknown((amount) =>
    Object.assign(amount("return-2020"), { currency: "BRL", value: 34900000 }),
  );
  // Another notice mentions the early returns with no figure.
  unknown((amount) => (amount("returns-to-2014").value = null));
  unknown((amount) => (amount("bribes").value = null));
  unknown((amount) => (amount("judgment").value = null));
});

test("reports are never read, so a repeated figure changes nothing", () => {
  // Five figures were published for the sum the court found and its
  // interest: US$10.5, 22.5, 28.3, 32 and 33 million.
  const about = durant.reports.filter((r) => /bribes|judgment/.test(r.about));
  assert.equal(about.length, 5);
  for (const record of [freepoint, durant]) {
    const expected = ledger(record);
    const loud = structuredClone(record);
    loud.reports.push(...record.reports, ...record.reports);
    assert.deepEqual(ledger(loud), expected);
    assert.deepEqual(ledger({ ...record, reports: [] }), expected);
  }
});

test("a loss overturned on appeal leaves the balance unknown again", () => {
  // Both appeals in the file were dismissed. This changes the last one.
  const reversed = find("BR-SAO-PAULO-DURANT");
  reversed.amounts.find((a) => a.id === "bribes").rulings[1].result =
    "overturned";
  assert.equal(ledger(reversed, "2015-08-02").outstanding.length, 1);
  const after = ledger(reversed, "2015-08-03");
  assert.deepEqual(after.outstanding, []);
  assert.equal(after.totals.loss, undefined);
  // The cash already returned stays on the record.
  assert.deepEqual(after.totals.returned, { USD: sum(10000000) });
});
