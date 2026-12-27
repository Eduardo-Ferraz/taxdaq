import React, { createContext, useContext, useRef, useState } from "react";
import { Info, X, ArrowUpRight } from "lucide-react";
import { useLocale } from "./locale.js";
import { Flag } from "./common.jsx";
import { basket, categories, fuels, thirdParties } from "./salary.js";
import { sources } from "./salary-sources.js";
import BR from "../data/BR.json";
import US from "../data/US.json";

const AuditContext = createContext(null);
export function AuditButton({ code, topic, title, expense }) {
  const open = useContext(AuditContext);
  const { pt, names } = useLocale();
  const label =
    (pt ? "Ver cálculo de " : "Show calculation for ") +
    title +
    " · " +
    names[code].name;
  return (
    <button
      className="sal-info"
      type="button"
      aria-label={label}
      title={label}
      aria-haspopup="dialog"
      onClick={() => open({ code, topic, title, expense })}
    >
      <Info size={15} aria-hidden="true" />
    </button>
  );
}

export function SalaryAudit({ results, inputs, children }) {
  const [selection, select] = useState(null);
  const dialog = useRef(null);
  const { pt, names } = useLocale();
  function open(next) {
    select(next);
    dialog.current.showModal();
    dialog.current.scrollTop = 0;
  }
  return (
    <AuditContext.Provider value={open}>
      {children}
      <dialog
        ref={dialog}
        className="sal-audit"
        aria-labelledby="sal-audit-title"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
        onClose={() => select(null)}
      >
        <div>
          <div className="audit-header">
            <span>
              {selection && (
                <>
                  <Flag code={selection.code} /> {names[selection.code].name} ·
                  2026
                </>
              )}
            </span>
            <button
              type="button"
              aria-label={pt ? "Fechar" : "Close"}
              onClick={() => dialog.current.close()}
            >
              <X size={19} />
            </button>
          </div>
          <h2 id="sal-audit-title">{selection?.title}</h2>
          {selection &&
            (results[selection.code] ? (
              <Calculation
                {...selection}
                x={results[selection.code]}
                input={inputs[selection.code]}
              />
            ) : (
              <p>
                {pt
                  ? "Revise os campos destacados para ver esta conta."
                  : "Check the highlighted fields to see this calculation."}
              </p>
            ))}
        </div>
      </dialog>
    </AuditContext.Provider>
  );
}

function Calculation({ code, topic, expense, x, input }) {
  const { pt, num, money } = useLocale();
  const t = (br, en) => (pt ? br : en);
  const br = code === "BR";
  const fmt = (value, d = 2) => money(value, br ? "BRL" : "USD", d);
  const percent = (n, d = 2) => num(n, d) + "%";
  const name = (id) => categories[id][pt ? "pt" : "en"];
  const result = topic === "expense" ? x.taxes[expense] : x[topic];
  const monthly = t("Média mensal", "Monthly average");
  const earnings = t("Remuneração bruta média", "Average gross pay");
  const gross = t("Salário bruto mensal", "Monthly gross pay");
  const future = t(
    "13º e adicional de férias",
    "13th salary and vacation bonus",
  );
  const income = br
    ? "IRPF"
    : t("IR federal + estadual", "Federal + state income tax");
  const payroll = br ? "INSS" : "Social Security + Medicare";
  const net = t("Salário líquido", "Take-home pay");
  const consumption = t("Tributos no consumo", "Consumption taxes");
  const employer = t("Contribuições patronais", "Employer payroll taxes");
  const worker = t("Tributos do trabalhador", "Employee taxes");
  const deposit = t("Depósito do FGTS", "FGTS deposit");
  const base = t("Base de cálculo", "Tax base");
  const spent = t("Gastos do mês", "Monthly spending");
  const { annual, taxablePay, bonus, regularINSS, vacationINSS } = x.audit;
  const payRows = [[gross, x.gross], ...(br ? [[future, x.future]] : [])];
  const { regional, employee } = x.audit;
  const federalLabel = t("IR federal", "Federal income tax");
  const stateLabel =
    t("IR estadual", "State income tax") + " · " + regional?.code;
  const statePrograms = t(
    "Contribuições estaduais",
    "State payroll contributions",
  );
  const incomeRows = br
    ? [[income, x.income]]
    : [
        [federalLabel, x.federalIncome],
        [stateLabel, x.stateIncome],
      ];
  const deductions = [
    ...incomeRows,
    [payroll, br ? x.payroll : x.fica],
    ...(employee?.length ? [[statePrograms, x.statePayroll]] : []),
  ];
  const netRows = [
    [earnings, x.earnings],
    ...deductions.map(([label, v]) => [label, -v]),
  ];
  const employeeRows = [...deductions, [consumption, x.consumption]];
  const regionalSources = (type) =>
    [regional?.code + " · " + type].filter((id) => sources[id]);
  const stateSources = [
    "State income tax",
    ...regionalSources("Income"),
    ...regionalSources("Credits"),
  ];
  const payrollSources = [
    "State payroll",
    "Paid leave",
    ...regionalSources("Payroll"),
    ...(regional?.code === "WA" ? ["WA Cares"] : []),
  ];
  const wageSources = br
    ? ["FPAS 515", "RAT", "FGTS Digital"]
    : [
        "IRS · Payroll",
        regional.averageUI ? "DOL · UI averages" : "DOL · UI",
        ...payrollSources,
        ...(regional.code === "TX" ? ["Texas UI"] : []),
        ...regionalSources("FUTA"),
      ];
  const taxSources = br
    ? ["IRPF", "INSS", "IR · 13º"]
    : [
        "IRS",
        "IRS · Payroll",
        ...stateSources,
        ...(employee.length ? payrollSources : []),
      ];
  const rateLabel = (rate) =>
    percent(rate, Number.isInteger(rate * 100) ? 2 : 6);
  let rows = [],
    refs = [],
    note,
    extra,
    summary = monthly;
  switch (topic) {
    case "employer":
    case "deposit": {
      const owned = topic === "deposit";
      const lines = x.chargeLines.filter((l) => Boolean(l.owned) === owned);
      const rate = lines.reduce((s, l) => s + l.rate, 0);
      rows = [
        ...payRows,
        [base, x.earnings],
        ...lines.map((l) => [
          {
            CPP:
              t("Previdência patronal", "Employer social insurance") + " (CPP)",
            "RAT × FAP":
              t("Risco de acidentes", "Accident risk") + " (RAT × FAP)",
            Terceiros: t("Terceiros", "Other entities"),
            FUTA:
              t("Seguro-desemprego federal", "Federal unemployment") +
              " (FUTA)",
            "Texas UI": t("Seguro-desemprego do Texas", "Texas unemployment"),
          }[l.name] || l.name,
          l.amount,
          fmt(l.base) +
            " × " +
            rateLabel(l.rate) +
            (l.ceiling
              ? t(" · teto anual de ", " · annual cap ") + fmt(l.ceiling)
              : ""),
        ]),
      ];
      if (br) summary = percent(rate) + t(" da base", " of base");
      if (owned) {
        note = t(
          "O empregador deposita esse valor em seu nome. Ele entra no custo da empresa e fica fora dos tributos e do líquido disponível.",
          "The employer deposits this in your name. It counts toward employer cost and is excluded from taxes and take-home pay.",
        );
        refs = ["FGTS", "FGTS Digital", "FGTS · Saque"];
      } else if (br) {
        note = t(
          "Empresa fora do Simples, FPAS 515. Usamos RAT de 1% e FAP de 1. O 13º e o terço de férias entram na base. O FGTS aparece em linha própria.",
          "Employer outside Simples, FPAS 515. We assume 1% RAT and a FAP of 1. The base includes 13th pay and the vacation bonus. FGTS is shown separately.",
        );
        extra = (
          <section>
            <h3>
              {t(
                "O que compõe os 5,8% de terceiros",
                "What makes up the 5.8% for other entities",
              )}
            </h3>
            {thirdParties.map(([label, v]) => (
              <div key={label}>
                {label}
                <strong>{percent(v, 1)}</strong>
              </div>
            ))}
          </section>
        );
        refs = ["FPAS 515", "RAT", "Férias · PGFN"];
      } else {
        note =
          regional.name +
          " · " +
          (regional.averageUI
            ? t(
                "Seguro-desemprego pela média estimada do estado.",
                "Unemployment insurance uses the estimated state average.",
              )
            : t(
                "Seguro-desemprego estimado para um novo empregador.",
                "Unemployment insurance uses a new-employer estimate.",
              )) +
          t(
            " O teto anual de cada contribuição é dividido por 12. As taxas variam por empresa.",
            " Each annual wage cap is divided by 12. Rates vary by employer.",
          );
        refs = wageSources;
      }
      break;
    }
    case "cost":
      rows = [
        ...payRows,
        [employer, x.employer],
        ...(br ? [[deposit, x.deposit]] : []),
      ];
      note =
        fmt(x.cost) +
        " ÷ " +
        fmt(x.gross) +
        " = " +
        num(x.cost / x.gross, 2) +
        t(
          "× o salário bruto. Benefícios, substituições e rescisão ficam fora da simulação.",
          "× gross salary. Benefits, replacement staff and termination costs are excluded.",
        );
      refs = wageSources;
      break;
    case "gross":
      rows = [[t("Valor informado", "Entered amount"), x.gross]];
      note = t(
        "Salário do contrato antes dos descontos. Ao editar esse valor, os encargos são recalculados e os gastos permanecem iguais.",
        "Contract pay before deductions. Changing pay updates payroll charges and leaves expenses unchanged.",
      );
      break;
    case "thirteenth":
      rows = [
        [t("13º integral", "Full 13th salary"), x.gross],
        [t("Meses do ano", "Months in year"), "12"],
      ];
      note = fmt(x.gross) + " ÷ 12 ≈ " + fmt(result);
      refs = ["13º · MTE"];
      break;
    case "vacation":
      rows = [
        [gross, x.gross],
        [
          t("Terço de férias no ano", "Annual vacation bonus"),
          bonus,
          fmt(x.gross) + " ÷ 3",
        ],
      ];
      note = t(
        "O salário das férias já está nos 12 pagamentos. Dividimos o adicional por 12 e ajustamos centavos ao arredondar a remuneração futura.",
        "Vacation pay is already in the 12 paychecks. We divide the bonus by 12 and reconcile cents when rounding deferred pay.",
      );
      refs = ["Férias · MTE"];
      break;
    case "future":
      rows = [
        ["13º", x.thirteenth],
        [t("Terço de férias", "Vacation bonus"), x.vacation],
      ];
      note =
        "(" + fmt(x.gross) + " + " + fmt(bonus) + ") ÷ 12 ≈ " + fmt(result);
      refs = ["13º · MTE", "Férias · MTE"];
      break;
    case "earnings":
      rows = payRows;
      note = br
        ? t(
            "O 13º e o adicional de férias são distribuídos pelos 12 meses.",
            "13th pay and the vacation bonus are averaged over 12 months.",
          )
        : t(
            "O cenário usa 12 pagamentos iguais, sem bônus.",
            "This scenario assumes 12 equal payments without bonuses.",
          );
      break;
    case "stateIncome": {
      rows = [[t("Salário anual", "Annual wages"), taxablePay]];
      if (regional.deduction)
        rows.push([
          t("Dedução padrão", "Standard deduction"),
          -regional.deduction,
        ]);
      if (regional.exemption)
        rows.push([
          t("Isenção pessoal", "Personal exemption"),
          -regional.exemption,
        ]);
      if (regional.subtraction)
        rows.push([
          t("Dedução adicional", "Additional deduction"),
          -regional.subtraction,
        ]);
      rows.push([
        t("Base estadual anual", "Annual state taxable wages"),
        regional.taxable,
      ]);
      for (const line of regional.tiers)
        rows.push([
          rateLabel(line.rate) + t(" sobre ", " on ") + fmt(line.base),
          line.amount,
        ]);
      if (regional.adjustment)
        rows.push([
          t("Ajuste estadual", "State adjustment"),
          regional.adjustment,
        ]);
      if (regional.credit)
        rows.push([t("Crédito pessoal", "Personal credit"), -regional.credit]);
      note =
        regional.name +
        " · " +
        (regional.taxable === 0 && !regional.deduction && !regional.exemption
          ? t(
              "Sem imposto estadual sobre salários.",
              "No state income tax on wages.",
            )
          : fmt(regional.income) +
            " ÷ 12 ≈ " +
            fmt(result) +
            t(
              ". Estimativa para pessoa solteira, sem impostos municipais.",
              ". Single-filer estimate excluding local taxes.",
            ));
      refs = stateSources;
      break;
    }
    case "statePayroll":
      rows = employee.map((l) => [
        l.name,
        l.amount,
        fmt(l.base) +
          " × " +
          rateLabel(l.rate) +
          (l.ceiling
            ? t(" · teto anual da base ", " · annual wage cap ") +
              fmt(l.ceiling)
            : ""),
      ]);
      note =
        regional.name +
        t(
          " · Contribuições estimadas do empregado para os programas indicados. Os tetos anuais são distribuídos por 12 meses.",
          " · Estimated employee contributions for the listed programs. Annual wage caps are averaged over 12 months.",
        );
      refs = payrollSources;
      break;
    case "federalIncome":
    case "income": {
      if (!br && topic === "income") {
        rows = incomeRows;
        refs = stateSources.concat("IRS");
        break;
      }
      const { taxable, federal, deduction } = annual;
      rows = [
        [
          t("Renda no ajuste anual", "Annual earnings"),
          taxablePay,
          br ? fmt(x.gross) + " × 12 + " + fmt(bonus) : fmt(x.gross) + " × 12",
        ],
        [
          t("Dedução simplificada", "Standard deduction"),
          -deduction,
          br
            ? t("20% da renda, até ", "20% of income, up to ") +
              fmt(BR.personal.deduction)
            : undefined,
        ],
        [t("Base tributável anual", "Annual taxable income"), taxable],
      ];
      if (br) {
        rows.push(
          [
            t("Imposto antes da redução", "Tax before relief"),
            federal.before,
            fmt(taxable) +
              " × " +
              percent(federal.rate * 100) +
              " − " +
              fmt(BR.personal.offsets[federal.index]),
          ],
          [t("Redução do IRPF", "Income tax relief"), -federal.credit],
          [t("IRPF no ajuste anual", "Annual income tax"), x.irpf.annual],
          [
            t("IR exclusivo do 13º", "Separate 13th salary tax"),
            x.irpf.thirteenth,
            t(
              "Calculado com a tabela mensal",
              "Calculated with the monthly schedule",
            ),
          ],
        );
        note =
          "(" +
          fmt(x.irpf.annual) +
          " + " +
          fmt(x.irpf.thirteenth) +
          ") ÷ 12 ≈ " +
          fmt(result);
      } else {
        US.personal.brackets.forEach(([floor, rate], i, brackets) => {
          const amount =
            Math.min(brackets[i + 1]?.[0] ?? Infinity, taxable) - floor;
          if (amount > 0)
            rows.push([
              percent(100 * rate, 0) + t(" sobre ", " on ") + fmt(amount),
              amount * rate,
            ]);
        });
        note = fmt(annual.income) + " ÷ 12 ≈ " + fmt(result);
      }
      refs = br ? taxSources : ["IRS"];
      break;
    }
    case "fica":
    case "payroll":
      if (br) {
        rows = [
          [
            t("11 salários normais", "11 regular salaries"),
            11 * regularINSS,
            "11 × " + fmt(regularINSS),
          ],
          [
            t("Mês de férias", "Vacation month"),
            vacationINSS,
            base + " · " + fmt(x.gross + bonus),
          ],
          ["13º", regularINSS, base + " · " + fmt(x.gross)],
        ];
        note = t(
          "Aplicamos as faixas progressivas a cada pagamento, com teto próprio para o 13º. Somamos os descontos do ano e dividimos por 12.",
          "We apply progressive bands to each payment with a separate cap for 13th pay. The annual total is divided by 12.",
        );
        extra = (
          <section>
            <h3>{t("Faixas mensais do INSS", "Monthly INSS bands")}</h3>
            {BR.personal.payroll.map(([low, high, rate]) => (
              <div key={low}>
                {fmt(low / 12)} – {fmt(high / 12)}
                <strong>{percent(rate * 100, 1)}</strong>
              </div>
            ))}
          </section>
        );
        refs = ["INSS", "INSS · 13º", "Férias · MTE"];
      } else {
        rows = US.personal.payroll.map(([floor, cap, rate], i) => {
          const amount = Math.max(
            0,
            Math.min(taxablePay, cap ?? Infinity) - floor,
          );
          return [
            [
              "Social Security",
              "Medicare",
              t("Medicare adicional", "Additional Medicare"),
            ][i],
            amount * rate,
            fmt(amount) + " × " + percent(rate * 100),
          ];
        });
        note =
          t("Valores anuais. ", "Annual amounts. ") +
          fmt(annual.payroll) +
          " ÷ 12 ≈ " +
          fmt(result);
        refs = ["IRS · Payroll", "SSA"];
      }
      break;
    case "net":
      rows = netRows;
      refs = taxSources;
      break;
    case "spent":
    case "consumption":
      rows = Object.entries(input.expenses).map(([id, amount]) => [
        name(id),
        topic === "spent" ? amount : x.taxes[id],
      ]);
      note = t(
        "Os tributos já estão nos gastos. O traço indica uma categoria sem estimativa.",
        "Taxes are included in spending. A dash indicates no estimate for that category.",
      );
      break;
    case "expense": {
      const rate = categories[expense][code],
        paid = input.expenses[expense];
      summary = t("Tributos estimados", "Estimated taxes");
      rows = [[t("Valor pago", "Amount paid"), paid]];
      if (rate == null) {
        note = t(
          "Não há estimativa para esta categoria. O gasto afeta o saldo e fica fora da soma dos tributos.",
          "This category has no estimate. The expense affects the balance and is excluded from the tax sum.",
        );
        break;
      }
      rows.push([
        t("Parcela do preço final", "Share of final price"),
        percent(rate, Number.isInteger(+(rate * 100).toFixed(6)) ? 2 : 4),
      ]);
      if (expense === "gas") {
        const [, levy, price] = fuels[code];
        note =
          t("Referência por litro. ", "Reference per liter. ") +
          fmt(levy, br ? 2 : 6) +
          " ÷ " +
          fmt(price) +
          ".";
        refs = br ? ["ANP"] : ["IRS · Fuel", "Texas · Gasoline"];
      } else if (br && expense === "health") {
        note = t(
          "Estimativa setorial da Abramge de 2018. A carga do seu contrato pode ser diferente.",
          "Abramge sector estimate from 2018. Your plan may differ.",
        );
        refs = ["Abramge · 2018"];
      } else if (rate === 0) {
        note = t(
          "Nenhum tributo foi aplicado a esta categoria no cenário. A cobertura varia por produto e local.",
          "This model applies no tax to this category. Coverage varies by product and location.",
        );
        if (!br)
          refs = [
            expense === "food"
              ? "Texas · Food"
              : expense === "medicine"
                ? "Texas · Health"
                : "Texas",
          ];
      } else if (br) {
        note = t(
          "Estimativa da cadeia produtiva sobre o preço final. Já contempla ICMS quando aplicável.",
          "Estimated supply-chain taxes in the price. Includes ICMS where applicable.",
        );
        refs = ["Impostômetro"];
        if (expense === "food")
          extra = (
            <section>
              <h3>
                {t(
                  "Cesta · peso × carga estimada",
                  "Basket · weight × estimated tax share",
                )}
              </h3>
              {basket.map(([label, en, w, r]) => (
                <div key={en}>
                  {t(label, en)}
                  <strong>
                    {w}% × {percent(r)}
                  </strong>
                </div>
              ))}
            </section>
          );
      } else {
        const nominal = expense === "travel" ? 6 : 6.25;
        note =
          t(
            "Texas, sem adicionais locais. ",
            "Texas, excluding local additions. ",
          ) +
          percent(nominal) +
          " ÷ (1 + " +
          percent(nominal) +
          ")";
        refs = [
          {
            travel: "Texas · Hotel",
            phone: "Texas · Phone",
            dining: "Texas · Restaurants",
            leisure: "Texas · Services",
          }[expense] || "Texas",
        ];
      }
      rows.push([
        t("Cálculo", "Calculation"),
        fmt(paid) + " × " + percent(rate, 4),
      ]);
      break;
    }
    case "balance":
      rows = [
        [net, x.net],
        [spent, -x.spent],
      ];
      break;
    case "incomeAndConsumption":
      rows = [
        [income, x.income],
        [consumption, x.consumption],
      ];
      note =
        fmt(result) +
        " ÷ " +
        fmt(x.earnings) +
        " = " +
        percent(x.incomeConsumptionRate * 100);
      break;
    case "worker":
      rows = employeeRows;
      break;
    case "total":
      rows = [
        [employer, x.employer],
        [worker, x.worker],
      ];
      break;
    case "available":
      rows = [
        [net, x.net],
        [consumption, -x.consumption],
      ];
      note =
        fmt(x.available) +
        " ÷ " +
        fmt(x.earnings) +
        " = " +
        percent(x.salaryPowerRate * 100) +
        t(" do salário bruto médio. ", " of average gross pay. ") +
        fmt(x.available) +
        " ÷ " +
        fmt(x.cost) +
        " = " +
        percent(x.purchasingPowerRate * 100) +
        t(
          " do custo da empresa. O saldo mensal desconta todos os gastos.",
          " of employer cost. Monthly balance deducts all spending.",
        );
      break;
    case "retained":
      rows = [
        [t("Poder de compra", "Purchasing power"), x.available],
        [deposit, x.deposit],
      ];
      refs = ["FGTS · Saque"];
      break;
  }
  return (
    <>
      <div className="audit-rows">
        {rows.map(([label, value, hint], i) => (
          <div key={i}>
            <div>
              {label}
              {hint && <small>{hint}</small>}
            </div>
            <strong>
              {typeof value === "string"
                ? value
                : value == null
                  ? "—"
                  : (value < 0 ? "− " : "") + fmt(Math.abs(value))}
            </strong>
          </div>
        ))}
      </div>
      <div className="audit-result">
        {summary}
        <strong>{result == null ? "—" : fmt(result)}</strong>
      </div>
      {note && <p>{note}</p>}
      {extra}
      {!!refs.length && (
        <footer>
          {refs.map((id) => (
            <a
              href={sources[id]}
              key={id}
              target="_blank"
              rel="noopener noreferrer"
            >
              {id} <ArrowUpRight size={13} />
            </a>
          ))}
        </footer>
      )}
    </>
  );
}
