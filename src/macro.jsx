import React from "react";
import { useLocale } from "./locale.js";
import { counterAt, gdpToDate } from "./current.js";
import { Info } from "lucide-react";

export function Macro({
  period,
  cur,
  code,
  gdp,
  impostometro,
  updated,
  now,
  info,
  toggle,
}) {
  const { pt, num, date, tr, magnitude, money } = useLocale();
  const { year, amounts } = period;
  const row = gdp?.[year];
  const economy = row?.currency === cur && gdpToDate(row, period);
  const comparator = code === "BR" ? counterAt(impostometro, now) : null;
  const fmt = (v) => magnitude(v, cur, 2) || money(v, cur);
  return (
    <>
      <button className="gdp" aria-expanded={info} onClick={toggle}>
        {economy?.total > 0 ? (
          <span>
            {row.proxy &&
              (pt ? "Aproximação indireta · " : "Indirect estimate · ")}
            {pt ? "PIB acumulado em" : "GDP to date in"} {year} ≈{" "}
            {fmt(economy.total)} · {pt ? "Tributos" : "Taxes"} ≈{" "}
            {num((amounts.year / economy.total) * 100, row.proxy ? 1 : 2)}%{" "}
            {pt ? "do PIB" : "of GDP"}
          </span>
        ) : (
          <span>
            {pt
              ? "Estimativa do PIB indisponível para"
              : "GDP estimate unavailable for"}{" "}
            {year}
          </span>
        )}
        <Info size={13} />
      </button>
      {code === "BR" && (
        <button className="counter" aria-expanded={info} onClick={toggle}>
          <span>
            Impostômetro · {pt ? "Estimativa no ano" : "YTD estimate"}
          </span>
          <b>
            {comparator != null
              ? "≈ " + money(comparator, cur)
              : pt
                ? "Aguardando atualização"
                : "Awaiting update"}
          </b>
        </button>
      )}
      {info && (economy || comparator != null) && (
        <div className="macro-info">
          {economy && (
            <>
              <p>
                {pt
                  ? "PIB nominal estimado no ano"
                  : "Estimated nominal GDP so far"}{" "}
                ·{" "}
                {row.proxy
                  ? magnitude(economy.total, cur, 1)
                  : money(economy.total, cur)}
                .{" "}
                {economy.count > 0 ? (
                  <>
                    {pt ? "Até o" : "Through"}{" "}
                    {pt ? economy.count + "º trimestre" : "Q" + economy.count} (
                    {economy.source}) · {fmt(economy.reported)}.{" "}
                    {pt ? "Desde então" : "Since then"} ≈{" "}
                    {fmt(economy.estimated)}.{" "}
                  </>
                ) : null}
                {row.method ? (
                  <>
                    <a href={row.url}>{tr(row.source)} ↗</a>{" "}
                    {row.method === "deficit" ? (
                      pt ? (
                        "Estimativa indireta e incerta. Dividimos o déficit projetado de 132,91 bilhões de CUP pela parcela aproximada de 11% do PIB no mesmo estudo. O teto fiscal posterior é diferente."
                      ) : (
                        "Rough proxy from the same study’s projected CUP 132.91 billion deficit divided by its approximate 11% GDP share. The later fiscal ceiling differs."
                      )
                    ) : row.method === "inflation" ? (
                      <>
                        <a href={row.baseUrl}>
                          {pt ? "Base de 2025" : "2025 base"} ↗
                        </a>{" "}
                        {pt
                          ? "Aplicamos crescimento real de 1% e inflação de 3,8% sobre NZD 54,24 milhões. Usamos a inflação ao consumidor como aproximação incerta do deflator do PIB."
                          : "We apply 1% real growth and 3.8% inflation to NZD 54.24 million. Consumer inflation is an uncertain proxy for the GDP deflator."}
                      </>
                    ) : row.method === "annual" ? (
                      pt ? (
                        "Distribuímos a projeção anual pelos dias do ano."
                      ) : (
                        "We distribute the annual projection evenly across the year."
                      )
                    ) : row.method === "pace" ? (
                      pt ? (
                        "Estimamos os dias restantes pela média diária do primeiro semestre."
                      ) : (
                        "We estimate the remaining days at the first half’s average daily rate."
                      )
                    ) : pt ? (
                      "Rateamos os valores dos exercícios de 2025 e 2026 a partir de 21 de março."
                    ) : (
                      "We prorate the 2025 and 2026 fiscal years at their March 21 boundary."
                    )}
                  </>
                ) : economy.reported >= economy.forecast ? (
                  pt ? (
                    "Mantemos a média diária observada."
                  ) : (
                    "We continue at the observed daily average."
                  )
                ) : pt ? (
                  "Distribuímos o saldo da projeção anual do FMI pelos dias sem dados publicados."
                ) : (
                  "We spread the remaining IMF annual forecast evenly across days without published GDP."
                )}{" "}
                {year} · {fmt(economy.forecast)}.{" "}
                {pt
                  ? "Dividimos os tributos estimados desde janeiro pelo PIB estimado no mesmo período."
                  : "We divide estimated taxes since January by GDP for the same period."}{" "}
                {!row.method && updated?.gdp && (
                  <>
                    {pt ? "Consulta" : "Checked"} ·{" "}
                    {date(updated.gdp.slice(0, 10))} UTC.
                  </>
                )}
              </p>
            </>
          )}
          {comparator != null && (
            <p>
              <a href="https://impostometro.com.br/">Impostômetro ↗</a> · ACSP ·{" "}
              {date(impostometro.date)} {impostometro.stamp.slice(11, 16)} São
              Paulo.{" "}
              {pt
                ? "A ACSP estima valores ainda não publicados e inclui multas, juros e correção monetária. Seu contador segue uma metodologia própria."
                : "ACSP estimates unpublished receipts and includes fines, interest and monetary adjustments. Its counter uses a separate methodology."}{" "}
              {pt
                ? "Estimativa do TAXDAQ no mesmo período"
                : "TAXDAQ estimate for the same period"}{" "}
              · {money(amounts.year, cur)}.
            </p>
          )}
        </div>
      )}
    </>
  );
}
