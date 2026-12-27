import test from "node:test";
import assert from "node:assert/strict";
import { comparisonCountry, comparisonPath } from "../src/comparison.js";

test("Salary comparison follows the selected country and requires two supported payrolls", () => {
  assert.equal(
    comparisonPath("/salary", "BR", "US"),
    "/salary?country=BR&compare=US",
  );
  assert.equal(
    comparisonPath("/salary", "US", "BR"),
    "/salary?country=US&compare=BR",
  );
  assert.equal(comparisonCountry("/salary", "JP", "BR"), null);
  assert.equal(comparisonCountry("/salary", "BR", "JP"), null);
});

test("Debt accepts other listed countries without replacing the primary country", () => {
  assert.equal(
    comparisonPath("/debt", "BR", "JP"),
    "/debt?country=BR&compare=JP",
  );
  for (const other of [null, "JP", "invalid", "__proto__", "constructor"]) {
    assert.equal(comparisonPath("/debt", "JP", other), "/debt?country=JP");
  }
  assert.equal(comparisonCountry("/history", "BR", "US"), null);
});
