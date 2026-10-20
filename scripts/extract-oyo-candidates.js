const fs = require('fs');

function parseSenateOyo() {
  const content = fs.readFileSync('scripts/extracted_senate.txt', 'utf8');
  const lines = content.split('\n');
  const oyoLines = [];
  let inOyo = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.includes('OYO CENTRAL') || line.includes('OYO NORTH') || line.includes('OYO SOUTH')) {
      oyoLines.push(line);
      // capture next few lines if wrapped
      for (let j = 1; j <= 5; j++) {
        if (lines[i+j] && !lines[i+j].match(/^\d+\s+[A-Z]+/)) {
          oyoLines.push('   ' + lines[i+j]);
        } else {
          break;
        }
      }
    }
  }
  fs.writeFileSync('scripts/oyo_senate_extracted.txt', oyoLines.join('\n'), 'utf8');
  console.log('Found Oyo Senate lines:', oyoLines.length);
}

function parseRepsOyo() {
  const content = fs.readFileSync('scripts/extracted_reps.txt', 'utf8');
  const lines = content.split('\n');
  const oyoLines = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.includes(' OYO ') || line.startsWith('OYO ') || line.includes('OYO STATE')) {
      oyoLines.push(line);
      for (let j = 1; j <= 6; j++) {
        if (lines[i+j] && !lines[i+j].match(/^\d+\s+[A-Z]+/)) {
          oyoLines.push('   ' + lines[i+j]);
        } else {
          break;
        }
      }
    }
  }
  fs.writeFileSync('scripts/oyo_reps_extracted.txt', oyoLines.join('\n'), 'utf8');
  console.log('Found Oyo Reps lines:', oyoLines.length);
}

parseSenateOyo();
parseRepsOyo();
