import { names } from "./model.js";

export const salaryCountries = ["BR", "US"];

export function comparisonCountry(path, primary, other) {
  if (!other || primary === other || !Object.hasOwn(names, other)) return null;
  if (path === "/debt") return other;
  if (
    path === "/salary" &&
    [primary, other].every((c) => salaryCountries.includes(c))
  )
    return other;
  return null;
}

export function comparisonPath(path, primary, other, state) {
  const second = comparisonCountry(path, primary, other);
  const params = new URLSearchParams({ country: primary });
  if (second) params.set("compare", second);
  if (path === "/salary" && state !== "TX" && /^[A-Z]{2}$/.test(state))
    params.set("state", state);
  return path + "?" + params;
}
