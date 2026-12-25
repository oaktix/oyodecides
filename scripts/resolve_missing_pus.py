#!/usr/bin/env python3
"""
Cross-reference the 101 missing PU codes (from local folder vs baseline)
against the Nigeria 2.0 extracted docx to recover each missing PU's name
and full INEC code (30/LL/WW/NNN).

Outputs:
  missing_pus_with_names.md   - grouped by LGA -> ward -> missing PU with name
  missing_pus_with_names.csv  - LGA Code,LGA,Ward Code,Ward,Missing PU Code,Full INEC Code,PU Name
"""
import csv
import re
from collections import OrderedDict
from docx import Document
from docx.oxml.ns import qn

DOCX = "Oyo_State_Polling_Units_Nigeria2.docx"
MISSING_CSV = "missing_polling_units.csv"

W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
INECCODE_RE = re.compile(r"30/\d{2}/\d{2}/\d{3}")
WARDCODE_RE = re.compile(r"30/\d{2}/\d{2}$")


def clean(s):
    return re.sub(r"\s+", " ", s or "").strip()


def dedup_triple(s):
    """Cell text is triplicated; take first third if it repeats exactly."""
    n = len(s)
    if n % 3 == 0 and s[: n // 3] * 3 == s:
        return s[: n // 3]
    return s


def para_style(p):
    pPr = p.find(qn("w:pPr"))
    if pPr is None:
        return None
    pStyle = pPr.find(qn("w:pStyle"))
    if pStyle is None:
        return None
    return pStyle.get(qn("w:val"))


# ---------- 1. Parse docx ----------
doc = Document(DOCX)

entries = {}  # full code -> row
current_lga = None
current_ward = None
current_ward_code = None

for element in doc.element.body:
    tag = element.tag.split("}")[-1]
    if tag == "p":
        text = clean("".join(element.itertext()))
        if not text:
            continue
        style = para_style(element)
        if not style:
            continue
        style_nospace = style.replace(" ", "")
        if style_nospace == "Heading1":
            # e.g. "Polling units in Afijio LGA"
            m = re.search(r"Polling units in (.+) LGA", text, re.IGNORECASE)
            current_lga = dedup_triple(m.group(1).strip()) if m else dedup_triple(text)
            current_ward = None
            current_ward_code = None
        elif style_nospace == "Heading2":
            # e.g. "Ilora I Ward 30/01/01 · 12 polling units  30/01/01"
            # ward code is the trailing "30/LL/WW"
            m = re.search(r"30/\d{2}/\d{2}", text)
            if m:
                current_ward_code = m.group(0)
                # ward name = text before " Ward "
                nm = text.split(" Ward ")[0]
                current_ward = dedup_triple(clean(nm))
    elif tag == "tbl":
        for row in element.findall(f".//{{{W_NS}}}tr"):
            cells = row.findall(f"{{{W_NS}}}tc")
            if len(cells) < 3:
                continue
            vals = [clean("".join(c.itertext())) for c in cells]
            if len(vals) < 3:
                continue
            # skip header row
            if vals[0].lower() == "s/n":
                continue
            name = vals[1]
            code = vals[2]
            # Cells contain triplicated text (e.g. "30/01/01/00130/01/01/00130/01/01/001");
            # extract the first valid INEC code from within the cell text.
            m = INECCODE_RE.search(code)
            if not m:
                continue
            code = m.group(0)
            # Cell text is triplicated; deduplicate name by taking first third if it repeats exactly.
            n = len(name)
            if n % 3 == 0 and name[: n // 3] * 3 == name:
                name = name[: n // 3]
            if code in entries:
                continue
            entries[code] = {
                "lga": current_lga or "",
                "ward": current_ward or "",
                "ward_code": current_ward_code or "",
                "name": name,
                "code": code,
            }

print(f"Parsed {len(entries)} polling unit entries from docx")

# ---------- 2. Load missing PUs ----------
missing = []
with open(MISSING_CSV, newline="", encoding="utf-8") as f:
    reader = csv.DictReader(f)
    for row in reader:
        missing.append({
            "lga_code": row["LGA Code"].strip('"'),
            "lga": row["LGA"].strip('"'),
            "ward_code": row["Ward Code"].strip('"'),
            "ward": row["Ward"].strip('"'),
            "missing_code": row["Missing PU Code"].strip('"'),
        })

print(f"Missing PUs to resolve: {len(missing)}")

# ---------- 3. Resolve each missing PU to a name ----------
resolved = []
unresolved = []
for m in missing:
    ll = m["lga_code"].zfill(2)
    ww = m["ward_code"].zfill(2)
    nnn = m["missing_code"].zfill(3)
    full_code = f"30/{ll}/{ww}/{nnn}"
    entry = entries.get(full_code)
    if entry:
        resolved.append({
            "lga_code": ll,
            "lga": m["lga"],
            "ward_code": ww,
            "ward": m["ward"],
            "missing_code": nnn,
            "full_code": full_code,
            "name": entry["name"],
        })
    else:
        unresolved.append({
            "lga_code": ll,
            "lga": m["lga"],
            "ward_code": ww,
            "ward": m["ward"],
            "missing_code": nnn,
            "full_code": full_code,
        })

print(f"Resolved: {len(resolved)} | Unresolved: {len(unresolved)}")

# ---------- 4. Write Markdown ----------
lines = []
lines.append("# Missing Polling Units — Names from Nigeria 2.0")
lines.append("")
lines.append(f"Total missing PUs: {len(missing)} | Resolved with names: {len(resolved)} | Unresolved: {len(unresolved)}")
lines.append("")
lines.append("These polling units' document files are missing from the local folder, with their names")
lines.append("and full INEC codes recovered from the Nigeria 2.0 directory. Use these to fill in the")
lines.append("missing polling-unit documents accordingly.")
lines.append("")

by_lga = OrderedDict()
for r in resolved:
    by_lga.setdefault(r["lga_code"], {"lga": r["lga"], "wards": OrderedDict()})
    w = by_lga[r["lga_code"]]["wards"].setdefault(r["ward_code"], {"ward": r["ward"], "pus": []})
    w["pus"].append(r)

for ll, info in by_lga.items():
    lines.append(f"## {info['lga']} (LGA {ll})")
    for ww, winfo in info["wards"].items():
        lines.append(f"### Ward {ww} — {winfo['ward']}")
        lines.append("| Missing PU Code | Full INEC Code | PU Name |")
        lines.append("|---|---|---|")
        for pu in winfo["pus"]:
            lines.append(f"| {pu['missing_code']} | {pu['full_code']} | {pu['name']} |")
        lines.append("")

if unresolved:
    lines.append("## Unresolved (not found on website)")
    lines.append("| LGA Code | LGA | Ward Code | Ward | Missing PU Code | Full INEC Code |")
    lines.append("|---|---|---|---|---|---|")
    for u in unresolved:
        lines.append(f"| {u['lga_code']} | {u['lga']} | {u['ward_code']} | {u['ward']} | {u['missing_code']} | {u['full_code']} |")
    lines.append("")

lines.append("---")
lines.append("*Source: Oyo_State_Polling_Units_Nigeria2.docx (Nigeria 2.0). Match by INEC code 30/LL/WW/NNN.*")
md = "\n".join(lines)
with open("missing_pus_with_names.md", "w", encoding="utf-8") as f:
    f.write(md)

# ---------- 5. Write CSV ----------
with open("missing_pus_with_names.csv", "w", newline="", encoding="utf-8") as f:
    writer = csv.writer(f)
    writer.writerow(["LGA Code", "LGA", "Ward Code", "Ward", "Missing PU Code", "Full INEC Code", "PU Name"])
    for r in resolved:
        writer.writerow([r["lga_code"], r["lga"], r["ward_code"], r["ward"], r["missing_code"], r["full_code"], r["name"]])
    for u in unresolved:
        writer.writerow([u["lga_code"], u["lga"], u["ward_code"], u["ward"], u["missing_code"], u["full_code"], "NOT FOUND"])

print("\nWritten missing_pus_with_names.md and missing_pus_with_names.csv")

# Print resolved list to console
print("\n=== RESOLVED MISSING PUs WITH NAMES ===")
for r in resolved:
    print(f"{r['lga_code']}|{r['lga']}|Ward {r['ward_code']} {r['ward']}|{r['missing_code']}|{r['full_code']}|{r['name']}")

if unresolved:
    print("\n=== UNRESOLVED ===")
    for u in unresolved:
        print(f"{u['lga_code']}|{u['lga']}|Ward {u['ward_code']} {u['ward']}|{u['missing_code']}|{u['full_code']}")
