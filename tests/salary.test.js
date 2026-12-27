import test from "node:test";
import assert from "node:assert/strict";
import { basket, categories, examples, simulate } from "../src/salary.js";
const cents = (n) => Math.round(n * 100);
test("Every band starts with the same nominal salary in both currencies", () => {
  for (const { BR, US } of examples) assert.equal(BR.gross, US.gross);
});
test("Six budgets reconcile through payroll and spending", () => {
  for (const example of examples) {
    assert.deepEqual(
      Object.keys(example.BR.expenses),
      Object.keys(example.US.expenses),
    );
    for (const code of ["BR", "US"]) {
      const x = simulate(code, example[code]);
      assert.equal(cents(x.cost), cents(x.earnings + x.deposit + x.employer));
      assert.equal(cents(x.net), cents(x.earnings - x.income - x.payroll));
      assert.equal(cents(x.available), cents(x.net - x.consumption));
      assert.equal(cents(x.balance), cents(x.net - x.spent));
      assert.equal(
        cents(x.spent),
        Object.values(example[code].expenses).reduce((s, a) => s + cents(a), 0),
      );
      assert.equal(
        cents(x.consumption),
        Object.values(x.taxes).reduce((s, a) => s + cents(a ?? 0), 0),
      );
      assert.equal(
        cents(x.total),
        cents(x.income + x.payroll + x.consumption + x.employer),
      );
      assert.equal(cents(x.cost), cents(x.total + x.retained));
      assert.ok(
        Math.abs(
          x.incomeConsumptionRate - (x.income + x.consumption) / x.earnings,
        ) < 1e-10,
      );
    }
  }
});
test("Low incomes allow a small surplus or a shortfall without charging consumption tax twice", () => {
  const br = simulate("BR", examples[0].BR),
    us = simulate("US", examples[0].US);
  assert.equal(br.balance, 227.5);
  assert.equal(us.balance, 114.87);
  assert.equal(
    simulate("US", { ...examples[0].US, gross: 2000 }).balance,
    -49.83,
  );
  assert.equal(us.unpriced, 120);
  assert.equal(us.taxes.health, null);
  assert.equal(us.taxes.food, 0);
  assert.equal(
    simulate("BR", { ...examples[0].BR, gross: 1000 }).spent,
    br.spent,
  );
});
test("Salary alone determines employer charges and FGTS, not expense amounts or injected rates", () => {
  const input = examples[0].BR;
  const x = simulate("BR", {
    ...input,
    employerRates: [0, 0, 0, 0],
    expenses: {},
  });
  assert.equal(x.employer, 655.11);
  assert.equal(x.deposit, 195.56);
  assert.equal(x.cost, 3295.11);
  assert.equal(x.payrollCharges, 848.85);
  assert.equal(x.retained, 2446.26);
  assert.equal(x.balance, x.net);
  assert.equal(x.consumption, 0);
  assert.equal(x.total, x.payrollCharges);
});
test("Groceries, travel and health insurance use fixed tax shares", () => {
  assert.equal(
    basket.reduce((s, [, , w]) => s + w, 0),
    100,
  );
  assert.equal(categories.food.BR, 22.56);
  const x = simulate("BR", {
    gross: 2200,
    expenses: { food: 100, travel: 100, health: 100 },
  });
  assert.deepEqual(x.taxes, { food: 22.56, travel: 25.9, health: 26.1 });
  assert.equal(x.consumption, 74.56);
});
test("Texas sales and hotel taxes are extracted and employer caps exclude additional Medicare", () => {
  const x = simulate("US", {
    gross: 20000,
    expenses: { clothing: 106.25, travel: 106 },
  });
  assert.equal(x.consumption, 12.25);
  assert.deepEqual(x.contributions, [953.25, 290, 3.5, 20.25]);
  assert.equal(x.payroll, x.employer - 23.75 + 30);
});
test("Invalid salary, amounts or unknown keys cannot produce a result", () => {
  assert.equal(simulate("BR", { gross: 0, expenses: {} }), null);
  for (const expenses of [
    { rent: -1 },
    { rent: null },
    { rent: Infinity },
    { unexpected: 3 },
  ])
    assert.equal(simulate("BR", { gross: 2200, expenses }), null);
});

test("The comparison uses only income and consumption taxes over gross pay", () => {
  for (const [code, tax, percentage] of [
    ["BR", 350.66, "10.52"],
    ["US", 192.16, "6.41"],
  ]) {
    const x = simulate(code, { ...examples[0][code], gross: 3000 });
    assert.equal(x.incomeAndConsumption, tax);
    assert.equal((x.incomeConsumptionRate * 100).toFixed(2), percentage);
    assert.equal(cents(x.total), cents(tax + x.payrollCharges));
  }
  const exempt = simulate("BR", { gross: 3000, expenses: {} });
  assert.equal(exempt.incomeConsumptionRate, 0);
  assert.ok(exempt.total > 0);
});

test("CLT average includes 13th pay and only the vacation premium, with FGTS and charges", () => {
  const input = { gross: 3000, expenses: { food: 100 } };
  const avg = simulate("BR", input);
  assert.equal(avg.thirteenth, 250);
  assert.equal(avg.vacation, 83.33);
  assert.equal(avg.future, 333.33);
  assert.equal(avg.deposit, 266.67);
  assert.equal(avg.employer, 893.33);
  assert.equal(avg.cost, 4493.33);
  assert.equal(avg.payroll, 279.32);
  assert.equal(avg.income, 0);
  assert.equal(avg.net, 3054.01);
  assert.equal(avg.balance, 2954.01);
  assert.equal(avg.consumption, 22.56);
  assert.equal(avg.incomeConsumptionRate, 2256 / 333333);
  assert.equal(simulate("US", input).future, 0);
});
test("Annual vacation premium affects relief while 13th salary has separate IR and INSS", () => {
  const mid = { gross: 5500, expenses: {} };

  assert.equal(simulate("BR", mid).income, 195.67);
  assert.equal(simulate("BR", mid).payroll, 640.53);
  assert.equal(simulate("BR", { gross: 20000, expenses: {} }).payroll, 1070.43);
  for (const { BR } of examples) {
    const x = simulate("BR", BR);
    assert.equal(cents(x.earnings), cents((x.gross * 10) / 9));
    assert.equal(cents(x.future), cents(x.thirteenth + x.vacation));
  }
});
test("Employer and employee amounts add to combined taxes", () => {
  for (const pair of examples)
    for (const code of ["BR", "US"]) {
      const x = simulate(code, pair[code]);
      assert.equal(
        cents(x.worker),
        cents(x.income + x.consumption + x.payroll),
      );
      assert.equal(cents(x.employer + x.worker), cents(x.total));
      assert.equal(cents(x.total), cents(x.cost - x.deposit - x.available));
    }
});
test("Percentages of employer cost include both payers and follow edited spending", () => {
  const input = examples[1];
  const br = simulate("BR", input.BR),
    us = simulate("US", input.US);
  assert.equal((100 * br.combinedCostRate).toFixed(2), "39.51");
  assert.equal((100 * us.combinedCostRate).toFixed(2), "23.67");
  for (const x of [br, us])
    assert.ok(
      Math.abs(x.combinedCostRate - (x.employer + x.worker) / x.cost) < 1e-10,
    );
  const changed = simulate("US", {
    ...input.US,
    expenses: { clothing: 50000 },
  });
  assert.ok(changed.combinedCostRate > br.combinedCostRate);
  assert.equal(changed.cost, us.cost);
});
test("The chart uses take-home pay after consumption taxes, excluding the FGTS deposit", () => {
  const us = simulate("US", examples[2].US);
  assert.equal((us.purchasingPowerRate * 100).toFixed(2), "68.45");
  assert.equal(us.purchasingPowerRate, 1455817 / 2126700);
  for (const example of examples)
    for (const code of ["BR", "US"]) {
      const x = simulate(code, example[code]);
      assert.equal(
        cents(x.purchasingPowerRate * x.cost),
        cents(x.net - x.consumption),
      );
      assert.ok(
        Math.abs(
          x.combinedCostRate + x.purchasingPowerRate + x.deposit / x.cost - 1,
        ) < 1e-10,
      );
    }
});
