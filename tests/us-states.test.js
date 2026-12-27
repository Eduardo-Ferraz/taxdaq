import test from "node:test";
import assert from "node:assert/strict";
import { states } from "../src/us-states.js";
import { examples, simulate } from "../src/salary.js";

const cents = (value) => Math.round(value * 100);
test("Texas is the default and the state calculation does not reach the Brazilian payroll", () => {
  const { BR, US } = examples[1];
  assert.deepEqual(simulate("US", US), simulate("US", US, "TX"));
  assert.deepEqual(simulate("BR", BR), simulate("BR", BR, "CA"));
  assert.equal(simulate("US", US).stateIncome, 0);
  assert.equal(simulate("US", US).net, 4600.92);
  assert.throws(() => simulate("US", US, "__proto__"), RangeError);
});

test("All 50 states and DC reconcile pay, employee taxes and employer cost across bands", () => {
  assert.equal(Object.keys(states).length, 51);
  for (const state of Object.keys(states)) {
    for (const { US } of examples) {
      const x = simulate("US", US, state),
        tx = simulate("US", US);
      assert.equal(x.federalIncome, tx.federalIncome);
      assert.equal(x.fica, tx.fica);
      assert.deepEqual(x.taxes, tx.taxes);
      assert.equal(
        cents(x.income),
        cents(x.federalIncome + x.stateIncome),
        state,
      );
      assert.equal(cents(x.payroll), cents(x.fica + x.statePayroll));
      assert.equal(cents(x.net), cents(x.gross - x.income - x.payroll));
      assert.equal(cents(x.cost), cents(x.total + x.available));
      assert.equal(cents(x.available), cents(x.salaryPowerRate * x.earnings));
      assert.equal(cents(x.available), cents(x.purchasingPowerRate * x.cost));
      assert.ok(x.stateIncome >= 0 && x.employer > 0);
    }
  }
});
test("No wage income tax does not preclude a state payroll deduction", () => {
  const noTax = Object.keys(states).filter(
    (c) => simulate("US", examples[2].US, c).stateIncome === 0,
  );
  assert.deepEqual(noTax.sort(), [
    "AK",
    "FL",
    "NH",
    "NV",
    "SD",
    "TN",
    "TX",
    "WA",
    "WY",
  ]);
  assert.equal(simulate("US", examples[1].US, "WA").statePayroll, 76.29);
});
test("California 2026 Schedule X, SDI, training tax and reduced FUTA credit", () => {
  const x = simulate("US", examples[1].US, "CA");
  assert.equal(x.audit.regional.taxable, 60100);
  assert.equal(x.audit.regional.income, 1945.12);
  assert.equal(x.federalIncome, 478.33);
  assert.equal(x.stateIncome, 162.09);
  assert.equal(x.statePayroll, 71.5);
  assert.equal(x.net, 4367.33);
  assert.deepEqual(x.contributions, [341, 79.75, 12.25, 19.83, 0.58]);
  assert.equal(
    simulate("US", { gross: 1000, expenses: {} }, "CA").stateIncome,
    0,
  );
});
test("New York graduated rates, recapture, paid leave cap and flat-tax Pennsylvania", () => {
  const ny = simulate("US", examples[1].US, "NY");
  assert.equal(ny.stateIncome, 247.25);
  assert.equal(ny.statePayroll, 23.76);
  const high = simulate("US", examples[2].US, "NY");
  assert.equal(high.statePayroll, 34.33);
  assert.ok(high.audit.regional.adjustment > 0);
  assert.equal(simulate("US", examples[1].US, "PA").stateIncome, 168.85);
});
