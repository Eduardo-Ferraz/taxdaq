import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  evaluateTender,
  parseTimestampMs,
  priorComparables,
  replay,
} from "../src/procurement-prices.js";

const record = JSON.parse(readFileSync("data/procurement-prices.json", "utf8"));

test("every tender has valid dates, bulk flag, positive unit math and official PNCP URL", () => {
  assert.equal(record.timezone, "America/Sao_Paulo");
  assert.equal(record.tenders.length, 7);
  for (const t of record.tenders) {
    assert.match(
      t.pncp_url,
      /^https:\/\/pncp\.gov\.br\/app\/editais\/\d{14}\/\d{4}\/\d+$/,
    );
    const pubMs = parseTimestampMs(t.published_at);
    const openMs = parseTimestampMs(t.bid_open_at);
    const closeMs = parseTimestampMs(t.bid_close_at);
    const resPubMs = parseTimestampMs(t.result_published_at);
    assert.ok(
      pubMs !== null &&
        openMs !== null &&
        closeMs !== null &&
        resPubMs !== null,
    );
    assert.ok(pubMs <= closeMs, `${t.id} published <= close`);
    assert.ok(openMs <= closeMs, `${t.id} bid_open <= bid_close`);
    assert.ok(
      t.result_date <= t.result_published_at.slice(0, 10),
      `${t.id} result date <= result published`,
    );
    assert.equal(
      t.bulk,
      t.quantity >= record.item.bulk_min_quantity,
      `${t.id} bulk matches bulk_min_quantity`,
    );
    assert.equal(
      Math.round(t.winning_unit_brl * t.quantity * 100) / 100,
      t.ceiling_total_brl,
      `${t.id} unit * qty == ceiling`,
    );
    assert.equal(t.item_cash_spent_brl, null);
    if (t.supplier_budget_context) {
      assert.equal(
        t.supplier_budget_context.tcesp_checked_period,
        record.sources.tcesp.period_covered,
      );
    }
  }
});

test("prior comparables use publication timestamps, exclude ties, and handle timezones safely", () => {
  // Santo André was awarded on 2025-12-12, but published on PNCP on 2025-12-19.
  // A cutoff on 2025-12-15 must see Mauá only, never Santo André.
  const midDecember = priorComparables(record, "SBC-2026-70-6", {
    cutoff: "2025-12-15T00:00:00",
  });
  assert.deepEqual(
    midDecember.map((t) => t.id),
    ["MAU-2025-61-2"],
  );

  // Exact timestamp tie must be excluded (strictly before cutoff).
  const exactTie = priorComparables(record, "SBC-2026-70-6", {
    cutoff: "2025-12-19T16:24:11",
  });
  assert.deepEqual(
    exactTie.map((t) => t.id),
    ["MAU-2025-61-2"],
  );

  // Explicit UTC cutoff equal to 2025-12-19T16:24:11-03:00 is 19:24:11Z (tie excluded).
  const utcTie = priorComparables(record, "SBC-2026-70-6", {
    cutoff: "2025-12-19T19:24:11Z",
  });
  assert.deepEqual(
    utcTie.map((t) => t.id),
    ["MAU-2025-61-2"],
  );

  // One second later in UTC includes Santo André.
  const utcAfter = priorComparables(record, "SBC-2026-70-6", {
    cutoff: "2025-12-19T19:24:12Z",
  });
  assert.deepEqual(
    utcAfter.map((t) => t.id),
    ["MAU-2025-61-2", "SA-2025-268-19"],
  );

  // Peer with explicit -03:00 offset 1 minute after a UTC cutoff must never leak.
  const mixed = structuredClone(record);
  mixed.tenders.push({
    ...mixed.tenders[2],
    id: "FUTURE-OFFSET",
    result_published_at: "2026-03-13T09:31:00-03:00",
  });
  const utcClose = priorComparables(mixed, "SBC-2026-70-6", {
    cutoff: "2026-03-13T12:30:00Z",
  });
  assert.deepEqual(
    utcClose.map((t) => t.id),
    ["MAU-2025-61-2", "SA-2025-268-19"],
  );

  // São Bernardo's March 2026 bid close must never see June 2026 awards.
  const sbcPriors = priorComparables(record, "SBC-2026-70-6");
  assert.deepEqual(
    sbcPriors.map((t) => t.id),
    ["MAU-2025-61-2", "SA-2025-268-19"],
  );
});

test("missing or invalid cutoffs fail closed and unknown stages throw", () => {
  assert.deepEqual(
    priorComparables(record, "SBC-2026-70-6", { cutoff: null }),
    [],
  );
  assert.deepEqual(
    priorComparables(record, "SBC-2026-70-6", { cutoff: "not-a-date" }),
    [],
  );

  const missingClose = structuredClone(record);
  const sbc = missingClose.tenders.find((t) => t.id === "SBC-2026-70-6");
  sbc.bid_close_at = null;
  assert.deepEqual(priorComparables(missingClose, "SBC-2026-70-6"), []);

  assert.throws(
    () => priorComparables(record, "SBC-2026-70-6", { stage: "bogus" }),
    /Unknown stage/,
  );
  assert.throws(
    () => evaluateTender(record, "SBC-2026-70-6", { stage: "bogus" }),
    /Unknown stage/,
  );
});

test("São Bernardo simvastatin 20 mg is flagged before award and at publication", () => {
  const res = evaluateTender(record, "SBC-2026-70-6");

  // Pre-award blind check: hides R$ 0.1260, expects R$ 0.0582 median from Mauá + Santo André.
  const pre = res.pre_award_bid_check;
  assert.equal(pre.status, "flagged");
  assert.equal(pre.flagged, true);
  assert.equal(pre.prior_count, 2);
  assert.equal(pre.expected_median_brl, 0.0582);
  assert.equal(pre.expected_min_brl, 0.0475);
  assert.equal(pre.expected_max_brl, 0.0689);
  assert.equal(pre.ratio_vs_median, 2.1649);
  assert.equal(pre.ratio_vs_max_prior, 1.8287);
  assert.equal(pre.ceiling_gap_vs_median_brl, 1047510);
  assert.equal(pre.ceiling_gap_vs_max_prior_brl, 882195);

  // Even at publication (2026-03-02), the city's R$ 0.15 estimate is 2.58x the prior median.
  const est = res.pre_publication_estimate_check;
  assert.equal(est.status, "flagged");
  assert.equal(est.ratio_vs_median, 2.5773);

  // Price ceiling stays distinct from actual budget cash spent despite PNCP srp=false.
  assert.equal(res.budget_execution.pncp_srp_flag, false);
  assert.equal(res.budget_execution.is_price_registration_ceiling, true);
  assert.equal(res.budget_execution.ceiling_total_brl, 1946700);
  assert.equal(res.budget_execution.item_cash_spent_brl, null);
  assert.equal(
    res.budget_execution.supplier_tcesp_context.all_pncp_items_same_supplier,
    35,
  );
  assert.equal(
    res.budget_execution.supplier_tcesp_context.tcesp_paid_2026_ytd_brl,
    3579111.22,
  );
});

test("chronological bulk replay has no false alarms on later June 2026 awards", () => {
  const rows = replay(record);
  assert.deepEqual(
    rows.map((r) => [r.id, r.pre_award_bid_check.status]),
    [
      ["MAU-2025-61-2", "insufficient_history"],
      ["SA-2025-268-19", "insufficient_history"],
      ["SBC-2026-70-6", "flagged"],
      ["RGS-2026-17-65", "ok"],
      ["RPI-2026-48-29", "ok"],
    ],
  );

  // Both June 2026 neighbors cleared at 0.87x of the three-city prior median (R$ 0.0689).
  const rgs = rows.find((r) => r.id === "RGS-2026-17-65");
  const rpi = rows.find((r) => r.id === "RPI-2026-48-29");
  assert.equal(rgs.pre_award_bid_check.expected_median_brl, 0.0689);
  assert.equal(rgs.pre_award_bid_check.flagged, false);
  assert.equal(rpi.pre_award_bid_check.expected_median_brl, 0.0689);
  assert.equal(rpi.pre_award_bid_check.flagged, false);

  // Rio Grande da Serra shows a price ceiling (R$ 21,564) with R$ 0 paid on TCESP.
  assert.equal(rgs.budget_execution.ceiling_total_brl, 21564);
  assert.equal(
    rgs.budget_execution.supplier_tcesp_context.tcesp_paid_2026_ytd_brl,
    0,
  );

  // openOnly excludes ME/EPP reserved lots from replay and peer pools.
  const openRows = replay(record, { openOnly: true });
  assert.deepEqual(
    openRows.map((r) => r.id),
    ["MAU-2025-61-2", "SA-2025-268-19", "SBC-2026-70-6", "RPI-2026-48-29"],
  );
  const openWithSmall = priorComparables(record, "SBC-2026-70-6", {
    minQuantity: 1,
    openOnly: true,
  });
  assert.deepEqual(
    openWithSmall.map((t) => t.id),
    ["DIA-2025-26-1789683", "MAU-2025-61-2", "SA-2025-268-19"],
  );
});

test("sensitivity check including Diadema small 2025 lots still flags São Bernardo", () => {
  const res = evaluateTender(record, "SBC-2026-70-6", { minQuantity: 1 });
  assert.equal(res.pre_award_bid_check.prior_count, 4);
  assert.equal(res.pre_award_bid_check.expected_median_brl, 0.06445);
  assert.equal(res.pre_award_bid_check.flagged, true);
  assert.equal(res.pre_award_bid_check.ratio_vs_median, 1.955);
});

test("missing or non-positive prices return missing_price and never pass as ok", () => {
  for (const badPrice of [null, undefined, 0, -0.05]) {
    const mutated = structuredClone(record);
    const sbc = mutated.tenders.find((t) => t.id === "SBC-2026-70-6");
    sbc.estimated_unit_brl = badPrice;
    sbc.winning_unit_brl = badPrice;
    const res = evaluateTender(mutated, "SBC-2026-70-6");
    assert.equal(res.pre_award_bid_check.status, "missing_price");
    assert.equal(res.pre_award_bid_check.flagged, null);
    assert.equal(res.pre_award_bid_check.ratio_vs_median, null);
    assert.equal(res.pre_award_bid_check.expected_median_brl, 0.0582);
    assert.equal(res.pre_publication_estimate_check.status, "missing_price");
    assert.equal(res.pre_publication_estimate_check.flagged, null);
  }

  // Peers with zero or undefined winning_unit_brl are excluded from comparables.
  const badPeer = structuredClone(record);
  badPeer.tenders.find((t) => t.id === "MAU-2025-61-2").winning_unit_brl = 0;
  badPeer.tenders.find((t) => t.id === "SA-2025-268-19").winning_unit_brl =
    undefined;
  assert.deepEqual(priorComparables(badPeer, "SBC-2026-70-6"), []);
});

test("flag threshold uses exact scaled integer comparison rather than 4-decimal rounded ratio", () => {
  // Peers [0.6001, 0.6002] => median 0.60015, exact 1.5x threshold 0.900225.
  // Candidate 0.9002 has exact ratio 1.4999583... (< 1.5), which rounds to 1.5000 at 4 decimals.
  const synthetic = {
    item: { bulk_min_quantity: 50000 },
    rules: { min_prior_comparables: 2, flag_ratio_vs_prior_median: 1.5 },
    tenders: [
      {
        id: "P1",
        city: "A",
        published_at: "2025-01-01T00:00:00",
        bid_close_at: "2025-01-10T00:00:00",
        result_date: "2025-01-15",
        result_published_at: "2025-01-15T00:00:00",
        quantity: 100000,
        lot_scope: "open",
        estimated_unit_brl: 0.7,
        winning_unit_brl: 0.6001,
        pncp_srp_flag: true,
        is_price_registration_ceiling: true,
        ceiling_total_brl: 60010,
        item_cash_spent_brl: null,
      },
      {
        id: "P2",
        city: "B",
        published_at: "2025-02-01T00:00:00",
        bid_close_at: "2025-02-10T00:00:00",
        result_date: "2025-02-15",
        result_published_at: "2025-02-15T00:00:00",
        quantity: 100000,
        lot_scope: "open",
        estimated_unit_brl: 0.7,
        winning_unit_brl: 0.6002,
        pncp_srp_flag: true,
        is_price_registration_ceiling: true,
        ceiling_total_brl: 60020,
        item_cash_spent_brl: null,
      },
      {
        id: "TARGET-BELOW",
        city: "C",
        published_at: "2025-03-01T00:00:00",
        bid_close_at: "2025-03-10T00:00:00",
        result_date: "2025-03-15",
        result_published_at: "2025-03-15T00:00:00",
        quantity: 100000,
        lot_scope: "open",
        estimated_unit_brl: 0.9003,
        winning_unit_brl: 0.9002,
        pncp_srp_flag: true,
        is_price_registration_ceiling: true,
        ceiling_total_brl: 90020,
        item_cash_spent_brl: null,
      },
    ],
  };

  const res = evaluateTender(synthetic, "TARGET-BELOW");
  assert.equal(res.pre_award_bid_check.expected_median_brl, 0.60015);
  assert.equal(res.pre_award_bid_check.ratio_vs_median, 1.5);
  assert.equal(res.pre_award_bid_check.flagged, false);
  assert.equal(res.pre_award_bid_check.status, "ok");

  // 0.9003 exceeds 0.900225 and is flagged.
  assert.equal(res.pre_publication_estimate_check.flagged, true);
  assert.equal(res.pre_publication_estimate_check.status, "flagged");

  // Passing { cutoff } without stage overrides only pre_award_bid_check.
  const withPreAwardCutoff = evaluateTender(record, "SBC-2026-70-6", {
    cutoff: "2025-12-15T00:00:00",
  });
  assert.equal(withPreAwardCutoff.pre_award_bid_check.prior_count, 1);
  assert.equal(
    withPreAwardCutoff.pre_publication_estimate_check.prior_count,
    2,
  );
});
