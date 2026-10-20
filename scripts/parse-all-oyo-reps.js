const fs = require('fs');

const content = fs.readFileSync('scripts/oyo_reps_extracted.txt', 'utf8');

// The file has records numbered starting with digits e.g. "1 OYO", "2 OYO", ...
const regex = /(?:^|\n)(\d+)\s+OYO\s+([\s\S]*?)(?=(?:\n\d+\s+OYO\s+)|$)/g;

let match;
const parsed = [];

while ((match = regex.exec(content)) !== null) {
  const sn = match[1];
  const body = match[2].replace(/\n\s*/g, ' ').replace(/Signed:[\s\S]*?INEC/g, '').trim();

  // Find party acronym in body (A, AA, AAC, ADC, ADP, APC, APGA, APM, APP, BP, LP, NRM, NNPP, NDC, NDP, PDP, PRP, SDP, YPP, ZLP)
  // Usually party is followed by "None" (PWD)
  const partyMatch = body.match(/\b(A|AA|AAC|ADC|ADP|APC|APGA|APM|APP|BP|LP|NRM|NNPP|NDC|NDP|PDP|PRP|SDP|YPP|ZLP)\s+(None|YES|NO|\d+)\b/i);

  let constituency = '';
  let candidateName = '';
  let party = '';
  let age = '';
  let gender = '';

  if (partyMatch) {
    party = partyMatch[1].toUpperCase();
    const beforeParty = body.substring(0, partyMatch.index).trim();
    const afterParty = body.substring(partyMatch.index + partyMatch[0].length).trim();

    // The constituency is at the start of beforeParty
    // Known constituencies in Oyo
    const constPatterns = [
      /Afijio\/Oyo East\/Oyo\s*West\/\s*Atiba/i,
      /Akinyele\/Lagelu/i,
      /Atisbo\/Saki East\/Saki West/i,
      /Egbeda\/Ona[\s-]*Ara/i,
      /Ibadan North East\/Ibadan South East/i,
      /Ibadan North West\/Ibadan South West/i,
      /Ibadan North/i,
      /Ibarapa Central\/Ibarapa North/i,
      /Ibarapa East\/Ido/i,
      /Iseyin\/Itesiwaju\/Kajola\/Iwajowa/i,
      /Ogbomoso North\/Ogbomoso South\/Ori[\s-]*ire/i,
      /Ogo-Oluwa\/Surulere/i,
      /Oluyole/i,
      /Oorelope\/Irepo\/Olorunsogo/i
    ];

    for (const cp of constPatterns) {
      const cm = beforeParty.match(cp);
      if (cm) {
        constituency = cm[0].trim();
        candidateName = beforeParty.replace(cp, '').trim();
        break;
      }
    }

    if (!constituency) {
      // heuristic fallback
      constituency = beforeParty.split(' ')[0];
      candidateName = beforeParty.substring(constituency.length).trim();
    }

    const ageGenderMatch = afterParty.match(/(\d{2})\s+([MF])\b/);
    if (ageGenderMatch) {
      age = ageGenderMatch[1];
      gender = ageGenderMatch[2];
    }
  }

  parsed.push({
    sn,
    constituency,
    candidateName,
    party,
    age,
    gender,
    raw: body
  });
}

fs.writeFileSync('scripts/oyo_reps_parsed.json', JSON.stringify(parsed, null, 2), 'utf8');
console.log('Successfully parsed Reps candidates:', parsed.length);

// Group by constituency
const byConst = {};
parsed.forEach(p => {
  byConst[p.constituency] = byConst[p.constituency] || [];
  byConst[p.constituency].push(`${p.party}: ${p.candidateName}`);
});

console.log('Constituencies and candidate counts:');
Object.keys(byConst).forEach(c => {
  console.log(`- ${c} (${byConst[c].length} candidates)`);
});
