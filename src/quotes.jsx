import React from "react";
import { useLocale } from "./locale.js";
import { Switch } from "./common.jsx";

// `flat` drops the good or bad color when the change carries no such meaning.
export function Change({ a, b, flat }) {
  const { num } = useLocale();

  if (!(b > 0) || a == null) return <span>—</span>;
  const v = 100 * (a / b - 1);
  if (v === 0) return <span className="flat">{num(0, 2)}%</span>;
  return (
    <span className={flat ? "flat" : v >= 0 ? "up" : "down"}>
      {v >= 0 ? "▲" : "▼"} {num(Math.abs(v), 2)}%
    </span>
  );
}
export function Spark({ series = [], up, domain, flat }) {
  const lo = domain?.[0] ?? Math.min(...series),
    span = (domain?.[1] ?? Math.max(...series)) - lo || 1;
  if (series.length < 2) return "—";
  let path = series
    .map(
      (v, i) =>
        (i ? "L" : "M") +
        ((i * 116) / (series.length - 1)).toFixed(2) +
        " " +
        (29 - (26 * (v - lo)) / span).toFixed(2),
    )
    .join("");
  return (
    <svg
      className={
        "spark " +
        (flat || Math.min(...series) === Math.max(...series)
          ? "flat"
          : up
            ? "up"
            : "down")
      }
      viewBox="0 0 116 32"
    >
      <path d={path + "L116 32H0Z"} fill="currentColor" opacity=".08" />
      <path
        d={path}
        fill="none"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="1.7"
      />
    </svg>
  );
}
// Losses stay positive in the model so that an increase still points up.
export function lossSign(amount) {
  return amount >= 0.005 ? "−" : "";
}
export function Amount({ v, cur, loss = false }) {
  const { money, short } = useLocale();

  const prefix = loss ? lossSign(v) : "";
  const full =
    prefix + money(v, cur, v != null && v !== 0 && Math.abs(v) < 10 ? 2 : 0);
  return full.length < 13 ? (
    full
  ) : (
    <span className="wideAmount" title={full}>
      <span>{full}</span>
      <small>
        {prefix}
        {short(v, cur)}
      </small>
    </span>
  );
}

export function estimateWindows(pt) {
  return {
    today: pt ? "Hoje" : "Today",
    1: "24h",
    30: pt ? "30d" : "30D",
    ytd: pt ? "No ano" : "YTD",
  };
}

export function EstimateControls({ year, comparable, value, set, children }) {
  const { tr, pt } = useLocale();
  return (
    <>
      <span>
        {pt ? "No ano" : "YTD"} · {year}
        {comparable && " vs. " + (year - 1)} {tr("· estimates")}
        {children}
      </span>
      <Switch
        label={tr("Estimated time window")}
        value={value}
        set={set}
        options={estimateWindows(pt)}
      />
    </>
  );
}

export function EstimateLabels({ label, period }) {
  const { tr, pt } = useLocale();
  return (
    <div className="quote labels">
      <span>{label}</span>
      <span>
        {estimateWindows(pt)[period]} {tr("· Est.")}
      </span>
      <span>
        {period === "today"
          ? tr("Per second")
          : period === "ytd"
            ? pt
              ? "Ano anterior"
              : "Prior YTD"
            : tr("Prior pace")}
      </span>
      <span>{tr("Share")}</span>
      <span>{tr("Annual trend")}</span>
      <span>{pt ? "Var. no ano" : "YTD change"}</span>
    </div>
  );
}
