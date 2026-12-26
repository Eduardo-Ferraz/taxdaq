import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  forLanguage,
  preferredLanguage,
  normalize,
  parseReal,
  parseEnglishAmount,
} from "../src/locale.js";
import { departments, bureaus } from "../src/feed.js";
import ptLabels from "../src/pt-BR.json" with { type: "json" };
const br = forLanguage("pt-BR");
test("Language negotiation respects an explicit choice and browser priorities", () => {
  for (const [cookie, accept, choice] of [
    ["", "pt-BR,pt;q=0.8,en;q=0.5", "pt-BR"],
    ["", "pt-PT;q=0.8,en;q=0.9", "en"],
    ["", "es,pt;q=0.6", "pt-BR"],
    ["", "fr,pt;q=0", "en"],
    ["x=1; taxdaq-lang=en; y=2", "pt-BR", "en"],
    ["taxdaq-lang=pt-BR", "en-CA", "pt-BR"],
    ["", "", "en"],
  ])
    assert.equal(preferredLanguage(cookie, accept), choice);
});
test("Localized URLs keep country identity, currency and language separate", () => {
  assert.equal(br.link("US"), "/pt-br/countries/united-states");
  assert.equal(br.url("/"), "/pt-br");
  assert.equal(br.money(1000.27, "BRL", 2), "R$ 1.000,27");
  assert.equal(br.money(1000.27, "USD", 2), "US$ 1.000,27");
  assert.equal(br.date("2025-11-30"), "30/11/2025");
  assert.equal(normalize(br.names.CA.name), "canada");
  assert.equal(forLanguage("en").names.BR.name, "Brazil");
});
test("Brazilian numeric input accepts grouping and decimal commas", () => {
  for (const [v, expected] of [
    ["", ""],
    ["6,56", 6.56],
    ["100.000,25", 100000.25],
    ["10.500", 10500],
    ["3.75", 3.75],
    ["-2", null],
    ["12,34,5", null],
  ])
    assert.equal(parseReal(v), expected);
});
test("All collection categories, government levels and departments are translated", () => {
  const clocks = JSON.parse(readFileSync("data/clocks.json"));
  for (const name of [
    ...Object.keys(departments),
    ...Object.keys(bureaus),
    ...Object.values(clocks).flatMap((r) =>
      [...r.categories, ...r.levels].map((row) => row[0]),
    ),
  ])
    assert.ok(ptLabels[name], name);
});
test("Clock magnitudes show localized units and promote rounded values at each boundary", () => {
  const en = forLanguage("en");
  assert.equal(en.magnitude(5850000000, "BRL"), "R$5.85 billion");
  assert.equal(en.magnitude(999999999, "USD"), "$1.00 billion");
  assert.equal(br.magnitude(1500000, "BRL"), "R$ 1,50 milhão");
  assert.equal(br.magnitude(3260000000000, "BRL"), "R$ 3,26 trilhões");
  assert.equal(en.magnitude(250, "USD"), null);
});

test("Lowercase k abbreviates thousands in both languages without changing exact amounts", () => {
  const en = forLanguage("en");
  assert.equal(en.magnitude(19050, "USD"), "$19.1k");
  assert.equal(br.magnitude(19050, "BRL"), "R$ 19,1k");
  assert.equal(en.short(1500), "$1.50k");
  assert.equal(br.short(1500, "BRL"), "R$ 1,50k");
  assert.equal(en.money(1500, "USD"), "$1,500");
  assert.equal(en.magnitude(999999, "USD"), "$1.00 million");
});
test("English amounts support grouped income and cents", () => {
  assert.equal(parseEnglishAmount("1,000"), 1000);
  assert.equal(parseEnglishAmount("1,000,000.50"), 1000000.5);
  assert.equal(parseEnglishAmount("77.08"), 77.08);
  assert.equal(parseEnglishAmount("1,00"), null);
  assert.equal(parseEnglishAmount("-1"), null);
});

test("Collection rates round to two decimals, including small amounts and unit boundaries", () => {
  const en = forLanguage("en");
  for (const [amount, expected] of [
    [0.2, "0.20"],
    [999.99, "999.99"],
    [999.999, "1.00k"],
    [144259, "144.26k"],
    [999995, "1.00M"],
    [8655519, "8.66M"],
    [519331155, "519.33M"],
    [12463947715, "12.46B"],
    [2e12, "2.00T"],
  ])
    assert.equal(en.short(amount, "BRL", 2), "R$" + expected);
  assert.equal(br.short(144259, "BRL", 2), "R$ 144,26k");
  assert.equal(br.short(8655519, "BRL", 2), "R$ 8,66 mi");
  assert.equal(en.short(120, "USD"), "$120");
});
