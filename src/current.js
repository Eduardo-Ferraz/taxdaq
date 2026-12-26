import { names, time } from "./model.js";

import { supplements, previousGDP } from "./supplements.js";
const imf = "https://api.imf.org/external/sdmx/3.0/data/dataflow/";
export const macroSources = {
  annual: imf + "IMF.RES/WEO/+/*.NGDP+NGDPD.A",
  quarters: imf + "IMF.STA/QNEA/+/*.B1GQ.V.NSA.XDC+USD.Q?lastNObservations=12",
  ibge: "https://apisidra.ibge.gov.br/values/t/1846/n1/all/v/all/p/last%205/c11255/90707?formato=json",
};
function series({ data }) {
  const dims = data.structures[0].dimensions,
    result = {};
  for (const [key, row] of Object.entries(data.dataSets[0].series)) {
    const d = key.split(":").map((index, i) => dims.series[i].values[index].id);
    const values = {};
    for (const [index, v] of Object.entries(row.observations || {})) {
      if (Number.isFinite(+v[0]) && +v[0] > 0)
        values[dims.observation[0].values[index].value] = +v[0];
    }
    result[d.join(".")] = values;
  }
  return result;
}
export function forecasts(annual, quarterly, ibge, clocks, year) {
  const totals = series(annual),
    quarters = quarterly ? series(quarterly) : {},
    out = {};
  for (const [code, clock] of Object.entries(clocks)) {
    const id = { XK: "KOS", PS: "WBG" }[code] || names[code].iso3;
    const usd = clock.currency === "USD" && clock.source !== "oecd";
    const f = totals[id + (usd ? ".NGDPD.A" : ".NGDP.A")];
    const q = quarters[id + ".B1GQ.V.NSA." + (usd ? "USD" : "XDC") + ".Q"];
    for (let y = year - 1; y <= year + 2; y++) {
      const forecast = f?.[y];
      if (!forecast) continue;
      const observed = [];
      let source = "IMF";
      for (let n = 1; n <= 4; n++) {
        const br =
          code === "BR" &&
          ibge?.find(
            (r) =>
              r.D3C === y + "0" + n &&
              r.MC === "1550" &&
              r.D2C === "585" &&
              r.D4C === "90707",
          );
        const value = br ? +br.V * 1e6 : q?.[y + "-Q" + n];
        // Refuse annualized quarterly rates, incompatible units and gaps.
        if (!(value > forecast * 0.08 && value < forecast * 0.45)) break;
        if (br) source = "IBGE";
        observed.push(value);
      }
      (out[code] ??= {})[y] = {
        forecast,
        observed,
        source,
        currency: clock.currency,
      };
    }
  }
  for (const [y, extra] of [
    [2025, previousGDP],
    [2026, supplements],
  ]) {
    if (y < year - 1 || y > year + 2) continue;
    for (const [code, row] of Object.entries(extra)) {
      if (clocks[code]?.currency === row.currency && !out[code]?.[y])
        (out[code] ??= {})[y] = row;
    }
  }
  if (
    Object.values(out).filter((rows) => rows[year]).length < 165 ||
    ["BR", "US", "MX", "CA"].some((code) => !out[code]?.[year])
  )
    throw Error("Incomplete IMF forecast");
  return out;
}
export function gdpToDate(record, period) {
  if (!record) return null;
  const { days, year, seconds, elapsed } = period;
  const day = elapsed + seconds / 86400;
  let cutoff = 0,
    reported = 0,
    count = 0;
  for (const value of record.observed) {
    const end =
      (Date.UTC(+year, 3 * (count + 1), 1) - Date.UTC(+year, 0, 1)) / 864e5;
    if (end > day) break;
    reported += value;
    cutoff = end;
    count++;
  }
  const remaining = record.forecast - reported;
  const pace =
    cutoff === days
      ? 0
      : remaining > 0
        ? remaining / (days - cutoff)
        : reported / cutoff;
  const estimated =
    record.method === "fiscal"
      ? (record.previous * Math.min(day, 79) +
          record.current * Math.max(day - 79, 0)) /
        365
      : pace * (day - cutoff);
  return {
    count,
    reported,
    estimated,
    total: reported + estimated,
    forecast: record.forecast,
    source: record.source,
  };
}
const brazilDay = (now) => {
  const { year, elapsed } = time(now, "BR");
  return new Date(Date.UTC(+year, 0, 1) + elapsed * 864e5)
    .toISOString()
    .slice(0, 10);
};
export function parseCounter(data, now) {
  const date = brazilDay(now),
    stamp = data.Data?.slice(0, 19);
  if (
    data.Midnight?.slice(0, 19) !== date + "T00:00:00" ||
    stamp?.slice(0, 10) !== date ||
    !Number.isFinite(Date.parse(stamp + "Z")) ||
    !Number.isFinite(data.Valor) ||
    data.Valor < 0 ||
    data.Valor > 2e13 ||
    !Number.isFinite(data.Incremento) ||
    data.Incremento <= 0 ||
    data.Incremento > 2e6
  )
    throw Error("Invalid Impostômetro observation");
  return { date, stamp, base: data.Valor, rate: data.Incremento };
}
export function counterAt(record, now) {
  if (!record || record.date !== brazilDay(now)) return null;
  return record.base + record.rate * time(now, "BR").seconds;
}
async function json(url) {
  const res = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": "TAXDAQ/1.0 (+https://taxdaq.tokens4humanity.com/sources)",
      ...(url.includes("impostometro")
        ? { "X-Requested-With": "XMLHttpRequest" }
        : {}),
    },
    signal: AbortSignal.timeout(45000),
  });
  if (!res.ok) throw Error(new URL(url).hostname + " HTTP " + res.status);
  return res.json();
}
export async function fetchCounter() {
  const date = brazilDay(Date.now());
  const row = await json(
    "https://impostometro.com.br/Contador/Brasil?dataInicial=01/01/" +
      date.slice(0, 4) +
      "&dataFinal=" +
      date.split("-").reverse().join("/"),
  );
  return parseCounter(row, Date.now());
}
export async function fetchGDP(clocks, old) {
  const year = new Date().getUTCFullYear();
  const [a, q, b] = await Promise.all([
    json(macroSources.annual),
    json(macroSources.quarters).catch(() => null),
    json(macroSources.ibge).catch(() => null),
  ]);
  const next = forecasts(a, q, b, clocks, year);
  for (const [code, years] of Object.entries(old)) {
    for (const [y, row] of Object.entries(years)) {
      if (+y < year - 1 || row.currency !== clocks[code]?.currency) continue;
      const update = next[code]?.[y];
      if (!update) (next[code] ??= {})[y] = row;
      else if (
        update.observed.length < row.observed.length ||
        (row.source === "IBGE" &&
          update.source !== "IBGE" &&
          update.observed.length === row.observed.length)
      ) {
        update.observed = row.observed;
        update.source = row.source;
      }
    }
  }
  return next;
}
