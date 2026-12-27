import React, { useState } from "react";
import { useLocale } from "./locale.js";
import { Switch, SourceList } from "./common.jsx";
import { slug } from "./model.js";
import { budgets, spendingToDate } from "./spending.js";

export function SpendingClock(props) {
  const { code, year, profile, record } = props;
  const { pt, tr, url, short, num, money } = useLocale();
  const [mode, setMode] = useState("items");
  const [all, setAll] = useState(false);
  const result = spendingToDate({ ...props, byService: mode === "services" });
  const { total, items = [], funding = [] } = result || {};
  const fund = (mode === "funding" && funding.length > 0) || !items.length;
  const rows = fund ? funding : [...items].sort((a, b) => b[1] - a[1]);
  const cur = record.currency;
  const detail = url("/sources?country=" + code + "#spending");
  const liveTotal = money(total, cur);
  const label = pt ? "Estimativa no ano" : "YTD estimate";
  return (
    <section className="outlays" id="spending">
      <div className="line">
        <h2>{tr("Spending")}</h2>
        {items.length > 0 && (funding.length > 0 || profile?.byFunction) && (
          <Switch
            label={tr("Spending")}
            value={mode}
            set={(v) => {
              setMode(v);
              setAll(false);
            }}
            options={{
              items: profile?.byFunction
                ? pt
                  ? "Por tipo"
                  : "By type"
                : pt
                  ? "Por categoria"
                  : "By category",
              ...(profile?.byFunction && {
                services: pt ? "Por função" : "By function",
              }),
              ...(funding.length > 0 && { funding: tr("Funding") }),
            }}
          />
        )}
      </div>
      {result ? (
        <>
          <div className="spend-total">
            <strong
              style={{ "--fit": 154 / liveTotal.length + "cqi" }}
              title={short(total, cur, 2)}
            >
              {liveTotal}
            </strong>
            <span>
              {label} · {year}
              {code === "MX" &&
                (pt ? " · Setor público federal" : " · Federal public sector")}
              {code === "CA" && (pt ? " · Sem CPP/QPP" : " · Excl. CPP/QPP")}
            </span>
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
                        ? "Função"
                        : "Function"
                      : pt
                        ? "Categoria"
                        : "Category"}
                </span>
                <span>{tr("Share")}</span>
                <span>{pt ? "No ano" : "Year to date"}</span>
              </div>
              {rows.slice(0, all ? rows.length : 5).map(([name, value]) => {
                const pct = total > 0 ? (100 * value) / total : 0;
                return (
                  <div key={name} className="spend-row">
                    <span>{tr(name)}</span>
                    <span>
                      <i aria-hidden="true">
                        <b style={{ width: Math.min(100, pct) + "%" }} />
                      </i>
                      {num(pct, 1)}%
                    </span>
                    <span title={money(value, cur, 2)}>
                      {short(value, cur, 2)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
          <div className="line spend-links">
            {rows.length > 5 && (
              <button aria-expanded={all} onClick={() => setAll(!all)}>
                {all
                  ? pt
                    ? "Ver menos ↑"
                    : "Show less ↑"
                  : (pt ? "Ver todas as categorias" : "All categories") +
                    " (" +
                    rows.length +
                    ") ↓"}
              </button>
            )}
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
              "The clock spreads estimated annual spending evenly over the local calendar year. Actual payment dates vary. Spending can include non-tax revenue and borrowing. Neither loss scenario is deducted.",
              "O relógio distribui a despesa anual estimada ao longo do ano local. As datas de pagamento variam. Os gastos podem incluir receitas não tributárias e empréstimos. Não descontamos os cenários de perdas.",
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
                    "Tax receipts use the clock estimate. The functional view applies the 2024 service mix to the same projected total.",
                    "A receita tributária usa a estimativa do relógio. A visão por função aplica a distribuição de 2024 ao mesmo total projetado.",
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
