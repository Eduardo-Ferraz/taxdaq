#!/usr/bin/env python3
"""Rebuild and audit the annual tax baselines used by data/clocks.json.

Run from the repository root: python3 scripts/audit-baselines.py
Inputs are the downloaded source files in work/ plus checked-in data JSON.
Writes a machine-readable row audit and summary to work/.
"""
import csv, json, collections
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / "work"
DATA = ROOT / "data"
YEARS = range(2015, 2026)
PRIORITY = ("oecd", "grd", "taxwb")


def index_wb(path):
    raw = json.loads(path.read_text(encoding="utf-8"))[1]
    return {
        (r["countryiso3code"], int(r["date"])): r["value"]
        for r in raw
        if r.get("countryiso3code") and r.get("value") is not None
    }


def load_sources():
    sources = {k: {} for k in PRIORITY}
    with (WORK / "ratios").open(encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            if (
                r.get("STANDARD_REVENUE") == "_T"
                and r.get("MEASURE") == "TAX_REV"
                and r.get("SECTOR") == "S13"
                and r.get("UNIT_MEASURE") == "PT_B1GQ"
            ):
                try:
                    sources["oecd"][(r["REF_AREA"], int(r["TIME_PERIOD"]))] = float(
                        r["OBS_VALUE"]
                    )
                except (ValueError, TypeError):
                    pass
    with (WORK / "grd").open(encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            try:
                sources["grd"][
                    (r["Code"].replace("OWID_KOS", "XKX"), int(r["Year"]))
                ] = float(r["Taxes including social contributions"])
            except (ValueError, TypeError, KeyError):
                pass
    for (iso, year), val in index_wb(WORK / "taxwb").items():
        sources["taxwb"][(iso, year)] = float(val)
    return sources


def load_oecd_amounts():
    out = {}
    # amounts carries the S13 total; levels is the separate government-level series.
    with (WORK / "amounts").open(encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            if (
                r.get("MEASURE") != "TAX_REV"
                or r.get("SECTOR") != "S13"
                or r.get("STANDARD_REVENUE") != "_T"
                or r.get("CTRY_SPECIFIC_REVENUE") != "_T"
                or r.get("UNIT_MEASURE") != "XDC"
            ):
                continue
            try:
                out[(r["REF_AREA"], int(r["TIME_PERIOD"]))] = (
                    round(float(r["OBS_VALUE"]) * 10 ** int(r["UNIT_MULT"])),
                    r.get("CURRENCY"),
                )
            except (ValueError, TypeError):
                pass
    return out


def main():
    catalog = json.loads((DATA / "catalog.json").read_text())
    clocks = json.loads((DATA / "clocks.json").read_text())
    gdp = index_wb(WORK / "gdp")
    pop = index_wb(WORK / "pop")
    src = load_sources()
    direct = load_oecd_amounts()
    rows = []
    issues = []
    chosen_counts = collections.Counter()
    coverage = collections.Counter()
    for code, meta in sorted(catalog.items()):
        iso = meta["iso3"]
        for year in YEARS:
            choices = [(s, src[s].get((iso, year))) for s in PRIORITY]
            chosen = next(
                ((s, v) for s, v in choices if v is not None and v > 0), (None, None)
            )
            source, ratio = chosen
            gd = gdp.get((iso, year))
            population = pop.get((iso, year))
            # Mirror world.py's intermediate two-decimal per-capita rounding exactly.
            calc = (
                round(
                    population
                    * round(round(ratio, 5) * 0.01 * round(gd, 5) / population, 2)
                )
                if ratio is not None and gd is not None and population
                else None
            )
            published = meta.get("fallback", {}).get(str(year))
            actual = int(published[0]) if published else None
            src_actual = published[1] if published else None
            checks = []
            if source and (gd is None or gd <= 0):
                checks.append("missing_or_nonpositive_WB_GDP")
            if source and (population is None or population <= 0):
                checks.append("missing_or_nonpositive_WB_population")
            if source and published is None:
                checks.append("source_observation_not_in_catalog_fallback")
            if published and not source:
                checks.append("catalog_baseline_has_no_source_row")
            if published and src_actual != source:
                checks.append("catalog_source_priority_mismatch")
            # Replicate scripts/world.py, including the five-decimal input rounding.
            if published and calc is not None and abs(actual - calc) > 1:
                checks.append("amount_reconstruction_mismatch")
            if ratio is not None and not (0 < ratio < 100):
                checks.append("tax_share_outside_0_100pct")
            # Compare the selected baseline stored in the visible clock, including year/source/population.
            clock = clocks.get(code)
            clock_check = None
            if clock and code != "BR" and int(clock.get("year", 0)) == year:
                clock_check = {
                    "clock_total": clock.get("total"),
                    "clock_source": clock.get("source"),
                    "clock_pop": clock.get("population"),
                }
                if clock.get("source") != source:
                    checks.append("clock_source_mismatch")
                # Direct OECD clocks use the XDC total amount extract, not the percentage × WB GDP fallback.
                raw = direct.get((iso, year)) if source == "oecd" else None
                expected = raw[0] if raw else (published[0] if published else calc)
                tol = 1e-8 if raw else 5e-5
                if expected is not None and abs(clock.get("total", 0) - expected) > max(
                    1, abs(expected) * tol
                ):
                    checks.append("clock_amount_mismatch")
                # clocks use the latest catalog population when the exact year has none.
                expected_pop = population or meta.get("pop", {}).get(str(year))
                if expected_pop is None:
                    available = meta.get("pop", {})
                    if available:
                        expected_pop = available[max(available, key=int)]
                if expected_pop is not None and clock.get("population") != expected_pop:
                    checks.append("clock_population_mismatch")
                if source != "oecd" and clock.get("currency") != "USD":
                    checks.append("fallback_clock_currency_not_USD")
            if source:
                chosen_counts[source] += 1
            if published:
                coverage["catalog_baseline_years"] += 1
            if checks:
                issues.append(
                    {"code": code, "iso3": iso, "year": year, "issues": checks}
                )
            rows.append(
                {
                    "code": code,
                    "iso3": iso,
                    "year": year,
                    "selected_source": source,
                    "source_tax_pct_gdp": ratio,
                    "world_bank_gdp_current_usd": gd,
                    "reconstructed_usd": calc,
                    "catalog_baseline_usd": actual,
                    "catalog_source": src_actual,
                    "world_bank_population": population,
                    "clock_selected": clock_check,
                    "issues": ";".join(checks),
                }
            )
    # Clocks have a single selected recent baseline. The BR clock is a purpose-built national estimate override.
    clock_rows = []
    for code, c in sorted(clocks.items()):
        if code == "BR":
            br = json.loads((DATA / "BR.json").read_text())
            br_clock_raw = direct.get((catalog["BR"]["iso3"], int(c["year"])))
            br_issues = []
            if (br["year"], br["total"], br["population"], br["taxGDP"]) != (
                2025,
                4127232000000,
                213421037,
                32.4,
            ):
                br_issues.append("BR_check_Treasury_IBGE_release")
            if any(
                abs(sum(v[1] for v in br[k]) - br["total"]) > 1000000
                for k in ("levels", "categories")
            ):
                br_issues.append("BR_aggregate_mismatch")
            if not br_clock_raw:
                br_issues.append("BR_clock_missing_direct_OECD_XDC_total")
            elif abs(br_clock_raw[0] - c.get("total", 0)) > max(
                1, abs(br_clock_raw[0]) * 1e-8
            ):
                br_issues.append("BR_clock_total_vs_OECD_XDC_mismatch")
            if (
                br_clock_raw
                and br_clock_raw[1]
                and c.get("currency")
                != {
                    "BB": {"BOB": "BBD"},
                    "BZ": {"BBD": "BZD"},
                    "BO": {"BZD": "BOB"},
                    "MR": {"MRO": "MRU"},
                    "ZM": {"ZMK": "ZMW"},
                }
                .get("BR", {})
                .get(br_clock_raw[1], br_clock_raw[1])
            ):
                br_issues.append("BR_clock_currency_vs_OECD_XDC_mismatch")
            clock_rows.append(
                {
                    "code": "BR",
                    "year": c.get("year"),
                    "source": c.get("source"),
                    "clock_amount": c.get("total"),
                    "override_amount": br.get("total"),
                    "amount_delta": c.get("total", 0) - br.get("total", 0),
                    "population": c.get("population"),
                    "override_population": br.get("population"),
                    "override_year": br.get("year"),
                    "override_basis": br.get("taxNote"),
                    "issues": ";".join(br_issues),
                }
            )
            continue
        year = int(c["year"])
        meta = catalog.get(code, {})
        fb = meta.get("fallback", {}).get(str(year))
        issues2 = []
        if not fb and c.get("source") != "oecd":
            issues2.append("clock_year_missing_from_catalog_fallback")
        if fb and fb[1] != c.get("source"):
            issues2.append("clock_source_vs_catalog_mismatch")
        if (
            fb
            and c.get("source") != "oecd"
            and abs(fb[0] - c.get("total", 0)) > max(1, abs(fb[0]) * 1e-8)
        ):
            issues2.append("clock_total_vs_catalog_mismatch")
        if c.get("source") == "oecd":
            raw = direct.get((meta.get("iso3"), year))
            if raw is None:
                issues2.append("clock_missing_direct_OECD_XDC_total")
            elif abs(raw[0] - c.get("total", 0)) > max(1, abs(raw[0]) * 1e-8):
                issues2.append("clock_total_vs_OECD_XDC_mismatch")
            elif raw[1] and c.get("currency") != {
                "BB": {"BOB": "BBD"},
                "BZ": {"BBD": "BZD"},
                "BO": {"BZD": "BOB"},
                "MR": {"MRO": "MRU"},
                "ZM": {"ZMK": "ZMW"},
            }.get(code, {}).get(raw[1], raw[1]):
                issues2.append("clock_currency_vs_OECD_XDC_mismatch")
        if c.get("popYear") is not None and int(c["popYear"]) != year:
            issues2.append("population_year_mismatch")
        clock_rows.append(
            {
                "code": code,
                "year": year,
                "source": c.get("source"),
                "clock_amount": c.get("total"),
                "catalog_amount": fb[0] if fb else None,
                "population": c.get("population"),
                "population_year": c.get("popYear"),
                "issues": ";".join(issues2),
            }
        )
        if issues2:
            issues.append({"code": code, "year": year, "issues": issues2})
    out = WORK / "baseline-audit.csv"
    with out.open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=rows[0].keys())
        w.writeheader()
        w.writerows(rows)
    with (WORK / "baseline-clock-audit.csv").open(
        "w", encoding="utf-8", newline=""
    ) as f:
        fields = list(dict.fromkeys(k for row in clock_rows for k in row.keys()))
        w = csv.DictWriter(f, fieldnames=fields)
        w.writeheader()
        w.writerows(clock_rows)
    summary = {
        "catalog_countries": len(catalog),
        "clock_count": len(clocks),
        "non_brazil_clocks": len(clocks) - 1,
        "rows_audited": len(rows),
        "baseline_years_in_catalog": coverage["catalog_baseline_years"],
        "source_observations_by_priority": dict(chosen_counts),
        "clock_rows_with_issues": sum(bool(r.get("issues")) for r in clock_rows),
        "source_or_reconstruction_issues": len(issues),
        "issues": issues,
        "source_semantics": {
            "oecd": "OECD total taxes, S13, % GDP; includes social contributions",
            "grd": "UNU-WIDER/OWID taxes incl. social contributions, % GDP",
            "taxwb": "World Bank GC.TAX.TOTL.GD.ZS, central government tax revenue, % GDP; not general government and omits social contributions",
        },
        "calculation": "fallback USD = source tax % GDP / 100 × World Bank NY.GDP.MKTP.CD (current US$), using five-decimal source values, per-capita cents and whole dollars; direct OECD clocks instead use OECD general-government XDC totals with UNIT_MULT applied. Population is WB SP.POP.TOTL at clock year when present, otherwise latest catalog year.",
        "coverage_note": "Audit window 2015–2025, 220 catalog economies × 11 years = 2,420 rows, plus all 189 selected clocks including Brazil and the distinct 2025 Brazil Treasury profile override. Local source dumps: OECD ratios and amounts, OWID/UNU-WIDER grd, WB taxwb, gdp, pop.",
    }
    (WORK / "baseline-audit-summary.json").write_text(
        json.dumps(summary, indent=2) + "\n"
    )
    print(json.dumps({k: v for k, v in summary.items() if k != "issues"}, indent=2))


if __name__ == "__main__":
    main()
