import { statePay } from "./us-states.js";
import BR from "../data/BR.json" with { type: "json" };
import US from "../data/US.json" with { type: "json" };
import { calculate, incomeSchedule } from "./model.js";

// Monthly examples, not survey averages. Rent is shared in the first band.
// Expenses are independent of salary to allow both savings and deficits.
function salaryPair(gross, BR, US) {
  return { BR: { gross, expenses: BR }, US: { gross, expenses: US } };
}
export const examples = [
  salaryPair(
    2200,
    {
      rent: 715,
      food: 645,
      electricity: 75,
      water: 40,
      phone: 55,
      transit: 233.2,
      health: 0,
      medicine: 45,
      household: 85,
      clothing: 45,
      dining: 60,
      leisure: 25,
    },
    {
      rent: 850,
      food: 335,
      electricity: 95,
      water: 35,
      phone: 65,
      transit: 126,
      health: 120,
      medicine: 35,
      household: 55,
      clothing: 45,
      dining: 50,
      leisure: 20,
    },
  ),
  salaryPair(
    5500,
    {
      rent: 1550,
      food: 820,
      electricity: 145,
      water: 65,
      phone: 65,
      internet: 95,
      transit: 233.2,
      gas: 0,
      car: 0,
      health: 340,
      medicine: 80,
      household: 155,
      clothing: 145,
      dining: 330,
      leisure: 140,
      travel: 150,
      education: 120,
    },
    {
      rent: 1420,
      food: 385,
      electricity: 125,
      water: 50,
      phone: 55,
      internet: 65,
      transit: 0,
      gas: 145,
      car: 490,
      health: 120,
      medicine: 65,
      household: 115,
      clothing: 100,
      dining: 245,
      leisure: 155,
      travel: 140,
      education: 0,
    },
  ),
  salaryPair(
    20000,
    {
      rent: 3800,
      food: 1150,
      electricity: 265,
      water: 100,
      phone: 100,
      internet: 140,
      gas: 480,
      car: 1100,
      health: 920,
      medicine: 160,
      household: 320,
      clothing: 430,
      dining: 1050,
      leisure: 450,
      travel: 900,
      education: 400,
    },
    {
      rent: 2650,
      food: 560,
      electricity: 190,
      water: 80,
      phone: 85,
      internet: 85,
      gas: 195,
      car: 850,
      health: 190,
      medicine: 100,
      household: 220,
      clothing: 240,
      dining: 680,
      leisure: 350,
      travel: 800,
      education: 250,
    },
  ),
];
// Impostômetro: estimated tax share of the retail price. Weights are illustrative.
export const basket = [
  ["Arroz", "Rice", 20, 17.51],
  ["Feijão", "Beans", 15, 20.15],
  ["Carne bovina", "Beef", 25, 30.02],
  ["Leite", "Milk", 15, 19.67],
  ["Frutas", "Fruit", 15, 23.3],
  ["Pão francês", "Bread", 10, 20.87],
];
const cents = (x) => Math.round(x * 100 + 1e-7);
const food =
  cents(
    basket.reduce((s, [, , weight, rate]) => s + (weight * rate) / 100, 0),
  ) / 100;
// Rates here are shares of the final amount paid. null = not estimated.
const included = (rate) => (100 * rate) / (100 + rate);
const sales = included(6.25);
export const fuels = { BR: BR.products.Gasoline, US: US.products.Gasoline };
const fuel = ({
  products: {
    Gasoline: [, levy, price],
  },
}) => (100 * levy) / price;
function category(pt, en, BR, US) {
  return { pt, en, BR, US };
}
export const categories = {
  rent: category("Aluguel", "Rent", 0, 0),
  food: category("Mercado · alimentos", "Groceries", food, 0),
  electricity: category("Energia elétrica", "Electricity", 35.06, 0),
  water: category("Água", "Water", 20.9, 0),
  phone: category("Celular", "Mobile phone", 39.9, sales),
  internet: category("Internet", "Internet", null, null),
  transit: category("Transporte público", "Public transit", 24.7, 0),
  gas: category("Gasolina", "Gasoline", fuel(BR), fuel(US)),
  car: category(
    "Carro · parcela e seguro",
    "Car payments and insurance",
    null,
    null,
  ),
  health: category("Plano de saúde", "Health insurance", 26.1, null),
  medicine: category("Medicamentos", "Medicines", 36.26, 0),
  household: category("Higiene e limpeza", "Household supplies", 37.05, sales),
  clothing: category("Roupas", "Clothing", 34.67, sales),
  dining: category("Restaurantes", "Restaurants", 34.58, sales),
  leisure: category("Cinema e teatro", "Cinema and theater", 27.1, sales),
  travel: category(
    "Viagem · hospedagem",
    "Travel · lodging",
    25.9,
    included(6),
  ),
  airfare: category("Passagens aéreas", "Airfare", 22.1, null),
  education: category("Escola e cursos", "Tuition and courses", 25.9, null),
  electronics: category("Eletrônicos", "Electronics", 40.15, sales),
  other: category("Outros gastos", "Other expenses", null, null),
};
// Receita Federal, FPAS 515. Charge the combined rate once before rounding.
export const thirdParties = [
  ["Salário-educação", 2.5],
  ["Incra", 0.2],
  ["Senac", 1],
  ["Sesc", 1.5],
  ["Sebrae", 0.6],
];
// Percentage of wages, annual wage ceiling (if any), and worker-owned deposits.
export const charges = {
  BR: [
    ["CPP", 20],
    ["RAT × FAP", 1],
    ["Terceiros", thirdParties.reduce((total, [, rate]) => total + rate, 0)],
    ["FGTS", 8, null, true],
  ],
  US: [
    ["Social Security", 6.2, 184500],
    ["Medicare", 1.45],
  ],
};

// IRRF 2026, in cents. The monthly relief also applies to the separately
// taxed 13th salary. The simplified deduction is optional for each payment.
function monthlyIR(gross, inss) {
  if (gross <= 500000) return 0;
  const base = gross - Math.max(60720, inss);
  // For taxable salaries above R$5,000 only the two top brackets apply.
  const tax =
    base <= 466468
      ? Math.round((base * 225) / 1000) - 67549
      : Math.round((base * 275) / 1000) - 90873;
  const relief =
    gross <= 735000
      ? Math.max(0, 97862 - Math.round((gross * 133145) / 1000000))
      : 0;
  return Math.max(0, tax - relief);
}

function inss(monthlyCents) {
  // Project payroll bands are stored as 12 times their monthly ceilings.
  return Math.round(
    BR.personal.payroll.reduce(
      (sum, [start, end, rate]) =>
        sum +
        Math.max(
          0,
          Math.min(monthlyCents, cents(end / 12)) - cents(start / 12),
        ) *
          rate,
      0,
    ) + 1e-7,
  );
}

function chargeLine([name, rate, ceiling, owned], earnings) {
  const base = Math.min(earnings, (ceiling ?? Infinity) / 12);
  const amount = cents((base * rate) / 100) / 100;
  return { name, base, rate, ceiling, owned, amount };
}
function salary(code, gross, state) {
  const base = cents(gross);
  let tax,
    withheld,
    irpf,
    audit,
    thirteenth = 0,
    vacation = 0;
  if (code === "US") {
    const annual = calculate("US", US.personal, gross * 12, 0, 0);
    const regional = statePay(state, (base * 12) / 100, annual);
    const employee = regional.employee.map((line) =>
      chargeLine(line, base / 100),
    );
    const statePayroll = employee.reduce(
      (sum, line) => sum + cents(line.amount),
      0,
    );
    audit = { annual, taxablePay: (base * 12) / 100, regional, employee };
    tax = cents(annual.income / 12) + cents(regional.income / 12);
    withheld = cents(annual.payroll / 12) + statePayroll;
  } else {
    const regularINSS = inss(base);
    const thirteenthIR = monthlyIR(base, regularINSS);

    const bonus = Math.round(base / 3);
    thirteenth = Math.round(base / 12);
    vacation = Math.round((base + bonus) / 12) - thirteenth;
    // 11 regular months + one vacation month + one separate 13th salary.
    const vacationINSS = inss(base + bonus);
    withheld = Math.round((12 * regularINSS + vacationINSS) / 12);
    const taxablePay = (base * 12 + bonus) / 100;
    const annual = incomeSchedule("BR", BR.personal, taxablePay);
    audit = {
      annual,
      taxablePay,
      bonus: bonus / 100,
      regularINSS: regularINSS / 100,
      vacationINSS: vacationINSS / 100,
    };
    irpf = { annual: annual.income, thirteenth: thirteenthIR / 100 };
    tax = Math.round((cents(annual.income) + thirteenthIR) / 12);
  }
  const earnings = base + thirteenth + vacation;
  return {
    gross,
    thirteenth: thirteenth / 100,
    vacation: vacation / 100,
    future: (thirteenth + vacation) / 100,
    earnings: earnings / 100,
    irpf,
    audit,
    ...(code === "US" && {
      federalIncome: cents(audit.annual.income / 12) / 100,
      stateIncome: cents(audit.regional.income / 12) / 100,
      fica: cents(audit.annual.payroll / 12) / 100,
      statePayroll: (withheld - cents(audit.annual.payroll / 12)) / 100,
    }),
    income: tax / 100,
    payroll: withheld / 100,
    net: (earnings - tax - withheld) / 100,
  };
}
export function simulate(code, { gross, expenses }, state = "TX") {
  const items = Object.entries(expenses);
  if (
    !Number.isFinite(gross) ||
    gross < 0.01 ||
    items.some(
      ([id, x]) =>
        !Object.hasOwn(categories, id) || !Number.isFinite(x) || x < 0,
    )
  )
    return null;
  const pay = salary(code, gross, state);
  // Round each line to cents before summing so the displayed flow reconciles.
  let employer = 0,
    deposit = 0;
  const lines = [...charges[code], ...(pay.audit.regional?.employer ?? [])];
  const chargeLines = lines.map((line) => chargeLine(line, pay.earnings));
  for (const line of chargeLines) {
    if (line.owned) deposit += cents(line.amount);
    else employer += cents(line.amount);
  }
  const contributions = chargeLines.map((line) => line.amount);
  const cost = cents(pay.earnings) + employer + deposit;
  let spent = 0,
    consumption = 0,
    unpriced = 0;
  const taxes = {};
  for (const [id, amount] of items) {
    spent += cents(amount);
    const rate = categories[id][code];
    if (rate == null) {
      unpriced += cents(amount);
      taxes[id] = null;
    } else {
      const tax = cents((amount * rate) / 100);
      taxes[id] = tax / 100;
      consumption += tax;
    }
  }
  const balance = cents(pay.net) - spent;
  const available = cents(pay.net) - consumption;
  // Only the deposit is an individual asset. Social insurance is a pooled payment.
  const retained = available + deposit;
  const incomeAndConsumption = cents(pay.income) + consumption;
  const payrollCharges = employer + cents(pay.payroll);
  const worker = incomeAndConsumption + cents(pay.payroll);
  const total = employer + worker;
  return {
    ...pay,
    contributions,
    chargeLines,
    employer: employer / 100,
    worker: worker / 100,
    deposit: deposit / 100,
    cost: cost / 100,
    spent: spent / 100,
    taxes,
    balance: balance / 100,
    unpriced: unpriced / 100,
    consumption: consumption / 100,
    available: available / 100,
    retained: retained / 100,
    incomeAndConsumption: incomeAndConsumption / 100,
    payrollCharges: payrollCharges / 100,
    total: total / 100,
    combinedCostRate: total / cost,
    purchasingPowerRate: available / cost,
    salaryPowerRate: available / cents(pay.earnings),
    incomeConsumptionRate: incomeAndConsumption / cents(pay.earnings),
  };
}
