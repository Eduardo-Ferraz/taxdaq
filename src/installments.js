// Brazil's 2027 minimum wage (Decree 13,219/2026) less the 7.5% employee INSS.
export const MINIMUM_WAGE = 1743;
export const MINIMUM_NET = 1612.28;

// Calendar days of take-home pay, with twelve monthly salaries over 365 days.
export function installmentDays({ price, count, installment, salary }) {
  if (![price, count, installment, salary].every((v) => v > 0)) return null;
  if (!Number.isInteger(count)) return null;
  const perDay = (salary * 12) / 365;
  const total = count * installment;
  const cashDays = Math.round(price / perDay);
  const totalDays = Math.round(total / perDay);
  return {
    total,
    interest: Math.max(0, total - price),
    cashDays,
    totalDays,
    extraDays: Math.max(0, totalDays - cashDays),
  };
}
