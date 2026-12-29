// Money is added in cents, because sums of decimal fractions drift.
const cents = (value) => Math.round(value * 100);

const byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);

// An amount counts from its date. It stops counting from the date of the
// latest court ruling against it. Of two rulings on one day, the later one in
// the file decides.
function standing(record, day) {
  return record.amounts.filter(
    (amount) =>
      amount.date <= day &&
      (amount.rulings ?? [])
        .filter((ruling) => ruling.date <= day)
        .sort(byDate)
        .at(-1)?.result !== "overturned",
  );
}

// The state of one case at the end of a day. Reports are never read here, so
// a repeated headline cannot change any figure.
export function ledger(record, day = "9999-12-31") {
  const live = standing(record, day);
  const totals = {};
  for (const amount of live) {
    const total = ((totals[amount.kind] ??= {})[amount.currency] ??= {
      known: 0,
      unknown: 0,
      shared: 0,
    });
    if (amount.value === null) total.unknown++;
    else total.known += cents(amount.value);
    // Up to this much of the total may be money counted in another entry.
    total.shared += cents(amount.shared?.up_to ?? 0);
  }
  for (const kind of Object.values(totals))
    for (const total of Object.values(kind)) {
      total.known /= 100;
      total.shared /= 100;
    }

  // One row per loss found. No row means no verified loss, so the balance of
  // the case is unknown. What is owed is the loss, or the latest order that
  // restates it with interest. A row has no balance when any figure is
  // missing or in another currency. A balance is approximate when a source
  // rounds a figure.
  const outstanding = live
    .filter((amount) => amount.kind === "loss")
    .map((loss) => {
      const debt =
        live
          .filter((amount) => amount.restates === loss.id)
          .sort(byDate)
          .at(-1) ?? loss;
      const back = live.filter(
        (amount) => amount.kind === "returned" && amount.settles === loss.id,
      );
      const parts = [loss, debt, ...back];
      const known = parts.every(
        (amount) => amount.value !== null && amount.currency === loss.currency,
      );
      const returned = back.reduce(
        (sum, amount) => sum + cents(amount.value),
        0,
      );
      return {
        loss: loss.id,
        currency: loss.currency,
        lost: loss.value,
        owed: known ? debt.value : null,
        returned: known ? returned / 100 : null,
        balance: known ? (cents(debt.value) - returned) / 100 : null,
        approximate: parts.some((amount) => amount.rounded === true),
      };
    });
  return { totals, outstanding };
}

// The ledger on each date when an amount starts or a court rules.
export function replay(record) {
  const days = record.amounts.flatMap((amount) => [
    amount.date,
    ...(amount.rulings ?? []).map((ruling) => ruling.date),
  ]);
  return [...new Set(days)]
    .sort()
    .map((day) => ({ day, ...ledger(record, day) }));
}
