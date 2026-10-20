const fs = require('fs');
const path = require('path');
const { PDFParse } = require('pdf-parse');

async function extractPdf(filename, outname) {
  const filePath = path.resolve(filename);
  if (!fs.existsSync(filePath)) {
    console.log('File not found:', filePath);
    return;
  }
  const dataBuffer = new Uint8Array(fs.readFileSync(filePath));
  try {
    const parser = new PDFParse(dataBuffer);
    await parser.load();
    const result = await parser.getText();
    const text = typeof result === 'string' ? result : (result?.text || JSON.stringify(result));
    fs.writeFileSync(outname, text, 'utf8');
    console.log(`Extracted ${filename} -> ${outname} (${text.length} chars)`);
  } catch (err) {
    console.error('Error parsing ' + filename, err);
  }
}

(async () => {
  await extractPdf('FINAL LIST - OYO STATE GOVERNORSHIP.pdf', 'scripts/extracted_gov.txt');
  await extractPdf('2027 SENATE FINAL LIST OF CANDIDATES.pdf', 'scripts/extracted_senate.txt');
  await extractPdf('2027 REPS FINAL LIST OF CANDIDATES.pdf', 'scripts/extracted_reps.txt');
})();
