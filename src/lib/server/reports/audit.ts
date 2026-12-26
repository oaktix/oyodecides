import { distanceMetres, hasFix, type GeoStamp, type PhotoEvidence } from '@/lib/evidence/types';
import { puById } from '@/lib/server/accounts';
import { checkLogIntact, photoSubject, readEvidenceRows, readResultLog, type ResultLogRow } from '@/lib/server/evidence';
import { resultSubject, subjectPrefix } from '@/lib/server/results-repo';
import type { PollingUnit, Result } from '@/types';
import { CHANNEL_NAMES, STATE_NAMES, channelOf, lgaById, stateOf, unitPrefix, votesOf, wardById, when, type ReportScope } from './data';
import { ReportPdf } from './pdf';
import { fetchPhoto, inBatches } from './photos';
import { aboutScope, toWorkbook } from './results-report';

const EVENTS: Record<string, string> = {
  RESULT_SUBMITTED: 'Result submitted',
  RESULT_CORRECTED: 'Result sent again',
  RESULT_REFUSED_DUPLICATE: 'Second result refused',
  RESULT_REVIEWED: 'Reviewed',
  EVIDENCE_EXPORTED: 'Evidence downloaded',
};
const PHOTO_NAMES: Record<PhotoEvidence['kind'], string> = {
  EC8A: 'Form EC8A',
  CLOSING_SELFIE: 'Closing selfie',
  MORNING_SELFIE: 'Morning selfie',
  INCIDENT: 'Incident photo',
};
const NO_LOCATION: Record<GeoStamp['status'], string> = {
  OK: 'No location',
  LAST_KNOWN: 'No location',
  DENIED: 'No location: turned off or not allowed on the phone',
  UNAVAILABLE: 'No location: the phone could not find its position',
  TIMEOUT: 'No location: no GPS fix in time',
  UNSUPPORTED: 'No location: not supported by the browser',
};
const WHATSAPP_NOTE = 'Not available: WhatsApp does not share it';

/** When the stamp was made by the server's clock, correcting a phone clock that was wrong. */
const stampTime = (s: GeoStamp) => when(Date.parse(s.device_at) + (s.clock_offset_ms ?? 0));

function place(s: GeoStamp | null | undefined, whatsapp: boolean): string {
  if (!s) return whatsapp ? WHATSAPP_NOTE : 'No location recorded';
  if (!hasFix(s)) return NO_LOCATION[s.status];
  return `${s.latitude.toFixed(6)}, ${s.longitude.toFixed(6)} (within ${Math.round(s.accuracy_m ?? 0)} m)${s.status === 'LAST_KNOWN' ? `, older position from ${when(s.fix_at)}` : ''}`;
}

const stampCells = (label: string, s: GeoStamp | null | undefined, whatsapp: boolean) => ({
  [`${label} time (WAT)`]: s ? stampTime(s) : '',
  [`${label} latitude`]: hasFix(s) ? s.latitude : null,
  [`${label} longitude`]: hasFix(s) ? s.longitude : null,
  [`${label} accuracy (m)`]: hasFix(s) ? s.accuracy_m : null,
  [`${label} location note`]: hasFix(s) ? (s.status === 'LAST_KNOWN' ? `Older position, from ${when(s.fix_at)}` : 'OK') : place(s, whatsapp),
});

const describeUnit = (unit: PollingUnit | undefined) => ({
  'PU code': unit?.code ?? '',
  LGA: lgaById.get(unit?.lga_id ?? '')?.name ?? '',
  Ward: wardById.get(unit?.ward_id ?? '')?.name ?? '',
  'Polling unit': unit?.name ?? '',
});

const isWhatsApp = (row: ResultLogRow) => row.source === 'WHATSAPP' && row.event !== 'RESULT_REVIEWED';
const ipOf = (row: ResultLogRow) => row.actor?.ip ?? (isWhatsApp(row) ? WHATSAPP_NOTE : 'Not recorded');
const changesOf = (row: ResultLogRow) =>
  row.event === 'RESULT_REVIEWED' && row.changes
    ? Object.entries(row.changes).filter(([, v]) => v !== null && v !== '').map(([k, v]) => `${k.replace(/_/g, ' ')}: ${String(v).slice(0, 200)}`).join('; ')
    : '';

/** Original photos named in any version of a result, newest details last. */
function photosIn(rows: ResultLogRow[], result?: Result): PhotoEvidence[] {
  const all = [...rows.flatMap((r) => r.photos ?? []), ...(result?.evidence?.photos ?? [])];
  return [...new Map(all.map((p) => [p.sha256, p])).values()];
}

async function loadLog(scope: ReportScope, results: Result[], filtered: boolean) {
  const rows = await readResultLog(subjectPrefix(scope.election.id, scope.training) + unitPrefix(scope));
  const wanted = new Set(
    filtered ? results.map(resultSubject) : scope.units.map((u) => subjectPrefix(scope.election.id, scope.training) + u.id),
  );
  const bySubject = new Map<string, ResultLogRow[]>();
  for (const row of rows) {
    if (!wanted.has(row.subject)) continue;
    bySubject.set(row.subject, [...(bySubject.get(row.subject) ?? []), row]);
  }
  return bySubject;
}

/** The audit log as a spreadsheet: every event, every original photo and every submission. */
export async function auditWorkbook(scope: ReportScope, results: Result[], filters: string): Promise<Buffer> {
  const [log, intact] = await Promise.all([loadLog(scope, results, Boolean(filters)), checkLogIntact()]);
  const resultBySubject = new Map(results.map((r) => [resultSubject(r), r]));
  const unitOf = (subject: string) => puById.get(subject.slice(subject.lastIndexOf(':') + 1));
  const photos = [...log].flatMap(([subject, rows]) => photosIn(rows, resultBySubject.get(subject)).map((photo) => ({ subject, photo })));
  const stored = new Map((await readEvidenceRows(photos.map((p) => photoSubject(p.photo.sha256)))).map((row) => [row.subject, row]));

  return toWorkbook({
    'Audit log': [...log.values()].flat().sort((a, b) => a.recorded_at.localeCompare(b.recorded_at)).map((row) => ({
      'Log no.': row.id ?? null,
      'Recorded (WAT)': when(row.recorded_at),
      'Recorded (UTC)': row.recorded_at,
      Event: EVENTS[row.event] ?? row.event,
      ...describeUnit(unitOf(row.subject)),
      By: row.actor?.name ?? (isWhatsApp(row) ? 'Agent on WhatsApp' : ''),
      Role: row.actor?.role ?? '',
      Phone: row.actor?.phone ?? '',
      'IP address': ipOf(row),
      Device: row.actor?.user_agent ?? (isWhatsApp(row) ? WHATSAPP_NOTE : ''),
      Channel: row.source ?? '',
      Version: row.revision ? Number(row.revision) : null,
      Status: row.status ?? '',
      'BVAS accredited': row.accredited ? Number(row.accredited) : null,
      'Total cast': row.total ? Number(row.total) : null,
      ...(row.event === 'RESULT_REVIEWED' || row.event === 'EVIDENCE_EXPORTED'
        ? { ...stampCells('Submitted', null, false), 'Submitted location note': '', ...stampCells('Sent', null, false), 'Sent location note': '' }
        : { ...stampCells('Submitted', row.submission, isWhatsApp(row)), ...stampCells('Sent', row.upload, isWhatsApp(row)) }),
      Changes: changesOf(row),
      'Reference ID': row.result_id ?? '',
      'Row fingerprint': row.hash ?? '',
    })),
    Photos: photos.map(({ subject, photo }) => {
      const record = stored.get(photoSubject(photo.sha256));
      return {
        ...describeUnit(unitOf(subject)),
        Photo: PHOTO_NAMES[photo.kind],
        ...stampCells('Taken', photo.captured, false),
        Camera: photo.camera ?? '',
        Method: photo.method === 'VIDEO_FRAME' ? 'Live camera in the app' : 'Phone camera',
        'Original stored (WAT)': when(record?.recorded_at) || 'Original not received',
        'Stored from IP address': record?.actor?.ip ?? '',
        'Has EXIF data': record ? (record.payload.has_exif ? 'Yes' : 'No') : '',
        'SHA-256 fingerprint': photo.sha256,
      };
    }),
    Submissions: results.map((r) => {
      const { submission = null, upload = null } = r.evidence ?? {};
      const whatsapp = channelOf(r) === 'whatsapp';
      return {
        ...describeUnit(puById.get(r.polling_unit_id)),
        Agent: r.agent?.full_name ?? '',
        Phone: r.agent_phone ?? '',
        'Sent through': CHANNEL_NAMES[channelOf(r)],
        Status: STATE_NAMES[stateOf(r)],
        'Received by server (WAT)': when(r.server_received_at),
        ...stampCells('Submitted', submission, whatsapp),
        ...stampCells('Sent', upload, whatsapp),
        'Metres between the two': submission && upload ? distanceMetres(submission, upload) : null,
        'Morning selfie': r.morning_selfie_url?.slice(0, 500) ?? '',
        'Closing selfie': r.selfie_url?.slice(0, 500) ?? '',
        'Form EC8A': r.result_sheet_url?.slice(0, 500) ?? '',
        'Reference ID': r.id,
      };
    }),
    About: [
      ...aboutScope(scope, filters),
      { Item: 'Tamper check', Detail: intact },
      { Item: 'IP address', Detail: 'Recorded by the server for the web portal. WhatsApp does not share it.' },
      { Item: 'Location', Detail: "Reported by the agent's phone when the app was used. It can be inaccurate or faked. WhatsApp does not share it." },
      { Item: 'Confidential', Detail: 'Contains phone numbers, locations and IP addresses. Share only with people who need it.' },
    ],
  });
}

/**
 * One page per polling unit: the agent's morning and closing selfies side by side with Form
 * EC8A, then where, when and from which device everything was sent.
 */
export async function agentsPdf(scope: ReportScope, results: Result[]): Promise<Buffer> {
  const pdf = new ReportPdf({ training: scope.training, footer: 'CONFIDENTIAL: contains personal data. For authorised staff only.' });
  if (results.length === 0) {
    pdf.title(scope.election.name, [scope.area]);
    pdf.text('No results match this selection.', { size: 11, bold: true });
    return pdf.finish();
  }
  const [log, intact] = await Promise.all([loadLog(scope, results, true), checkLogIntact()]);

  const load = async (r: Result) => ({
    morning: await fetchPhoto(r.morning_selfie_url, true),
    closing: await fetchPhoto(r.selfie_url, true),
    form: await fetchPhoto(r.result_sheet_url, true),
  });
  let first = true;
  for await (const { item: r, ready } of inBatches(results, load)) {
    if (!first) pdf.newPage();
    first = false;
    const unit = puById.get(r.polling_unit_id)!;
    const rows = log.get(resultSubject(r)) ?? [];
    const whatsapp = channelOf(r) === 'whatsapp';
    const photoOf = (kind: PhotoEvidence['kind']) => r.evidence?.photos.findLast((p) => p.kind === kind);

    pdf.title('Agent verification record', [
      scope.election.name,
      `${unit.name} (${unit.code}), ${wardById.get(unit.ward_id)?.name} ward, ${lgaById.get(unit.lga_id)?.name} LGA`,
      `Agent: ${r.agent?.full_name ?? 'Name not recorded'}, ${r.agent_phone ?? 'no phone number'}. Sent through: ${CHANNEL_NAMES[channelOf(r)]}. Status: ${STATE_NAMES[stateOf(r)]}, version ${r.revision_number}.`,
      `Votes: ${Object.entries(votesOf(r)).filter(([, v]) => v > 0).map(([p, v]) => `${p} ${v}`).join(', ') || 'none'}. Rejected ${r.invalid_votes ?? 0}. BVAS accredited ${r.accredited_voters ?? 0}.`,
    ]);

    const gap = 12;
    const width = (pdf.contentWidth - 2 * gap) / 3;
    const height = 190;
    const left = (pdf.width - pdf.contentWidth) / 2;
    const late = ready === null ? 'Not loaded in time. Download a smaller area.' : null;
    const panels = [
      { title: 'Morning selfie', data: ready?.morning, url: r.morning_selfie_url, photo: photoOf('MORNING_SELFIE') },
      { title: 'Closing selfie', data: ready?.closing, url: r.selfie_url, photo: photoOf('CLOSING_SELFIE') },
      { title: 'Form EC8A', data: ready?.form, url: r.result_sheet_url, photo: photoOf('EC8A') },
    ];
    panels.forEach((panel, i) => {
      const x = left + i * (width + gap);
      pdf.doc.setFont('helvetica', 'bold').setFontSize(9).setTextColor(42, 28, 22);
      pdf.doc.text(panel.title, x, pdf.y + 9);
      pdf.photo(panel.data ?? null, late ?? (panel.url ? 'Photo could not be downloaded' : 'No photo was sent'), x, pdf.y + 14, width, height);
    });
    pdf.y += height + 26;
    pdf.text('Same person in both selfies?   [  ] Yes   [  ] No   [  ] Cannot tell      Checked by: ______________________   Date: ______________', { size: 8, gap: 8 });

    pdf.table(
      [{ title: 'Record', width: 95 }, { title: 'Time (WAT)', width: 100 }, { title: 'Location', width: 330 }],
      [
        ...panels.map(({ title, photo }) => [
          `${title} taken`,
          photo ? stampTime(photo.captured) : '-',
          photo ? place(photo.captured, false) : whatsapp ? WHATSAPP_NOTE : 'Not recorded',
        ]),
        ['Submit pressed', r.evidence?.submission ? stampTime(r.evidence.submission) : '-', place(r.evidence?.submission, whatsapp)],
        ['Sent to server', r.evidence?.upload ? stampTime(r.evidence.upload) : '-', place(r.evidence?.upload, whatsapp)],
        ['Received by server', when(r.server_received_at), '-'],
      ],
    );

    pdf.heading('Audit log');
    pdf.table(
      [{ title: 'Time (WAT)', width: 82 }, { title: 'Event', width: 78 }, { title: 'By', width: 90 }, { title: 'IP address', width: 82 }, { title: 'Device or changes', width: 195 }],
      rows.map((row) => [
        when(row.recorded_at),
        `${EVENTS[row.event] ?? row.event}${row.revision ? ` (v${row.revision})` : ''}`,
        [row.actor?.name ?? (isWhatsApp(row) ? 'Agent on WhatsApp' : ''), row.actor?.phone].filter(Boolean).join(' '),
        ipOf(row),
        changesOf(row) || (row.actor?.user_agent ?? (isWhatsApp(row) ? WHATSAPP_NOTE : '')),
      ]),
      { size: 7 },
    );
    pdf.text(`Reference: ${r.id}. Tamper check of the whole log: ${intact}`, { size: 7 });
  }
  return pdf.finish();
}
