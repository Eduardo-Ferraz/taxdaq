import { useLocale } from "./locale.js";
import React, { useState } from "react";
import {
  Activity,
  Landmark,
  Pause,
  Play,
  Info,
  Users,
  Building2,
  ShoppingCart,
  House,
  BriefcaseBusiness,
  Coins,
  Clock3,
  CalendarDays,
  Timer,
  Wallet,
  Globe2,
} from "lucide-react";
import { Flag, Switch, Note } from "./common.jsx";
import { time } from "./model.js";
import { rolling } from "./feed.js";
export const tape = [
  "US",
  "CA",
  "MX",
  "BR",
  "GB",
  "CN",
  "JP",
  "DE",
  "FR",
  "AU",
  "IN",
  "IT",
  "ES",
  "KR",
];
function Change({ a, b }) {
  const { num } = useLocale();

  if (!b || a == null) return <span>—</span>;
  const v = 100 * (a / b - 1);
  return (
    <span className={v >= 0 ? "up" : "down"}>
      {v >= 0 ? "▲" : "▼"} {num(Math.abs(v), 2)}%
    </span>
  );
}
export function Ticker({ clocks, now }) {
  const { tr, names, short, link } = useLocale();

  const [paused, P] = useState(false);
  const quotes = tape.map((k) => {
    const r = clocks[k];
    if (!r) return null;
    let { seconds, days } = time(now, k);
    return (
      <a
        key={k}
        href={link(k)}
        title={
          names[k].name +
          " " +
          tr("· today, estimated in") +
          " " +
          r.currency +
          " " +
          tr("· annual change") +
          " " +
          r.year
        }
      >
        <Flag code={k} />
        <b>{names[k].iso3}</b>
        {short((r.total * seconds) / (86400 * days), r.currency)}
        <Change a={r.total} b={r.prior} />
      </a>
    );
  });
  return (
    <div
      className="ticker"
      aria-label={tr("Estimated taxes today and change in annual tax totals")}
    >
      <div className={"marquee " + (paused ? "paused" : "")}>
        {[0, 1].map((n) => (
          <div key={n} aria-hidden={!!n} inert={!!n}>
            {quotes}
          </div>
        ))}
      </div>
      <button
        title={paused ? tr("Play ticker") : tr("Pause ticker")}
        onClick={() => P(!paused)}
      >
        {paused ? <Play size={14} /> : <Pause size={14} />}
      </button>
    </div>
  );
}
function Spark({ series = [], up }) {
  const lo = Math.min(...series),
    span = Math.max(...series) - lo || 1;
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
    <svg className={"spark " + (up ? "up" : "down")} viewBox="0 0 116 32">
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
function icon(name) {
  return /withheld|personal/i.test(name)
    ? Users
    : /contrib|retirement/i.test(name)
      ? Wallet
      : /goods/i.test(name)
        ? ShoppingCart
        : /property/i.test(name)
          ? House
          : /corporate/i.test(name)
            ? Building2
            : /payroll/i.test(name)
              ? BriefcaseBusiness
              : /central|federal/i.test(name)
                ? Landmark
                : /state|local/i.test(name)
                  ? Building2
                  : /customs/i.test(name)
                    ? Globe2
                    : Coins;
}
function Amount({ v, cur }) {
  const { money, short } = useLocale();

  const full = money(v, cur);
  return full.length < 13 ? (
    full
  ) : (
    <span className="wideAmount" title={full}>
      <span>{full}</span>
      <small>{short(v, cur)}</small>
    </span>
  );
}
function Board({ code, r, daily, ratio }) {
  const { tr, date, money, num, url } = useLocale();

  const [view, V] = useState("categories"),
    [range, R] = useState("24"),
    [focus, F] = useState("");
  const [agency, A] = useState("tax"),
    [estimated, E] = useState("today");
  const isUS = code === "US",
    reported = view === "deposits",
    duration = range === "24" ? 1 : +range;
  const rows = reported
      ? rolling(daily, duration, agency === "agency")
      : r[view],
    cur = r.currency;
  let scale = estimated === "today" ? ratio : Number(estimated) / r.days;
  const windowName = {
    today: tr("Today"),
    1: tr("24H"),
    30: tr("30D"),
    49: tr("7W"),
  }[estimated];
  let total = reported ? rows.reduce((s, t) => s + t[1], 0) : r.total;
  const prev = reported ? tr("Previous period") : r.year - 1,
    window = duration === 1 ? tr("Last report") : duration + " " + tr("days");
  return (
    <section className="board">
      <div className="line">
        <h2>{tr("Tax collections")}</h2>
        <Switch
          value={view}
          set={(v) => {
            V(v);
            F("");
          }}
          options={{
            categories: tr("By category"),
            levels: tr("By government"),
            ...(isUS && { deposits: tr("Treasury deposits") }),
          }}
        />
      </div>
      <div className="line sub">
        {reported ? (
          <>
            <Switch
              value={agency}
              set={A}
              options={{ tax: tr("Tax lines"), agency: tr("Departments") }}
            />
            <span>
              {tr("Reported through")} {date(daily[0][0])}
            </span>
            <Switch
              value={range}
              set={R}
              options={{ 24: tr("24H"), 30: tr("30D"), 49: tr("7W") }}
            />
          </>
        ) : rows.length ? (
          <>
            <span>
              {r.year} {tr("annual pace vs.")} {r.year - 1} {tr("· estimates")}
            </span>
            <Switch
              label={tr("Estimated time window")}
              value={estimated}
              set={E}
              options={{
                today: tr("Today"),
                1: tr("24H"),
                30: tr("30D"),
                49: tr("7W"),
              }}
            />
          </>
        ) : null}
      </div>
      {reported && agency === "agency" && (
        <Note>
          {tr(
            "Department deposits include non-tax receipts, such as insurance premiums and loan payments. These totals overlap customs and exclude dedicated IRS tax lines. Do not add them to the tax clock.",
          )}
        </Note>
      )}
      {rows.length ? (
        <>
          <div className="quotes">
            <div className="quote labels">
              <span>
                {view === "levels"
                  ? tr("Government level")
                  : reported
                    ? agency === "agency"
                      ? tr("Department")
                      : tr("Treasury line")
                    : tr("Tax category")}
              </span>
              <span>{reported ? window : windowName + " " + tr("· Est.")}</span>
              <span>
                {reported
                  ? tr("Prior total")
                  : estimated === "today"
                    ? tr("Per second")
                    : tr("Prior pace")}
              </span>
              <span>{tr("Share")}</span>
              <span>{reported ? tr("Daily trend") : tr("Annual trend")}</span>
              <span>{reported ? tr("Change") : tr("YoY change")}</span>
            </div>
            {rows.map(([name, v, b, series]) => {
              let Icon = icon(name);
              return (
                <React.Fragment key={name}>
                  <button
                    className="quote"
                    aria-expanded={focus === name}
                    onClick={() => F(focus === name ? "" : name)}
                  >
                    <span>
                      <i>
                        <Icon size={17} />
                      </i>
                      {tr(name)}
                    </span>
                    <span>
                      {<Amount v={reported ? v : v * scale} cur={cur} />}
                    </span>
                    <span>
                      {
                        <Amount
                          v={
                            reported
                              ? b
                              : estimated === "today"
                                ? v / r.days / 86400
                                : b == null
                                  ? null
                                  : b * scale
                          }
                          cur={cur}
                        />
                      }
                    </span>
                    <span>{num((v / total) * 100, 1)}%</span>
                    <span>
                      <Spark series={series} up={!b || v >= b} />
                    </span>
                    <Change a={v} b={b} />
                  </button>
                  {focus === name && (
                    <div className="expand">
                      {reported ? window : r.year} · {money(v, cur)} &nbsp; /
                      &nbsp; {prev} · {money(b, cur)}{" "}
                      {b != null && (
                        <>
                          {" "}
                          &nbsp; / &nbsp; {tr("Difference ·")}{" "}
                          {money(v - b, cur)}
                        </>
                      )}
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
          <Note>
            {reported ? (
              tr(
                "Gross Treasury deposits in selected accounts, including some fees. The 24H view compares the latest two reporting days. Longer windows compare adjacent calendar periods. The sparkline shows up to 100 daily reports. These flows differ from net all-government taxes.",
              )
            ) : (
              <>
                {tr(
                  "Windows scale both annual totals to the same duration. They cannot measure recent changes. Annual change compares",
                )}{" "}
                {r.year} {tr("with")} {r.year - 1}
                {tr(
                  ". Trends show available annual values since 2000. Rows may omit unallocated amounts. Select a row for totals.",
                )}{" "}
              </>
            )}{" "}
            <a href={url("/sources")}>{tr("Method & sources")}</a>
          </Note>
        </>
      ) : (
        <Note>
          {tr("No verified breakdown for this country.")}{" "}
          <a href={url("/countries")}>{tr("Explore available indicators")}</a>
        </Note>
      )}
    </section>
  );
}
export function Clock({ code, clocks, daily, now, opened, profile }) {
  const { tr, pt, num, money, sign, names, url } = useLocale();

  const [period, P] = useState("today"),
    [info, I] = useState(false),
    [reverse, R] = useState(false);
  let r = clocks[code];
  if (!r)
    return (
      <div className="page">
        <h1>{names[code].name}</h1>
        <p>
          {tr(
            "No recent annual tax base could be verified. The clock is unavailable here.",
          )}
        </p>
        <a className="cta" href={url("/countries")}>
          {tr("Explore other countries")}
        </a>
      </div>
    );
  let { year, days, seconds, elapsed, stamp } = time(now, code),
    rate = r.total / (days * 86400),
    cur = r.currency;
  let value =
    rate *
    {
      today: seconds,
      year: elapsed * 86400 + seconds,
      open: Math.max(0, (now - opened) / 1000),
      capita: seconds / r.population,
    }[period];
  let [big, small] = num(value, 2).split(pt ? "," : ".");
  const units =
    big.replaceAll(pt ? "." : ",", "").length * 0.59 +
    (big.split(pt ? "." : ",").length - 1) * 0.23 +
    sign(cur).trim().length * 0.65 +
    (pt ? 0.25 : 0) +
    1.03;
  let titles = {
    today: tr("Taxes collected today"),
    year: tr("Taxes since January 1"),
    open: tr("Taxes since you arrived"),
    capita: tr("Taxes per resident today"),
  };
  const sym = sign(cur);
  return (
    <>
      <div className="hero">
        <div className="engraving">
          <button
            aria-label={tr("Discover the inscription")}
            aria-pressed={reverse}
            onClick={() => R(!reverse)}
            className={reverse ? "flipped" : ""}
          >
            <img src="/tributum.webp" alt="" />
            <span>
              TRIBVTVM<small>{tr("Tribute, tax")}</small>FISCVS
              <small>{tr("Public treasury")}</small>
            </span>
          </button>
        </div>
        <div className="heroin">
          <div className="topline">
            <h1>{titles[period]}</h1>
            <button
              className="live"
              aria-expanded={info}
              onClick={() => I(!info)}
            >
              <i />
              {tr("Live estimate")} <Info size={14} />
            </button>
          </div>
          <div
            className="digits"
            style={{
              "--size": Math.min(106, 785 / units) + "px",
              "--fit": 100 / units + "cqi",
            }}
          >
            <span>{sym}</span>
            {big}
            <small>
              {pt ? "," : "."}
              {small}
            </small>
          </div>
          <div className="time">
            <Flag code={code} />
            {names[code].name} <em /> {cur}
            <em /> <Clock3 size={15} /> {stamp}{" "}
            {names[code].zone
              .split("/")
              .at(-1)
              .replaceAll("_", " ")
              .replace("Sao Paulo", "São Paulo")
              .replace("Warsaw", pt ? "Varsóvia" : "Warsaw")
              .replace("New York", pt ? "Nova York" : "New York")
              .replace("Mexico City", pt ? "Cidade do México" : "Mexico City")}
          </div>
          <Switch
            label={tr("Clock period")}
            value={period}
            set={P}
            options={{
              today: tr("Today"),
              year: tr("This year"),
              open: tr("Since opening"),
              ...(r.population && { capita: tr("Per capita") }),
            }}
          />
        </div>
      </div>
      {info && (
        <Note>
          {basis(r, { tr, money })} {tr("We spread this amount evenly across")}{" "}
          {days} {tr("days in")} {year}
          {tr(". Actual payments vary.")}{" "}
          {r.population
            ? tr("Per capita uses") +
              " " +
              num(r.population) +
              " " +
              tr("residents in") +
              " " +
              r.popYear +
              "."
            : ""}{" "}
          <a href={url("/sources")}>{tr("View sources")}</a>
        </Note>
      )}
      <div className="stats">
        {[
          [Activity, tr("Per second"), 1],
          [Timer, tr("Per minute"), 60],
          [Clock3, tr("Per hour"), 3600],
          [CalendarDays, tr("Per day"), 86400],
        ].map(([Icon, label, n]) => (
          <div key={label}>
            <div>
              <Icon size={17} />
              {label}
            </div>
            <strong
              style={{ "--fit": 154 / money(rate * n, cur).length + "cqi" }}
            >
              {money(rate * n, cur)}
            </strong>
          </div>
        ))}
      </div>
      <Board
        code={code}
        r={{ ...r, days }}
        daily={daily}
        ratio={seconds / (days * 86400)}
      />
      <section className="base">
        <h2>
          {tr("Annual basis for")} {names[code].name}
        </h2>
        <p>
          {basis(r, { tr, money })}{" "}
          {tr(
            "The clock applies this annual pace to the current year. Actual receipts vary by filing date.",
          )}
        </p>
        {profile && (
          <details>
            <summary>
              {tr("Country research ·")} {tr(profile.period)}
            </summary>
            <p>
              {money(profile.total, cur)}. {tr(profile.taxNote)}
            </p>
            {profile.categories.map(([n, v]) => (
              <div className="line" key={n}>
                {tr(n)}
                <b>{money(v, cur)}</b>
              </div>
            ))}
            <a href={url("/sources?country=" + code)}>
              {tr("Research sources")}
            </a>
          </details>
        )}
      </section>
    </>
  );
}
function basis(r, { tr, money }) {
  return (
    (r.source === "oecd"
      ? tr("OECD general government revenue including social contributions,") +
        " " +
        r.year +
        " " +
        tr("(recent figures may be provisional)")
      : (r.source === "grd" ? "UNU-WIDER" : tr("World Bank")) +
        " " +
        tr("tax-to-GDP ratio × nominal GDP in") +
        " " +
        r.year +
        " " +
        tr("(derived USD estimate, government coverage varies)")) +
    " · " +
    money(r.total, r.currency) +
    " " +
    r.currency +
    "."
  );
}
