const effects = ["raises", "lowers", "mixed", "unverified"];

// A tax effect counts only with a linked official basis. Articles never set it.
export function effect(measure) {
  return measure.basis && effects.includes(measure.effect)
    ? measure.effect
    : "unverified";
}

export function cast(vote) {
  const counts = {};
  for (const ballot of vote.ballots)
    counts[ballot[4]] = (counts[ballot[4]] || 0) + 1;
  return counts;
}

// One row per measure, however many votes or articles refer to it. Only the
// latest final vote with individual ballots shows how a lawmaker voted.
export function timeline({ measures, votes, articles }) {
  return Object.entries(measures).map(([id, measure]) => {
    const held = votes.filter((v) => v.measure === id);
    return {
      measure: id,
      effect: effect(measure),
      votes: held,
      decisive:
        held
          .filter((v) => v.stage === "final" && v.ballots.length)
          .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
          .at(-1) ?? null,
      articles: articles.filter((a) => held.some((v) => v.id === a.vote)),
    };
  });
}

// Rows cover the chambers where the lawmaker has a ballot. A decisive vote
// without one leaves the ballot null, which is never read as a no.
export function history(data, lawmaker) {
  const mine = (v) => v.ballots.find((b) => b[0] === lawmaker)?.[4] ?? null;
  const chambers = data.votes.filter(mine).map((v) => v.chamber);
  const rows = timeline(data)
    .filter(({ votes }) => votes.some((v) => chambers.includes(v.chamber)))
    .map(({ measure, effect, decisive }) => ({
      measure,
      effect,
      vote: decisive?.id ?? null,
      ballot: decisive ? mine(decisive) : null,
    }));
  const supported = Object.fromEntries(effects.map((name) => [name, 0]));
  for (const row of rows) if (row.ballot === "yes") supported[row.effect]++;
  return { rows, supported };
}
