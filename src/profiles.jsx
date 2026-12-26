import { useLocale, parseReal } from "./locale.js";
import React, { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import US from "../data/US.json";
import CA from "../data/CA.json";
import MX from "../data/MX.json";
import BR from "../data/BR.json";
import { calculate } from "./model.js";
import {
  Picker,
  Flag,
  Switch,
  Select,
  More,
  Note,
  SourceList,
} from "./common.jsx";
import urls from "../data/sources.json";
export const profiles = { US, CA, MX, BR },
  supported = Object.keys(profiles),
  currencies = { US: "USD", BR: "BRL", MX: "MXN", CA: "CAD" };

function RealInput({ value, set }) {
  const [draft, edit] = useState(null);
  return (
    <input
      type="text"
      inputMode="decimal"
      value={draft ?? String(value).replace(".", ",")}
      onBlur={() => edit(null)}
      onChange={(e) => {
        const parsed = parseReal(e.target.value);
        if (parsed !== null) {
          edit(e.target.value);
          set(parsed);
        }
      }}
    />
  );
}
function NumericField({ label, value: v, set }) {
  const { pt } = useLocale();
  return (
    <label>
      {label}
      {pt ? (
        <RealInput value={v} set={set} />
      ) : (
        <input
          type="number"
          step="any"
          min="0"
          value={v}
          onChange={(e) =>
            set(e.target.value === "" ? "" : Math.max(0, +e.target.value))
          }
        />
      )}
    </label>
  );
}
export function Personal({ code, profile }) {
  const { tr, num, money, url } = useLocale();

  const p = profile.personal,
    [gross, G] = useState(p.income),
    [monthly, M] = useState(p.monthly),
    [share, S] = useState(p.share * 100);
  const { income, payroll, indirect, burden } = calculate(
    code,
    p,
    +gross,
    +monthly,
    share / 100,
  );
  const days = Math.round(365 * burden);
  return (
    <>
      <div className="line">
        <h1>{tr("Your life in taxes")}</h1>
        <a className="cta" href={url("/hidden-tax?country=" + code)}>
          {tr("Hidden tax calculator")} <ArrowUpRight size={17} />
        </a>
      </div>
      <p>
        {tr(p.label)} · {currencies[code]}{" "}
        {tr("· Illustrative estimate. Your entries stay on this device.")}
      </p>
      <div className="split">
        <div className="panel inputs">
          <NumericField
            label={tr("Annual gross income")}
            value={gross}
            set={G}
          />
          <NumericField
            label={tr("Monthly expenses including tax")}
            value={monthly}
            set={M}
          />
          <label>
            {tr("Taxable share of expenses ·")} {share}%
            <input
              type="range"
              value={share}
              onChange={(e) => S(+e.target.value)}
            />
          </label>
          {[
            [tr("Income tax"), income],
            [tr("Employee contributions"), payroll],
            [tr("Direct taxes & contributions"), income + payroll],
            [tr("Indirect taxes"), indirect],
          ].map(([l, v]) => (
            <div key={l} className="line cost">
              {l}
              <b>{money(v, currencies[code], 2)}</b>
            </div>
          ))}
        </div>
        <div className="panel">
          {gross > 0 ? (
            <>
              <div className="headline">
                {num(days)} {tr("days")}
              </div>
              <h3>
                {num(burden * 100, 1)}
                {tr("% of earnings ·")} {num(40 * burden, 1)}{" "}
                {tr("years over a 40-year career")}{" "}
              </h3>
              <div
                className="calendar"
                role="img"
                aria-label={days + " " + tr("of 365 days")}
              >
                {[31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31].map(
                  (n, i, a) => (
                    <div key={i}>
                      <small>
                        {
                          tr(
                            "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec",
                          ).split(" ")[i]
                        }
                      </small>
                      <div>
                        {Array.from({ length: n }, (_, j) => (
                          <i
                            key={j}
                            className={
                              a.slice(0, i).reduce((s, v) => s + v, 0) + j <
                              days
                                ? "paid"
                                : ""
                            }
                          />
                        ))}
                      </div>
                    </div>
                  ),
                )}
              </div>
              <p>
                {tr(
                  "Red days represent taxes over a 365-day year at a constant burden.",
                )}{" "}
                {days > 365 ? tr("The total exceeds one year.") : ""}
              </p>
              {monthly * 12 > gross - income - payroll && (
                <Note>
                  {tr(
                    "Expenses exceed estimated take-home pay. Check spending or account for savings and other income.",
                  )}
                </Note>
              )}
            </>
          ) : (
            <p>{tr("Enter a positive annual income to see the calendar.")}</p>
          )}
        </div>
      </div>
      <Note>
        {tr(p.note)} {tr("This estimate is for research only.")}
      </Note>
      <More code={code} profile={profile} />
    </>
  );
}
function Product({ code, item }) {
  const { tr, names, money, num } = useLocale();

  let [rate, fixed, price, unit, note] = profiles[code].products[item];
  let [val, V] = useState(price),
    tax = (val * rate) / (1 + rate) + fixed;
  return (
    <div className="panel">
      <h2>
        <Flag code={code} /> {names[code].name}
      </h2>
      <p>{tr(profiles[code].personal.label)}</p>
      <NumericField
        label={
          tr("Gross price per") + " " + tr(unit) + " · " + currencies[code]
        }
        value={val}
        set={V}
      />
      {val > 0 && val >= tax ? (
        <>
          <div className="headline">{num((tax / val) * 100, 1)}%</div>
          <div className="bar">
            <i style={{ width: (100 * tax) / val + "%" }} />
          </div>
          {[
            [tr("Estimated taxes"), tax],
            [tr("Fixed component"), fixed],
            [tr("Percentage component"), tax - fixed],
            [tr("Remaining price"), val - tax],
          ].map(([label, v]) => (
            <div className="line cost" key={label}>
              {label}
              <b>{money(v, currencies[code], 2)}</b>
            </div>
          ))}
        </>
      ) : (
        <p>{tr("Enter a price that covers the fixed tax.")}</p>
      )}
      <p>{tr(note)}</p>
      <More code={code} profile={profiles[code]} />
    </div>
  );
}
export function Hidden({ code }) {
  const { tr } = useLocale();

  const [item, I] = useState("Gasoline"),
    [b, B] = useState(code === "US" ? "CA" : "US");
  return (
    <>
      <h1>{tr("Hidden tax calculator")}</h1>
      <p>
        {tr(
          "Compare the tax included in local prices. Prices are illustrative. Tax coverage varies by location and product.",
        )}
      </p>
      <div className="line">
        <Select
          label={tr("Product")}
          value={item}
          set={I}
          options={Object.fromEntries(
            Object.keys(profiles[code].products).map((k) => [k, k]),
          )}
        />
        <Picker
          code={b}
          list={supported.filter((k) => k !== code)}
          onChange={B}
        />
      </div>
      <div className="split even">
        {[code, b].map((k) => (
          <Product key={k + item} code={k} item={item} />
        ))}
      </div>
    </>
  );
}
export function Spending({ profile, code }) {
  const { tr, names, money, short } = useLocale();

  const s = profile.spending,
    [mode, M] = useState("tax"),
    amount = (v) =>
      mode === "tax"
        ? money((100 * v) / s.tax, currencies[code], 2)
        : short(v, currencies[code]);
  const gap = s.total - s.tax - s.other;
  return (
    <>
      <h1>{tr("Where does my money go?")}</h1>
      <p>
        {names[code].name} · {tr(s.period)} · {currencies[code]}
      </p>
      <Switch
        options={{ tax: tr("Per 100 in taxes"), annual: tr("Annual totals") }}
        value={mode}
        set={M}
      />
      <div className="split">
        <div>
          <div className="panel">
            <h2>{tr("Funding")}</h2>
            {[
              [tr("Tax receipts"), s.tax],
              [tr("Other revenue"), s.other],
              [gap >= 0 ? tr("Financing gap") : tr("Surplus"), Math.abs(gap)],
              [tr("Total spending"), s.total],
            ].map(([k, v]) => (
              <div className="cost line" key={k}>
                {k}
                <b>{amount(v)}</b>
              </div>
            ))}
            <p>
              {tr(
                "Borrowing or drawing down assets can cover a shortfall. Spending includes funds beyond tax receipts.",
              )}
            </p>
          </div>
          <Note>{tr(s.note)}</Note>
        </div>
        <div className="panel">
          {s.items.map(([label, value]) => (
            <div className="distribution" key={label}>
              <div className="line">
                {tr(label)}
                <b>{amount(value)}</b>
              </div>
              <div className="bar">
                <i
                  style={{
                    width:
                      (100 * value) / Math.max(...s.items.map((x) => x[1])) +
                      "%",
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
      <More profile={profile} code={code} />
    </>
  );
}
export function History({ profile, code, temporary }) {
  const { tr, names } = useLocale();

  const [tab, T] = useState(temporary ? "temporary" : "all");
  let list =
    tab === "all"
      ? profile.history.map((h) => ({ ...h, code }))
      : supported.flatMap((c) =>
          profiles[c].history
            .filter((h) => h.temporary)
            .map((h) => ({ ...h, code: c })),
        );
  return (
    <>
      <h1>
        {tab === "temporary"
          ? tr("Temporary Taxes That Became Permanent")
          : tr("History of taxation")}
      </h1>
      <Switch
        value={tab}
        set={T}
        options={{
          all: names[code].name,
          temporary:
            tab === "temporary"
              ? tr("Cross-country timeline")
              : tr("Temporary Taxes That Became Permanent"),
        }}
      />
      {tab === "temporary" && (
        <p>
          {tr(
            "Some laws had explicit expiry dates. Others were wartime measures whose future was left open. The distinction matters.",
          )}
        </p>
      )}
      {list.map((h) => (
        <section className="story" key={h.name + h.code}>
          <h2>
            <Flag code={h.code} /> {tr(h.name)}
          </h2>
          {h.events.map(([year, text], i) => (
            <div key={i}>
              <strong>{year}</strong>
              <span>{tr(text)}</span>
            </div>
          ))}
          <More code={h.code} profile={profiles[h.code]} />
        </section>
      ))}
    </>
  );
}
const globalSources = [
  [
    "IMF · World Economic Outlook",
    "https://data.imf.org/en/datasets/IMF.RES:WEO",
  ],
  [
    "IMF · Quarterly National Economic Accounts",
    "https://data.imf.org/en/datasets/IMF.STA:QNEA",
  ],
  ["IBGE · PIB trimestral", "https://sidra.ibge.gov.br/tabela/1846"],
  ["Impostômetro · ACSP", "https://impostometro.com.br/"],
  [
    "Impostômetro · Metodologia",
    "https://www.impostometro.com.br/home/metodologiaimpostometro",
  ],
  [
    "OECD · Global Revenue Statistics",
    "https://www.oecd.org/en/data/datasets/global-revenue-statistics-database.html",
  ],
  [
    "US Treasury · Daily Treasury Statement, Table II",
    "https://fiscaldata.treasury.gov/datasets/daily-treasury-statement/",
  ],
  [
    "UNU-WIDER via Our World in Data · Tax revenue including contributions",
    urls.grd,
  ],
  [
    "World Bank · Tax revenue (% GDP)",
    "https://data.worldbank.org/indicator/GC.TAX.TOTL.GD.ZS",
  ],
  ["OECD · Taxing Wages, net average personal rate", urls.tw],
  ["UNDP · Human Development Index", urls.hdi],
  [
    "Transparency International · Corruption Perceptions Index 2025",
    urls.cpi2025,
  ],
  [
    "World Bank · Bribery incidence",
    "https://data.worldbank.org/indicator/IC.FRM.BRIB.ZS",
  ],
  ["OECD · Government at a Glance, administrative satisfaction", urls.sat],
  ...Object.values(urls)
    .filter((v) => v.includes("worldbank.org"))
    .map((url) => [
      "World Bank · " + url.split("indicator/")[1].split("?")[0],
      url,
    ]),
];
export function Sources({ code }) {
  const { tr, names } = useLocale();

  return (
    <>
      <h1>{tr("Sources & methodology")}</h1>
      <p>
        {tr(
          "TAXDAQ is an independent Tokens4Humanity project researching how governments collect taxes, how they spend them, and what citizens receive in return.",
        )}
      </p>
      <h2>{tr("Clock estimates")}</h2>
      <p>
        {tr(
          "We give each day of the current year an equal share of annual revenue. The clock uses the elapsed fraction of the day in the displayed time zone, including on daylight-saving transitions. National payment schedules are uneven. The ticker shows estimated collections since midnight and the annual percentage change in nominal receipts, without adjusting for inflation or currency movements.",
        )}
      </p>
      <p>
        {tr(
          "Brazil’s clock uses the National Treasury’s 2025 estimate. Cross-country comparisons use the OECD series where available. The OECD series covers general government and compulsory social contributions. Where unavailable, we estimate a USD total using the tax share from UNU-WIDER or the World Bank and nominal GDP for the same year. The World Bank series often covers central government and excludes most contributions. Scope varies, including across country research profiles. Clocks require a base from 2015 or later.",
        )}
      </p>
      <p>
        {tr(
          "Current-year nominal GDP uses completed quarters at current prices from IBGE for Brazil or IMF quarterly accounts when available in matching units. We spread the balance of the IMF annual forecast over the remaining days. Without quarters, we use the forecast alone. When the reported sum exceeds the forecast, we continue at the observed daily average. The running share compares estimated taxes and GDP since January 1. Historical ratios use their own reference year.",
        )}
      </p>
      <p>
        {tr(
          "Cloudflare checks GDP daily and the São Paulo Commercial Association’s Impostômetro hourly. Its separate estimate uses the balance at midnight plus the published increment for each second in São Paulo. An expired reading disappears at midnight. Fines, interest, adjustments and estimates for pending releases can cause differences from the Treasury clock.",
        )}
      </p>
      <p>
        {tr(
          "Outside IMF coverage in 2026, we use World Bank estimates for Lebanon and Afghanistan. For Senegal, Palestine and the Cook Islands we extend the first half’s average daily GDP. Cuba and Niue use uncertain indirect estimates from fiscal projections and inflation assumptions respectively. Open GDP on each clock for inputs and source links.",
        )}
      </p>
      <h2>{tr("What updates automatically?")}</h2>
      <p>
        {tr(
          "Cloudflare checks US federal deposits hourly and OECD annual clock data weekly. The latest validated release remains visible between reports. US comparisons use the last published business day or 30 or 49 calendar days through that date, versus the previous equal window. A zero prior amount has no percentage change. Department groups sum the agency’s named lines in Table II and include non-tax receipts. Treasury operations exclude separate IRS lines. Refunds and other withdrawals are outside these deposit lines.",
        )}
      </p>
      <h2>{tr("Comparisons and scenarios")}</h2>
      <p>
        {tr(
          "Rankings use the same year for every country. Tax categories express revenue as a share of GDP. The personal rate covers a single worker without children earning the average wage, net of cash benefits. Per-person receipts use current USD. Survey coverage varies. Gaps remain missing. The research series cover 1990–2025 where available, reviewed December 2026.",
        )}
      </p>
      <p>
        {tr(
          "Household calculations apply marginal rates to annual taxable income, add employee contributions, then extract consumption tax from the taxable share of expenses. Prices include tax. For products the percentage component equals price × rate ÷ (1 + rate), with any fixed levy added separately. Estimates exclude unmodeled taxes and behavioral changes.",
        )}
      </p>
      <SourceList
        items={globalSources.map(([t, h]) => [
          t.replace("World Bank · ", tr("World Bank ·") + " "),
          h,
        ])}
      />
      <h2>{tr("Country research")}</h2>
      {[...supported]
        .sort((a, b) => Number(b === code) - Number(a === code))
        .map((k) => (
          <details open={code === k} key={k}>
            <summary>
              <Flag code={k} /> {names[k].name}
            </summary>
            <p>{tr(profiles[k].taxNote)}</p>
            <SourceList items={profiles[k].sources} />
          </details>
        ))}
      <p>
        {tr("Adapted from")}{" "}
        <a href="https://github.com/Tokens4Humanity/babel">Babel</a>
        {tr(
          ". Data from OECD, UNDP, World Bank, UNU-WIDER and national agencies. Map geometry by Natural Earth via world-atlas. Flags by flag-icons.",
        )}{" "}
        <a href="https://github.com/Tokens4Humanity/taxdaq">
          {tr("Code and research notes")}
        </a>
      </p>
    </>
  );
}
