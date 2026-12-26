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
const formats = {},
  boundaries = {};
// Locate the actual start and end of the local calendar day. A DST clock
// change must never cause the accumulating estimate to run backwards.
function localDate(ms, fmt) {
  const p = Object.fromEntries(
    fmt.formatToParts(ms).map((x) => [x.type, x.value]),
  );
  return Date.UTC(+p.year, +p.month - 1, +p.day);
}
function boundary(ms, fmt) {
  let lo = ms - 16 * 3600000,
    hi = ms + 16 * 3600000;
  while (hi - lo > 60000) {
    let mid = Math.floor((lo + hi) / 120000) * 60000;
    if (localDate(mid, fmt) < ms) lo = mid;
    else hi = mid;
  }
  return hi;
}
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
  const midnight = start + elapsed * 864e5;
  if (boundaries[zone]?.midnight !== midnight) {
    boundaries[zone] = {
      midnight,
      from: boundary(midnight, fmt),
      to: boundary(midnight + 864e5, fmt),
    };
  }
  const { from, to } = boundaries[zone];
  const seconds = (86400 * (t - from)) / (to - from);
  return {
    year,
    days,
    seconds,
    elapsed,
    stamp: hour + ":" + minute + ":" + second,
  };
}
export function clockAmounts(record, now, opened, code) {
  const { year, days, seconds, elapsed, stamp } = time(now, code);
  const rate = record.total / (days * 86400);
  const yearToDate = rate * (elapsed * 86400 + seconds);
  return {
    year,
    days,
    seconds,
    elapsed,
    stamp,
    rate,
    amounts: {
      today: rate * seconds,
      year: yearToDate,
      capita: record.population > 0 ? yearToDate / record.population : null,
      open: rate * Math.max(0, (now - opened) / 1000),
    },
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
