const fs = require('fs');
const path = require('path');
const { PDFParse } = require('pdf-parse');

const BASELINE_PDF = 'Oyo_State_Electoral_Statistics_2023_Baseline(1).pdf';
const PUS_ROOT = 'OYO INEC 2023 COLOURED';

// ---------- 1. Parse baseline PDF: build map[LL][WW] = {name, expected} ----------
async function parseBaseline() {
  const buf = fs.readFileSync(BASELINE_PDF);
  const parser = new PDFParse(new Uint8Array(buf));
  await parser.load();
  const r = await parser.getText();
  const text = typeof r === 'string' ? r : (r?.text || JSON.stringify(r));

  // Ward line: "1 Ajibade/Alabata/Elekuru 30/02/10 13"
  const wardRe = /^\d+\s+(.+?)\s+30\/(\d{2})\/(\d{2})\s+(\d+)\s*$/gm;
  const map = {}; // LL -> WW -> {name, expected}
  let m;
  while ((m = wardRe.exec(text)) !== null) {
    const name = m[1].trim();
    const ll = m[2];
    const ww = m[3];
    const expected = parseInt(m[4], 10);
    if (!map[ll]) map[ll] = {};
    map[ll][ww] = { name, expected };
  }
  return { text, map };
}

// ---------- 2. Name normalization for fuzzy matching ----------
function norm(s) {
  return String(s)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// roman numeral tokens -> digits for better matching
const ROMAN = { I:1, II:2, III:3, IV:4, V:5, VI:6, VII:7, VIII:8, IX:9, X:10, XI:11, XII:12 };
function normDeep(s) {
  let t = norm(s);
  // replace standalone roman numerals with digits
  t = t.split(' ').map(tok => ROMAN[tok] !== undefined ? String(ROMAN[tok]) : tok).join(' ');
  t = t.replace(/\s+/g, ' ').trim();
  return t;
}

// ---------- 3. Walk PU folders ----------
function scanPUs() {
  const root = PUS_ROOT;
  const lgas = fs.readdirSync(root)
    .filter(f => fs.statSync(path.join(root, f)).isDirectory())
    .sort();
  const results = []; // {lga, lgaCode, ward, wardCode, expected, present:[], missing:[], files:[], matchedBy}
  const unmatched = [];

  for (const lgaDir of lgas) {
    const mLga = /^(\d{2})_/.exec(lgaDir);
    if (!mLga) continue;
    const lgaCode = mLga[1];
    const lgaPath = path.join(root, lgaDir);
    const wards = fs.readdirSync(lgaPath)
      .filter(f => fs.statSync(path.join(lgaPath, f)).isDirectory())
      .sort();

    for (const wardDir of wards) {
      const wPath = path.join(lgaPath, wardDir);
      const files = fs.readdirSync(wPath).filter(f => f.toLowerCase().endsWith('.pdf'));
      const present = [];
      const fileCodes = [];
      for (const f of files) {
        const c = parseInt(f.slice(0, 3), 10);
        if (!isNaN(c)) {
          present.push(c);
          fileCodes.push({ f, c });
        }
      }
      present.sort((a, b) => a - b);

      // Determine ward code
      const mWard = /^(\d{1,2})_/.exec(wardDir);
      let wardCode = null;
      let matchedBy = 'leading-number';
      if (mWard) {
        wardCode = String(mWard[1]).padStart(2, '0');
      }

      const wardDisplay = wardDir.replace(/^\d+_\s*/, '');

      results.push({
        lga: lgaDir.replace(/^\d+_\s*/, ''),
        lgaCode,
        ward: wardDir,
        wardDisplay,
        wardCode,
        expected: null,
        present,
        fileCodes,
        missing: [],
        matchedBy: null,
      });
    }
  }
  return results;
}

// ---------- 4. Match ward folders to baseline entries ----------
function matchAndCompute(results, baselineMap) {
  // Group results by lgaCode
  const byLga = {};
  for (const res of results) {
    if (!byLga[res.lgaCode]) byLga[res.lgaCode] = [];
    byLga[res.lgaCode].push(res);
  }

  let matched = 0, unmatched = 0;
  const unmatchedDetails = [];

  for (const lgaCode of Object.keys(byLga)) {
    const wards = byLga[lgaCode];
    const baselineLga = baselineMap[lgaCode];
    if (!baselineLga) {
      unmatchedDetails.push({ lgaCode, reason: 'no baseline LGA', wards: wards.map(w => w.ward) });
      unmatched += wards.length;
      continue;
    }

    // Build name->entry index for fuzzy matching (only for wards without leading number)
    const baselineEntries = Object.entries(baselineLga).map(([ww, e]) => ({ ww, ...e }));

    for (const res of wards) {
      if (res.wardCode) {
        // Direct match by leading number == INEC ward code
        const entry = baselineLga[res.wardCode];
        if (entry) {
          res.expected = entry.expected;
          res.matchedBy = 'leading-number';
          matched++;
        } else {
          unmatchedDetails.push({ lgaCode, ward: res.ward, wardCode: res.wardCode, reason: 'no baseline entry for ward code' });
          unmatched++;
        }
        continue;
      }

      // No leading number -> fuzzy name match
      const folderNorm = normDeep(res.wardDisplay);
      let best = null;
      let bestScore = 0;
      for (const entry of baselineEntries) {
        const entryNorm = normDeep(entry.name);
        // simple containment scoring
        let score = 0;
        const fTokens = folderNorm.split(' ');
        const eTokens = entryNorm.split(' ');
        for (const ft of fTokens) {
          if (ft.length > 2 && entryNorm.includes(ft)) score += ft.length;
        }
        for (const et of eTokens) {
          if (et.length > 2 && folderNorm.includes(et)) score += et.length;
        }
        // exact normalized equality bonus
        if (folderNorm === entryNorm) score += 1000;
        if (score > bestScore) {
          bestScore = score;
          best = entry;
        }
      }
      if (best && bestScore > 60) {
        res.wardCode = best.ww;
        res.expected = best.expected;
        res.matchedBy = 'name';
        matched++;
      } else {
        unmatchedDetails.push({ lgaCode, ward: res.ward, reason: 'name match failed', best: best ? best.name : null, score: bestScore });
        unmatched++;
      }
    }
  }

  // Compute missing per ward
  for (const res of results) {
    if (res.expected == null) continue;
    const presentSet = new Set(res.present);
    const missing = [];
    for (let i = 1; i <= res.expected; i++) {
      if (!presentSet.has(i)) missing.push(i);
    }
    res.missing = missing;
  }

  return { matched, unmatched, unmatchedDetails };
}

// ---------- 5. Cross-check LGA totals vs Oyo State Wards and Polling Units.pdf ----------
async function crosscheckLgaTotals() {
  const buf = fs.readFileSync('Oyo State Wards and Polling Units.pdf');
  const parser = new PDFParse(new Uint8Array(buf));
  await parser.load();
  const r = await parser.getText();
  const text = typeof r === 'string' ? r : (r?.text || JSON.stringify(r));
  // Lines like "Ibadan North Oyo South 12 512"
  const re = /^(0?\d{1,2}|Ibadan [A-Za-z ]+|[A-Za-z ]+)\s+(Oyo (South|Central|North))\s+(\d+)\s+([\d,]+)\s*$/gm;
  const totals = {};
  let m;
  while ((m = re.exec(text)) !== null) {
    const name = m[1].trim();
    const wards = parseInt(m[4], 10);
    const pus = parseInt(m[5].replace(/,/g, ''), 10);
    totals[name] = { wards, pus };
  }
  return totals;
}

// ---------- main ----------
(async () => {
  const { text: baselineText, map: baselineMap } = await parseBaseline();
  console.log('Baseline LGAs parsed:', Object.keys(baselineMap).length);
  let totalWardsBaseline = 0, totalPUBaseline = 0;
  for (const ll of Object.keys(baselineMap)) {
    for (const ww of Object.keys(baselineMap[ll])) {
      totalWardsBaseline++;
      totalPUBaseline += baselineMap[ll][ww].expected;
    }
  }
  console.log('Baseline total wards:', totalWardsBaseline, ' total PUs:', totalPUBaseline);

  const results = scanPUs();
  console.log('Folder wards scanned:', results.length);

  const { matched, unmatched, unmatchedDetails } = matchAndCompute(results, baselineMap);
  console.log('Matched:', matched, 'Unmatched:', unmatched);

  // Aggregate
  let totalExpected = 0, totalPresent = 0, totalMissing = 0;
  const missingRows = []; // {lga, ward, lgaCode, wardCode, missingCode}
  const lgaSummary = {}; // lgaCode -> {lga, expected, present, missing, wardsWithMissing}

  for (const res of results) {
    if (res.expected == null) continue;
    const exp = res.expected;
    const pres = res.present.length;
    const miss = res.missing.length;
    totalExpected += exp;
    totalPresent += pres;
    totalMissing += miss;

    if (!lgaSummary[res.lgaCode]) {
      lgaSummary[res.lgaCode] = { lga: res.lga, lgaCode: res.lgaCode, expected: 0, present: 0, missing: 0, wardsWithMissing: 0 };
    }
    const s = lgaSummary[res.lgaCode];
    s.expected += exp; s.present += pres; s.missing += miss;
    if (miss > 0) s.wardsWithMissing++;

    for (const code of res.missing) {
      missingRows.push({ lga: res.lga, lgaCode: res.lgaCode, ward: res.wardDisplay, wardCode: res.wardCode, missingCode: code });
    }
  }

  console.log('\n=== SUMMARY ===');
  console.log('Total expected PUs:', totalExpected, ' present:', totalPresent, ' missing:', totalMissing);
  console.log('Wards with missing PUs:', missingRows.length ? (new Set(missingRows.map(r => r.lgaCode + '|' + r.wardCode))).size : 0);

  if (unmatchedDetails.length) {
    console.log('\n=== UNMATCHED WARDS (review) ===');
    for (const u of unmatchedDetails) console.log(JSON.stringify(u));
  }

  // Write CSV
  const csvLines = ['LGA Code,LGA,Ward Code,Ward,Missing PU Code'];
  for (const row of missingRows) {
    csvLines.push([row.lgaCode, row.lga, row.wardCode, row.ward, row.missingCode].map(v => JSON.stringify(v)).join(','));
  }
  fs.writeFileSync('missing_polling_units.csv', csvLines.join('\n') + '\n', 'utf8');

  // Write Markdown
  let md = '# Missing Polling Unit Codes\n\n';
  md += `Generated from ward folder filenames in **OYO INEC 2023 COLOURED** against expected counts in **Oyo_State_Electoral_Statistics_2023_Baseline(1).pdf**.\n\n`;
  md += `**Total expected PUs:** ${totalExpected.toLocaleString()}  |  **Present:** ${totalPresent.toLocaleString()}  |  **Missing:** ${totalMissing.toLocaleString()}\n\n`;
  md += `A PU is "missing" when its code (${'001..' + 'expected'}) is not present as a filename prefix in that ward's folder.\n\n`;

  // Group by LGA
  const lgaOrder = Object.keys(lgaSummary).sort((a, b) => a.localeCompare(b));
  for (const ll of lgaOrder) {
    const s = lgaSummary[ll];
    if (s.missing === 0) continue;
    md += `## ${s.lga} (LGA ${ll})\n`;
    md += `- Expected PUs: ${s.expected.toLocaleString()} | Present: ${s.present.toLocaleString()} | Missing: ${s.missing.toLocaleString()} | Wards with missing: ${s.wardsWithMissing}\n\n`;
    const wardRows = missingRows.filter(r => r.lgaCode === ll);
    // group by ward
    const byWard = {};
    for (const r of wardRows) {
      if (!byWard[r.wardCode]) byWard[r.wardCode] = { ward: r.ward, codes: [] };
      byWard[r.wardCode].codes.push(r.missingCode);
    }
    for (const ww of Object.keys(byWard).sort((a,b)=>a.localeCompare(b))) {
      const w = byWard[ww];
      md += `- Ward ${ww} (${w.ward}): missing PU codes ${w.codes.map(c => String(c).padStart(3,'0')).join(', ')}\n`;
    }
    md += '\n';
  }

  if (totalMissing === 0) {
    md += 'No missing polling unit codes found.\n';
  }

  md += '\n---\n*Columns: LGA, Ward, Missing PU Code. PU codes are zero-padded 3-digit numbers extracted from document filenames.*\n';
  fs.writeFileSync('missing_polling_units.md', md, 'utf8');

  console.log('\nWritten missing_polling_units.csv and missing_polling_units.md');

  // Print all missing rows to console
  console.log('\n=== ALL MISSING PU CODES ===');
  for (const row of missingRows) {
    console.log(`${row.lgaCode}|${row.lga}|Ward ${row.wardCode} ${row.ward}|missing ${String(row.missingCode).padStart(3,'0')}`);
  }
})();
