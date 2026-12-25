#!/usr/bin/env python3
"""
Generate SQL INSERT statements for the 101 missing polling units
to insert into Supabase polling_units table (seed.sql schema).
Columns available: id, ward_id, lga_id, name, code, created_at
"""
import csv
import re

# ---- 1. Parse oyo-hierarchy.ts to extract ALL_OYO_WARDS ----
hierarchy_path = "src/data/oyo-hierarchy.ts"
with open(hierarchy_path, "r", encoding="utf-8") as f:
    content = f.read()

start_marker = "export const ALL_OYO_WARDS: Ward[] = ["
start_idx = content.index(start_marker) + len(start_marker)

depth = 0
i = start_idx
in_string = False
escape = False
while i < len(content):
    ch = content[i]
    if escape:
        escape = False
    elif ch == '\\':
        escape = True
    elif ch == '"' and not escape:
        in_string = not in_string
    elif not in_string:
        if ch == '[':
            depth += 1
        elif ch == ']':
            depth -= 1
            if depth == 0:
                break
    i += 1

wards_array_str = content[start_idx:i]
ward_objects = re.findall(
    r'\{\s*"id":\s*"([^"]+)",\s*"lga_id":\s*"([^"]+)",\s*"state_id":\s*"([^"]+)",\s*"name":\s*"([^"]+)",\s*"code":\s*"([^"]+)",\s*"created_at":\s*"([^"]+)"\s*}',
    wards_array_str
)
wards = []
for m in ward_objects:
    wards.append({
        "id": m[0], "lga_id": m[1], "state_id": m[2],
        "name": m[3], "code": m[4], "created_at": m[5],
    })

print(f"Parsed {len(wards)} wards from hierarchy")

# ---- 2. LGA mapping: INEC LGA code -> project lga_id and number ----
inec_to_project = {
    "02": ("lga-akinyele", "11"),
    "03": ("lga-atiba", "12"),
    "04": ("lga-atisbo", "21"),
    "05": ("lga-egbeda", "13"),
    "10": ("lga-ibadan-sw", "05"),
    "14": ("lga-ido", "06"),
    "16": ("lga-iseyin", "23"),
    "20": ("lga-lagelu", "14"),
    "21": ("lga-ogbomoso-north", "27"),
    "22": ("lga-ogbomoso-south", "28"),
    "23": ("lga-ogo-oluwa", "15"),
    "25": ("lga-oluyole", "16"),
    "26": ("lga-ona-ara", "17"),
    "27": ("lga-oorelope", "30"),
    "28": ("lga-oriire", "31"),
    "29": ("lga-oyo-east", "18"),
    "30": ("lga-oyo-west", "19"),
    "32": ("lga-saki-west", "33"),
}

# ---- 3. Parse missing PUs CSV ----
missing = []
with open("missing_pus_with_names.csv", "r", encoding="utf-8-sig") as f:
    reader = csv.DictReader(f)
    for row in reader:
        missing.append(row)

# ---- 4. Match each missing PU to a project ward ----
results = []
unmatched = []

for row in missing:
    inec_lga_code = row["LGA Code"].strip()
    inec_ward_code = row["Ward Code"].strip()
    pu_code = row["Missing PU Code"].strip()
    full_code = row["Full INEC Code"].strip()
    pu_name = row["PU Name"].strip()

    if inec_lga_code not in inec_to_project:
        unmatched.append((row, "LGA code not in mapping"))
        continue

    lga_id, lga_num = inec_to_project[inec_lga_code]

    ward_code = f"{lga_num}/{inec_ward_code}"
    ward = None
    for w in wards:
        if w["lga_id"] == lga_id and w["code"] == ward_code:
            ward = w
            break

    if not ward:
        ward_name_upper = row["Ward"].upper().replace("_", " ")
        for w in wards:
            if w["lga_id"] == lga_id and w["name"].upper() == ward_name_upper:
                ward = w
                break

    if not ward:
        unmatched.append((row, f"ward not found: lga={lga_id} code={ward_code} name={row['Ward']}"))
        continue

    ward_id_parts = ward["id"].split("-")
    ward_num = ward_id_parts[-1]
    pu_id = f"pu-{lga_num}-{ward_num}-{pu_code}"

    results.append({
        "id": pu_id,
        "ward_id": ward["id"],
        "lga_id": lga_id,
        "name": pu_name,
        "code": full_code,
    })

print(f"Matched: {len(results)} | Unmatched: {len(unmatched)}")
for u in unmatched:
    print(f"  UNMATCHED: {u[0]['Full INEC Code']} - {u[1]}")

# ---- 5. Generate SQL ----
sql_lines = []
sql_lines.append("-- ============================================================")
sql_lines.append("-- 6. SEED: 101 MISSING POLLING UNITS (recovered from Nigeria 2.0)")
sql_lines.append("-- Columns match seed.sql polling_units table: id, ward_id, lga_id, name, code")
sql_lines.append("-- ============================================================")
sql_lines.append("")
sql_lines.append("INSERT INTO polling_units (id, ward_id, lga_id, name, code) VALUES")

value_rows = []
for pu in results:
    name_escaped = pu["name"].replace("'", "''")
    row = f"  ('{pu['id']}', '{pu['ward_id']}', '{pu['lga_id']}', '{name_escaped}', '{pu['code']}')"
    value_rows.append(row)

sql_lines.append(",\n".join(value_rows))
sql_lines.append("")
sql_lines.append("ON CONFLICT (id) DO UPDATE SET")
sql_lines.append("  name = EXCLUDED.name,")
sql_lines.append("  ward_id = EXCLUDED.ward_id,")
sql_lines.append("  lga_id = EXCLUDED.lga_id,")
sql_lines.append("  code = EXCLUDED.code;")

sql_output = "\n".join(sql_lines)
with open("supabase_insert_missing_pus.sql", "w", encoding="utf-8") as f:
    f.write(sql_output)

print(f"\nWritten supabase_insert_missing_pus.sql with {len(results)} INSERT rows")
