const fs = require('fs');

const content = fs.readFileSync('scripts/extracted_reps.txt', 'utf8');
const lines = content.split('\n');

const constituencies = [
  'AFIJIO/ATIBA/OYO EAST/OYO WEST',
  'AKINYELE/LAGELU',
  'ATISBO/SAKI EAST/SAKI WEST',
  'EGBEDA/ONA-ARA',
  'EGBEDA/ONA ARA',
  'IBADAN NORTH',
  'IBADAN NORTH EAST/IBADAN SOUTH EAST',
  'IBADAN NORTH WEST/IBADAN SOUTH WEST',
  'IBARAPA CENTRAL/IBARAPA NORTH',
  'IBARAPA EAST/IDO',
  'ISEYIN/ITESIWAJU/KAJOLA/IWAJOWA',
  'OGBOMOSO NORTH/OGBOMOSO SOUTH/ORIIRE',
  'OGBOMOSO NORTH/OGBOMOSO SOUTH/ORI-IRE',
  'OGO-OLUWA/SURULERE',
  'OLUYOLE',
  'OORELOPE/IREPO/OLORUNSOGO'
];

let currentConst = null;
const resultsByConst = {};

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  if (line.includes(' OYO ')) {
    for (const c of constituencies) {
      if (line.includes(c)) {
        currentConst = c;
        if (!resultsByConst[currentConst]) resultsByConst[currentConst] = [];
        
        let record = line;
        for (let j = 1; j <= 5; j++) {
          if (lines[i+j] && !lines[i+j].match(/^\d+\s+OYO\s+/)) {
            record += ' ' + lines[i+j].trim();
          } else {
            break;
          }
        }
        resultsByConst[currentConst].push(record);
        break;
      }
    }
  }
}

fs.writeFileSync('scripts/reps_structured.json', JSON.stringify(resultsByConst, null, 2), 'utf8');
console.log('Constituencies found:', Object.keys(resultsByConst));
for (const k of Object.keys(resultsByConst)) {
  console.log(`${k}: ${resultsByConst[k].length} candidates`);
}
