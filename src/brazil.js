import profile from "../data/BR.json" with { type: "json" };

// Household tax names map to broader Treasury groups, never additional rows.
export const brazilGroups = {
  IRPF: "Income, profits & gains",
  ICMS: "Goods & services",
};

// Keep the national series separate from the harmonized OECD feed in D1.
const rows = (items) =>
  items.map(([name, amount, previous]) => [
    name,
    amount,
    previous,
    [previous, amount],
  ]);
export const brazilClock = {
  source: "tesouro",
  currency: "BRL",
  year: profile.year,
  total: profile.total,
  prior: profile.benchmarks.find((b) => b.year === profile.year - 1).treasury,
  population: profile.population,
  popYear: profile.year,
  taxGDP: profile.taxGDP,
  levels: rows(profile.levels),
  categories: rows(profile.categories),
};
