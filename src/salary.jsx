import { X, RotateCcw } from "lucide-react";
import React, { useState } from "react";
import { Flag } from "./common.jsx";
import { useLocale, parseEnglishAmount, parseReal } from "./locale.js";
import { basket, categories, examples, simulate } from "./salary.js";

const codes = ["BR", "US"];
const currency = { BR: "BRL", US: "USD" };
const sources = {
  "IR · 13º":
    "https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15270.htm",
  "INSS · 13º":
    "https://normas.receita.fazenda.gov.br/sijut2consulta/link.action?idAto=126687",
  "Férias · PGFN":
    "https://www.gov.br/pgfn/pt-br/cidadania-tributaria/por-assunto/tributacao-sobre-a-folhas-de-salarios-e-outras/contribuicoes-devidas-a-terceiros",

  "IBGE · POF":
    "https://agenciadenoticias.ibge.gov.br/agencia-sala-de-imprensa/2013-agencia-de-noticias/releases/25598-pof-2017-2018-familias-com-ate-r-1-9-mil-destinam-61-2-de-seus-gastos-a-alimentacao-e-habitacao",
  "IBGE · Renda":
    "https://agenciadenoticias.ibge.gov.br/agencia-noticias/2012-agencia-de-noticias/noticias/29491-30-da-populacao-com-menores-rendimentos-vivem-com-menos-que-o-necessario",
  DIEESE:
    "https://www.dieese.org.br/analisecestabasica/2026/202610cestabasica/31.html",
  "Ônibus · SP":
    "https://prefeitura.sp.gov.br/w/tarifa-de-%C3%B4nibus-ser%C3%A1-atualizada-a-partir-de-6-de-janeiro-1",
  "Abramge · 2018":
    "https://abramge.com.br/wp-content/uploads/2023/10/visao-saude-v16.pdf#page=15",
  "MIT · Dallas": "https://livingwage.mit.edu/counties/48113",
  "Federal Reserve · Table 18":
    "https://www.federalreserve.gov/publications/2026-economic-well-being-of-us-households-in-2025-income-and-expenses.htm",
  KFF: "https://www.kff.org/health-costs/health-policy-101-employer-sponsored-health-insurance/",
  DART: "https://dartdaily.dart.org/home/ask-dart--what-s-changing-with-fares-starting-march-1-2025",
  "Texas · Hotel": "https://comptroller.texas.gov/taxes/hotel/",
  "Texas · Phone":
    "https://comptroller.texas.gov/taxes/publications/94-132.php",
  "Texas · Services":
    "https://comptroller.texas.gov/taxes/publications/96-259.php",

  IRPF: "https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/2026",
  INSS: "https://www.gov.br/inss/pt-br/direitos-e-deveres/inscricao-e-contribuicao/tabela-de-contribuicao-mensal",
  "FPAS 515":
    "https://normasinternet2.receita.fazenda.gov.br/api/consulta-externa/ato/126687/anexo/84090",
  RAT: "https://www.gov.br/receitafederal/pt-br/assuntos/orientacao-tributaria/tributos/contribuicoes-previdenciarias-pj",
  FGTS: "https://www.fgts.gov.br/Paginas/subpaginas/recolhimento-empregado.aspx",
  "FGTS · Saque": "https://www.fgts.gov.br/Paginas/sobre-o-fgts/regras.aspx",
  RGPS: "https://www.gov.br/investidor/pt-br/educacional/programa-bem-estar-financeiro/programa-bem-estar-financeiro-arquivos/apostila-07.pdf#page=6",
  "SSA · Benefits": "https://www.ssa.gov/pubs/EN-05-10006.pdf#page=4",
  Impostômetro: "https://www.impostometro.com.br/home/relacaoprodutos",
  IBPT: "https://deolhonoimposto.ibpt.org.br/Site/Faq",
  "IRS · Payroll": "https://www.irs.gov/publications/p15",
  "Texas UI": "https://efte.twc.texas.gov/how_ui_claims_affect_employers.html",
  "Texas · Restaurants":
    "https://comptroller.texas.gov/taxes/publications/94-117.php",
  "Texas · Health":
    "https://comptroller.texas.gov/taxes/publications/94-155.php",
  IRS: "https://www.irs.gov/newsroom/working-families-tax-cuts-individuals-and-workers",
  SSA: "https://www.ssa.gov/cola/factsheets/2026.html",
  Texas: "https://comptroller.texas.gov/taxes/sales/",
  "Texas · Food": "https://comptroller.texas.gov/taxes/publications/96-280.php",
};
function Field({ label, value, set, positive = false }) {
  const { pt, num } = useLocale();
  const [draft, edit] = useState(null);
  return (
    <input
      aria-label={label}
      inputMode="decimal"
      onFocus={(e) => e.target.select()}
      aria-invalid={value === null}
      value={draft ?? (value === null ? "" : num(value, 2))}
      onBlur={() => {
        edit(null);
      }}
      onChange={(e) => {
        const raw = e.target.value;
        edit(raw);
        const x = (pt ? parseReal : parseEnglishAmount)(raw);
        set(
          raw === "" && !positive
            ? 0
            : x === null ||
                x === "" ||
                x > 1e9 ||
                (positive && Math.round(x * 100) === 0)
              ? null
              : Math.round(x * 100) / 100,
        );
      }}
    />
  );
}
function Expenses({ code, expenses, change, result, restore }) {
  const { pt, num } = useLocale();
  const t = (br, en) => (pt ? br : en);
  const name = (id) => categories[id][pt ? "pt" : "en"];
  const keys = Object.keys(expenses);
  const unused = Object.keys(categories).filter(
    (id) => !Object.hasOwn(expenses, id),
  );
  const [previous, save] = useState(null);
  function replace(next) {
    save(expenses);
    change(next);
  }
  return (
    <div className="expense-editor">
      <div className="expense-head">
        <h3>{t("Seus gastos no mês", "Your monthly spending")}</h3>
        {previous && (
          <button
            onClick={() => {
              change(previous);
              save(null);
            }}
          >
            {t("Desfazer", "Undo")}
          </button>
        )}
        <button
          onClick={() => replace(Object.fromEntries(keys.map((k) => [k, 0])))}
        >
          {t("Zerar gastos", "Clear amounts")}
        </button>
      </div>
      <div className="expense-line expense-label">
        <span>{t("Categoria", "Category")}</span>
        <span>
          {t("Gasto", "Spent")} · {currency[code]}
        </span>
        <span>{t("Tributos", "Taxes")}</span>
      </div>
      {keys.map((id) => {
        const rate = categories[id][code];
        return (
          <div className="expense-line" key={id}>
            <span>{name(id)}</span>
            <Field
              label={name(id) + " " + currency[code]}
              value={expenses[id]}
              set={(v) => {
                save(null);
                change({ ...expenses, [id]: v });
              }}
            />
            <span
              className="expense-tax"
              title={
                rate == null
                  ? t("Sem estimativa", "Not estimated")
                  : num(rate, 2) + "%"
              }
            >
              {num(result?.taxes[id], 2)}
            </span>
            <button
              aria-label={
                t("Remover ", "Remove ") + name(id) + " " + currency[code]
              }
              onClick={() => {
                const copy = { ...expenses };
                delete copy[id];
                replace(copy);
              }}
            >
              <X size={16} />
            </button>
          </div>
        );
      })}
      <div className="expense-actions">
        {unused.length > 0 && (
          <select
            aria-label={
              t("Adicionar categoria ", "Add category ") + currency[code]
            }
            value=""
            onChange={(e) => replace({ ...expenses, [e.target.value]: 0 })}
          >
            <option disabled value="">
              {t("+ Adicionar categoria", "+ Add category")}
            </option>
            {unused.map((id) => (
              <option value={id} key={id}>
                {name(id)}
              </option>
            ))}
          </select>
        )}
        <button
          onClick={() => {
            save(null);
            restore();
          }}
        >
          <RotateCcw size={14} /> {t("Restaurar exemplo", "Reset example")}
        </button>
      </div>
    </div>
  );
}
function PurchasingPowerComparison({ results }) {
  const { pt, num } = useLocale();
  const t = (br, en) => (pt ? br : en);
  const values = results.map((x) => x?.purchasingPowerRate);
  if (values.some((v) => v == null)) return null;
  const [br, us] = values;
  const difference = Math.abs(br - us) * 100;
  const pct = (rate) => num(rate * 100, 2) + "%";
  return (
    <div className="net-chart panel">
      <div className="net-heading">
        <h3>
          {t(
            "Quanto do custo da empresa fica no seu bolso?",
            "How much of the employer’s cost becomes your purchasing power?",
          )}
        </h3>
        {difference >= 0.005 && (
          <span className="net-ratio" aria-live="polite">
            {br > us ? t("Brasil", "Brazil") : t("EUA", "US")}{" "}
            <strong>
              +{num(difference, 2)} {t("p.p.", "pp")}
            </strong>
          </span>
        )}
      </div>
      {codes.map((code, i) => {
        const value = values[i];
        const country = i ? t("EUA", "US") : t("Brasil", "Brazil");
        const title =
          t("Ver cálculo", "View calculation") +
          " · " +
          country +
          " · " +
          pct(value);
        const href = "#pay-" + code + "-available";
        return (
          <div className="net-comparison-row" key={code}>
            <span>
              <Flag code={code} />
              {country}
            </span>
            <a
              className="payer-bar"
              href={href}
              title={title}
              aria-label={title}
            >
              <span style={{ width: Math.max(0, 100 * value) + "%" }} />
            </a>
            <strong>
              <a href={href}>{pct(value)}</a>
            </strong>
          </div>
        );
      })}
      <p>
        {t(
          "Salário líquido menos impostos sobre o consumo, dividido pelo custo total do empregador. O FGTS entra apenas no custo.",
          "Net pay less consumption taxes, divided by total employer cost. FGTS is included only in the cost.",
        )}
      </p>
    </div>
  );
}
function PayerSummary({ code, result: x }) {
  const { pt, money, num } = useLocale();
  const t = (br, en) => (pt ? br : en);
  const pct = (amount) => num((100 * amount) / x.cost, 2) + "%";
  const fmt = (v) => money(v, currency[code], 2);
  const j = code === "US";
  function formula(amount) {
    return (
      <small className="payer-formula">
        {fmt(amount)} ÷ {fmt(x.cost)} × 100 = <b>{pct(amount)}</b>
      </small>
    );
  }
  return (
    <article className="panel sal-payers">
      <h3>
        <Flag code={code} />{" "}
        {j
          ? t("EUA · Dallas", "US · Dallas")
          : t("Brasil · São Paulo", "Brazil · São Paulo")}
      </h3>
      {!x ? (
        <p>
          {t("Revise os valores destacados.", "Check the highlighted inputs.")}
        </p>
      ) : (
        <>
          <div className="payer-label">
            {t(
              "Total médio mensal de impostos e contribuições",
              "Average monthly taxes and contributions",
            )}
          </div>
          <div
            className="payer-total payer-target"
            tabIndex={-1}
            id={"pay-" + code + "-total"}
          >
            <a className="payer-detail" href={"#pay-" + code + "-total"}>
              {fmt(x.total)}
            </a>
            <small className="payer-cost-share">
              {pct(x.total)} {t("do custo do empregador", "of employer cost")}
            </small>
            {formula(x.total)}
          </div>
          <div className="payer-split">
            <div
              className="payer-target"
              tabIndex={-1}
              id={"pay-" + code + "-employer"}
            >
              <span>
                {t("Empresa", "Employer")} <b>{pct(x.employer)}</b>
              </span>
              <strong>
                <a className="payer-detail" href={"#pay-" + code + "-employer"}>
                  {fmt(x.employer)}
                </a>
              </strong>
              <small>
                {t("Contribuições patronais", "Employer payroll charges")}
              </small>
              {formula(x.employer)}
            </div>
            <div
              className="payer-target"
              tabIndex={-1}
              id={"pay-" + code + "-worker"}
            >
              <span>
                {t("Trabalhador", "Employee")} <b>{pct(x.worker)}</b>
              </span>
              <strong>
                <a className="payer-detail" href={"#pay-" + code + "-worker"}>
                  {fmt(x.worker)}
                </a>
              </strong>
              <small>
                {pt
                  ? "IR + " +
                    (j ? "Social Security e Medicare" : "INSS") +
                    " + impostos sobre o consumo"
                  : "Income tax + " +
                    (j ? "Social Security and Medicare" : "INSS") +
                    " + consumption taxes"}
              </small>
              {formula(x.worker)}
            </div>
          </div>
          <p className="sal-summary">
            {pt ? (
              <>
                Em média, a empresa desembolsa <b>{fmt(x.cost)}</b> por mês para
                você receber <b>{fmt(x.earnings)}</b> brutos. Você paga{" "}
                <b>{fmt(x.income)}</b> de imposto de renda,{" "}
                <b>{fmt(x.payroll)}</b> de{" "}
                {j ? "Social Security e Medicare" : "INSS"} e{" "}
                <b>{fmt(x.consumption)}</b> em impostos sobre o consumo.{" "}
                {x.available >= 0 ? (
                  <>
                    Dos <b>{fmt(x.cost)}</b> pagos pela empresa,{" "}
                    <b>
                      {fmt(x.available)} ({pct(x.available)})
                    </b>{" "}
                    ficam no seu bolso em poder de compra.
                  </>
                ) : (
                  <>
                    Os impostos sobre o consumo superam seu salário líquido em{" "}
                    <b>{fmt(-x.available)}</b>.
                  </>
                )}
              </>
            ) : (
              <>
                On average, your employer spends <b>{fmt(x.cost)}</b> a month
                for you to earn <b>{fmt(x.earnings)}</b> in gross pay. You pay{" "}
                <b>{fmt(x.income)}</b> in income tax, <b>{fmt(x.payroll)}</b> in{" "}
                {j ? "Social Security and Medicare" : "INSS"} contributions and{" "}
                <b>{fmt(x.consumption)}</b> in consumption taxes.{" "}
                {x.available >= 0 ? (
                  <>
                    Of the <b>{fmt(x.cost)}</b> your employer spends,{" "}
                    <b>
                      {fmt(x.available)} ({pct(x.available)})
                    </b>{" "}
                    remains as purchasing power.
                  </>
                ) : (
                  <>
                    Consumption taxes exceed your take-home pay by{" "}
                    <b>{fmt(-x.available)}</b>.
                  </>
                )}
              </>
            )}
          </p>

          <div
            className="sal-row sal-available payer-target"
            id={"pay-" + code + "-available"}
            tabIndex={-1}
          >
            <span>
              {t(
                "Líquido menos tributos no consumo",
                "Net pay less consumption taxes",
              )}
            </span>
            <b>{fmt(x.available)}</b>
            {formula(x.available)}
          </div>
          {!j && (
            <div className="sal-row sal-owned">
              <span>{t("Valor acima + FGTS", "Above amount + FGTS")}</span>
              <b>{fmt(x.retained)}</b>
            </div>
          )}
          <div className="sal-protection">
            {j ? (
              <p>
                {pt ? (
                  <>
                    <b>Social Security + Medicare</b> · Os {fmt(x.payroll)}{" "}
                    descontados do salário ajudam a financiar aposentadorias,
                    outros benefícios e assistência médica. Não há saldo
                    individual para resgatar.
                  </>
                ) : (
                  <>
                    <b>Social Security + Medicare</b> · Your {fmt(x.payroll)}{" "}
                    payroll deduction helps fund pensions, other benefits and
                    health coverage. There is no individual balance to withdraw.
                  </>
                )}
              </p>
            ) : (
              <>
                <p>
                  {pt ? (
                    <>
                      <b>FGTS</b> · Os {fmt(x.deposit)} são seus. O saque
                      depende das regras do fundo. O depósito fica fora dos
                      tributos e do dinheiro disponível no mês.
                    </>
                  ) : (
                    <>
                      <b>FGTS</b> · The {fmt(x.deposit)} deposit belongs to you.
                      Withdrawals are restricted. It is excluded from both taxes
                      and monthly cash.
                    </>
                  )}
                </p>
                <p>
                  {pt ? (
                    <>
                      <b>INSS</b> · Os {fmt(x.payroll)} ajudam a financiar
                      aposentadorias e outros benefícios. Você pode ter direito
                      a essa proteção se cumprir os requisitos. Não há saldo
                      individual para resgatar.
                    </>
                  ) : (
                    <>
                      <b>INSS</b> · Your {fmt(x.payroll)} helps fund pensions
                      and other benefits. Coverage depends on eligibility. There
                      is no individual balance to withdraw.
                    </>
                  )}
                </p>
              </>
            )}
          </div>
        </>
      )}
    </article>
  );
}
export function SalaryComparison() {
  const { pt, num, money, lang } = useLocale();
  const t = (br, en) => (pt ? br : en);
  const [index, select] = useState(0);

  const [data, update] = useState(examples);

  const bands = pt
    ? ["Baixa renda", "Média renda", "Alta renda"]
    : ["Low income", "Middle income", "High income"];
  const country = { BR: t("Brasil", "Brazil"), US: t("EUA", "US") };
  const pct = (x) => (x == null ? "—" : num(x * 100, 2) + "%");
  const results = data.map((pair) => codes.map((c) => simulate(c, pair[c])));
  const current = results[index];
  const valid = current.every((x) => x?.incomeConsumptionRate != null);
  const difference = valid
    ? current[0].incomeConsumptionRate - current[1].incomeConsumptionRate
    : 0;
  function replace(pair) {
    update(data.map((row, i) => (i === index ? pair : row)));
  }
  const parts = ["income", "consumption"];
  const taxLabel = t(
    "Imposto de renda + impostos sobre o consumo",
    "Income tax + consumption taxes",
  );
  return (
    <section className="salary">
      <h1>
        {t(
          "Do custo da empresa ao seu bolso",
          "From employer cost to take-home pay",
        )}
      </h1>
      <p>
        São Paulo × Dallas, Texas · 2026 ·{" "}
        {t("Média mensal do ano", "Monthly average")}
      </p>
      <div className="sal-top">
        <strong>
          {taxLabel} ·{" "}
          {t("% da remuneração bruta média", "% of average gross pay")}
        </strong>
        <a href="#salary-inputs">
          {t("Usar meus valores ↓", "Use my numbers ↓")}
        </a>
      </div>
      <div className="sal-bands">
        {results.map((pair, i) => (
          <button key={i} aria-pressed={i === index} onClick={() => select(i)}>
            <strong>
              {bands[i]}
              {codes.some((code) => data[i][code] !== examples[i][code]) &&
                t(" · editada", " · edited")}
            </strong>
            {codes.map((c, j) => (
              <span className="sal-mini" key={c}>
                <Flag code={c} />
                {country[c]}
                <span className="sal-track">
                  {pair[j]?.incomeConsumptionRate != null &&
                    parts.map((key) => (
                      <i
                        key={key}
                        className={key}
                        style={{
                          width: (100 * pair[j][key]) / pair[j].earnings + "%",
                        }}
                      />
                    ))}
                </span>
                <b>{pct(pair[j]?.incomeConsumptionRate)}</b>
              </span>
            ))}
          </button>
        ))}
      </div>
      <div className="sal-grid" id="salary-inputs" key={index + lang}>
        {codes.map((c, j) => {
          const input = data[index][c];
          function edit(next) {
            replace({
              ...data[index],
              [c]: next === examples[index][c] ? next : { ...input, ...next },
            });
          }
          const x = current[j],
            fmt = (v) => money(v, currency[c], 2);
          function row(title, key, kind = "") {
            const amount = x?.[key];
            return (
              <div className={"sal-row " + kind}>
                <span>
                  {parts.includes(key) && <i className={key} />}
                  {title}
                </span>
                <b>
                  {kind === "minus" && amount > 0 ? "− " : ""}
                  {fmt(amount)}
                </b>
              </div>
            );
          }
          return (
            <article className="panel" key={c}>
              <h2>
                <Flag code={c} /> {country[c]} · {j ? "Dallas" : "São Paulo"}
              </h2>
              {row(
                t("Custo médio do empregador", "Average employer cost"),
                "cost",
                "sal-cost",
              )}
              {row(
                t("Contribuições patronais", "Employer payroll taxes"),
                "employer",
                "minus",
              )}
              {!j ? (
                row(
                  t("FGTS · depósito em seu nome", "FGTS · worker deposit"),
                  "deposit",
                  "minus",
                )
              ) : (
                <div className="sal-row sal-placeholder" aria-hidden="true">
                   
                </div>
              )}
              <label className="sal-row sal-subtotal">
                {t("Salário bruto", "Gross pay")} · {currency[c]}
                <Field
                  positive
                  label={t("Salário bruto ", "Gross pay ") + country[c]}
                  value={input.gross}
                  set={(gross) => edit({ gross })}
                />
              </label>

              {j ? (
                <div className="sal-us-note">
                  {t(
                    "O exemplo dos EUA considera 12 salários iguais, sem bônus.",
                    "The US example assumes 12 equal paychecks with no bonus.",
                  )}
                </div>
              ) : (
                <div className="sal-future">
                  {row(t("Remuneração futura", "Deferred pay"), "future")}
                  {row(t("13º salário", "13th salary"), "thirteenth")}
                  {row(
                    t("Adicional de férias (⅓)", "Vacation bonus (⅓)"),
                    "vacation",
                  )}
                </div>
              )}
              {row(
                t("Remuneração bruta média", "Average gross pay"),
                "earnings",
                "sal-subtotal",
              )}

              {row(t("Imposto de renda", "Income tax"), "income", "minus")}
              {row(
                j
                  ? "Social Security + Medicare"
                  : t("INSS · seguro social", "INSS · social insurance"),
                "payroll",
                "minus",
              )}
              {row(
                t("Líquido médio por mês", "Average monthly net pay"),
                "net",
                "sal-subtotal",
              )}
              <Expenses
                code={c}
                expenses={input.expenses}
                change={(expenses) => edit({ expenses })}
                result={x}
                restore={() => edit(examples[index][c])}
              />
              {!x ? (
                <p role="alert">
                  {t(
                    "Confira os campos destacados. O salário deve ser positivo e os gastos não podem ser negativos.",
                    "Check highlighted fields. Use positive pay and nonnegative spending.",
                  )}
                </p>
              ) : (
                <>
                  <div className="expense-result" aria-live="polite">
                    {row(t("Total de gastos", "Total spending"), "spent")}
                    <div
                      className={
                        "sal-row sal-balance" +
                        (x.balance < 0 ? " deficit" : "")
                      }
                    >
                      <strong>
                        {t("Saldo mensal médio", "Average monthly balance")}
                      </strong>
                      <b>
                        {x.balance < 0 ? "− " : ""}
                        {fmt(Math.abs(x.balance))}
                      </b>
                    </div>
                    <p>
                      {pt ? (
                        <>
                          Dos {fmt(x.spent)} gastos, <b>{fmt(x.consumption)}</b>{" "}
                          são tributos estimados sobre o consumo. Já estão nos
                          preços.
                        </>
                      ) : (
                        <>
                          Of {fmt(x.spent)} spent, <b>{fmt(x.consumption)}</b>{" "}
                          is estimated consumption tax already in the prices.
                        </>
                      )}
                    </p>
                    {x.unpriced > 0 && (
                      <small>
                        {t(
                          "Sem estimativa de tributos para ",
                          "Taxes not estimated on ",
                        )}
                        {fmt(x.unpriced)}
                        {t(" dos gastos (—).", " of spending (—).")}
                      </small>
                    )}
                  </div>
                  <div className="sal-total">
                    {row(
                      t("Imposto de renda", "Income tax"),
                      "income",
                      "sal-component",
                    )}
                    {row(
                      t("Impostos sobre o consumo", "Consumption taxes"),
                      "consumption",
                      "sal-component",
                    )}
                    <div className="sal-row">
                      <strong>{taxLabel}</strong>
                      <b>{fmt(x.incomeAndConsumption)}</b>
                    </div>
                    <div className="sal-impact">
                      <strong>{pct(x.incomeConsumptionRate)}</strong>
                      {t("da remuneração bruta média", "of average gross pay")}
                    </div>
                  </div>
                </>
              )}
            </article>
          );
        })}
      </div>
      <div className="sal-verdict" aria-live="polite">
        {!valid
          ? t("Revise os valores destacados.", "Check the highlighted inputs.")
          : Math.abs(difference) < 0.00005
            ? t(
                "Mesma parcela neste cenário.",
                "Equal shares in this scenario.",
              )
            : t(
                "Impostos sobre renda e consumo pesam mais ",
                "The share of gross pay going to income and consumption taxes is higher ",
              ) +
              (difference > 0
                ? t("no Brasil", "in Brazil")
                : t("nos EUA", "in the US")) +
              t(" nesse cenário, com diferença de ", " by ") +
              num(Math.abs(difference) * 100, 2) +
              " p.p."}
      </div>
      <p>
        {t(
          "A estimativa brasileira inclui tributos da cadeia produtiva. A de Dallas cobre menos tributos sobre o consumo.",
          "Brazil’s estimate includes taxes along the supply chain. The Dallas estimate covers fewer consumption taxes.",
        )}
      </p>
      <section className="payer-comparison">
        <h2>
          {t(
            "Quanto custa contratar e quanto o salário compra?",
            "What does a job cost and what can the paycheck buy?",
          )}
        </h2>
        <PurchasingPowerComparison results={current} />
        <div className="sal-grid">
          {codes.map((code, i) => (
            <PayerSummary key={code} code={code} result={current[i]} />
          ))}
        </div>
      </section>
      <aside className="sal-debate">
        <h3>
          {t("Folha, renda ou consumo?", "Payroll, income or consumption?")}
        </h3>
        <p>
          {t(
            "Onde reduzir impostos para facilitar contratações e aumentar o poder de compra sem comprometer a proteção social?",
            "Which tax cut would make hiring easier and boost purchasing power while preserving social benefits?",
          )}
        </p>
      </aside>
      <details>
        <summary>
          {t("Como estimamos os gastos", "How we estimated spending")}
        </summary>
        <p>
          {t(
            "Os exemplos consideram uma pessoa sem dependentes. Na faixa de baixa renda, ela divide a moradia e usa transporte público nas duas cidades.",
            "The examples assume one adult without dependents. The low-income scenario uses shared housing and public transit in both cities.",
          )}
        </p>
        <p>
          {t(
            "Brasil · Na POF 2017–18 do IBGE, alimentação e habitação representavam 61,2% do consumo das famílias de menor renda. São dados familiares históricos. No nosso exemplo de R$ 2.200, usamos R$ 715 de aluguel compartilhado, 44 passagens de R$ 5,30 e R$ 645 para o mercado. É uma compra reduzida frente aos R$ 951,37 da cesta completa do DIEESE em São Paulo em outubro de 2026.",
            "Brazil · Food and housing represented 61.2% of lower-income families’ consumption in the 2017–18 IBGE survey. Our R$2,200 example assumes R$715 shared rent, 44 fares of R$5.30 and R$645 in groceries, below the R$951.37 full DIEESE basket for São Paulo in October 2026.",
          )}
        </p>
        <p>
          {t(
            "EUA · Para um adulto em Dallas, o MIT estima cerca de US$ 335 de alimentação e US$ 1.484 de moradia por mês. Na faixa baixa, supomos aluguel dividido de US$ 850, passe DART de US$ 126 e US$ 120 de plano de saúde, parcela média do trabalhador em cobertura individual via empregador (KFF, 2025). Segundo o Federal Reserve, só 19% dos adultos com renda familiar anual abaixo de US$ 25 mil relataram sobras sempre ou com frequência em 2025.",
            "US · MIT estimates roughly $335 for food and $1,484 for housing per month for one adult in Dallas County. The low band assumes $850 shared rent, a $126 DART pass and a $120 health premium, the average employee share of single employer coverage (KFF, 2025). In 2025 just 19% of adults with family income below $25,000 reported always or often having money left over, according to the Federal Reserve.",
          )}
        </p>
        <p>
          {t(
            "Para viagens, divida o gasto anual por 12. No plano de saúde, informe só a sua parte. O cálculo desconta esse valor do salário líquido, sem dedução fiscal.",
            "Divide annual travel expenses by 12. Enter only your share of health premiums. This counts as spending from net pay without a tax deduction.",
          )}
        </p>
      </details>
      <details>
        <summary>{t("Método e fontes", "Method and sources")}</summary>
        <p>
          {t(
            "Pessoa solteira, sem dependentes, menor de 65 anos. No Brasil, a média mensal divide por 12 os salários do ano, o 13º e o adicional de ⅓ de férias. O salário das férias já está nos 12 meses. FGTS e encargos incidem também sobre os adicionais. Os salários iniciais têm o mesmo valor nominal em reais e dólares, sem conversão cambial ou ajuste por poder de compra.",
            "Single employee under 65 with no dependents. Brazil averages 12 salaries, a 13th salary and a one-third vacation bonus over 12 months. Paid leave is already in the 12 salaries. Employer charges and FGTS apply to both extras. Starting salaries use the same figure in reais and dollars without currency or purchasing power adjustments.",
          )}
        </p>
        <p>
          {t(
            "A média inclui o terço de férias no IR anual simplificado e calcula o IR do 13º separadamente. O INSS considera 30 dias de férias no mesmo mês e um teto próprio para o 13º. Nos EUA, usamos o IR anual com dedução padrão, sem créditos, dividido por 12.",
            "The average includes the vacation bonus in annual income tax with the simplified deduction. The 13th salary is taxed separately. INSS assumes 30 vacation days in one month and a separate ceiling for the 13th payment. US annual tax after the standard deduction is divided by 12, without credits.",
          )}
        </p>
        <p>
          {t(
            "Brasil · CLT, empresa fora do Simples, FPAS 515. CPP de 20%, RAT de 1% com FAP 1, terceiros de 5,8% e depósito de FGTS de 8%. EUA · Social Security e Medicare patronais, FUTA com crédito máximo e seguro-desemprego do Texas a 2,7% como hipótese. Os tetos anuais são distribuídos por 12 meses.",
            "Brazil · CLT employee, employer outside Simples, FPAS 515. CPP 20%, RAT 1% with FAP 1, third parties 5.8% and FGTS deposit 8%. US · Employer Social Security and Medicare, FUTA with maximum credit and an assumed 2.7% Texas unemployment rate. Annual caps are averaged over 12 months.",
          )}
        </p>
        <h3>
          {t(
            "Cesta básica · composição inicial",
            "Staple groceries · starting mix",
          )}
        </h3>
        <p>
          {t(
            "Média ponderada das estimativas do Impostômetro, sem adicionar ICMS de novo. Os pesos são exemplos. As estimativas nacionais não representam alíquotas legais específicas de São Paulo em 2026.",
            "Weighted average of Impostômetro estimates without adding ICMS again. Weights are illustrative. National estimates are not São Paulo statutory rates for 2026.",
          )}
        </p>
        <div className="sal-food">
          <div className="sal-row">
            <strong>{t("Alimento", "Food")}</strong>
            <span>{t("Peso", "Weight")}</span>
            <span>{t("Tributos", "Tax share")}</span>
          </div>
          {basket.map(([br, en, weight, rate]) => (
            <div className="sal-row" key={en}>
              <span>{t(br, en)}</span>
              <b>{weight}%</b>
              <span>{num(rate, 2)}%</span>
            </div>
          ))}
          <div className="sal-row sal-total">
            <strong>{t("Cesta básica", "Staple groceries")}</strong>
            <b>100%</b>
            <span>{num(categories.food.BR, 2)}%</span>
          </div>
        </div>
        <p>
          {t(
            "O Brasil usa estimativas da cadeia produtiva do Impostômetro. A cesta representa o mercado, detergente representa limpeza e notebook representa eletrônicos. Para plano de saúde, usamos como aproximação histórica a carga setorial de 26,1% estimada pela Abramge em 2018. Não é uma alíquota atual do seu contrato.",
            "Brazil uses Impostômetro supply-chain estimates. The food basket represents groceries, detergent represents household supplies and a laptop represents electronics. For health plans, Abramge’s 2018 sector estimate of 26.1% is a historical proxy, not a current contract rate.",
          )}
        </p>
        <p>
          {t(
            "Texas · Aplicamos imposto estadual de 6,25% às compras e serviços tributáveis e 6% à hospedagem, sem adicionais locais. Extraímos o tributo do preço pago dividindo a alíquota decimal por um mais a alíquota. Para gasolina, usamos as referências por litro do TAXDAQ nos dois países. O traço indica que os tributos não foram estimados. A cobertura diferente limita a comparação.",
            "Texas · We use 6.25% state tax for taxable goods and services and 6% for lodging, without local additions. Tax as a share of price equals the decimal rate divided by one plus the rate. Gasoline uses TAXDAQ per-liter figures for both countries. A dash indicates no tax estimate. Differences in coverage limit comparisons.",
          )}
        </p>
        {Object.entries(sources).map(([title, href]) => (
          <a key={title} href={href}>
            {title} ↗{" "}
          </a>
        ))}
      </details>
    </section>
  );
}
