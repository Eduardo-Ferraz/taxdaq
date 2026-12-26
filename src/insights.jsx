import React, { memo, useState } from "react";
import { useLocale } from "./locale.js";
import { historyFor, scenario, taxDays } from "./insights.js";
import { calculate } from "./model.js";
import { Switch } from "./common.jsx";

function Trend({ rows, precision = 2, label }) {
  const { num, pt } = useLocale();
  const [selected, S] = useState(null);
  if (!rows.length)
    return (
      <p>
        {pt ? "Sem observações comparáveis." : "No comparable observations."}
      </p>
    );
  const index = selected ?? rows.length - 1,
    active = rows[index],
    previous = rows[index - 1],
    diff = previous && active.value - previous.value;
  const low = Math.min(...rows.map((r) => r.value)),
    high = Math.max(...rows.map((r) => r.value));
  const min = Math.max(0, Math.floor(low) - 1),
    max =
      precision === 0
        ? Math.min(100, Math.ceil(high) + 1)
        : Math.ceil(high) + 1;
  const x = (r) =>
    49 +
    (363 * (r.year - rows[0].year)) / (rows.at(-1).year - rows[0].year || 1);
  const y = (r) => 76 - (68 * (r.value - min)) / (max - min);
  function point(e) {
    const box = e.currentTarget.getBoundingClientRect(),
      pos = (420 * (e.clientX - box.left)) / box.width;
    S(
      rows.reduce(
        (best, row, i) =>
          Math.abs(x(row) - pos) < Math.abs(x(rows[best]) - pos) ? i : best,
        0,
      ),
    );
  }
  return (
    <div className="trend">
      <div className="line">
        <strong>
          {num(active.value, precision)} <small>{active.year}</small>
        </strong>
        {previous && (
          <span>
            {diff > 0 ? "+" : ""}
            {num(diff, precision)} vs. {previous.year}
          </span>
        )}
      </div>
      {rows.length > 1 && (
        <>
          <svg
            viewBox="0 0 420 84"
            role="slider"
            tabIndex={0}
            aria-label={label}
            aria-valuemin={rows[0].year}
            aria-valuemax={rows.at(-1).year}
            aria-valuenow={active.year}
            aria-valuetext={active.year + " · " + num(active.value, precision)}
            onPointerMove={point}
            onPointerDown={point}
            onPointerLeave={(e) => {
              if (e.pointerType === "mouse") S(null);
            }}
            onBlur={() => S(null)}
            onKeyDown={(e) => {
              const next = {
                ArrowLeft: index - 1,
                ArrowRight: index + 1,
                ArrowDown: index - 1,
                ArrowUp: index + 1,
                Home: 0,
                End: rows.length - 1,
              }[e.key];
              if (next != null) {
                e.preventDefault();
                S(Math.max(0, Math.min(rows.length - 1, next)));
              }
            }}
          >
            <g fontSize="13" fill="var(--dim)" textAnchor="end">
              <text x="34" y="13">
                {num(max)}
              </text>
              <text x="34" y="80">
                {num(min)}
              </text>
            </g>
            <path d="M45 76H412M45 42H412M45 8H412" stroke="var(--rule)" />
            <path
              d={rows
                .map(
                  (r, i) =>
                    (i && r.year - rows[i - 1].year === 1 ? "L" : "M") +
                    x(r) +
                    " " +
                    y(r),
                )
                .join(" ")}
              stroke="var(--gold)"
              strokeWidth="2"
              fill="none"
            />
            {rows.map((r) => (
              <circle
                key={r.year}
                cx={x(r)}
                cy={y(r)}
                r={r === active ? 5 : 2.4}
                fill={r === active ? "white" : "var(--gold)"}
              />
            ))}
          </svg>
          <div className="line">
            <span>{rows[0].year}</span>
            <span>{rows.at(-1).year}</span>
          </div>
        </>
      )}
      {active.tax != null && precision === 2 && (
        <div className="formula">
          {num(active.tax, 2)}% {pt ? "do PIB ÷ IDH de" : "of GDP ÷ HDI of"}{" "}
          {num(active.hdi, 3)}
        </div>
      )}
    </div>
  );
}
function Days({ rate, label }) {
  const { num, tr, pt } = useLocale();
  const days = taxDays(rate);
  return (
    <div className="days-line">
      <div className="line">
        <span>{label}</span>
        <b>
          {num(rate, 2)}% · {num(days)} {tr("days")}
        </b>
      </div>
      <div className="day-track">
        <div style={{ width: Math.max(0, Math.min(rate, 100)) + "%" }} />
      </div>
      {rate < 0 && <small>{pt ? "Benefício líquido" : "Net benefit"}</small>}
    </div>
  );
}
const Analysis = memo(function Analysis({ code, profile }) {
  const { num, tr, pt, url, money } = useLocale(),
    t = (en, br) => (pt ? br : en);
  const [mode, setMode] = useState(
    code === "BR" ? "national" : "international",
  );
  const { tax, wage, ratios, scores, survey } = historyFor(
    code,
    mode === "national",
  );
  const source = {
    tesouro: tr("National Treasury"),
    oecd: tr("OECD"),
    grd: "UNU-WIDER",
    taxwb: tr("World Bank"),
  }[tax?.source];
  const p = profile?.personal;
  const sample = !wage && p && calculate(code, p, p.income, p.monthly, p.share);
  return (
    <>
      <section className="insights">
        <div className="line">
          <h2>
            {t(
              "Days of work to pay taxes",
              "Dias de trabalho para pagar tributos",
            )}
          </h2>
          {code === "BR" && (
            <Switch
              value={mode}
              set={setMode}
              label={tr("Source")}
              options={{
                national: tr("National Treasury"),
                international: tr("OECD"),
              }}
            />
          )}
        </div>
        <div className="insight-grid">
          <div>
            <p>
              {t(
                "Each bar represents 365 calendar days. The red portion is the equivalent number of days at the indicated tax rate.",
                "Cada faixa representa 365 dias corridos. O trecho vermelho equivale aos dias correspondentes à taxa indicada.",
              )}
            </p>
            {wage ? (
              <p>
                {t(
                  "OECD single worker at the average wage, no children. Income tax and employee contributions less cash benefits. Excludes employer and consumption taxes.",
                  "OCDE, pessoa solteira sem filhos com salário médio. Imposto de renda e contribuições do trabalhador, descontados os benefícios em dinheiro. Exclui tributos patronais e sobre o consumo.",
                )}
              </p>
            ) : (
              <p>
                {t(
                  "No comparable OECD worker rate.",
                  "Sem taxa comparável da OCDE para o trabalhador.",
                )}{" "}
                {sample && (
                  <>
                    {tr(p.label)} · {money(p.income, "BRL")}
                    {t(" gross per year, ", " brutos por ano, ")}
                    {money(p.monthly, "BRL")}
                    {t(
                      " spent monthly. Includes estimated consumption tax.",
                      " de gastos mensais. Inclui tributos estimados sobre o consumo.",
                    )}
                  </>
                )}
              </p>
            )}
            {tax && (
              <p>
                {t(
                  "The national measure includes business taxes and describes the economy as a whole.",
                  "A medida nacional inclui tributos de empresas e descreve a economia como um todo.",
                )}
              </p>
            )}
            {profile && (
              <a href={url("/my-taxes?country=" + code)}>
                {t("Calculate my own days →", "Calcular meus dias →")}
              </a>
            )}
          </div>
          <div>
            {wage && (
              <Days
                rate={wage.wage}
                label={
                  t("Average worker", "Trabalhador médio") + " · " + wage.year
                }
              />
            )}
            {sample && (
              <Days
                rate={sample.burden * 100}
                label={t("Example household", "Exemplo individual") + " · 2026"}
              />
            )}
            {tax ? (
              <Days
                rate={tax.tax}
                label={
                  t("GDP equivalent", "Equivalente em PIB") +
                  " · " +
                  source +
                  " " +
                  tax.year
                }
              />
            ) : (
              <p>
                {t("Tax share unavailable.", "Carga tributária indisponível.")}
              </p>
            )}
            <a
              href={url(
                "/countries?country=" +
                  code +
                  "&indicator=" +
                  (wage ? "workerDays" : "gdpDays") +
                  "&year=" +
                  (wage?.year || historyFor(code).tax?.year || 2023),
              )}
            >
              {t("Compare countries →", "Comparar países →")}
            </a>
          </div>
        </div>
      </section>
      <section className="insights insight-grid">
        <div>
          <h2>{t("Efficiency ratio", "Índice de eficiência")}</h2>
          <p>
            {t(
              "Tax revenue as a percentage of GDP divided by the Human Development Index for the same year. A lower ratio means fewer GDP percentage points of tax per HDI unit.",
              "Carga tributária em pontos percentuais do PIB dividida pelo Índice de Desenvolvimento Humano do mesmo ano. Um índice menor indica menos pontos do PIB em tributos por unidade de IDH.",
            )}
          </p>
          <p>
            {t(
              "Health, education and income reflect many influences. This ratio alone cannot establish how effectively taxes are spent.",
              "Saúde, educação e renda dependem de muitos fatores. O índice isolado não mede a eficácia do gasto público.",
            )}
          </p>
          <a href={url("/efficiency?country=" + code)}>
            {t(
              "Compare similar economies →",
              "Comparar economias semelhantes →",
            )}
          </a>
        </div>
        <div>
          <div className="data-source">
            {source && source + " × "}
            <a href="https://hdr.undp.org/data-center/human-development-index">
              {t("UNDP · HDI", "PNUD · IDH")} ↗
            </a>
          </div>
          <Trend
            key={mode}
            rows={ratios}
            label={t(
              "Tax to HDI ratio by year",
              "Carga tributária por IDH a cada ano",
            )}
          />
        </div>
      </section>
      <section className="insights insight-grid">
        <div>
          <h2>
            {t(
              "LEAK · Corruption indicators",
              "LEAK · Indicadores de corrupção",
            )}
          </h2>
          <p>
            {t(
              "Transparency International measures perceptions of public-sector corruption. Higher scores indicate a cleaner public sector, from 0 to 100.",
              "A Transparência Internacional mede a percepção da corrupção no setor público. Quanto maior a pontuação, de 0 a 100, menor a corrupção percebida.",
            )}
          </p>
          <p>
            {survey ? (
              <>
                <b>{num(survey[1], 1)}%</b>
                {t(
                  " of surveyed firms faced at least one request for a bribe",
                  " das empresas pesquisadas receberam ao menos um pedido de propina",
                )}{" "}
                ({survey[0]}).{" "}
              </>
            ) : (
              t(
                "No comparable survey of firms. ",
                "Sem pesquisa comparável de empresas. ",
              )
            )}
            <a href="https://data.worldbank.org/indicator/IC.FRM.BRIB.ZS">
              {tr("World Bank")} ↗
            </a>
          </p>
          <p>
            {t(
              "Neither indicator measures money lost. No verified live loss rate is available.",
              "Nenhum desses indicadores mede perdas em dinheiro. Não há uma taxa de perda verificada em tempo real.",
            )}{" "}
            <a href="https://blogs.worldbank.org/en/governance/what-are-costs-corruption">
              {t("Why?", "Por quê?")}
            </a>
          </p>
        </div>
        <div>
          <div className="data-source">
            <a href="https://www.transparency.org/en/cpi/2025">
              {tr("Corruption Perceptions Index")} ↗
            </a>{" "}
            · 0–100
          </div>
          <Trend
            rows={scores}
            label={tr("Corruption Perceptions Index")}
            precision={0}
          />
        </div>
      </section>
    </>
  );
});
export function Insights({ code, profile, amounts, cur }) {
  const { pt, money } = useLocale();
  const [draft, setDraft] = useState("");
  const rate = scenario(draft);
  return (
    <>
      <Analysis code={code} profile={profile} />
      {amounts && (
        <details className="scenario">
          <summary>
            {pt ? "Simular uma perda hipotética" : "Model a hypothetical loss"}
          </summary>
          <p>
            {pt
              ? "Escolha uma parcela da arrecadação estimada. O cenário usa apenas sua hipótese e não representa corrupção observada."
              : "Choose a share of estimated receipts. This scenario uses only your assumption and cannot measure actual corruption."}
          </p>
          <div className="line">
            <label>
              {pt ? "Perda hipotética (%)" : "Assumed loss (%)"}
              <input
                type="text"
                inputMode="decimal"
                maxLength={10}
                value={draft}
                placeholder="0–100"
                onChange={(e) => setDraft(e.target.value)}
              />
            </label>
            {rate != null ? (
              <output>
                {pt ? "Hipótese · Hoje" : "Scenario · Today"} ≈{" "}
                {money(amounts.today * rate, cur)}
                <br />
                {pt ? "No ano" : "Year to date"} ≈{" "}
                {money(amounts.year * rate, cur)}
              </output>
            ) : (
              draft && (
                <span>
                  {pt
                    ? "Digite um valor de 0 a 100."
                    : "Enter a percentage from 0 to 100."}
                </span>
              )
            )}
          </div>
        </details>
      )}
    </>
  );
}
