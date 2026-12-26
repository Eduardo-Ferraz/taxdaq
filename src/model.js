import catalog from "../data/catalog.json" with { type: "json" };
export const names = catalog,
  codes = Object.keys(catalog).sort((a, b) =>
    names[a].name.localeCompare(names[b].name, "en"),
  );
export const slug = (k) =>
  names[k].name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
export const link = (k) => "/countries/" + slug(k);
export const num = (v, d = 0) =>
  v == null
    ? "—"
    : v.toLocaleString("en-US", {
        minimumFractionDigits: d,
        maximumFractionDigits: d,
      });
export const sign = (cur) =>
  ({
    BRL: "R$",
    USD: "$",
    CAD: "$",
    MXN: "$",
    JPY: "¥",
    CNY: "¥",
    GBP: "£",
    EUR: "€",
    INR: "₹",
    KRW: "₩",
  })[cur] || cur + " ";
export const money = (v, cur, d = 0) =>
  v == null ? "—" : sign(cur) + num(v, d);
export function short(v, cur = "USD") {
  for (let [n, u] of [
    [1e15, "Q"],
    [1e12, "T"],
    [1e9, "B"],
    [1e6, "M"],
    [1e3, "K"],
  ])
    if (Math.abs(v) >= n) return money(v / n, cur, 2) + u;
  return money(v, cur);
}
const formats = {};
export function time(t, code) {
  const zone = names[code].zone;
  const fmt = (formats[zone] ??= new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
    timeZone: zone,
  }));
  const { year, month, day, hour, minute, second } = Object.fromEntries(
    fmt.formatToParts(t).map((x) => [x.type, x.value]),
  );
  const start = Date.UTC(+year, 0, 1);
  const days = (Date.UTC(+year + 1, 0, 1) - start) / 864e5;
  const elapsed = (Date.UTC(+year, +month - 1, +day) - start) / 864e5;
  const seconds = hour * 3600 + minute * 60 + +second + (t % 1000) / 1000;
  return {
    year,
    days,
    seconds,
    elapsed,
    stamp: hour + ":" + minute + ":" + second,
  };
}
export function taxDue(p, gross, code) {
  let deduction = p.deduction,
    credit = p.credit;
  if (code === "BR") {
    deduction = Math.min(gross * 0.2, 17640);
    credit =
      gross <= 60000
        ? 2694.15
        : gross <= 88200
          ? Math.max(0, 8429.73 - 0.095575 * gross)
          : 0;
  }
  const base = Math.max(0, gross - deduction);
  return Math.max(
    0,
    p.brackets.reduce(
      (s, [floor, rate], i) =>
        s +
        Math.max(
          0,
          Math.min(base, p.brackets[i + 1]?.[0] ?? Infinity) - floor,
        ) *
          rate,
      0,
    ) - credit,
  );
}
export function calculate(code, p, gross, monthly, share) {
  const income =
    taxDue(p, gross, code) + (p.regional ? taxDue(p.regional, gross) : 0);
  const payroll = p.payroll.reduce(
    (s, [base, cap, r]) =>
      s + Math.max(0, Math.min(gross, cap ?? Infinity) - base) * r,
    0,
  );
  const indirect = (monthly * 12 * share * p.sales) / (1 + p.sales);
  return {
    income,
    payroll,
    indirect,
    burden: gross > 0 ? (income + payroll + indirect) / gross : 0,
  };
}
export function compareScore(peers, key, row, lower) {
  if (peers.length < 2) return 50;
  let below = 0;
  for (const other of peers) {
    if (other === row) continue;
    if (other[key] === row[key]) below += 0.5;
    else if (lower ? other[key] > row[key] : other[key] < row[key]) below++;
  }
  return (100 * below) / (peers.length - 1);
}
