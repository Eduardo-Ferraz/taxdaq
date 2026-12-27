// 2026 single resident, wages only. Sources are linked in salary-sources.js.
// Bracket floors and UI ceilings are annual USD. All rates are percentages.
function state(name, ui, deduction, exemption, credit, brackets) {
  return { name, ui, deduction, exemption, credit, brackets };
}
export const states = {
  AL: state("Alabama", [2.7, 8000], 3000, 1500, 0, [
    [0, 2.0],
    [500, 4.0],
    [3000, 5.0],
  ]),
  AK: state("Alaska", [1.0, 54200], 0, 0, 0, []),
  AZ: state("Arizona", [2.0, 8000], 16100, 0, 0, [[0, 2.5]]),
  AR: state("Arkansas", [1.8, 7000], 2470, 0, 29, [
    [0, 2.0],
    [4600, 3.9],
  ]),
  CA: state("California", [3.4, 7000], 5900, 0, 158, [
    [0, 1],
    [11456, 2],
    [27157, 4],
    [42861, 6],
    [59498, 8],
    [75197, 9.3],
    [384109, 10.3],
    [460927, 11.3],
    [768213, 12.3],
    [1000000, 13.3],
  ]),
  CO: state("Colorado", [1.53, 30600], 16100, 0, 0, [[0, 4.4]]),
  CT: state("Connecticut", [1.9, 27000], 0, 15000, 0, [
    [0, 2.0],
    [10000, 4.5],
    [50000, 5.5],
    [100000, 6.0],
    [200000, 6.5],
    [250000, 6.9],
    [500000, 6.99],
  ]),
  DE: state("Delaware", [1.0, 14500], 3250, 0, 110, [
    [2000, 2.2],
    [5000, 3.9],
    [10000, 4.8],
    [20000, 5.2],
    [25000, 5.55],
    [60000, 6.6],
  ]),
  DC: state("District of Columbia", [2.7, 9000], 16100, 0, 0, [
    [0, 4.0],
    [10000, 6.0],
    [40000, 6.5],
    [60000, 8.5],
    [250000, 9.25],
    [500000, 9.75],
    [1000000, 10.75],
  ]),
  FL: state("Florida", [2.7, 7000], 0, 0, 0, []),
  GA: state("Georgia", [2.64, 9500], 15000, 0, 0, [[0, 4.99]]),
  HI: state("Hawaii", [2.4, 64500], 4400, 1144, 0, [
    [0, 1.4],
    [9600, 3.2],
    [14400, 5.5],
    [19200, 6.4],
    [24000, 6.8],
    [36000, 7.2],
    [48000, 7.6],
    [125000, 7.9],
    [175000, 8.25],
    [225000, 9.0],
    [275000, 10.0],
    [325000, 11.0],
  ]),
  ID: state("Idaho", [1.0, 58300], 16100, 0, 0, [[4811, 5.3]]),
  IL: state("Illinois", [2.8, 14250], 0, 2925, 0, [[0, 4.95]]),
  IN: state("Indiana", [2.5, 9500], 0, 1000, 0, [[0, 2.95]]),
  IA: state("Iowa", [1.0, 20400], 16100, 0, 40, [[0, 3.8]]),
  KS: state("Kansas", [1.75, 15100], 3605, 9160, 0, [
    [0, 5.2],
    [23000, 5.58],
  ]),
  KY: state("Kentucky", [2.7, 12000], 3360, 0, 0, [[0, 3.5]]),
  LA: state("Louisiana", [1.25, 7000], 12875, 0, 0, [[0, 3.0]]),
  ME: state("Maine", [2.23, 12000], 16100, 5300, 0, [
    [0, 5.8],
    [27399, 6.75],
    [64849, 7.15],
  ]),
  MD: state("Maryland", [2.6, 8500], 3350, 3200, 0, [
    [0, 2.0],
    [1000, 3.0],
    [2000, 4.0],
    [3000, 4.75],
    [100000, 5.0],
    [125000, 5.25],
    [150000, 5.5],
    [250000, 5.75],
    [500000, 6.25],
    [1000000, 6.5],
  ]),
  MA: state("Massachusetts", [2.42, 15000], 0, 4400, 0, [
    [0, 5.0],
    [1083150, 9.0],
  ]),
  MI: state("Michigan", [2.7, 9000], 0, 5900, 0, [[0, 4.25]]),
  MN: state("Minnesota", [1.53, 44000], 15300, 0, 0, [
    [0, 5.35],
    [33310, 6.8],
    [109430, 7.85],
    [203150, 9.85],
  ]),
  MS: state("Mississippi", [1.0, 14000], 2300, 6000, 0, [[10000, 4.0]]),
  MO: state("Missouri", [2.376, 9000], 16100, 0, 0, [
    [1348, 2.0],
    [2696, 2.5],
    [4044, 3.0],
    [5392, 3.5],
    [6740, 4.0],
    [8088, 4.5],
    [9436, 4.7],
  ]),
  MT: state("Montana", [0.96, 47300], 16100, 0, 0, [
    [0, 4.7],
    [47500, 5.65],
  ]),
  NE: state("Nebraska", [1.25, 9000], 8850, 0, 176, [
    [0, 2.46],
    [4130, 3.51],
    [24760, 4.55],
  ]),
  NV: state("Nevada", [2.95, 43700], 0, 0, 0, []),
  NH: state("New Hampshire", [2.7, 14000], 0, 0, 0, []),
  NJ: state("New Jersey", [2.8, 44800], 0, 1000, 0, [
    [0, 1.4],
    [20000, 1.75],
    [35000, 3.5],
    [40000, 5.525],
    [75000, 6.37],
    [500000, 8.97],
    [1000000, 10.75],
  ]),
  NM: state("New Mexico", [0.99, 34800], 16100, 0, 0, [
    [0, 1.5],
    [5500, 3.2],
    [16500, 4.3],
    [33500, 4.7],
    [66500, 4.9],
    [210000, 5.9],
  ]),
  NY: state("New York", [4.1, 17600], 8000, 0, 0, [
    [0, 3.9],
    [8500, 4.4],
    [11700, 5.15],
    [13900, 5.4],
    [80650, 5.9],
    [215400, 6.85],
    [1077550, 9.65],
    [5000000, 10.3],
    [25000000, 10.9],
  ]),
  NC: state("North Carolina", [1.0, 34200], 12750, 0, 0, [[0, 3.99]]),
  ND: state("North Dakota", [1.0, 46600], 16100, 0, 0, [
    [48475, 1.95],
    [244825, 2.5],
  ]),
  OH: state("Ohio", [2.7, 9000], 0, 2400, 0, [[26050, 2.75]]),
  OK: state("Oklahoma", [1.5, 25000], 6350, 1000, 0, [
    [3750, 2.5],
    [4900, 3.5],
    [7200, 4.5],
  ]),
  OR: state("Oregon", [2.4, 56700], 2910, 0, 256, [
    [0, 4.75],
    [4550, 6.75],
    [11400, 8.75],
    [125000, 9.9],
  ]),
  PA: state("Pennsylvania", [3.822, 10000], 0, 0, 0, [[0, 3.07]]),
  RI: state("Rhode Island", [1.21, 30800], 11200, 5250, 0, [
    [0, 3.75],
    [82050, 4.75],
    [186450, 5.99],
  ]),
  SC: state("South Carolina", [1.0, 14000], 15000, 0, 0, [
    [0, 1.99],
    [30000, 5.21],
  ]),
  SD: state("South Dakota", [1.2, 15000], 0, 0, 0, []),
  TN: state("Tennessee", [2.7, 7000], 0, 0, 0, []),
  TX: state("Texas", [2.7, 9000], 0, 0, 0, []),
  UT: state("Utah", [0.42, 50700], 0, 0, 966, [[0, 4.45]]),
  VT: state("Vermont", [1.0, 15400], 7650, 5300, 0, [
    [0, 3.35],
    [49400, 6.6],
    [119700, 7.6],
    [249700, 8.75],
  ]),
  VA: state("Virginia", [2.5, 8000], 8750, 930, 0, [
    [0, 2.0],
    [3000, 3.0],
    [5000, 5.0],
    [17000, 5.75],
  ]),
  WA: state("Washington", [1.22, 78200], 0, 0, 0, []),
  WV: state("West Virginia", [2.7, 9500], 0, 2000, 0, [
    [0, 2.11],
    [10000, 2.81],
    [25000, 3.16],
    [40000, 4.22],
    [60000, 4.58],
  ]),
  WI: state("Wisconsin", [2.5, 14000], 13960, 700, 0, [
    [0, 3.5],
    [15110, 4.4],
    [51950, 5.3],
    [332720, 7.65],
  ]),
  WY: state("Wyoming", [1, 33800], 0, 0, 0, []),
};

// UI rates vary by industry in these jurisdictions. Use the Labor Department's
// 2026 estimated average rate on taxable wages as a proxy.
const averageUI = new Set(["LA", "MN", "MT", "NM", "UT", "WA", "WY"]);
const ssBase = 184500;
// Larger private employer, state plans, standard employee share. Percent of wages.
const employeePrograms = {
  AK: [["UI", 0.5, 54200]],
  CA: [["SDI", 1.3]],
  CO: [["FAMLI", 0.44, ssBase]],
  CT: [["Paid Leave", 0.5, ssBase]],
  DE: [["Paid Leave", 0.4, ssBase]],
  MA: [["PFML", 0.46, ssBase]],
  ME: [["PFML", 0.5, ssBase]],
  MN: [["Paid Leave", 0.44, ssBase]],
  NJ: [
    ["UI/WF/SWF", 0.425, 44800],
    ["TDI", 0.19, 171100],
    ["FLI", 0.23, 171100],
  ],
  NY: [["PFL", 0.432, 411.91 / 0.00432]],
  OR: [
    ["Paid Leave", 0.6, ssBase],
    ["Statewide Transit Tax", 0.1],
  ],
  PA: [["UC", 0.07]],
  RI: [["TDI", 1.1, 100000]],
  WA: [
    ["PFML", 1.13 * 0.7143, ssBase],
    ["WA Cares", 0.58],
  ],
};
const employerPrograms = {
  CA: [["ETT", 0.1, 7000]],
  CO: [["FAMLI", 0.44, ssBase]],
  DC: [["PFL", 0.75]],
  DE: [["Paid Leave", 0.4, ssBase]],
  MA: [["PFML", 0.42, ssBase]],
  ME: [["PFML", 0.5, ssBase]],
  MN: [["Paid Leave", 0.44, ssBase]],
  OR: [["Paid Leave", 0.4, ssBase]],
  WA: [["PFML", 1.13 * 0.2857, ssBase]],
};

const round = (value) => Math.round(value * 100 + 1e-7) / 100;
const phase = (wages, start, end) =>
  Math.min(1, Math.max(0, (wages - start) / (end - start)));

// New York IT-2105-I worksheets 7–11 for resident single filers.
function nyRecapture(wages, taxable, tax) {
  if (wages <= 107650) return 0;
  if (wages > 25000000) return taxable * 0.109 - tax;
  const fraction = (start) =>
    Math.round(phase(wages, start, start + 50000) * 10000) / 10000;
  if (taxable <= 215400) return (taxable * 0.059 - tax) * fraction(107650);
  if (taxable <= 1077550) return 567 + 2047 * fraction(215400);
  if (taxable <= 5000000) return 2614 + 30172 * fraction(1077550);
  return 32786 + 32500 * fraction(5000000);
}

// Connecticut CT-1040ES, tables D and E. Each income step starts above its floor.
function ctAdjustment(wages, before) {
  const steps = (start, size, count) =>
    Math.min(count, Math.max(0, Math.ceil((wages - start) / size)));
  const recapture =
    25 * steps(105000, 5000, 10) +
    90 * steps(200000, 5000, 30) +
    50 * steps(500000, 5000, 9);
  const rate =
    75 -
    5 * steps(18800, 500, 8) -
    5 * steps(25000, 500, 4) -
    steps(31300, 500, 5) -
    steps(60000, 500, 10);
  return { recapture, credit: ((before + recapture) * rate) / 100 };
}

export function statePay(code, wages, federal) {
  if (!Object.hasOwn(states, code)) throw new RangeError("Invalid US state");
  const rules = states[code];
  let { deduction, exemption, credit, brackets } = rules;
  let subtraction = 0;
  switch (code) {
    case "AL":
      deduction = Math.max(
        2500,
        3000 - 25 * Math.max(0, Math.floor((wages - 25000) / 500)),
      );
      subtraction = federal.income;
      break;
    case "AR":
      if (wages - deduction <= 92300)
        brackets = [
          [5500, 2],
          [10900, 3],
          [15600, 3.4],
          [25700, 3.9],
        ];
      break;
    case "CA":
      credit = Math.max(
        0,
        credit - 6 * Math.ceil(Math.max(0, wages - 260778) / 2500),
      );
      break;
    case "CT":
      exemption = Math.max(
        0,
        15000 - 1000 * Math.ceil(Math.max(0, wages - 30000) / 1000),
      );
      brackets = [
        [0, 2],
        [
          Math.max(
            0,
            10000 - 1000 * Math.ceil(Math.max(0, wages - 56500) / 5000),
          ),
          4.5,
        ],
        ...brackets.slice(2),
      ];
      break;
    case "IL":
      if (wages > 250000) exemption = 0;
      break;
    case "MA":
      subtraction = Math.min(federal.payroll, 2000);
      break;
    case "MD":
      exemption =
        wages > 150000
          ? 0
          : wages > 125000
            ? 800
            : wages > 100000
              ? 1600
              : 3200;
      break;
    case "ME":
      brackets = [...brackets, [1000000, 9.15]];
      break;
    case "NJ":
      if (wages <= 10000) exemption = wages;
      break;
    case "OH":
      exemption =
        wages >= 500000
          ? 0
          : wages > 80000
            ? 1900
            : wages > 40000
              ? 2150
              : 2400;
      break;
    case "OR":
      subtraction = Math.min(
        federal.income,
        Math.max(
          0,
          8750 - 1750 * Math.max(0, Math.floor((wages - 120000) / 5000)),
        ),
      );
      if (wages > 100000) credit = 0;
      break;
    case "SC":
      deduction = 15000 * (1 - phase(wages, 40000, 95000));
      break;
    case "UT":
      credit = Math.max(0, credit - 0.013 * Math.max(0, wages - 18696));
      break;
    case "WI":
      deduction *= 1 - phase(wages, 20119, 136453);
      break;
  }
  const taxable = brackets.length
    ? round(Math.max(0, wages - deduction - exemption - subtraction))
    : 0;
  const tiers = brackets
    .map(([floor, rate], i) => {
      const base = Math.max(
        0,
        Math.min(taxable, brackets[i + 1]?.[0] ?? Infinity) - floor,
      );
      return { base, rate, amount: (base * rate) / 100 };
    })
    .filter((tier) => tier.base > 0);
  const before = tiers.reduce((sum, tier) => sum + tier.amount, 0);
  let adjustment =
    code === "NY"
      ? nyRecapture(wages, taxable, before)
      : code === "OH" && taxable > 26050
        ? 332
        : 0;
  if (code === "CT") {
    const ct = ctAdjustment(wages, before);
    adjustment = ct.recapture;
    credit = ct.credit;
  }
  const income = round(Math.max(0, before + adjustment - credit));
  return {
    code,
    name: rules.name,
    averageUI: averageUI.has(code),
    taxable,
    deduction,
    exemption,
    subtraction,
    tiers,
    adjustment,
    credit: Math.min(credit, before + adjustment),
    income,
    employee: employeePrograms[code] ?? [],
    employer: [
      ["FUTA", code === "CA" ? 2.1 : 0.6, 7000],
      [rules.name + " UI", ...rules.ui],
      ...(employerPrograms[code] ?? []),
    ],
  };
}
