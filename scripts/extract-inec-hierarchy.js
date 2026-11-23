const fs = require('fs');
const path = require('path');

const baseDir = path.join(__dirname, '..', 'OYO INEC 2023 COLOURED');
if (!fs.existsSync(baseDir)) {
  console.error('Directory not found:', baseDir);
  process.exit(1);
}

function toTitleCase(str) {
  if (!str) return '';
  return str
    .split(' ')
    .map(word => {
      if (!word) return '';
      // Retain roman numerals like I, II, III, IV, V, VI, VII, VIII, IX, X
      if (/^(I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII|XIII|XIV|XV)$/i.test(word)) {
        return word.toUpperCase();
      }
      // Retain abbreviations like AUD, PRY, COMM, OPP, SEC, LGA
      if (/^(AUD|PRY|SCH|COMM|OPP|SEC|LGA|HQ|C&S|CAC|ANG|BAP|ST|RC|CO-OP)$/i.test(word)) {
        return word.toUpperCase();
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}

const lgas = fs.readdirSync(baseDir).filter(f => fs.statSync(path.join(baseDir, f)).isDirectory()).sort();

const result = [];
let totalWardsCount = 0;
let totalPUsCount = 0;

for (const lgaFolder of lgas) {
  const lgaMatch = lgaFolder.match(/^(\d+)_(.+)$/);
  const lgaCode = lgaMatch ? lgaMatch[1] : '';
  const rawLgaName = lgaMatch ? lgaMatch[2].replace(/_/g, ' ') : lgaFolder.replace(/_/g, ' ');

  const lgaPath = path.join(baseDir, lgaFolder);
  const wardFolders = fs.readdirSync(lgaPath).filter(f => fs.statSync(path.join(lgaPath, f)).isDirectory()).sort();

  const wards = [];

  for (const wardFolder of wardFolders) {
    const wardMatch = wardFolder.match(/^(\d+)_(.+)$/);
    const wardCode = wardMatch ? wardMatch[1] : '';
    const rawWardName = wardMatch ? wardMatch[2].replace(/_/g, ' ') : wardFolder.replace(/_/g, ' ');

    const wardPath = path.join(lgaPath, wardFolder);
    const files = fs.readdirSync(wardPath).filter(f => f.toLowerCase().endsWith('.pdf')).sort();

    const pollingUnits = [];

    for (const file of files) {
      const fileNameWithoutExt = file.replace(/\.pdf$/i, '');
      const puMatch = fileNameWithoutExt.match(/^(\d+)_(.+)$/);
      const puCode = puMatch ? puMatch[1] : '';
      const rawPuName = puMatch ? puMatch[2].replace(/_/g, ' ') : fileNameWithoutExt.replace(/_/g, ' ');

      const formattedName = toTitleCase(rawPuName);

      pollingUnits.push({
        code: puCode,
        rawFile: file,
        rawName: rawPuName,
        name: formattedName,
        delimitation: `30/${lgaCode}/${wardCode}/${puCode}`
      });
    }

    totalPUsCount += pollingUnits.length;
    totalWardsCount++;

    wards.push({
      code: wardCode,
      folder: wardFolder,
      rawName: rawWardName,
      name: toTitleCase(rawWardName),
      delimitation: `30/${lgaCode}/${wardCode}`,
      pollingUnitsCount: pollingUnits.length,
      pollingUnits
    });
  }

  const lgaPUsCount = wards.reduce((sum, w) => sum + w.pollingUnitsCount, 0);

  result.push({
    code: lgaCode,
    folder: lgaFolder,
    rawName: rawLgaName,
    name: toTitleCase(rawLgaName),
    delimitation: `30/${lgaCode}`,
    wardsCount: wards.length,
    pollingUnitsCount: lgaPUsCount,
    wards
  });
}

console.log(`Processed ${result.length} LGAs, ${totalWardsCount} Wards, ${totalPUsCount} Polling Units.`);

// Write full structured JSON
const outDir = path.join(__dirname, '..', 'src', 'data');
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

const jsonOut = path.join(outDir, 'oyo-inec-2023-hierarchy.json');
fs.writeFileSync(jsonOut, JSON.stringify(result, null, 2), 'utf8');
console.log(`Saved full JSON hierarchy to ${jsonOut}`);

// Write summary list of all LGAs and Wards for quick reference
const summary = result.map(lga => ({
  code: lga.code,
  lga: lga.name,
  wardsCount: lga.wardsCount,
  pusCount: lga.pollingUnitsCount,
  wards: lga.wards.map(w => ({
    code: w.code,
    ward: w.name,
    pusCount: w.pollingUnitsCount
  }))
}));

const summaryOut = path.join(outDir, 'oyo-inec-2023-summary.json');
fs.writeFileSync(summaryOut, JSON.stringify(summary, null, 2), 'utf8');
console.log(`Saved summary to ${summaryOut}`);
