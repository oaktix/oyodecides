import * as XLSX from 'xlsx';
import type { Result } from '@/types';
import {
  CHANNEL_NAMES,
  STATE_NAMES,
  channelOf,
  lgaById,
  loadContestants,
  splitBy,
  stateOf,
  tally,
  type Channel,
  votesOf,
  wardById,
  when,
  type Level,
  type ReportScope,
} from './data';
import { ReportPdf, type Column } from './pdf';

const LEVEL_NAMES: Record<Level, string> = { lga: 'LGA', ward: 'Ward', pu: 'Polling unit' };
const NOT_OFFICIAL = 'Independent observer tally. Not an official INEC declaration.';

/**
 * The results PDF. The public version holds only candidate, party and vote counts, including
 * rejected votes. `staff` adds BVAS totals and any filters used.
 */
export async function resultsPdf(
  scope: ReportScope,
  results: Result[],
  level: Level | null,
  staff?: { filters: string },
): Promise<Buffer> {
  const contestants = await loadContestants(scope.election.id, results);
  const total = tally(results);
  const states = results.map(stateOf);
  const unapproved = states.filter((s) => s === 'review' || s === 'correction').length;
  const byParty = contestants.every((c) => !c.candidate);

  const pdf = new ReportPdf({ landscape: Boolean(level), training: scope.training, footer: NOT_OFFICIAL });
  pdf.title(scope.election.name, [
    scope.area,
    `Results from ${total.counted.toLocaleString('en-GB')} of ${scope.units.length.toLocaleString('en-GB')} polling unit(s).` +
      (unapproved > 0 ? ` ${unapproved.toLocaleString('en-GB')} of these are still being reviewed and may change.` : ''),
    ...(staff?.filters ? [`Filtered: ${staff.filters}. These are not full totals.`] : []),
    NOT_OFFICIAL,
  ]);

  if (total.counted === 0) {
    pdf.text('No result has been received for this area yet.', { size: 11, bold: true });
    return pdf.finish();
  }

  const ranked = [...contestants].sort((a, b) => (total.votes[b.party] ?? 0) - (total.votes[a.party] ?? 0));
  pdf.table(
    [...(byParty ? [] : [{ title: 'Candidate', width: 200 }]), { title: 'Party', width: 220 }, { title: 'Votes', width: 80, right: true }],
    [
      ...ranked.map((c) => [...(byParty ? [] : [c.candidate ?? '-']), `${c.partyName} (${c.party})`, total.votes[c.party] ?? 0]),
      [...(byParty ? [] : ['']), 'Valid votes', total.valid],
      [...(byParty ? [] : ['']), 'Rejected votes', total.rejected],
      ...(staff ? [[...(byParty ? [] : ['']), 'BVAS accredited voters', total.accredited]] : []),
    ],
    { size: 9 },
  );

  const { byState, byChannel } = breakdownOf(results);
  pdf.heading('Review status and channel');
  pdf.table(
    [{ title: 'Review status', width: 260 }, { title: 'Polling units', width: 80, right: true }],
    [
      ['Approved', byState.approved],
      ['Waiting for review', byState.review],
      ['Correction requested', byState.correction],
    ],
    { size: 9 },
  );
  pdf.table(
    [{ title: 'Sent through', width: 260 }, { title: 'Polling units', width: 80, right: true }],
    [
      [CHANNEL_NAMES.web, byChannel.web],
      [CHANNEL_NAMES.whatsapp, byChannel.whatsapp],
      [CHANNEL_NAMES.staff, byChannel.staff],
      [CHANNEL_NAMES.partner, byChannel.partner],
    ],
    { size: 9 },
  );

  if (level) {
    const areas = splitBy(level, scope, results)
      .map((area) => ({ ...area, total: tally(area.results) }))
      .filter((area) => area.total.counted > 0);
    pdf.heading(`Results by ${LEVEL_NAMES[level].toLowerCase()}`);
    const columns: Column[] = [
      { title: 'Code', width: level === 'pu' ? 58 : 38 },
      { title: LEVEL_NAMES[level], width: 125 },
      ...(level === 'pu' ? [] : [{ title: 'PUs', width: 34, right: true }]),
      ...contestants.map((c) => ({ title: c.party, width: 29, right: true })),
      { title: 'Rejected', width: 38, right: true },
    ];
    pdf.table(
      columns,
      areas.map((a) => [
        a.code,
        a.name,
        ...(level === 'pu' ? [] : [`${a.total.counted}/${a.units.length}`]),
        ...contestants.map((c) => a.total.votes[c.party] ?? 0),
        a.total.rejected,
      ]),
      { size: 7 },
    );
    pdf.text(`Areas that have not reported are left out. Party codes: ${contestants.map((c) => `${c.party} = ${c.partyName}`).join('; ')}.`, { size: 7 });
  }
  return pdf.finish();
}

type Row = Record<string, string | number | null>;

/**
 * How many polling units in these results are approved, waiting for review or awaiting a
 * correction, and how many came through each channel. Rejected results are left out, as in totals.
 */
export function breakdownOf(results: Result[]) {
  const counted = results.filter((r) => stateOf(r) !== 'rejected');
  const byState = { approved: 0, review: 0, correction: 0 };
  const byChannel: Record<Channel, number> = { web: 0, whatsapp: 0, staff: 0, partner: 0 };
  for (const r of counted) {
    const state = stateOf(r);
    if (state !== 'rejected') byState[state] += 1;
    byChannel[channelOf(r)] += 1;
  }
  return { byState, byChannel };
}

export function toWorkbook(sheets: Record<string, Row[]>): Buffer {
  const book = XLSX.utils.book_new();
  for (const [name, rows] of Object.entries(sheets)) {
    const sheet = XLSX.utils.json_to_sheet(rows.length > 0 ? rows : [{ Note: 'Nothing to show' }]);
    const keys = Object.keys(rows[0] ?? { Note: '' });
    sheet['!cols'] = keys.map((key) => ({
      wch: Math.min(48, Math.max(key.length, ...rows.slice(0, 200).map((r) => String(r[key] ?? '').length)) + 2),
    }));
    if (sheet['!ref']) sheet['!autofilter'] = { ref: sheet['!ref'] };
    XLSX.utils.book_append_sheet(book, sheet, name);
  }
  return XLSX.write(book, { type: 'buffer', bookType: 'xlsx', compression: true });
}

export const aboutScope = (scope: ReportScope, filters: string): Row[] => [
  ...(scope.training ? [{ Item: 'WARNING', Detail: 'TRAINING DATA. THESE ARE NOT REAL RESULTS.' }] : []),
  { Item: 'Election', Detail: scope.election.name },
  { Item: 'Area', Detail: scope.area },
  { Item: 'Filters', Detail: filters || 'None' },
  { Item: 'Made', Detail: `${when(Date.now())} WAT` },
  { Item: 'Times', Detail: 'Nigerian time (WAT) unless a column says otherwise' },
  { Item: 'Status', Detail: NOT_OFFICIAL },
];

/** Every polling unit in the area, including those with no result, plus totals by ward and LGA. */
export async function resultsWorkbook(scope: ReportScope, results: Result[], filters: string): Promise<Buffer> {
  const contestants = await loadContestants(scope.election.id, results);
  const partyCells = (votes: Record<string, number>) => Object.fromEntries(contestants.map((c) => [c.party, votes[c.party] ?? 0]));
  const total = tally(results);
  const byUnit = new Map(results.map((r) => [r.polling_unit_id, r]));

  const areaSheet = (level: Level): Row[] =>
    splitBy(level, scope, results).map((area) => {
      const t = tally(area.results);
      const b = breakdownOf(area.results);
      return {
        Code: area.code,
        [LEVEL_NAMES[level]]: area.name,
        'PUs counted': t.counted,
        'PUs in area': area.units.length,
        ...partyCells(t.votes),
        'Valid votes': t.valid,
        'Rejected votes': t.rejected,
        'Total cast': t.valid + t.rejected,
        'BVAS accredited': t.accredited,
        'Approved PUs': b.byState.approved,
        'Waiting for review PUs': b.byState.review,
        'Correction requested PUs': b.byState.correction,
        'Via web': b.byChannel.web,
        'Via WhatsApp': b.byChannel.whatsapp,
        'Via reviewer': b.byChannel.staff,
        'Via partner': b.byChannel.partner,
      };
    });
  const overall = breakdownOf(results);

  return toWorkbook({
    Totals: [
      ...contestants
        .map((c) => ({ Candidate: c.candidate ?? '', Party: c.partyName, Code: c.party, Votes: total.votes[c.party] ?? 0 }))
        .sort((a, b) => b.Votes - a.Votes),
      { Candidate: '', Party: 'Valid votes', Code: '', Votes: total.valid },
      { Candidate: '', Party: 'Rejected votes', Code: '', Votes: total.rejected },
      { Candidate: '', Party: 'BVAS accredited voters', Code: '', Votes: total.accredited },
      { Candidate: '', Party: 'Polling units counted', Code: '', Votes: total.counted },
      { Candidate: '', Party: 'Polling units in area', Code: '', Votes: scope.units.length },
      { Candidate: '', Party: 'Approved polling units', Code: '', Votes: overall.byState.approved },
      { Candidate: '', Party: 'Waiting for review polling units', Code: '', Votes: overall.byState.review },
      { Candidate: '', Party: 'Correction requested polling units', Code: '', Votes: overall.byState.correction },
      { Candidate: '', Party: 'Sent via web', Code: '', Votes: overall.byChannel.web },
      { Candidate: '', Party: 'Sent via WhatsApp', Code: '', Votes: overall.byChannel.whatsapp },
      { Candidate: '', Party: 'Sent via reviewer', Code: '', Votes: overall.byChannel.staff },
      { Candidate: '', Party: 'Sent via partner', Code: '', Votes: overall.byChannel.partner },
    ],
    'By LGA': areaSheet('lga'),
    'By ward': areaSheet('ward'),
    'By polling unit': scope.units
      .filter((u) => !filters || byUnit.has(u.id))
      .map((u) => {
        const r = byUnit.get(u.id);
        const valid = r ? Object.values(votesOf(r)).reduce((a, b) => a + b, 0) : null;
        return {
          'PU code': u.code,
          LGA: lgaById.get(u.lga_id)?.name ?? '',
          Ward: wardById.get(u.ward_id)?.name ?? '',
          'Polling unit': u.name,
          Status: r ? STATE_NAMES[stateOf(r)] : 'No result received',
          ...(r ? partyCells(votesOf(r)) : Object.fromEntries(contestants.map((c) => [c.party, null]))),
          'Valid votes': valid,
          'Rejected votes': r ? r.invalid_votes ?? 0 : null,
          'Total cast': r ? valid! + (r.invalid_votes ?? 0) : null,
          'BVAS accredited': r?.accredited_voters ?? null,
          Problem: r?.has_mathematical_discrepancy ? r.discrepancy_explanation ?? 'Figures do not balance' : '',
          'Sent through': r ? CHANNEL_NAMES[channelOf(r)] : '',
          Agent: r?.agent?.full_name ?? '',
          'Agent phone': r?.agent_phone ?? '',
          'Received (WAT)': when(r?.server_received_at),
          Version: r?.revision_number ?? null,
          'Reviewed by': r?.reviewed_by ?? '',
          'Reviewed (WAT)': when(r?.reviewed_at),
          'Form EC8A photo': r ? (r.result_sheet_url ? 'Yes' : 'No') : '',
          'Reference ID': r?.id ?? '',
        };
      }),
    About: aboutScope(scope, filters),
  });
}
