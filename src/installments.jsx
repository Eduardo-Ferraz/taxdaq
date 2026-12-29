import React, { useState } from "react";
import { useLocale, parseReal, parseEnglishAmount } from "./locale.js";
import { installmentDays, MINIMUM_NET } from "./installments.js";

// The calculation runs in the browser. Nothing typed here is sent or stored.
export function Installments() {
  const { pt, money, num } = useLocale();
  const t = (en, br) => (pt ? br : en);
  const [form, set] = useState({
    price: "2000",
    count: "30",
    installment: "155",
    salary: pt ? "1612,28" : "1612.28",
  });
  const parse = pt ? parseReal : parseEnglishAmount;
  const values = Object.fromEntries(
    Object.entries(form).map(([k, v]) => [k, Number(parse(v))]),
  );
  const result = installmentDays(values);
  const brl = (v) => money(v, "BRL", Number.isInteger(v) ? 0 : 2);
  const days = (n) =>
    num(n) + " " + (n === 1 ? t("day", "dia") : t("days", "dias"));
  const height = (n) => ({
    minHeight: Math.max(104, (n / result.totalDays) * 290),
  });
  const product = () => (
    <div className="days-seg" style={height(result.cashDays)}>
      <b>{days(result.cashDays)}</b>
      <em>
        {t(
          "working to pay for the product",
          "trabalhando para pagar o produto",
        )}
      </em>
    </div>
  );
  const field = (key, label) => (
    <label>
      <span>{label}</span>
      <input
        inputMode="decimal"
        value={form[key]}
        onChange={(e) => set({ ...form, [key]: e.target.value })}
      />
    </label>
  );
  return (
    <div className="installments">
      <h1>
        {t(
          "How many days do you work to pay for this phone?",
          "Quantos dias você trabalha para pagar esse celular?",
        )}
      </h1>
      <div className="installment-form">
        {field(
          "salary",
          t(
            "Your monthly take-home pay (R$)",
            "Seu salário líquido por mês (R$)",
          ),
        )}
        {field("price", t("Cash price (R$)", "Preço à vista (R$)"))}
        {field("count", t("Number of installments", "Número de parcelas"))}
        {field(
          "installment",
          t("Each installment (R$)", "Valor da parcela (R$)"),
        )}
      </div>
      <p className="hint">
        {t(
          "Pay starts at Brazil’s 2027 minimum wage after INSS (R$1,612.28). Type yours. The R$2,000 purchase is an illustration, not a store offer.",
          "O salário começa no mínimo de 2027 já sem o INSS (R$ 1.612,28). Coloque o seu. A compra de R$ 2.000 é um exemplo, não uma oferta de loja.",
        )}
      </p>
      {result ? (
        <div role="status">
          <div className="days-compare">
            <div>
              <div className="days-bar">{product()}</div>
              <span>{t("Paying cash", "À vista")}</span>
              <small>{brl(values.price)}</small>
            </div>
            <div>
              <b className="days-total">
                {days(result.totalDays)}
                <small>{t("working in total", "trabalhando no total")}</small>
              </b>
              <div className="days-bar">
                {result.extraDays > 0 && (
                  <div
                    className="days-seg interest"
                    style={height(result.extraDays)}
                  >
                    <b>+ {days(result.extraDays)}</b>
                    <em>
                      {t(
                        "working just to pay interest",
                        "trabalhando só para pagar juros",
                      )}
                    </em>
                  </div>
                )}
                {product()}
              </div>
              <span>
                {t(
                  "In " + num(values.count) + " installments",
                  "Em " + num(values.count) + " parcelas",
                )}
              </span>
              <small>{brl(result.total)}</small>
            </div>
          </div>
          <div className="days-verdict">
            <strong>+ {days(result.extraDays)}</strong>
            <span>
              {result.extraDays
                ? t(
                    "more work, only because of interest.",
                    "a mais de trabalho, só por causa dos juros.",
                  )
                : t("more work.", "a mais de trabalho.")}
            </span>
          </div>
        </div>
      ) : (
        <p role="status">
          {t(
            "Fill in all four fields with positive numbers.",
            "Preencha os quatro campos com números positivos.",
          )}
        </p>
      )}
      <p className="hint">
        {t(
          "Calendar days: twelve salaries spread over 365 days, without the 13th salary. “Interest” is everything paid above the cash price, fees included. Totals are nominal: no inflation or pay raises.",
          "Dias corridos: 12 salários divididos por 365 dias, sem o 13º. “Juros” é tudo o que se paga acima do preço à vista, incluindo tarifas. Valores nominais: sem inflação nem reajuste de salário.",
        )}
      </p>
    </div>
  );
}
