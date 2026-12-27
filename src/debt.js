import { time } from "./model.js";

// Annual WEO fields are debt/GDP, nominal GDP, fiscal balance/GDP,
// real growth and average CPI inflation. Missing observations stay missing.
export function projection(annual, code, now) {
  const { year, days, elapsed, seconds } = time(now, code);
  const amount = (row) =>
    row?.[0] != null && row[1] > 0 ? (row[0] * row[1]) / 100 : null;
  const previous = annual[year - 1],
    current = annual[year];
  const a = amount(previous),
    b = amount(current);
  const speed = a == null || b == null ? null : (b - a) / (days * 86400);
  return {
    year,
    previous,
    current,
    speed,
    total: speed == null ? null : a + speed * (elapsed * 86400 + seconds),
  };
}

export function rateLabel(bank, date, rate, num) {
  if (rate == null) return "—";
  if (bank === "US" && date >= "2008-12-16")
    return num(rate - 0.125, 2) + "–" + num(rate + 0.125, 2) + "%";
  return num(rate, 2) + "%";
}

export const archives = {
  BR: ["Copom", "https://www.bcb.gov.br/controleinflacao/historicotaxasjuros"],
  US: [
    "Fed · FOMC",
    "https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm",
  ],
  XM: [
    "ECB",
    "https://www.ecb.europa.eu/press/govcdec/mopo/html/index.en.html",
  ],
  AU: [
    "Reserve Bank of Australia",
    "https://www.rba.gov.au/monetary-policy/int-rate-decisions/",
  ],
  CA: [
    "Bank of Canada",
    "https://www.bankofcanada.ca/core-functions/monetary-policy/key-interest-rate/",
  ],
  GB: [
    "Bank of England",
    "https://www.bankofengland.co.uk/monetary-policy/upcoming-mpc-dates",
  ],
  JP: ["Bank of Japan", "https://www.boj.or.jp/en/mopo/mpmdeci/index.htm"],
  IN: ["Reserve Bank of India", "https://www.rbi.org.in/"],
  MX: ["Banco de México", "https://www.banxico.org.mx/"],
  AR: ["BCRA", "https://www.bcra.gob.ar/"],
  CN: ["PBoC · LPR 1Y", "https://www.pbc.gov.cn/en/"],
  CH: [
    "SNB",
    "https://www.snb.ch/en/the-snb/mandates-goals/monetary-policy/decisions",
  ],
  NZ: [
    "RBNZ",
    "https://www.rbnz.govt.nz/monetary-policy/monetary-policy-decisions",
  ],
  CL: ["Banco Central de Chile", "https://www.bcentral.cl/"],
  CO: ["Banco de la República", "https://www.banrep.gov.co/"],
  ZA: ["SARB", "https://www.resbank.co.za/"],
  KR: ["Bank of Korea", "https://www.bok.or.kr/eng/main/main.do"],
  RU: ["Bank of Russia", "https://www.cbr.ru/eng/press/keypr/"],
  SE: ["Riksbank", "https://www.riksbank.se/en-gb/monetary-policy/"],
  NO: ["Norges Bank", "https://www.norges-bank.no/en/topics/Monetary-policy/"],
};

// Use matching dates for daily observations and end-of-month for monthly ones.
export function exchangeChange({ rows, prior }) {
  const last = rows.at(-1);
  if (!last) return null;
  const target = String(Number(last[0].slice(0, 4)) - 1) + last[0].slice(4);
  const base = prior || rows.find((r) => r[0] === target);
  return base?.[1] > 0 ? { base, change: 100 * (last[1] / base[1] - 1) } : null;
}

export function pearson(pairs) {
  if (pairs.length < 2) return null;
  const mean = (i) =>
    pairs.reduce((sum, row) => sum + row[i], 0) / pairs.length;
  const mx = mean(0),
    my = mean(1);
  let xx = 0,
    xy = 0,
    yy = 0;
  for (const [x, y] of pairs) {
    xx += (x - mx) ** 2;
    yy += (y - my) ** 2;
    xy += (x - mx) * (y - my);
  }
  return xx * yy === 0 ? null : xy / Math.sqrt(xx * yy);
}

// Compare changes, not levels. Use only completed months with all three releases.
export function dollarCorrelations({ fx, cpi, rates, asOf, date }) {
  const months = [];
  for (const [day, level] of fx.rows) {
    const month = day.slice(0, 7);
    if (month >= date.slice(0, 7) || month >= asOf.slice(0, 7)) continue;
    const inflation = cpi.find((r) => r[0] === month)?.[1];
    const rate = rates.findLast((r) => r[0].slice(0, 7) <= month)?.[1];
    if (inflation != null && rate != null)
      months.push({ month, level, rate, inflation });
  }
  const changes = [];
  for (let i = 1; i < months.length; i++) {
    const a = months[i - 1],
      b = months[i];
    if (Date.parse(b.month) - Date.parse(a.month) > 32 * 86400000) continue;
    changes.push({
      month: b.month,
      usd: b.level / a.level - 1,
      rate: b.rate - a.rate,
      inflation: b.inflation - a.inflation,
    });
  }
  const sample = changes.slice(-36);
  if (sample.length < 24) return null;
  const correlation = (key) => pearson(sample.map((r) => [r.usd, r[key]]));
  return {
    from: sample[0].month,
    to: sample.at(-1).month,
    n: sample.length,
    rate: correlation("rate"),
    inflation: correlation("inflation"),
  };
}

// Keep each source's categories intact. Missing breakdowns are distinct from zero balances.
export function householdRows(credits) {
  const keys = new Set(
    credits.flatMap((credit) => Object.keys(credit?.balances ?? {})),
  );
  const rows = Array.from(keys, (key) => ({
    key,
    shares: credits.map((credit) => {
      const balance = credit?.balances[key];
      return balance == null ? null : (100 * balance) / credit.total;
    }),
  }));
  const group = (row) =>
    row.key === "other" ? 2 : row.shares.includes(null) ? 1 : 0;
  return rows.sort(
    (a, b) =>
      group(a) - group(b) || Math.max(...b.shares) - Math.max(...a.shares),
  );
}
