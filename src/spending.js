const functions = [
  "General public services",
  "Defense",
  "Public order and safety",
  "Economic affairs",
  "Environment",
  "Housing and community amenities",
  "Healthcare",
  "Recreation, culture and religion",
  "Education",
  "Social protection",
];

const types = [
  "Employee compensation",
  "Use of goods and services",
  "Consumption of fixed capital",
  "Interest payments",
  "Subsidies",
  "Grants",
  "Social benefits",
  "Other expenses",
  "Unallocated",
];

export const budgets = {
  CU: {
    currency: "CUP",
    sources: [
      [
        "Ley 181/2025 · Art. 4",
        "https://es.scribd.com/document/982664800/goc-2025-o99-1",
      ],
    ],
    labels: ["Current spending", "Capital spending"],
    values: [463186700000, 87402800000],
  },
  CK: {
    currency: "NZD",
    sources: [
      [
        "MFEM · 2025/26 · COFOG",
        "https://www.mfem.gov.ck/_files/ugd/dbdf40_ba1fb99a5e6c42c7924fe557a8a23f97.pdf#page=60",
      ],
    ],
    labels: [...functions, "Unallocated"],
    // CIG plus development assistance, thousands of NZ dollars.
    first: [
      51273, 140, 13292, 126819, 20519, 22093, 31423, 1939, 24031, 28685, 613,
    ],
    second: [
      48928, 150, 13965, 94589, 18044, 23321, 29256, 1988, 24702, 30085, 2,
    ],
    totals: [320827000, 285030000],
  },
  NU: {
    currency: "NZD",
    sources: [
      [
        "Ministry of Finance · 2025/26",
        "https://mof.gov.nu/wp-content/uploads/2025/07/Budget-FY-2025_26-Book1-FINAL-07-23.pdf#page=20",
      ],
      [
        "Ministry of Finance · 2026/27",
        "https://mof.gov.nu/wp-content/uploads/2026/06/Budget-FY-2026_27-FIRST-READING.pdf#page=20",
      ],
    ],
    labels: [
      "Current spending",
      "Capital spending",
      "Investment and development",
    ],
    first: [47383723, 3500000, 17317254],
    second: [52180312, 2778000, 28400000],
    totals: [68200977, 83358312],
  },
};

function allocation(labels, weights, total) {
  const sum = weights.reduce((a, b) => a + b, 0);
  return labels.map((name, i) => [name, (total * weights[i]) / sum]);
}

// Time is the elapsed fraction of the country's local calendar year.
export function spendingToDate({
  code,
  year,
  fraction,
  profile,
  gdp,
  record,
  feed,
  byService = false,
}) {
  const y = Number(year);
  const budget = budgets[code];
  if (y === 2026 && budget && record.currency === budget.currency) {
    let values;
    if (budget.values) values = budget.values.map((v) => v * fraction);
    else {
      // Split at 1 July. Each July–June fiscal year contains 365 days here.
      const first = Math.min(fraction, 181 / 365),
        second = fraction - first;
      const a = allocation(
        budget.labels,
        budget.first,
        budget.totals[0] * first,
      );
      const b = allocation(
        budget.labels,
        budget.second,
        budget.totals[1] * second,
      );
      values = a.map((r, i) => r[1] + b[i][1]);
    }
    return {
      total: values.reduce((a, b) => a + b, 0),
      items: budget.labels.map((name, i) => [name, values[i]]),
      basis: "budget",
    };
  }
  if (!(record.forecast > 0)) return null;
  const s = profile?.spending;
  const base = gdp?.[2025];
  if (
    s &&
    base?.currency === record.currency &&
    base.forecast > 0 &&
    y >= 2025
  ) {
    const factor = (record.forecast / base.forecast) * fraction;
    const mix = byService && profile.byFunction ? profile.byFunction : s;
    const total = s.total * factor;
    // Only Brazil uses the same tax definition for the clock and the national accounts.
    const taxes = code === "BR" ? record.total * fraction : s.tax * factor;
    const gap = total - taxes - s.other * factor;
    return {
      total,
      items: allocation(
        mix.items.map(([label]) => label),
        mix.items.map(([, v]) => v),
        total,
      ),
      basis: "national",
      period: mix.period,
      funding: [
        ["Tax receipts", taxes],
        ["Other revenue", s.other * factor],
        [gap >= 0 ? "Financing gap" : "Surplus", Math.abs(gap)],
      ],
    };
  }
  const sourceYear = [y, y - 1, y - 2].find((k) => feed?.years[k]);
  if (!sourceYear) return null;
  const { pct, balance } = feed.years[sourceYear];
  const scale = (record.forecast * fraction) / 100;
  const total = pct * scale;
  const mix = feed.mix;
  const items =
    mix && mix.year <= y && mix.year >= y - 6
      ? allocation(mix.type ? types : functions, mix.weights, total).filter(
          ([, v], i) => mix.weights[i] > 0,
        )
      : [];
  const funding =
    balance == null || balance < -pct
      ? []
      : [
          ["Revenue", (pct + balance) * scale],
          [
            balance <= 0 ? "Financing gap" : "Surplus",
            Math.abs(balance) * scale,
          ],
        ];
  return {
    total,
    items,
    funding,
    sourceYear,
    basis: "imf",
    mixYear: items.length ? mix.year : null,
  };
}

// Group only a tail of multiple small categories. Funding is a separate
// reconciliation, so its rows must never be combined with expenses.
export function spendingRows(items, total) {
  const sorted = [...items].sort((a, b) => b[1] - a[1]);
  const main = [],
    small = [];
  for (const row of sorted) {
    const [name, value] = row;
    const keep = [
      "Healthcare",
      "Education",
      "Defense",
      "National security",
    ].includes(name);
    (value < total * 0.01 && !keep ? small : main).push(row);
  }
  if (small.length < 2) return sorted;
  return [...main, ["Others", small.reduce((sum, [, v]) => sum + v, 0), small]];
}
