import { useLocale } from "./locale.js";
import React, { useState, useEffect } from "react";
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
import { clockAmounts, time } from "./model.js";
import { Insights } from "./insights.jsx";
import { Macro } from "./macro.jsx";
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
  const [paused, P] = useState(false),
    [tip, show] = useState(null);
  const close = () => show(null);
  const active = tip && clocks[tip.code];
  useEffect(() => {
    if (!active) return;
    const dismiss = (e) => {
      if (e.key === "Escape") show(null);
    };
    document.addEventListener("keydown", dismiss);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("keydown", dismiss);
      window.removeEventListener("resize", close);
    };
  }, [!!active]);
  function reveal(e, code) {
    const rect = e.currentTarget.getBoundingClientRect();
    show({ code, x: rect.left + rect.width / 2 });
  }
  const quotes = tape.map((code) => {
    const r = clocks[code];
    if (!r) return null;
    const { seconds, days } = time(now, code);
    return (
      <a
        key={code}
        href={link(code)}
        onMouseEnter={(e) => reveal(e, code)}
        onFocus={(e) => reveal(e, code)}
        onBlur={close}
        aria-describedby={tip?.code === code ? "ticker-comparison" : undefined}
      >
        <Flag code={code} />
        <b>{names[code].iso3}</b>
        {short((r.total * seconds) / (86400 * days), r.currency)}
        <Change a={r.total} b={r.prior} />
      </a>
    );
  });
  return (
    <div className="ticker-wrap" onMouseLeave={close}>
      <div
        className="ticker"
        aria-label={tr("Estimated taxes today and change in annual tax totals")}
      >
        <div className={"marquee " + (paused || active ? "paused" : "")}>
          <div>{quotes}</div>
          <div aria-hidden="true">
            {quotes.map(
              (quote) => quote && React.cloneElement(quote, { tabIndex: -1 }),
            )}
          </div>
        </div>
        <button
          onMouseEnter={close}
          title={paused ? tr("Play ticker") : tr("Pause ticker")}
          onClick={() => P(!paused)}
        >
          {paused ? <Play size={14} /> : <Pause size={14} />}
        </button>
      </div>
      {active && (
        <div
          className="ticker-tip"
          role="tooltip"
          id="ticker-comparison"
          style={{ "--anchor": tip.x + "px" }}
        >
          <strong>
            <Flag code={tip.code} />
            {names[tip.code].name} · {active.currency}
          </strong>
          <p>{tr("The ticker amount is today’s estimate so far.")}</p>
          {active.prior > 0 ? (
            <>
              <div className="line">
                <b>{tr("Annual tax revenue")}</b>
                <Change a={active.total} b={active.prior} />
              </div>
              <div className="line">
                {active.year}
                <span>{short(active.total, active.currency)}</span>
              </div>
              <div className="line">
                {active.year - 1}
                <span>{short(active.prior, active.currency)}</span>
              </div>
            </>
          ) : (
            <p>{tr("Annual comparison unavailable.")}</p>
          )}
        </div>
      )}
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

  const full = money(v, cur, v != null && v !== 0 && Math.abs(v) < 10 ? 2 : 0);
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
                {r.source === "tesouro"
                  ? tr(
                      ". Trends compare the two Treasury estimates. Components are rounded separately. Select a row for totals.",
                    )
                  : tr(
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
export function Clock({
  code,
  clocks,
  daily,
  now,
  opened,
  profile,
  gdp: forecasts,
  impostometro,
  updated,
}) {
  const { tr, pt, num, money, sign, magnitude, names, url } = useLocale();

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
        <Insights code={code} profile={profile} />
      </div>
    );
  const periodData = clockAmounts(r, now, opened, code);
  const { year, days, seconds, stamp, rate, amounts } = periodData;
  const cur = r.currency;
  const value = amounts[period];
  const readable = magnitude(value, cur);
  const ratio = r.taxGDP > 0 ? num(r.taxGDP, 2) + "% " + tr("of GDP") : null;
  const gdp = ratio ? magnitude((r.total * 100) / r.taxGDP, cur, 2) : null;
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
    capita: tr("Taxes per resident · YTD"),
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
              {tr("Live estimate")} · {year} <Info size={14} />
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
          <div className="identity">
            {readable && <strong>≈ {readable}</strong>}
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
                .replace(
                  "Mexico City",
                  pt ? "Cidade do México" : "Mexico City",
                )}
            </div>
          </div>
          <Macro
            period={periodData}
            cur={cur}
            code={code}
            gdp={forecasts}
            impostometro={impostometro}
            updated={updated}
            now={now}
            info={info}
            toggle={() => I(!info)}
          />
          <Switch
            label={tr("Clock period")}
            value={period}
            set={P}
            options={{
              today: tr("Today"),
              year: tr("This year"),
              ...(amounts.capita !== null && { capita: tr("Per capita") }),
              open: tr("Since opening"),
            }}
          />
        </div>
      </div>
      {info && (
        <Note>
          {basis(r, { tr, money })} {tr("We spread this amount evenly across")}{" "}
          {days} {tr("days in")} {year}
          {tr(". Actual payments vary.")}{" "}
          {ratio && (
            <>
              {tr("Annual taxes equaled")} {ratio} ({r.year}).{" "}
              {tr("Implied GDP")} ≈ {gdp}.{" "}
              {tr("This ratio covers the whole economy.")}{" "}
            </>
          )}
          {r.population
            ? tr(
                "Per capita divides estimated taxes since January 1 by the population of",
              ) +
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
              style={{
                "--fit":
                  154 / money(rate * n, cur, rate * n < 10 ? 2 : 0).length +
                  "cqi",
              }}
            >
              {money(rate * n, cur, rate * n < 10 ? 2 : 0)}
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
      <Insights code={code} profile={profile} amounts={amounts} cur={cur} />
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
        {ratio && (
          <p>
            {r.year} · {tr("Annual tax revenue")} ≈ {magnitude(r.total, cur)} ·{" "}
            {tr("Implied GDP")} ≈ {gdp} · {ratio}
          </p>
        )}
        {profile?.benchmarks && (
          <section className="comparison">
            <h3>{tr("How Brazil’s estimates compare")}</h3>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>{tr("Source")}</th>
                    {profile.benchmarks.map((b) => (
                      <th key={b.year}>{b.year}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["oecd", tr("OECD")],
                    ["treasury", tr("National Treasury")],
                    ["impostometro", "Impostômetro"],
                  ].map(([key, title]) => (
                    <tr key={key}>
                      <td>{title}</td>
                      {profile.benchmarks.map((b) => (
                        <td key={b.year}>
                          {b[key] ? magnitude(b[key], cur) : "—"}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              {tr(
                "The clock uses the National Treasury estimate. Cross-country comparisons use the OECD series. Brazil’s Treasury excludes FGTS and Sistema S. The São Paulo Commercial Association’s Impostômetro includes fines, interest and monetary adjustments and estimates unpublished collections from past trends. Coverage and revisions differ.",
              )}
            </p>
            <a href="https://impostometro.com.br/">Impostômetro ↗</a>
            {" · "}
            <a href="https://www.impostometro.com.br/home/metodologiaimpostometro">
              {tr("Methodology")} ↗
            </a>
            {" · "}
            <a href={url("/sources?country=BR")}>{tr("Research sources")}</a>
          </section>
        )}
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
  if (r.source === "tesouro")
    return (
      tr(
        "Brazil’s National Treasury estimates total tax receipts across all levels of government at",
      ) +
      " " +
      money(r.total, r.currency) +
      " " +
      tr("in") +
      " " +
      r.year +
      "."
    );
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
