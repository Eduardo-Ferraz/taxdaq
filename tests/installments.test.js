import test from "node:test";
import assert from "node:assert/strict";
import {
  installmentDays,
  MINIMUM_NET,
  MINIMUM_WAGE,
} from "../src/installments.js";

const example = {
  price: 2000,
  count: 30,
  installment: 155,
  salary: MINIMUM_NET,
};

test("default pay is the minimum wage after INSS", () => {
  assert.ok(Math.abs(MINIMUM_WAGE * 0.925 - MINIMUM_NET) < 0.01);
});

test("example in calendar days", () => {
  assert.deepEqual(installmentDays(example), {
    total: 4650,
    interest: 2650,
    cashDays: 38,
    totalDays: 88,
    extraDays: 50,
  });
});

test("a higher salary needs fewer days", () => {
  assert.equal(installmentDays({ ...example, salary: 3000 }).extraDays, 27);
});

test("installments without interest add no days", () => {
  const free = installmentDays({ ...example, count: 10, installment: 200 });
  assert.equal(free.extraDays, 0);
});

test("invalid input gives no result", () => {
  for (const bad of [
    { price: 0 },
    { salary: 0 },
    { count: 2.5 },
    { installment: NaN },
  ])
    assert.equal(installmentDays({ ...example, ...bad }), null);
});
