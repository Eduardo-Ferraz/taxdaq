import procurement from "../data/procurement.json" with { type: "json" };
import { names } from "./model.js";
import gov from "../data/governance.json" with { type: "json" };
import { indicator } from "./insights.js";

const profiles = Object.entries(gov.countries);
const models = new Map();

// Percentile midranks give equal observations the same rank.
function percentile(values, score) {
  if (score == null || values.length < 8) return null;
  return (
    values.reduce((n, v) => n + (v < score ? 1 : v === score ? 0.5 : 0), 0) /
    values.length
  );
}

// TAXDAQ scenario. Interpolate between representative quartile ranks.
// The IMF comparison is about revenues, never a fraction of taxes stolen.
export function revenueGap(code) {
  if (models.has(code)) return models.get(code);
  const own = gov.countries[code];
  if (!own) return null;
  const peers = profiles.filter(([, r]) => r.group === own.group);
  const series = [];
  for (const [year, value] of Object.entries(own.control)) {
    const sample = peers.filter(([, r]) => r.control[year] != null);
    const wgi = percentile(
      sample.map(([, r]) => r.control[year]),
      value,
    );
    if (wgi == null) continue;
    const cpi = percentile(
      sample
        .map(([key]) => indicator(key, year, "cpi"))
        .filter((v) => v != null),
      indicator(code, year, "cpi"),
    );
    const rank = cpi == null ? wgi : (wgi + cpi) / 2;
    const factor = Math.min(1, Math.max(0, (0.875 - rank) / 0.75));
    series.push({
      year: +year,
      wgi,
      cpi,
      value,
      rank,
      factor,
      fraction: factor * 0.04,
    });
  }
  const last = series.at(-1);
  if (!last) return null;
  // Do not graph through gaps or switch indicators between adjacent years.
  let start = series.length - 1;
  while (
    start > 0 &&
    series[start - 1].year === series[start].year - 1 &&
    (series[start - 1].cpi == null) === (last.cpi == null)
  )
    start--;
  const model = {
    ...last,
    group: own.group,
    trend: series.slice(start).map((r) => r.fraction),
  };
  models.set(code, model);
  return model;
}

export function procurementScenario(code) {
  const observed = procurement[names[code].iso3];
  const group = gov.countries[code]?.group;
  const peer = { HIC: 14, UMC: 13.2, LMC: 13.2, LIC: 13 }[group];
  const share = (observed?.[1] ?? peer ?? 12) / 100;
  const rate = 0.018;
  return {
    share,
    rate,
    fraction: share * rate,
    year: observed?.[0] ?? 2018,
    source: observed ? "OECD" : peer ? "group" : "world",
  };
}
