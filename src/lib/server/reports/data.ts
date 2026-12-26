import { AUTHORITATIVE_PARTIES, ELECTION_CANDIDATES_MAP, normalizePartyAcronym } from '@/data/authoritative-candidates';
import { OYO_LGAS, OYO_POLLING_UNITS, OYO_WARDS, PUBLIC_ELECTIONS, type PublicElectionEvent } from '@/data/oyo-data';
import { GOVERNORSHIP_ELECTION_ID, getElectionMode, getLgaIdForElection, type ElectionModes } from '@/lib/results/active-election';
import { listResults } from '@/lib/server/results-repo';
import { supabaseAdmin } from '@/lib/server/settings-store';
import type { LGA, PollingUnit, Result, Ward } from '@/types';

// What every report is built from: the chosen election and area, its results and its totals.

export class ReportError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export const lgaById = new Map<string, LGA>(OYO_LGAS.map((l) => [l.id, l]));
export const wardById = new Map<string, Ward>(OYO_WARDS.map((w) => [w.id, w]));

export interface ReportScope {
  election: PublicElectionEvent;
  training: boolean;
  lga?: LGA;
  ward?: Ward;
  pu?: PollingUnit;
  /** Polling units in the chosen area, in code order */
  units: PollingUnit[];
  /** e.g. "Sepeteri II ward, Saki East LGA" */
  area: string;
}

export function readScope(query: URLSearchParams, modes: ElectionModes): ReportScope {
  const election = PUBLIC_ELECTIONS.find((e) => e.id === query.get('election'));
  if (!election) throw new ReportError('Choose an election.', 400);

  const pick = <T,>(key: string, find: (id: string) => T | undefined): T | undefined => {
    const id = query.get(key);
    if (!id) return undefined;
    const found = find(id);
    if (!found) throw new ReportError(`Unknown ${key}.`, 400);
    return found;
  };
  const pu = pick('pu', (id) => OYO_POLLING_UNITS.find((p) => p.id === id));
  const ward = pick('ward', (id) => wardById.get(id)) ?? (pu && wardById.get(pu.ward_id));
  const electionLga = getLgaIdForElection(election.id);
  const lga = pick('lga', (id) => lgaById.get(id)) ?? lgaById.get(ward?.lga_id ?? electionLga ?? '');
  const mixed = (pu && ward && pu.ward_id !== ward.id) || (ward && lga && ward.lga_id !== lga.id);
  if (mixed || (electionLga && lga?.id !== electionLga)) throw new ReportError('That area is not part of this election.', 400);

  const units = OYO_POLLING_UNITS.filter(
    (p) => (!lga || p.lga_id === lga.id) && (!ward || p.ward_id === ward.id) && (!pu || p.id === pu.id),
  ).sort((a, b) => (a.code ?? '').localeCompare(b.code ?? ''));

  const data = query.get('data');
  return {
    election,
    training: data ? data === 'training' : getElectionMode(election.id, modes) === 'training',
    lga,
    ward,
    pu,
    units,
    area:
      [pu && `${pu.name} (${pu.code})`, ward && `${ward.name} ward`, lga && `${lga.name} LGA`].filter(Boolean).join(', ') ||
      'All 33 LGAs, Oyo State',
  };
}

/** What all these polling unit IDs start with, so only their rows are read from the database. */
export function unitPrefix({ units }: ReportScope): string {
  const [first = '', last = ''] = [units[0]?.id, units[units.length - 1]?.id];
  let n = 0;
  while (n < first.length && first[n] === last[n]) n++;
  const prefix = first.slice(0, n);
  return units.every((u) => u.id.startsWith(prefix)) ? prefix : 'pu-';
}

// ─── Status ──────────────────────────────────────────────────────────────────

export type ResultState = 'approved' | 'review' | 'correction' | 'rejected';

export function stateOf(r: Result): ResultState {
  if (r.status === 'REJECTED') return 'rejected';
  if (r.status === 'CLARIFICATION_REQUIRED') return 'correction';
  return r.verification_level === 'PUBLISHED' || r.status === 'PUBLISHED' || r.status === 'APPROVED' ? 'approved' : 'review';
}
export const STATE_NAMES: Record<ResultState, string> = {
  approved: 'Approved',
  review: 'Waiting for review',
  correction: 'Correction requested',
  rejected: 'Rejected',
};

export type Channel = 'whatsapp' | 'web' | 'staff';
export function channelOf(r: Result): Channel {
  if (r.source === 'WHATSAPP') return 'whatsapp';
  return /^(agent|trainee)-/.test(r.agent_id) ? 'web' : 'staff';
}
export const CHANNEL_NAMES: Record<Channel, string> = {
  whatsapp: 'WhatsApp',
  web: 'Web portal',
  staff: 'Reviewer or partner feed',
};

/** Results in the area, in polling unit code order, with the staff filters applied. */
export async function loadResults(scope: ReportScope, query?: URLSearchParams): Promise<Result[]> {
  const order = new Map(scope.units.map((u, i) => [u.id, i]));
  const state = query?.get('status');
  const channel = query?.get('channel');
  return (await listResults(scope.election.id, scope.training, unitPrefix(scope)))
    .filter(
      (r) =>
        order.has(r.polling_unit_id) &&
        (!state || stateOf(r) === state) &&
        (!channel || channelOf(r) === channel),
    )
    .sort((a, b) => order.get(a.polling_unit_id)! - order.get(b.polling_unit_id)!);
}

// ─── Totals ──────────────────────────────────────────────────────────────────

export interface Contestant {
  party: string;
  partyName: string;
  /** Governorship only: LGA results are recorded by party */
  candidate: string | null;
}

/** Everyone on the ballot, plus any other party that was given votes. */
export async function loadContestants(electionId: string, results: Result[]): Promise<Contestant[]> {
  const isGovernorship = electionId === GOVERNORSHIP_ELECTION_ID;
  const list: Contestant[] = ELECTION_CANDIDATES_MAP[electionId].map((c) => ({
    party: normalizePartyAcronym(c.partyAcronym),
    partyName: c.partyName,
    candidate: isGovernorship ? c.candidateName : null,
  }));
  if (isGovernorship) {
    // Names edited in Admin, as shown on the results page
    const { data } = await supabaseAdmin
      .from('candidates')
      .select('full_name, party:parties(abbreviation)')
      .eq('election_id', electionId);
    for (const row of (data ?? []) as unknown as Array<{ full_name: string; party: { abbreviation: string } | null }>) {
      const match = list.find((c) => c.party === normalizePartyAcronym(row.party?.abbreviation ?? ''));
      if (match && row.full_name) match.candidate = row.full_name;
    }
  }
  const voted = new Set(results.flatMap((r) => Object.entries(votesOf(r)).filter(([, v]) => v > 0).map(([p]) => p)));
  for (const party of voted) {
    if (list.some((c) => c.party === party)) continue;
    const partyName = AUTHORITATIVE_PARTIES.find((p) => p.abbreviation === party)?.name ?? party;
    list.push({ party, partyName, candidate: null });
  }
  return list;
}

export function votesOf(r: Result): Record<string, number> {
  const votes: Record<string, number> = {};
  for (const entry of r.entries ?? []) {
    const party = normalizePartyAcronym(entry.party_id || '');
    votes[party] = (votes[party] ?? 0) + (Number(entry.votes) || 0);
  }
  return votes;
}

export interface Tally {
  votes: Record<string, number>;
  valid: number;
  rejected: number;
  accredited: number;
  /** Polling units counted */
  counted: number;
}

/** Totals as on the results pages: every result except those a reviewer rejected. */
export function tally(results: Result[]): Tally {
  const total: Tally = { votes: {}, valid: 0, rejected: 0, accredited: 0, counted: 0 };
  for (const r of results) {
    if (stateOf(r) === 'rejected') continue;
    for (const [party, n] of Object.entries(votesOf(r))) {
      total.votes[party] = (total.votes[party] ?? 0) + n;
      total.valid += n;
    }
    total.rejected += r.invalid_votes ?? 0;
    total.accredited += r.accredited_voters ?? 0;
    total.counted++;
  }
  return total;
}

export type Level = 'lga' | 'ward' | 'pu';

export interface AreaRow {
  code: string;
  name: string;
  units: PollingUnit[];
  results: Result[];
}

/** The chosen area split into its LGAs, wards or polling units. */
export function splitBy(level: Level, scope: ReportScope, results: Result[]): AreaRow[] {
  const byUnit = new Map(results.map((r) => [r.polling_unit_id, r]));
  const rows = new Map<string, AreaRow>();
  for (const unit of scope.units) {
    const area = level === 'pu' ? unit : level === 'ward' ? wardById.get(unit.ward_id)! : lgaById.get(unit.lga_id)!;
    const row = rows.get(area.id) ?? { code: area.code ?? '', name: area.name, units: [], results: [] };
    row.units.push(unit);
    const result = byUnit.get(unit.id);
    if (result) row.results.push(result);
    rows.set(area.id, row);
  }
  return [...rows.values()];
}

// ─── Names and times ─────────────────────────────────────────────────────────

/** Date and time in Nigeria (WAT). */
export function when(iso: string | number | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date
    .toLocaleString('en-GB', {
      timeZone: 'Africa/Lagos', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit',
    })
    .replace(',', '');
}

/** Letters outside the basic Latin set (as in Yoruba names) lose their marks: "Ọ̀yọ́" gives "Oyo". */
export const plain = (text: string) =>
  text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014]/g, '-').replace(/[^\x20-\x7e\n]/g, '?');

const slug = (text: string) => plain(text).replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);

export const electionLabel = (electionId: string) =>
  electionId === GOVERNORSHIP_ELECTION_ID ? 'Governorship' : 'LGA-Election';

/** Election type, LGA, ward and polling unit, e.g. LGA-Election_Saki-East_Sepeteri-II_Town-Hall_30-31-09-001 */
export function unitFileName(scope: ReportScope, unit: PollingUnit): string {
  return [
    ...(scope.training ? ['TRAINING'] : []),
    electionLabel(scope.election.id),
    slug(lgaById.get(unit.lga_id)?.name ?? ''),
    slug(wardById.get(unit.ward_id)?.name ?? ''),
    slug(unit.name),
    (unit.code ?? unit.id).replace(/\//g, '-'),
  ].join('_');
}

export function reportFileName(kind: string, scope: ReportScope, extension: string, part?: number): string {
  const area = scope.pu
    ? unitFileName({ ...scope, training: false }, scope.pu)
    : [electionLabel(scope.election.id), scope.lga ? slug(scope.lga.name) : 'Oyo-State', scope.ward && slug(scope.ward.name)].filter(Boolean).join('_');
  return `${scope.training ? 'TRAINING_' : ''}${kind}_${area}${part ? `_part-${part}` : ''}.${extension}`;
}
