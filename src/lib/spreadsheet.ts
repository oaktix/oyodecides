/** Reads a CSV, XLS or XLSX file as CSV text. Excel files use the first sheet that has data. */
export async function readSpreadsheet(file: File): Promise<string> {
  if (!/\.xlsx?$/i.test(file.name)) return file.text();

  const { read, utils } = await import('xlsx'); // large, so loaded only when needed
  const book = read(await file.arrayBuffer());
  for (const name of book.SheetNames) {
    // rawNumbers keeps phone numbers whole instead of 8.03E+09
    const lines = utils.sheet_to_csv(book.Sheets[name], { rawNumbers: true }).split('\n');
    // Formatted but empty rows at the end can number in the thousands
    while (lines.length > 0 && /^[,\s]*$/.test(lines[lines.length - 1])) lines.pop();
    if (lines.length > 0) return lines.join('\n');
  }
  return '';
}
