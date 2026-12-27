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

export function comparisonPath(path, primary, other) {
  const second = comparisonCountry(path, primary, other);
  return path + "?country=" + primary + (second ? "&compare=" + second : "");
}
