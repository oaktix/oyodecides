const fs = require('fs');

const content = fs.readFileSync('scripts/oyo_reps_extracted.txt', 'utf8');

const regex = /(?:^|\n)(\d+)\s+OYO\s+([\s\S]*?)(?=(?:\n\d+\s+OYO\s+)|$)/g;
let m;
const entries = [];
while ((m = regex.exec(content)) !== null) {
  entries.push({ sn: parseInt(m[1], 10), raw: m[2] });
}
entries.sort((a,b) => a.sn - b.sn);

const constituencyRanges = [
  { range: [1, 12], id: 'elec-oyo-rep-afijio-atiba-oyo', name: 'Afijio / Atiba / Oyo East / Oyo West', fc_id: 'fc-afijio-atiba-oyo' },
  { range: [13, 22], id: 'elec-oyo-rep-akinyele-lagelu', name: 'Akinyele / Lagelu', fc_id: 'fc-akinyele-lagelu' },
  { range: [23, 34], id: 'elec-oyo-rep-egbeda-onaara', name: 'Egbeda / Ona Ara', fc_id: 'fc-egbeda-onaara' },
  { range: [35, 46], id: 'elec-oyo-rep-ibarapa-central-north', name: 'Ibarapa Central / Ibarapa North', fc_id: 'fc-ibarapa-central-north' },
  { range: [47, 57], id: 'elec-oyo-rep-ibarapa-east-ido', name: 'Ibarapa East / Ido', fc_id: 'fc-ibarapa-east-ido' },
  { range: [58, 65], id: 'elec-oyo-rep-saki', name: 'Saki East / Saki West / Atisbo', fc_id: 'fc-saki' },
  { range: [66, 74], id: 'elec-oyo-rep-irepo-olornsogo', name: 'Irepo / Olorunsogo / Oorelope', fc_id: 'fc-irepo-olornsogo' },
  { range: [75, 83], id: 'elec-oyo-rep-iseyin-itesiwaju', name: 'Iseyin / Itesiwaju / Iwajowa / Kajola', fc_id: 'fc-iseyin-itesiwaju' },
  { range: [84, 93], id: 'elec-oyo-rep-ogbomoso-north-south', name: 'Ogbomoso North / Ogbomoso South / Oriire', fc_id: 'fc-ogbomoso-north-south' },
  { range: [94, 104], id: 'elec-oyo-rep-ogo-oluwa-surulere', name: 'Ogo Oluwa / Surulere', fc_id: 'fc-ogbomoso-surulere' },
  { range: [105, 116], id: 'elec-oyo-rep-oluyole', name: 'Oluyole', fc_id: 'fc-oluyole' },
  { range: [117, 127], id: 'elec-oyo-rep-ibadan-ne-se', name: 'Ibadan North-East / Ibadan South-East', fc_id: 'fc-ibadan-ne-se' },
  { range: [128, 140], id: 'elec-oyo-rep-ibadan-nw-sw', name: 'Ibadan North-West / Ibadan South-West', fc_id: 'fc-ibadan-nw-sw' },
  { range: [141, 151], id: 'elec-oyo-rep-ibadan-north', name: 'Ibadan North', fc_id: 'fc-ibadan-north' }
];

const results = [];

for (const e of entries) {
  const conf = constituencyRanges.find(c => e.sn >= c.range[0] && e.sn <= c.range[1]);
  if (!conf) {
    console.error('No conf for SN:', e.sn);
    continue;
  }
  // clean up text
  let text = e.raw.replace(/\r/g, '').replace(/Signed:[\s\S]*?INEC/gi, '').replace(/Signed:[\s\S]*$/gi, '').trim();
  text = text.replace(/\s+/g, ' ');

  // The constituency name is at the start of text
  let bodyWithoutConst = text
    .replace(/^Afijio\/Oyo East\/Oyo\s*West\/\s*Atiba\s*/i, '')
    .replace(/^Akinyele\/Lagelu\s*/i, '')
    .replace(/^Egbeda\/Ona[\s-]*Ara\s*/i, '')
    .replace(/^Ibarapa Central\/\s*Ibarapa North\s*/i, '')
    .replace(/^Ibarapa East\/Ido\s*/i, '')
    .replace(/^Saki East\/Saki West\/\s*Atisbo\s*/i, '')
    .replace(/^Irepo\/Orelope\/\s*Olorunsogo\s*/i, '')
    .replace(/^Iseyin\/Itesiwaju\/\s*Kajola\/\s*Iwajowa\s*/i, '')
    .replace(/^Iseyin\/Itesiwaju\/Kajola\/\s*Iwajowa\s*/i, '')
    .replace(/^Ogbomoso North\/\s*Ogbomoso South\/\s*Ori[re\s-]+/i, '')
    .replace(/^Ogo-Oluwa\/Surulere\s*/i, '')
    .replace(/^Oluyole\s*/i, '')
    .replace(/^Ibadan North East\/\s*Ibadan South East\s*/i, '')
    .replace(/^Ibadan South West\/\s*Ibadan North West\s*/i, '')
    .replace(/^Ibadan North\s*/i, '')
    .trim();

  // Match party + pwd + age + gender
  // Pattern: party name from known parties followed by None (or other PWD), then 2-3 digit age, then M or F
  const partyRegex = /\b(A|AA|AAC|ADC|ADP|APC|APGA|APM|APP|BP|LP|NRM|NNPP|NDC|NDP|PDP|PRP|SDP|YPP|ZLP)\s+(None|YES|NO|[A-Z]+|\d+)\s+(\d{2,3})\s+([MF])\b/i;
  const match = bodyWithoutConst.match(partyRegex);

  let candidateName = '';
  let party = '';
  let age = 0;
  let gender = 'M';
  let qualifications = '';

  if (match) {
    candidateName = bodyWithoutConst.substring(0, match.index).trim();
    party = match[1].toUpperCase();
    let parsedAge = parseInt(match[3], 10);
    if (parsedAge > 120) {
      parsedAge = parsedAge % 100; // e.g. 947 -> 47
    }
    age = parsedAge;
    gender = match[4].toUpperCase();
    qualifications = bodyWithoutConst.substring(match.index + match[0].length).trim();
  } else {
    console.error('MISMATCH on SN:', e.sn, 'Raw:', bodyWithoutConst);
  }

  results.push({
    sn: e.sn,
    election_id: conf.id,
    constituency: conf.name,
    party,
    candidateName,
    age,
    gender,
    qualifications
  });
}

console.log('Total Reps parsed:', results.length);
fs.writeFileSync('scripts/reps_verified.json', JSON.stringify(results, null, 2), 'utf8');

// Summary by constituency
const summary = {};
results.forEach(r => {
  summary[r.constituency] = summary[r.constituency] || [];
  summary[r.constituency].push(`${r.party}: ${r.candidateName}`);
});

console.log('\n--- VERIFIED CONSTITUENCY BREAKDOWN ---');
for (const [c, list] of Object.entries(summary)) {
  console.log(`\n${c} (${list.length} candidates):`);
  list.forEach(item => console.log('  ', item));
}
