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
import { revenueGap } from "./gap.js";
import { scenario } from "./insights.js";
import { gdpToDate } from "./current.js";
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
          <a
            className="board-method"
            href={url("/sources?country=" + code + "#annual")}
          >
            {tr("Method & sources")} →
          </a>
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
export function Clock({ code, clocks, daily, now, opened, gdp: forecasts }) {
  const { tr, pt, num, money, sign, magnitude, names, url } = useLocale();

  const [period, P] = useState("today"),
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
  const periodData = clockAmounts(r, now, opened, code);
  const { year, days, seconds, stamp, rate, amounts } = periodData;
  const cur = r.currency;
  const value = amounts[period];
  const readable = magnitude(value, cur);
  const row = forecasts?.[year];
  const economy = row?.currency === cur && gdpToDate(row, periodData);
  const sources = url("/sources?country=" + code + "#clock");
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
    capita: tr("Taxes per resident year-to-date"),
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
            <a className="live" href={sources} title={tr("Method & sources")}>
              <i />
              {tr("Live estimate")} · {year}
            </a>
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
          {economy?.total > 0 && (
            <a href={sources} className="gdp" title={tr("Method & sources")}>
              {pt ? "Tributos no ano" : "Taxes YTD"} ≈{" "}
              {num((amounts.year / economy.total) * 100, row.proxy ? 1 : 2)}%{" "}
              {pt ? "do PIB" : "of GDP"}
              {row.proxy && (pt ? " · indireto" : " · indirect")}
              <Info size={13} />
            </a>
          )}
          <Switch
            label={tr("Clock period")}
            value={period}
            set={P}
            options={{
              today: tr("Today"),
              year: tr("This year"),
              open: tr("Since opening"),
              ...(amounts.capita !== null && { capita: tr("Per capita") }),
            }}
          />
        </div>
      </div>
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
      <Leak
        forecast={economy?.forecast}
        total={r.total}
        key={code}
        code={code}
        amounts={amounts}
        cur={cur}
        rate={rate}
      />
    </>
  );
}

function Leak({ code, amounts, cur, rate, forecast, total }) {
  const { tr, pt, num, money, url } = useLocale();
  const t = (en, br) => (pt ? br : en);
  const [draft, setDraft] = useState("");
  const [expanded, setExpanded] = useState(false);
  const model = revenueGap(code);
  const custom = draft !== "";
  const share = custom
    ? scenario(draft)
    : model && forecast > 0
      ? (model.fraction * forecast) / total
      : null;
  const invalid = custom && share === null;
  const trend = !custom && share != null ? model.trend : [];
  const previous = trend.at(-2);
  const annualChange =
    previous > 0 ? (trend.at(-1) / previous - 1) * 100 : null;
  const period = model && model.year + " vs. " + (model.year - 1);
  const status = custom
    ? t("Your scenario", "Sua simulação")
    : share == null
      ? t("Insufficient data", "Dados insuficientes")
      : share === 0
        ? t("At or above benchmark", "Na referência ou acima")
        : t("Revenue gap scenario", "Receita perdida · cenário");
  return (
    <section className="leak">
      <div className="line">
        <h2>
          leak <span>· {t("Loss to corruption", "Perda por corrupção")}</span>
        </h2>
        <a
          className="leak-source"
          href={url("/sources?country=" + code + "#leak")}
        >
          {t("Model & sources", "Modelo e fontes")} <Info size={14} />
        </a>
      </div>
      <div className="quotes">
        <div className="quote labels">
          <span>
            {t("Model", "Modelo")}
            {model && !custom ? " · " + model.year : ""}
          </span>
          <span>
            {tr("Today")} {tr("· Est.")}
          </span>
          <span>{tr("Per second")}</span>
          <span>{t("% of taxes", "% dos tributos")}</span>
          <span>{t("Gap / GDP", "Lacuna / PIB")}</span>
          <span>{tr("YoY change")}</span>
        </div>
        <button
          className="quote"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          <span>
            <i>
              <picture>
                <source
                  media="(prefers-reduced-motion: reduce)"
                  srcSet="/bucket.png"
                />
                <img src="/bucket.gif" width="25" height="28" alt="" />
              </picture>
            </i>
            {status}
          </span>
          <span>
            <Amount
              v={share == null ? null : amounts.today * share}
              cur={cur}
            />
          </span>
          <span>
            <Amount v={share == null ? null : rate * share} cur={cur} />
          </span>
          <span>{share == null ? "—" : num(share * 100, 1) + "%"}</span>
          <span
            title={
              trend.length
                ? t(
                    "Revenue gap as a share of GDP",
                    "Lacuna de receita em relação ao PIB",
                  ) +
                  " · " +
                  (model.year - trend.length + 1) +
                  "–" +
                  model.year
                : undefined
            }
          >
            <Spark series={trend} up={trend.at(-1) >= previous} />
          </span>
          <span
            title={
              annualChange == null
                ? undefined
                : period +
                  " · " +
                  t(
                    "change in modeled gap / GDP",
                    "variação da lacuna estimada / PIB",
                  )
            }
            className={annualChange ? (annualChange > 0 ? "up" : "down") : ""}
          >
            {annualChange == null
              ? "—"
              : (annualChange > 0 ? "▲ " : annualChange < 0 ? "▼ " : "") +
                num(Math.abs(annualChange), 2) +
                "%"}
          </span>
        </button>
      </div>
      {expanded && (
        <div className="loss-details">
          <div className="line">
            <span>
              {t(
                "Estimated uncollected revenue. Actual theft is unknown.",
                "Estimativa de receita não arrecadada. O desvio real é desconhecido.",
              )}
            </span>
            <label>
              {t("Simulate % of taxes", "Simular % dos tributos")}
              <span>
                <input
                  aria-invalid={invalid}
                  type="text"
                  inputMode="decimal"
                  maxLength={7}
                  placeholder="—"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                />
                %
              </span>
            </label>
            {custom && (
              <button className="cta" onClick={() => setDraft("")}>
                {t("Reset", "Restaurar")}
              </button>
            )}
          </div>
          {invalid && (
            <p role="alert">
              {t(
                "Enter a percentage from 0 to 100.",
                "Digite um valor de 0 a 100.",
              )}
            </p>
          )}
          {share != null && (
            <div className="line loss-values">
              <span>
                {t("Share of taxes", "Parcela da arrecadação")}{" "}
                <b>{num(share * 100, 2)}%</b>
              </span>
              {[
                [tr("Per second"), rate],
                [tr("This year"), amounts.year],
                [tr("Since opening"), amounts.open],
              ].map(([label, v]) => (
                <span key={label}>
                  {label} <b>{money(v * share, cur, 2)}</b>
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
