import React, { useState } from "react";
import { useLocale } from "./locale.js";
import { Switch, SourceList } from "./common.jsx";
import { slug } from "./model.js";
import { budgets, spendingToDate, spendingRows } from "./spending.js";
import {
  HeartPulse,
  GraduationCap,
  Shield,
  Scale,
  Leaf,
  House,
  Bus,
  HandCoins,
  Landmark,
  Banknote,
  Wallet,
  ReceiptText,
  HardHat,
  BriefcaseBusiness,
  ShoppingCart,
  Coins,
  Fuel,
  Theater,
  TrendingDown,
  TrendingUp,
  ArrowRightLeft,
  Layers,
  Building2,
  CircleEllipsis,
  PiggyBank,
  ChartColumn,
} from "lucide-react";

const symbols = [
  [/Healthcare/, HeartPulse],
  [/Education/, GraduationCap],
  [/Defense|National security/, Shield],
  [/safety|Justice/, Scale],
  [/environment/i, Leaf],
  [/Housing/, House],
  [/Transport/, Bus],
  [/Old[ -]age|Pensions|Retirement/, PiggyBank],
  [/social|support|benefits|subsidies/i, HandCoins],
  [/interest|debt/i, Coins],
  [/employee/i, BriefcaseBusiness],
  [/goods/, ShoppingCart],
  [/Fuel/, Fuel],
  [/Recreation/, Theater],
  [/economic/i, ChartColumn],
  [/Tax receipts/, ReceiptText],
  [/sharing|Grants/, ArrowRightLeft],
  [/public services|public administration/i, Landmark],
  [/Financing gap|Depreciation|fixed capital/, TrendingDown],
  [/Surplus/, TrendingUp],
  [/investment|capital spending/i, HardHat],
  [/revenue/i, Banknote],
  [/Others/, CircleEllipsis],
  [/Current spending|Prior bills|Other expenses/, Wallet],
  [/funds/, Building2],
];

// Keep source classifications intact for the annual reports and methodology.
const plainNames = {
  Healthcare: "Health",
  "Old-age benefits": "Pensions & senior benefits",
  "Old age": "Pensions & senior benefits",
  "Other social protection": "Other social programs",
  "Social protection": "Pensions & social benefits",
  "Public order and safety": "Public safety & justice",
  "Housing and community amenities": "Housing & community",
  "General public services": "General government services",
  "Economic affairs": "Economy & transport",
  "Other economic affairs": "Other economic programs",
  "Employee compensation": "Public employee pay & benefits",
  "Use of goods and services": "Goods & services",
  "Consumption of fixed capital": "Depreciation",
  "Interest payments": "Debt interest",
};

export function SpendingClock(props) {
  const { code, year, profile, record } = props;
  const { pt, tr, url, short, num, money, magnitude } = useLocale();
  const [mode, setMode] = useState(profile?.byFunction ? "services" : "items");

  const result = spendingToDate({ ...props, byService: mode === "services" });
  const { total, items = [], funding = [] } = result || {};
  const fund = (mode === "funding" && funding.length > 0) || !items.length;
  const rows = fund ? funding : spendingRows(items, total);
  const cur = record.currency;
  const detail = url("/sources?country=" + code + "#spending");
  const seconds = props.fraction * props.days * 86400;
  const label = pt ? "Estimativa no ano" : "YTD estimate";
  return (
    <section className="outlays" id="spending">
      <div className="line">
        <h2>{tr("Spending")}</h2>
        {items.length > 0 && (funding.length > 0 || profile?.byFunction) && (
          <Switch
            label={tr("Spending")}
            value={mode}
            set={setMode}
            options={{
              ...(profile?.byFunction && {
                services: pt ? "Por área" : "By purpose",
              }),
              items: profile?.byFunction
                ? pt
                  ? "Por tipo"
                  : "By type"
                : pt
                  ? "Por categoria"
                  : "By category",
              ...(funding.length > 0 && { funding: tr("Funding") }),
            }}
          />
        )}
      </div>
      {result ? (
        <>
          <div className="sub">
            {label} · {year}
            {code === "MX" &&
              (pt ? " · Setor público federal" : " · Federal public sector")}
            {code === "CA" && (pt ? " · Sem CPP/QPP" : " · Excl. CPP/QPP")}
          </div>
          {!items.length && (
            <p className="spend-missing">
              {pt
                ? "Sem detalhamento por categoria."
                : "Category breakdown unavailable."}
            </p>
          )}
          {rows.length > 0 && (
            <div className="spend-table">
              <div className="spend-row spend-head">
                <span>
                  {fund
                    ? tr("Funding")
                    : mode === "services"
                      ? pt
                        ? "Área"
                        : "Purpose"
                      : pt
                        ? "Categoria"
                        : "Category"}
                </span>
                <span>{pt ? "No ano" : "Year to date"}</span>
                <span>{tr("Per second")}</span>
                <span>{tr("Share")}</span>
              </div>
              {rows.map(([name, value, parts]) => {
                const pct = total > 0 ? (100 * value) / total : 0;
                const Icon =
                  symbols.find(([match]) => match.test(name))?.[1] ?? Layers;
                const readable = magnitude(value, cur);
                const pace = seconds > 0 ? value / seconds : null;
                const description = parts
                  ? parts
                      .map(
                        ([k, v]) =>
                          tr(plainNames[k] ?? k) + " · " + short(v, cur, 2),
                      )
                      .join("\n")
                  : plainNames[name]
                    ? tr(name)
                    : undefined;
                return (
                  <div key={name} className="spend-row">
                    <span title={description}>
                      <i aria-hidden="true">
                        <Icon size={17} />
                      </i>
                      {tr(plainNames[name] ?? name)}
                    </span>
                    <span className="spend-value" title={money(value, cur, 2)}>
                      <span>{money(value, cur)}</span>
                      {readable && <small>≈ {readable}</small>}
                      <span>{short(value, cur, 2)}</span>
                    </span>
                    <span title={money(pace, cur, 2)}>
                      {pace == null ? "—" : money(pace, cur, pace < 10 ? 2 : 0)}
                    </span>
                    <span>
                      <i aria-hidden="true">
                        <b style={{ width: Math.min(100, pct) + "%" }} />
                      </i>
                      {num(pct, 1)}%
                    </span>
                  </div>
                );
              })}
            </div>
          )}
          <div className="line spend-links">
            {profile && (
              <a href={url("/spending/" + slug(code))}>
                {pt ? "Relatório anual" : "Annual report"} →
              </a>
            )}
            <a href={detail}>{tr("Method & sources")} →</a>
          </div>
        </>
      ) : (
        <p className="spend-missing">
          {pt ? "Estimativa indisponível." : "Estimate unavailable."}{" "}
          <a href={detail}>{tr("Method & sources")} →</a>
        </p>
      )}
    </section>
  );
}

export function SpendingSources({ code, profile, clocks, gdp, spending }) {
  const { pt, tr, num, url } = useLocale();
  const record = clocks[code];
  if (!record) return null;
  const year = record.year;
  const s = spendingToDate({
    code,
    year,
    profile,
    gdp,
    record,
    feed: spending,
    fraction: 1,
  });
  const t = (en, br) => (pt ? br : en);
  return (
    <section id="spending">
      <h2>
        {tr("Spending")} · {year}
      </h2>
      {!s ? (
        <p>{t("Estimate unavailable.", "Estimativa indisponível.")}</p>
      ) : (
        <>
          <p>
            {t(
              "The clock spreads estimated annual spending evenly over the local calendar year. Actual payment dates vary. Spending can include non-tax revenue and borrowing. Neither loss scenario is deducted. The per-second amount is the year-to-date average. Two or more categories below 1% each appear under “Others”. Health, education and defense remain separate.",
              "O relógio distribui a despesa anual estimada ao longo do ano local. As datas de pagamento variam. Os gastos podem incluir receitas não tributárias e empréstimos. Não descontamos os cenários de perdas. O valor por segundo é a média do ano até agora. Duas ou mais categorias com menos de 1% cada aparecem em “Outros”. Saúde, educação e defesa ficam separadas.",
            )}
          </p>
          {s.basis === "national" ? (
            <>
              <p>
                {t(
                  "We scale 2025 spending and funding by the change in nominal GDP since 2025. The financing gap can be covered by borrowing or asset sales.",
                  "Projetamos as despesas e o financiamento de 2025 pela variação do PIB nominal desde 2025. O déficit pode ser financiado por empréstimos ou venda de ativos.",
                )}{" "}
                {code !== "BR" &&
                  t(
                    "The spending report uses a different tax definition from the clock.",
                    "A definição de tributos do relatório de gastos difere da usada no relógio.",
                  )}{" "}
                {tr(profile.spending.note)}{" "}
                {code === "BR" &&
                  t(
                    "Tax receipts use the clock estimate. The breakdown by purpose applies the 2024 spending shares to the same projected total.",
                    "A receita tributária usa a estimativa do relógio. A divisão por área aplica a distribuição de 2024 ao mesmo total projetado.",
                  )}
              </p>
              <a href={url("/spending/" + slug(code))}>
                {tr("Where does my money go?")} →
              </a>
            </>
          ) : s.basis === "budget" ? (
            <>
              <p>
                {code === "CU"
                  ? t(
                      "Cuba’s 2026 state budget, article 4. Current spending includes transfers.",
                      "Orçamento do Estado de Cuba de 2026, artigo 4º. Despesas correntes incluem transferências.",
                    )
                  : t(
                      "We prorate the July–June budgets on either side of July 1.",
                      "Rateamos os orçamentos de julho a junho, com a mudança em 1º de julho.",
                    )}{" "}
                {code === "CK" &&
                  t(
                    "Includes development assistance and the 2026/27 projection in the 2025/26 budget. Unallocated is the difference from the published total.",
                    "Inclui ajuda ao desenvolvimento e a projeção de 2026/27 no orçamento de 2025/26. A diferença para o total publicado aparece como não atribuída.",
                  )}{" "}
                {code === "NU" &&
                  t(
                    "The second half uses the 2026/27 first reading proposal.",
                    "O segundo semestre usa a proposta de primeira leitura de 2026/27.",
                  )}
              </p>
              <SourceList items={budgets[code].sources} />
            </>
          ) : (
            <>
              <p>
                IMF WEO · {s.sourceYear} ·{" "}
                {num(spending.years[s.sourceYear].pct, 2)}%{" "}
                {t("of GDP", "do PIB")}.{" "}
                {t(
                  "We apply this general government expenditure share to projected nominal GDP. Revenue equals spending plus the fiscal balance.",
                  "Aplicamos a parcela de gastos do governo geral ao PIB nominal projetado. A receita equivale à despesa mais o resultado fiscal.",
                )}{" "}
                {s.mixYear && spending.mix.type
                  ? t(
                      "Expense shares use the general government statement of operations. Unallocated includes investment and any missing categories.",
                      "As parcelas usam o demonstrativo de operações do governo geral. A parte não atribuída inclui investimentos e categorias ausentes.",
                    ) +
                    " (" +
                    s.mixYear +
                    ")."
                  : s.mixYear
                    ? t(
                        "Functional shares come from the latest complete general government breakdown",
                        "As parcelas por função vêm do detalhamento completo mais recente do governo geral",
                      ) +
                      " (" +
                      s.mixYear +
                      ")."
                    : t(
                        "No recent complete breakdown by function is available.",
                        "Não há detalhamento recente completo por função.",
                      )}
              </p>
              <SourceList
                items={[
                  [
                    "IMF · World Economic Outlook",
                    "https://data.imf.org/en/Datasets/WEO",
                  ],
                  [
                    spending.mix?.type
                      ? "IMF · GFS Statement of Operations"
                      : "IMF · GFS COFOG",
                    spending.mix?.type
                      ? "https://data.imf.org/en/Datasets/GFS_SOO"
                      : "https://data.imf.org/en/Datasets/GFS_COFOG",
                  ],
                ]}
              />
            </>
          )}
        </>
      )}
    </section>
  );
}
