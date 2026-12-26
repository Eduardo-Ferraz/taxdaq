import { createContext, useContext } from "react";
import ptLabels from "./pt-BR.json" with { type: "json" };
import {
  codes as originalCodes,
  names as englishNames,
  link as countryLink,
  sign as enSign,
} from "./model.js";
export const languages = ["en", "pt-BR"];
const countryNames = new Intl.DisplayNames(["pt-BR"], { type: "region" });
const portugueseNames = Object.fromEntries(
  originalCodes.map((k) => [
    k,
    { ...englishNames[k], name: countryNames.of(k) },
  ]),
);
export function pagePath(path, lang) {
  return lang === "pt-BR" ? "/pt-br" + (path === "/" ? "" : path) : path;
}
export function normalize(text) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}
export function preferredLanguage(cookie = "", accept = "") {
  const saved = cookie.match(/(?:^|;\s*)taxdaq-lang=(pt-BR|en)(?:;|$)/)?.[1];
  if (saved) return saved;
  const choices = accept
    .toLowerCase()
    .split(",")
    .map((item) => {
      const [tag, q = "1"] = item.trim().split(/\s*;\s*q\s*=\s*/);
      return { lang: tag.split("-")[0], q: Number(q) };
    })
    .filter((x) => ["en", "pt"].includes(x.lang) && x.q > 0 && x.q <= 1)
    .sort((a, b) => b.q - a.q);
  return choices[0]?.lang === "pt" ? "pt-BR" : "en";
}
function locale(lang) {
  const pt = lang === "pt-BR",
    names = pt ? portugueseNames : englishNames;
  const codes = pt
    ? [...originalCodes].sort((a, b) =>
        names[a].name.localeCompare(names[b].name, lang),
      )
    : originalCodes;
  const tr = (s) =>
    pt && typeof s === "string" && Object.hasOwn(ptLabels, s) ? ptLabels[s] : s;
  const url = (path) => pagePath(path, lang);
  const formats = new Map();
  const num = (v, d = 0) => {
    if (v == null) return "—";
    if (!formats.has(d))
      formats.set(
        d,
        new Intl.NumberFormat(pt ? lang : "en-US", {
          minimumFractionDigits: d,
          maximumFractionDigits: d,
        }),
      );
    return formats.get(d).format(v);
  };
  const sign = (cur) =>
    pt
      ? ({ USD: "US$", CAD: "CA$", MXN: "MX$", CNY: "CN¥" }[cur] ||
          enSign(cur).trim()) + " "
      : enSign(cur);
  const money = (v, cur, d = 0) => (v == null ? "—" : sign(cur) + num(v, d));
  const short = (v, cur = "USD", unscaledDigits = 0) => {
    for (let [n, en, br] of [
      [1e15, "Q", " qua"],
      [1e12, "T", " tri"],
      [1e9, "B", " bi"],
      [1e6, "M", " mi"],
      [1e3, "k", "k"],
    ]) {
      // Promote a rate when rounding in the smaller unit would display 1,000.00.
      const threshold = unscaledDigits === 2 ? n - 0.005 * (n / 1000) : n;
      if (Math.abs(v) >= threshold)
        return money(v / n, cur, 2) + (pt ? br : en);
    }
    return money(v, cur, unscaledDigits);
  };
  const magnitude = (v, cur, precision) => {
    if (v == null || v < 1000) return null;
    const scales = [
      [1e15, "quadrillion", "quatrilhão", "quatrilhões"],
      [1e12, "trillion", "trilhão", "trilhões"],
      [1e9, "billion", "bilhão", "bilhões"],
      [1e6, "million", "milhão", "milhões"],
      [1e3, "k", "k", "k"],
    ];
    const [unit, en, singular, plural] = scales.find(
      ([unit]) => v >= unit * (precision === 2 ? 0.999995 : 0.99995),
    );
    const n = v / unit;
    const places = precision ?? (n < 10 ? 2 : 1);
    const suffix = pt
      ? Number(n.toFixed(places)) < 2
        ? singular
        : plural
      : en;
    return money(n, cur, places) + (unit === 1e3 ? "" : " ") + suffix;
  };
  const date = (iso) => (pt ? iso.split("-").reverse().join("/") : iso);
  return {
    lang,
    pt,
    tr,
    names,
    codes,
    num,
    money,
    short,
    magnitude,
    sign,
    date,
    url,
    link: (k) => url(countryLink(k)),
  };
}
const localized = Object.fromEntries(languages.map((k) => [k, locale(k)]));
export const forLanguage = (lang) => localized[lang];
export const Locale = createContext(localized.en);
export const useLocale = () => useContext(Locale);

// Accept Brazilian thousands separators, plus decimal points from numeric keypads.
export function parseReal(raw) {
  if (raw === "") return "";
  const grouped = /^\d{1,3}(?:\.\d{3})+(?:,\d*)?$/.test(raw);
  if (!grouped && !/^\d*[.,]?\d*$/.test(raw)) return null;
  const n = Number((grouped ? raw.replaceAll(".", "") : raw).replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

export function parseEnglishAmount(raw) {
  if (raw === "") return "";
  if (!/^(?:\d{1,3}(?:,\d{3})+|\d*)(?:\.\d*)?$/.test(raw)) return null;
  const amount = Number(raw.replaceAll(",", ""));
  return Number.isFinite(amount) ? amount : null;
}
