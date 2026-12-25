#!/usr/bin/env python3
"""
Download the Oyo State polling-unit directory from Nigeria 2.0 and create a
Word document grouped by LGA and ward.

Install:
    pip install requests beautifulsoup4 python-docx

Run:
    python extract_oyo_polling_units.py

The script checks the extracted total against the gateway's stated 6,390.
It preserves the source's polling-unit names and INEC codes.
"""
import re
import sys
import time
from urllib.parse import urljoin

import requests
from bs4 import BeautifulSoup
from docx import Document
from docx.shared import Inches, Pt
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.section import WD_SECTION

BASE = "https://nigeria2.com"
GATEWAY = BASE + "/states/oyo/polling-units"
EXPECTED_TOTAL = 6390
HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; OyoPollingUnitResearch/1.0)"}
SESSION = requests.Session()
SESSION.headers.update(HEADERS)

def get_soup(url):
    response = SESSION.get(url, timeout=45)
    response.raise_for_status()
    return BeautifulSoup(response.text, "html.parser")

def clean(text):
    return re.sub(r"\s+", " ", text or "").strip()

def extract_lga_links(soup):
    found = {}
    for a in soup.find_all("a", href=True):
        href = urljoin(BASE, a["href"])
        label = clean(a.get_text(" ", strip=True))
        if re.search(r"/states/oyo/polling-units/\d+-[^/]+/?$", href):
            found[href] = label
    return list(found.items())

def parse_lga(url, label):
    soup = get_soup(url)
    # Get the LGA title from the page heading, not from the gateway's summary.
    h1 = soup.find("h1")
    lga_name = clean(h1.get_text(" ", strip=True)) if h1 else label
    ward_rows = []
    current_ward = None
    seen_codes = set()

    # The directory page renders ward headings followed by ordered polling-unit
    # lists. Codes are the stable identifier used to associate each unit.
    for node in soup.find_all(["h2", "h3", "li"]):
        if node.name in ("h2", "h3"):
            heading = clean(node.get_text(" ", strip=True))
            if heading and "polling units" in heading.lower():
                current_ward = heading
            elif heading and "ward" in heading.lower():
                current_ward = heading
        elif node.name == "li":
            text = clean(node.get_text(" ", strip=True))
            match = re.search(r"\b(\d{2}/\d{2}/\d{2}/\d{3})\b", text)
            if not match:
                continue
            code = match.group(1)
            if code in seen_codes:
                continue
            seen_codes.add(code)
            # Usually the polling-unit name is the linked text in the list item.
            links = [clean(a.get_text(" ", strip=True)) for a in node.find_all("a")]
            name = next((x for x in links if x and not re.fullmatch(r"\d{2}/\d{2}/\d{2}/\d{3}", x)), "")
            if not name:
                name = re.sub(r"^\d+[\.)]?\s*", "", text)
                name = clean(name.replace(code, ""))
            parts = code.split("/")
            ward_code = "/".join(parts[:3])
            ward_name = current_ward or f"Ward {parts[2]} ({ward_code})"
            ward_rows.append({
                "lga": lga_name, "ward": ward_name,
                "ward_code": ward_code, "name": name, "code": code
            })

    # Fallback: some page templates use paragraphs/list-like divs rather than li.
    if not ward_rows:
        text = soup.get_text("\n", strip=True)
        for line in text.splitlines():
            m = re.search(r"(\d{2}/\d{2}/\d{2}/\d{3})\s+(.+)", clean(line))
            if m and m.group(1) not in seen_codes:
                code, name = m.group(1), clean(m.group(2))
                parts = code.split("/")
                ward_rows.append({
                    "lga": lga_name,
                    "ward": f"Ward {parts[2]} ({'/'.join(parts[:3])})",
                    "ward_code": "/".join(parts[:3]),
                    "name": name, "code": code
                })
                seen_codes.add(code)
    return lga_name, ward_rows

def main():
    print("Opening Oyo State gateway...")
    gateway_soup = get_soup(GATEWAY)
    lgas = extract_lga_links(gateway_soup)
    if not lgas:
        raise RuntimeError("Could not find LGA links. The website layout may have changed.")

    all_rows = []
    lga_totals = []
    for i, (url, label) in enumerate(lgas, 1):
        print(f"[{i}/{len(lgas)}] Extracting {label}...")
        name, rows = parse_lga(url, label)
        all_rows.extend(rows)
        lga_totals.append((name, len(rows)))
        time.sleep(0.35)  # Be considerate to the source website.

    # Deduplicate by INEC code, retaining first occurrence.
    unique = {}
    for row in all_rows:
        unique.setdefault(row["code"], row)
    rows = list(unique.values())

    doc = Document()
    sec = doc.sections[0]
    sec.top_margin = Inches(0.65)
    sec.bottom_margin = Inches(0.65)
    sec.left_margin = Inches(0.7)
    sec.right_margin = Inches(0.7)

    styles = doc.styles
    styles["Normal"].font.name = "Arial"
    styles["Normal"].font.size = Pt(9)

    title = doc.add_heading("OYO STATE POLLING UNITS", 0)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p = doc.add_paragraph("Complete directory grouped by Local Government Area and electoral ward")
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p = doc.add_paragraph(
        f"Source: Nigeria 2.0 | Source gateway: {GATEWAY}\n"
        f"Extracted polling-unit records: {len(rows):,} | LGAs discovered: {len(lgas)}"
    )
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER

    doc.add_paragraph(
        "Data note: This document reproduces the polling-unit directory published by "
        "Nigeria 2.0. It is not an independent certification of the current INEC register."
    )

    # Keep LGA ordering as discovered on the gateway; ward order follows page order.
    grouped = {}
    for row in rows:
        grouped.setdefault(row["lga"], {}).setdefault(
            (row["ward_code"], row["ward"]), []
        ).append(row)

    for lga_name, wards in grouped.items():
        doc.add_heading(lga_name, level=1)
        for (ward_code, ward_name), units in wards.items():
            doc.add_heading(f"{ward_name} — {ward_code}", level=2)
            table = doc.add_table(rows=1, cols=3)
            table.style = "Light Shading Accent 1"
            hdr = table.rows[0].cells
            hdr[0].text = "S/N"
            hdr[1].text = "Polling Unit"
            hdr[2].text = "INEC Code"
            for n, unit in enumerate(units, 1):
                cells = table.add_row().cells
                cells[0].text = str(n)
                cells[1].text = unit["name"]
                cells[2].text = unit["code"]
        doc.add_paragraph()

    doc.add_heading("Extraction summary", level=1)
    summary = doc.add_table(rows=1, cols=2)
    summary.style = "Light Shading Accent 1"
    summary.rows[0].cells[0].text = "Local Government Area"
    summary.rows[0].cells[1].text = "Records extracted"
    for name, count in lga_totals:
        cells = summary.add_row().cells
        cells[0].text = name
        cells[1].text = str(count)
    cells = summary.add_row().cells
    cells[0].text = "TOTAL (deduplicated)"
    cells[1].text = str(len(rows))

    output = "Oyo_State_Polling_Units_Nigeria2.docx"
    doc.save(output)
    print(f"\nSaved: {output}")
    print(f"Unique polling-unit codes extracted: {len(rows):,}")
    if len(rows) != EXPECTED_TOTAL:
        print(
            f"WARNING: Gateway states {EXPECTED_TOTAL:,} records, but this run "
            f"extracted {len(rows):,}. Review the site layout or missing pages "
            "before treating the document as complete."
        )
        sys.exit(2)
    print("SUCCESS: Extracted count matches the gateway's stated total.")

if __name__ == "__main__":
    main()
