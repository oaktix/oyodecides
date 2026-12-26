import { jsPDF } from 'jspdf';
import { plain, when } from './data';

// A small table and page layout on top of jsPDF. Drawing cells directly keeps a statewide
// list of 6,390 polling units fast enough for one request.

const MARGIN = 36;
const BROWN: [number, number, number] = [42, 28, 22];

export interface Column {
  title: string;
  width: number;
  right?: boolean;
}

export class ReportPdf {
  readonly doc: jsPDF;
  readonly width: number;
  readonly height: number;
  y = MARGIN;

  constructor(private readonly options: { landscape?: boolean; training: boolean; footer: string }) {
    this.doc = new jsPDF({ orientation: options.landscape ? 'landscape' : 'portrait', unit: 'pt', format: 'a4', compress: true });
    this.width = this.doc.internal.pageSize.getWidth();
    this.height = this.doc.internal.pageSize.getHeight();
    this.startPage();
  }

  get contentWidth() {
    return this.width - 2 * MARGIN;
  }

  private startPage() {
    this.y = MARGIN;
    if (!this.options.training) return;
    // On every page, so a cropped or single page cannot pass for a real result
    this.doc.setFont('helvetica', 'bold').setFontSize(54).setTextColor(250, 224, 224);
    const mark = 'TRAINING - NOT REAL';
    const half = this.doc.getTextWidth(mark) / 2;
    const tilt = Math.PI / 6;
    this.doc.text(mark, this.width / 2 - half * Math.cos(tilt), this.height / 2 + half * Math.sin(tilt), { angle: 30 });
    this.doc.setFontSize(10).setTextColor(185, 28, 28);
    this.doc.text('TRAINING DATA - THESE ARE NOT REAL RESULTS', MARGIN, this.y);
    this.y += 16;
  }

  newPage() {
    this.doc.addPage();
    this.startPage();
  }

  /** Starts a new page if less than this much height is left. */
  need(height: number) {
    if (this.y + height > this.height - MARGIN - 14) this.newPage();
  }

  text(value: string, { size = 9, bold = false, colour = [60, 52, 46] as [number, number, number], gap = 4 } = {}) {
    this.doc.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(size);
    for (const line of this.doc.splitTextToSize(plain(value), this.contentWidth) as string[]) {
      this.need(size + gap);
      this.doc.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(size).setTextColor(...colour);
      this.doc.text(line, MARGIN, this.y + size);
      this.y += size + 3;
    }
    this.y += gap;
  }

  title(value: string, lines: string[]) {
    this.text('OYO DECIDES', { size: 9, bold: true, colour: [160, 118, 20], gap: 2 });
    this.text(value, { size: 16, bold: true, colour: BROWN, gap: 4 });
    lines.forEach((line) => this.text(line, { gap: 1 }));
    this.y += 8;
  }

  heading(value: string) {
    this.need(110); // stays with the start of the table below it
    this.y += 4;
    this.text(value, { size: 11, bold: true, colour: BROWN });
  }

  table(columns: Column[], rows: Array<Array<string | number>>, { size = 8, boldLast = false } = {}) {
    const { doc } = this;
    const pad = 3;
    const scale = this.contentWidth / columns.reduce((sum, c) => sum + c.width, 0);
    const widths = columns.map((c) => c.width * scale);
    const lineHeight = size + 2;

    const header = () => {
      doc.setFillColor(...BROWN).rect(MARGIN, this.y, this.contentWidth, lineHeight + 2 * pad, 'F');
      doc.setFont('helvetica', 'bold').setFontSize(size).setTextColor(255, 255, 255);
      let x = MARGIN;
      columns.forEach((c, i) => {
        doc.text(c.title, c.right ? x + widths[i] - pad : x + pad, this.y + pad + size, { align: c.right ? 'right' : 'left' });
        x += widths[i];
      });
      this.y += lineHeight + 2 * pad;
      doc.setTextColor(36, 33, 31).setDrawColor(222, 216, 206).setLineWidth(0.4);
    };
    const style = (bold: boolean) => doc.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(size);

    this.need(3 * (lineHeight + 2 * pad));
    header();
    rows.forEach((row, r) => {
      style(boldLast && r === rows.length - 1);
      const cells = row.map((value, i) => {
        const text = plain(typeof value === 'number' ? value.toLocaleString('en-GB') : value);
        const fits = text.length * size * 0.45 < widths[i] - 2 * pad;
        return fits ? [text] : (doc.splitTextToSize(text, widths[i] - 2 * pad) as string[]);
      });
      const height = Math.max(...cells.map((c) => c.length)) * lineHeight + 2 * pad;
      if (this.y + height > this.height - MARGIN - 14) {
        this.newPage();
        header();
        style(boldLast && r === rows.length - 1);
      }
      let x = MARGIN;
      cells.forEach((lines, i) => {
        const right = columns[i].right;
        doc.text(lines, right ? x + widths[i] - pad : x + pad, this.y + pad + size - 1, {
          align: right ? 'right' : 'left',
          lineHeightFactor: lineHeight / size,
        });
        x += widths[i];
      });
      this.y += height;
      doc.line(MARGIN, this.y, MARGIN + this.contentWidth, this.y);
    });
    this.y += 10;
  }

  /** A photo scaled to fit its box, or a note saying why there is none. */
  photo(data: Buffer | null, missing: string, x: number, y: number, width: number, height: number) {
    const { doc } = this;
    doc.setDrawColor(200, 192, 180).setLineWidth(0.6).rect(x, y, width, height);
    if (data) {
      try {
        const bytes = new Uint8Array(data);
        const image = doc.getImageProperties(bytes);
        const ratio = Math.min((width - 4) / image.width, (height - 4) / image.height);
        const [w, h] = [image.width * ratio, image.height * ratio];
        doc.addImage(bytes, image.fileType, x + (width - w) / 2, y + (height - h) / 2, w, h);
        return;
      } catch {
        missing = 'Photo could not be opened';
      }
    }
    doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(146, 64, 14);
    doc.text(doc.splitTextToSize(missing, width - 16), x + 8, y + height / 2);
  }

  finish(): Buffer {
    const pages = this.doc.getNumberOfPages();
    const made = `Made ${when(Date.now())} WAT`;
    for (let page = 1; page <= pages; page++) {
      this.doc.setPage(page);
      this.doc.setFont('helvetica', 'normal').setFontSize(7).setTextColor(110, 100, 90);
      this.doc.text(plain(this.options.footer), MARGIN, this.height - 20);
      this.doc.text(`${made}   Page ${page} of ${pages}`, this.width - MARGIN, this.height - 20, { align: 'right' });
    }
    return Buffer.from(this.doc.output('arraybuffer'));
  }
}
