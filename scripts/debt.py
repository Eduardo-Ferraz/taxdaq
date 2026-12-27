"""Rebuild the debt dashboard snapshot with Python 3 and curl. No API keys."""
import csv
import datetime as dt
import io
import json
import math
import re
import subprocess
import sys
import zipfile
import xml.etree.ElementTree as ET
from collections import defaultdict
from pathlib import Path

CACHE = Path("work/debt")
TODAY = dt.date.today()
YEAR = TODAY.year
IMF = "https://api.imf.org/external/sdmx/3.0/data/dataflow/"
FED = "https://www.federalreserve.gov"
ECB = "https://www.ecb.europa.eu"
BOJ = "https://www.boj.or.jp"
RBA = "https://www.rba.gov.au"
BOC = "https://www.bankofcanada.ca"
CATALOG = json.loads(Path("data/catalog.json").read_text())
CLOCKS = json.loads(Path("data/clocks.json").read_text())


def fetch(name, url):
    path = CACHE / name
    if not path.exists() or "--cached" not in sys.argv:
        path.parent.mkdir(parents=True, exist_ok=True)
        temp = path.with_suffix(".part")
        subprocess.run(["curl", "-fsSL", "--max-time", "100", "--retry", "2",
                        "-H", "Accept: application/json" if url.startswith(IMF) else "Accept: */*",
                        "-o", str(temp), url], check=True)
        temp.replace(path)
    return path


def sdmx(name, path):
    data = json.loads(fetch(name, IMF + path).read_text())["data"]
    dims = data["structures"][0]["dimensions"]
    periods = [p["value"].replace("-M", "-") for p in dims["observation"][0]["values"]]
    out = defaultdict(dict)
    for key, series in data["dataSets"][0]["series"].items():
        country, indicator, *_ = [dim["values"][int(idx)]["id"]
                                  for idx, dim in zip(key.split(":"), dims["series"])]
        out[country][indicator] = {periods[int(k)]: float(obs[0])
                                    for k, obs in series.get("observations", {}).items()
                                    if obs[0] is not None and math.isfinite(float(obs[0]))}
    return out


def world_bank(name, unit):
    url = ("https://api.worldbank.org/v2/country/all/indicator/FI.RES.TOTL."
           + unit + f"?format=json&date={YEAR-6}:{YEAR}&per_page=5000")
    page, records = json.loads(fetch(name, url).read_text())
    assert page["pages"] == 1
    return {(r["countryiso3code"], str(r["date"])): r["value"]
            for r in records if r["value"] is not None}


def bis_rates():
    path = fetch("policy.zip", "https://data.bis.org/static/bulk/WS_CBPOL_csv_col.zip")
    out = {}
    with zipfile.ZipFile(path) as archive:
        rows = csv.reader(io.TextIOWrapper(archive.open(archive.namelist()[0])))
        dates = [(i, day) for i, day in enumerate(next(rows))
                 if re.fullmatch(r"\d{4}-\d\d-\d\d", day) and "1993" <= day <= str(TODAY)]
        for row in rows:
            if row[0] == "D":
                out[row[2]] = {day: float(row[i]) for i, day in dates if row[i] and math.isfinite(float(row[i]))}
    url = "https://data-api.ecb.europa.eu/service/data/FM/D.U2.EUR.4F.KR.DFR.LEV?format=csvdata&startPeriod=2024-09-01"
    with fetch("ecb_rate", url).open() as data:
        for r in csv.DictReader(data):
            if "2024-09-18" <= r["TIME_PERIOD"] <= str(TODAY) and r["OBS_VALUE"]:
                out["XM"][r["TIME_PERIOD"]] = float(r["OBS_VALUE"])
    return out


def bis_prices():
    path = fetch("cpi.zip", "https://data.bis.org/static/bulk/WS_LONG_CPI_csv_col.zip")
    with zipfile.ZipFile(path) as archive:
        rows = csv.reader(io.TextIOWrapper(archive.open(archive.namelist()[0])))
        dates = [(i, day) for i, day in enumerate(next(rows))
                 if re.fullmatch(r"\d{4}-\d\d", day) and str(YEAR-10) <= day <= str(TODAY)]
        return {r[2]: [[d, round(float(r[i]), 3)] for i, d in dates
                       if r[i] and math.isfinite(float(r[i]))]
                for r in rows if r[0] == "M" and r[4] == "771"}


def archive(bank, year, url):
    return fetch(f"history/{bank}{year}", url).read_text(errors="replace")


def announcements():
    # Keep the release date separate from the effective date of a new rate.
    meetings = defaultdict(dict)
    fed = meetings["US"]
    calendar = fetch("fed", FED + "/monetarypolicy/fomccalendars.htm").read_text()
    for path, day in re.findall(r'href="(/newsevents/pressreleases/monetary(\d{8})[a-z].htm)">HTML', calendar):
        fed[dt.datetime.strptime(day, "%Y%m%d").date().isoformat()] = FED + path
    for year in range(1994, int(min(fed)[:4])):
        html = archive("fed", year, FED + f"/monetarypolicy/fomchistorical{year}.htm")
        for path, kind in re.findall(r'href="([^"#]+)">(Minutes|Statement)</a>', html, re.I):
            # Before 2000 a no-change meeting often only has minutes.
            if year >= 2000 and kind == "Minutes":
                continue
            day = dt.datetime.strptime(re.search(r"\d{8}", path)[0], "%Y%m%d").date().isoformat()
            if kind == "Statement" or day not in fed:
                fed[day] = FED + path
    for year in range(1999, YEAR + 1):
        html = archive("ecb", year, ECB + f"/press/govcdec/mopo/{year}/html/index_include.en.html")
        for day, path in re.findall(r'<dt isoDate="([\d-]+)">[^<]*<div[^>]*>[^<]+</div></dt><dd><div class="title"><a href="(/press/[^"]+)"[^>]*>Monetary policy decisions', html, re.I):
            meetings["XM"][day] = ECB + path
    for year in range(2016, YEAR + 1):
        html = archive("au", year, RBA + f"/monetary-policy/int-rate-decisions/{year}/")
        for path, label in re.findall(r'href="(/media-releases/[^"]+)">(\d+ \w+ \d{4})', html):
            meetings["AU"][dt.datetime.strptime(label, "%d %B %Y").date().isoformat()] = RBA + path
        html = archive("jp", year, BOJ + f"/en/mopo/mpmdeci/mpr_{year}/index.htm")
        for path, day in re.findall(r'href="(/en/mopo/mpmdeci/[^"]*/k(\d{6})[a-z]?\.[a-z]+)">(?:Statement on Monetary Policy|Change in the Guideline|Changes in the Monetary Policy Framework|New Framework for Strengthening|Enhancement of Monetary Easing|Introduction of|Strengthening Monetary Easing|Strengthening the Framework|Further Effective and Sustainable|Further Enhancement)', html, re.I):
            meetings["JP"][dt.datetime.strptime(day, "%y%m%d").date().isoformat()] = BOJ + path
    html = fetch("ca", BOC + "/core-functions/monetary-policy/key-interest-rate/").read_text()
    for path, day in re.findall(r'href="(https://www.bankofcanada.ca/\d+/\d+/fad-press-release-([\d-]+)/)"', html):
        meetings["CA"][day] = path
    index = fetch("casitemap", BOC + "/sitemap.xml").read_text()
    for filename in re.findall(r"/(wp-sitemap-posts-post-\d+.xml)", index):
        posts = fetch("history/" + filename, BOC + "/" + filename).read_text()
        for path, day in re.findall(r"<loc>(https://www.bankofcanada.ca/\d+/\d+/fad-press-release-([\d-]+)/)</loc>", posts):
            meetings["CA"][day] = path
    meetings["CA"].update({
        "2010-03-02": BOC + "/2010/03/maintains-overnight-rate-target-reiterates-conditional-commitment-2/",
        "2020-03-13": BOC + "/2020/03/bank-of-canada-lowers-overnight-rate-target-to-%c2%be-percent/",
        "2020-03-27": BOC + "/2020/03/press-release-2020-03-27/",
    })
    return meetings


def monetary(rates):
    out = {}
    for code, entries in announcements().items():
        # Match the announcement to a subsequent effective rate only inside the
        # implementation window. Never present a missing observation as a hold.
        series = rates[code]
        rows = []
        for day, link in sorted(entries.items()):
            if day > str(TODAY):
                continue
            end = dt.date.fromisoformat(day) + dt.timedelta(days={"XM": 7, "JP": 3, "CA": 3}.get(code, 1))
            values = [series[date] for date in sorted(series) if day <= date <= str(end)]
            rate = values[-1] if values and (str(end) <= max(series) or values[0] != values[-1]) else None
            rows.append([day, rate, link])
        out[code] = rows
    voting = "https://www.bankofengland.co.uk/-/media/boe/files/monetary-policy-summary-and-minutes/mpcvoting.xlsx"
    out["GB"] = []
    with zipfile.ZipFile(fetch("uk.xlsx", voting)) as z:
        for row in ET.fromstring(z.read("xl/worksheets/sheet1.xml")).findall(".//{*}row"):
            cols = {c.get("r")[0]: c.findtext("{*}v") for c in row.findall("{*}c")[:3]}
            if (cols.get("B") or "").isdigit() and int(cols["B"]) > 35000 and cols.get("C"):
                date = dt.date(1899, 12, 30) + dt.timedelta(days=int(cols["B"]))
                out["GB"].append([str(date), round(float(cols["C"]) * 100, 3), voting])
    history = json.loads(fetch("copom", "https://www.bcb.gov.br/api/servico/sitebcb/historicotaxasjuros").read_text())
    out["BR"] = sorted([r["DataReuniaoCopom"][:10], r["MetaSelic"], int(r["NumeroReuniaoCopom"])]
                       for r in history["conteudo"] if r["DataReuniaoCopom"][:10] <= str(TODAY))
    assert len(out["BR"]) >= 280 and len(out["US"]) > 240 and len(out["XM"]) > 200
    return out


# The clock can be denominated in USD even where households use local money.
LOCAL_UNITS = dict(pair.split(":") for pair in """
AF:AFN AL:ALL DZ:DZD AD:EUR AW:AWG BH:BHD BY:BYN BJ:XOF BM:BMD BA:BAM BN:BND
BG:EUR BI:BIF KY:KYD CF:XAF KM:KMF HR:EUR CY:EUR DJ:DJF DM:XCD ER:ERN ET:ETB
FO:DKK PF:XPF GI:GIP GL:DKK GW:XOF HT:HTG IN:INR IR:IRR IQ:IQD JO:JOD KP:KPW
KW:KWD LB:LBP LR:LRD LY:LYD MO:MOP MC:EUR MM:MMK NP:NPR NC:XPF MK:MKD OM:OMR
PS:ILS QA:QAR RU:RUB KN:XCD VC:XCD SM:EUR ST:STN SA:SAR SL:SLE SO:SOS SD:SDG
SY:SYP TJ:TJS TZ:TZS TM:TMT TV:AUD AE:AED UZ:UZS VE:VES YE:YER ZW:ZWG CW:XCG
IM:GBP ME:EUR MF:EUR RS:RSD SX:XCG SS:SSP XK:EUR VA:EUR TW:TWD
""".split())


def dollar_rates():
    er = sdmx("er", "IMF.STA/ER/+/*.XDC_USD.EOP_RT.M?startPeriod=2015-01")
    euro = "https://data-api.ecb.europa.eu/service/data/EXR/M.USD.EUR.SP00.E?format=csvdata&startPeriod=2015-01"
    with fetch("eur", euro).open() as f:
        euros = [[row["TIME_PERIOD"], round(1 / float(row["OBS_VALUE"]), 7)]
                 for row in csv.DictReader(f) if row["OBS_VALUE"] and row["TIME_PERIOD"] >= str(YEAR-10)]
    out = {}
    # Use one currency throughout the historical series, including for euro
    # adopters, and avoid crossing known redenominations.
    first = {"SL": "2022-07", "VE": "2021-10", "ZW": "2024-04", "ST": "2018-01",
             "SX": "2025-04", "CW": "2025-04", "SY": "2026-01"}
    for code, meta in CATALOG.items():
        unit = LOCAL_UNITS.get(code, CLOCKS.get(code, {}).get("currency", "USD"))
        if unit == "EUR":
            out[code] = dict(unit=unit, rows=euros, source="ECB")
            continue
        iso = {"NZD": "NZL", "DKK": "DNK", "AUD": "AUS", "GBP": "GBR", "ILS":"ISR"}.get(unit, meta["iso3"])
        start = max(str(YEAR-10), first.get(code, ""))
        values = [[m, round(v, 7)] for m, v in sorted(er.get(iso, {}).get("XDC_USD", {}).items())
                  if start <= m <= str(TODAY) and v > 0] if unit != "USD" else []
        out[code] = dict(unit=unit, rows=values, source="IMF")
    ptax = fetch("ptax", f"https://api.bcb.gov.br/dados/serie/bcdata.sgs.1/dados?formato=json&dataInicial=01/01/{YEAR-9}")
    br = [(dt.datetime.strptime(d["data"], "%d/%m/%Y").date().isoformat(), float(d["valor"]))
          for d in json.loads(ptax.read_text())]
    with fetch("fred", "https://fred.stlouisfed.org/graph/fredgraph.csv?id=DTWEXBGS").open() as f:
        us = [(d["observation_date"], float(d["DTWEXBGS"])) for d in csv.DictReader(f)
              if d["DTWEXBGS"] not in ("", ".")]
    for code, series, source in [("BR", br, "BCB"), ("US", us, "Fed")]:
        monthly = {}
        for day, value in sorted(series):
            if str(YEAR-10) <= day <= str(TODAY):
                monthly[day[:7]] = [day, value]
        rows = list(monthly.values())
        assert len(rows) >= 100
        # Compare the last release with the last trading day on or before
        # the same date last year, not the end of the prior calendar month.
        start = str(int(rows[-1][0][:4])-1)+rows[-1][0][4:]
        previous = max((day, v) for day, v in series if day <= start)
        out[code].update(rows=rows, prior=previous, source=source)
    return out


def housing_stock():
    url = ("https://olinda.bcb.gov.br/olinda/servico/MercadoImobiliario/versao/v1/odata/mercadoimobiliario"
           "?%24format=text%2Fcsv&%24filter=startswith%28Info%2C%27credito_estoque_indexador_pf%27%29")
    by_date = defaultdict(dict)
    with fetch("housing", url).open() as f:
        for row in csv.DictReader(f):
            match = re.fullmatch("credito_estoque_indexador_pf_(tr|ipca|prefixado|outros)_br", row["Info"])
            if match:
                by_date[row["Data"]][match[1]] = round(float(row["Valor"].replace(",", ".")), 2)
    date = max(day for day, values in by_date.items() if len(values) == 4 and day <= str(TODAY))
    return dict(date=date, amounts=by_date[date])


def brazil_credit():
    # SGS balances are in millions of reais. Use one common month across all series.
    series = {"total": 20541, "mortgage": 20612, "personal": 20580, "card": 20590,
              "rural": 20609, "auto": 20581, "overdraft": 20573, "revolving": 20587,
              "installment": 20588, "noInterest": 20589}
    by_month = defaultdict(dict)
    for key, number in series.items():
        url = f"https://api.bcb.gov.br/dados/serie/bcdata.sgs.{number}/dados/ultimos/6?formato=json"
        for row in json.loads(fetch(f"credit-{number}", url).read_text()):
            month = dt.datetime.strptime(row["data"], "%d/%m/%Y").strftime("%Y-%m")
            by_month[month][key] = round(float(row["valor"]) * 1_000_000)
    month = max(m for m, values in by_month.items() if len(values) == len(series) and m <= str(TODAY))
    balances = by_month[month]
    card = {key: balances.pop(key) for key in ("noInterest", "installment", "revolving")}
    # Independently rounded series may differ by up to two million reais.
    assert abs(sum(card.values()) - balances["card"]) <= 2_000_000
    total = balances.pop("total")
    balances["other"] = total - sum(balances.values())
    assert min(balances.values()) >= 0 and total > 0
    return dict(month=month, total=total, balances=balances, card=card, series=series)


def us_credit():
    site = "https://www.newyorkfed.org"
    index = fetch("ny-households", site + "/householdcredit/hhdc-iframe").read_text()
    path, quarter = re.search(r'href="(/medialibrary/interactives/householdcredit/data/xls/HHD_C_Report_(\d{4}Q[1-4])(?:\.xlsx)?)"', index).groups()
    with zipfile.ZipFile(fetch(f"ny-{quarter}.xlsx", site + path)) as archive:
        strings = ["".join(item.itertext()) for item in ET.fromstring(archive.read("xl/sharedStrings.xml"))]
        sheet = ET.fromstring(archive.read("xl/worksheets/sheet2.xml"))
        rows = {}
        for row in sheet.findall(".//{*}row"):
            cells = {}
            for cell in row.findall("{*}c"):
                value = cell.findtext("{*}v")
                if value is not None:
                    cells[cell.get("r")[0]] = strings[int(value)] if cell.get("t") == "s" else value
            rows[row.get("r")] = cells
    assert rows["2"]["A"] == "Trillions of $"
    assert [rows["4"][key] for key in "BCDEFGH"] == [
        "Mortgage", "HE Revolving", "Auto Loan", "Credit Card", "Student Loan", "Other", "Total"]
    period = quarter[2:4] + ":" + quarter[4:]
    row = next(r for r in rows.values() if r.get("A") == period)
    keys = ["mortgage", "heloc", "auto", "card", "student", "other"]
    balances = {key: round(float(row[col]) * 1e12) for key, col in zip(keys, "BCDEFG")}
    total = round(float(row["H"]) * 1e12)
    assert sum(balances.values()) == total and min(balances.values()) >= 0 and total > 0
    month = quarter[:4] + "-" + str(int(quarter[-1]) * 3).zfill(2)
    return dict(month=month, total=total, balances=balances, source=site + path)


def main():
    fx = dollar_rates()
    weo = sdmx("weo", "IMF.RES/WEO/+/*.GGXWDG_NGDP+NGDP+NGDPD+PCPIPCH+GGXCNL_NGDP+NGDP_RPCH.A?startPeriod=2014")
    cpi = sdmx("cpi_all", "IMF.STA/CPI/+/*.CPI._T.YOY_PCH_PA_PT.M?startPeriod=2015-01")
    reserve = world_bank("wb", "CD")
    months = world_bank("reserves", "MO")
    prices_bis = bis_prices()
    rates = bis_rates()
    decisions = monetary(rates)
    countries = {}
    banks = {}
    for bank, series in rates.items():
        if not series:
            continue
        changes = []
        for date, value in sorted(series.items()):
            if date >= "2014" and (not changes or value != changes[-1][1]):
                changes.append([date, value])
        if changes:
            banks[bank] = dict(asOf=max(series), rates=changes, decisions=decisions.get(bank, []))
    banks["BR"].update(asOf=decisions["BR"][-1][0], rates=[x[:2] for x in decisions["BR"] if x[0] >= "2014"])
    for code, meta in CATALOG.items():
        iso = meta["iso3"]
        macro = weo.get(iso, {})
        cur = CLOCKS.get(code, {}).get("currency", "USD")
        # Use USD for countries without an identified national unit or where
        # a redenomination would otherwise distort the comparison.
        if code in ("SL", "ZW", "VE", "BG", "HR"):
            cur = "USD"
        annual = {}
        for year in map(str, range(YEAR-11, YEAR+3)):
            row = [macro.get(indicator, {}).get(year) for indicator in
                   ("GGXWDG_NGDP", "NGDPD" if cur == "USD" else "NGDP", "GGXCNL_NGDP", "NGDP_RPCH", "PCPIPCH")]
            if any(x is not None for x in row):
                annual[year] = row
        reserves = [[yr, round(v), round(months[iso, yr], 2) if (iso, yr) in months else None]
                    for (i, yr), v in sorted(reserve.items()) if i == iso]
        prices = [[date, round(val, 3)] for date, val in sorted(cpi.get(iso, {}).get("CPI", {}).items())
                  if str(YEAR-10) <= date <= str(TODAY)]
        price_source = "IMF"
        if prices_bis.get(code) and (not prices or prices_bis[code][-1][0] > prices[-1][0]):
            prices = prices_bis[code]
            price_source = "BIS"
        bank = "XM" if code in "AT BE BG HR CY EE FI FR DE GR IE IT LV LT LU MT NL PT SK SI ES".split() else code
        countries[code] = dict(annual=annual, fx=fx[code], currency=cur, cpi=prices, priceSource=price_source, reserves=reserves, bank=bank)
    countries["BR"]["housing"] = housing_stock()
    countries["BR"]["credit"] = brazil_credit()
    countries["US"]["credit"] = us_credit()
    assert sum(str(YEAR) in c["annual"] for c in countries.values()) >= 170
    assert sum(bool(c["cpi"]) for c in countries.values()) >= 145
    print("Decision archives", {k: len(v) for k, v in decisions.items()})
    payload = dict(date=str(TODAY), countries=countries, banks=banks)
    Path("data/debt.json").write_text(json.dumps(payload, separators=(",", ":"), allow_nan=False) + "\n")


if __name__ == "__main__":
    main()
