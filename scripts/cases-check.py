"""Check every quote in data/cases.json against the source it names.

Each amount, ruling and report carries words copied from its source. This
downloads the sources and looks for those words. It also compares the two
records with the StAR Asset Recovery Watch export.

Some sources refuse scripts or are scanned images. Pass a directory with copies
saved from a browser as <source key>.txt to check those too.
"""

from html import unescape
import io
import json
from pathlib import Path
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
import zipfile

EXPORT = "https://star.worldbank.org/asset-recovery-watch-database/full-export?page&_format=xlsx"
# Some sites refuse one of these and accept the other.
AGENTS = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
    "taxdaq-cases-check",
]
saved = Path(sys.argv[1]) if len(sys.argv) > 1 else None
data = json.loads(Path("data/cases.json").read_text(encoding="utf-8"))


def get(url, agent=AGENTS[0]):
    request = urllib.request.Request(url, headers={"User-Agent": agent})
    return urllib.request.urlopen(request, timeout=120).read()


def plain(text):
    text = re.sub(r"(?s)<(script|style).*?</\1>", " ", text)
    # Marks inside a word, such as the "th" of a date, must not split it.
    text = re.sub(r"</?(sup|sub|span|b|i|em|strong|u|a|font)\b[^>]*>", "", text)
    return re.sub(r"\s+", " ", unescape(re.sub(r"<[^>]+>", " ", text)))


def open_data(url):
    """The newest daily file of the Portal da Transparência, as text."""
    page = get(url).decode("utf-8")
    year, month, day = re.findall(r'"ano" : "(\d+)", "mes" : "(\d+)", "dia" : "(\d+)"', page)[-1]
    archive = zipfile.ZipFile(io.BytesIO(get(f"{url}/{year}{month}{day}")))
    return " ".join(archive.read(name).decode("latin-1") for name in archive.namelist())


def export_rows():
    """Rows of the first sheet of the StAR export, as lists of strings."""
    archive = zipfile.ZipFile(io.BytesIO(get(EXPORT)))
    space = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
    strings = [
        "".join(node.itertext())
        for node in ET.fromstring(archive.read("xl/sharedStrings.xml")).iter(space + "si")
    ]
    rows = []
    for row in ET.fromstring(archive.read("xl/worksheets/sheet1.xml")).iter(space + "row"):
        cells = {}
        for cell in row.iter(space + "c"):
            column = re.match("[A-Z]+", cell.get("r")).group()
            value = cell.find(space + "v")
            text = "" if value is None else value.text
            cells[column] = strings[int(text)] if cell.get("t") == "s" else text
        rows.append(cells)
    names = rows[0]
    return [{names[column]: text for column, text in row.items() if column in names} for row in rows[1:]]


rows = export_rows()
quotes = {}
for record in data["cases"]:
    for amount in record["amounts"]:
        quotes.setdefault(amount["source"], []).extend(amount["quotes"])
        for ruling in amount.get("rulings", []):
            quotes.setdefault(ruling["source"], []).append(ruling["quote"])
    for report in record["reports"]:
        quotes.setdefault(report["source"], []).append(report["quote"])

failed = 0
by_script = by_copy = by_eye = 0
for key, wanted in quotes.items():
    wanted = list(dict.fromkeys(wanted))
    source = data["sources"][key]
    copy = saved / f"{key}.txt" if saved else None
    if copy and copy.exists():
        texts = [copy.read_text(encoding="utf-8")]
        how = "saved copy"
    elif source["read"] == "page":
        texts = []
        for agent in AGENTS:
            try:
                texts.append(get(source["url"], agent).decode("utf-8", "replace"))
            except OSError:
                pass
        how = "downloaded"
    elif source["read"] == "zip":
        texts = [open_data(source["url"])]
        how = "downloaded"
    elif source["read"] == "export":
        texts = [" ".join(text for row in rows for text in row.values())]
        how = "downloaded"
    else:
        by_eye += len(wanted)
        print(f"{key}: {len(wanted)} quotes not checked, source is read by {source['read']}")
        continue
    texts = [plain(text) for text in texts]
    missing = [quote for quote in wanted if not any(plain(quote) in text for text in texts)]
    failed += len(missing)
    if how == "downloaded":
        by_script += len(wanted) - len(missing)
    else:
        by_copy += len(wanted) - len(missing)
    print(f"{key}: {len(wanted) - len(missing)} of {len(wanted)} quotes found, {how}")
    for quote in missing:
        print(f"  MISSING: {quote}")

print(f"quotes found in downloaded sources: {by_script}")
print(f"quotes found in saved copies: {by_copy}")
print(f"quotes not checked: {by_eye}")

print(f"StAR export: {len(rows)} records, {len(rows[0])} columns")
print("columns that name a loss or a contract value:", [name for name in rows[0] if re.search("(?i)loss|contract", name)])
# One cell can list several returns. The same amount, to the cent, in more
# than one record may be the same money entered twice. Round amounts are left
# out because they can match by chance.
RETURNED = "Assets Returned (USD equivalent)"
holders = {}
for row in rows:
    for amount in filter(None, re.split(r",\s*", row.get(RETURNED, ""))):
        holders.setdefault(amount, set()).add(row["Case ID"])
print("records with a returned amount:", sum(bool(row.get(RETURNED)) for row in rows))
print("records with more than one returned amount in the cell:", sum("," in row.get(RETURNED, "") for row in rows))
for amount, ids in holders.items():
    if len(ids) > 1 and float(amount) % 1000:
        print(f"returned amount {amount} appears in {sorted(ids)}")
for record in data["cases"]:
    star = record["star"]
    row = next(row for row in rows if row["Case ID"] == star["id"])
    seen = {
        "stage": row.get("Stage of Asset Recovery"),
        "returned": row.get("Assets were returned"),
        "returned_usd": row.get("Assets Returned (USD equivalent)"),
        "return_date": row.get("Date of return"),
    }
    same = all((seen[name] or None) == star[name] for name in seen)
    failed += not same
    print(f"{star['id']}: {'matches' if same else 'DIFFERS FROM'} the file: {seen}")

sys.exit(1 if failed else 0)
