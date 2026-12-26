"""Read the comparable CPI series from Transparency International's published workbook."""
from zipfile import ZipFile
from xml.etree import ElementTree as ET
import re


def cpi_scores(path):
    with ZipFile(path) as book:
        strings = [''.join(s.itertext()) for s in ET.fromstring(book.read("xl/sharedStrings.xml"))]
        sheet = ET.fromstring(book.read("xl/worksheets/sheet2.xml"))
    years = {}
    scores = {}
    for row in sheet.findall(".//{*}row"):
        cells = {}
        for cell in row.findall("{*}c"):
            raw = cell.findtext("{*}v")
            if raw:
                key = re.sub(r"\d", "", cell.get("r"))
                cells[key] = strings[int(raw)] if cell.get("t") == "s" else raw
        if cells.get("B") == "ISO3":
            years = {col:int(value[-4:]) for col,value in cells.items() if re.fullmatch(r"CPI [sS]core \d{4}", value.strip())}
            continue
        if years and cells.get("B"):
            iso = cells["B"]
            if iso == "KSV":
                iso = "XKX"
            for col, year in years.items():
                if cells.get(col, "").isdigit():
                    scores[iso,year] = int(cells[col])
    if len(years) != 14 or sum(year == 2025 for iso,year in scores) != 182:
        raise ValueError(f"Check CPI workbook layout: {len(years)} years, {len(scores)} scores")
    return scores
