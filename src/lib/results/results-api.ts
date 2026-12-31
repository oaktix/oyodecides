import { ELECTION_CANDIDATES_MAP } from '@/data/authoritative-candidates';
import { MOCK_PARTIES, OYO_POLLING_UNITS } from '@/data/oyo-data';
import { takeStamp } from '@/lib/evidence/geo';
import type { PollingUnit, Result } from '@/types';
import { PRESIDENTIAL_ELECTION_ID, getElectionMode, normalizeElectionId, type ElectionModes } from './active-election';

// Browser side of /api/results/store.

export interface SaveOutcome {
  result?: Result;
  error?: string;
  /** The server was not reached or failed, so the same submission can be sent again later */
  retryable?: boolean;
}

const PHOTO_FIELDS = ['result_sheet_url', 'selfie_url', 'morning_selfie_url'] as const;
const MAX_PHOTO_EDGE = 1800;

/** A smaller copy for display. Redrawing it drops any EXIF data, including location. */
export async function shrinkPhoto(dataUrl: string): Promise<string> {
  const image = new Image();
  image.src = dataUrl;
  await image.decode();
  const scale = Math.min(1, MAX_PHOTO_EDGE / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.8);
}

/** Shrinks photos still held as raw data, so they fit in the offline queue and in uploads. */
export async function shrinkPhotos<T extends Partial<Result>>(result: T): Promise<T> {
  const next = { ...result };
  for (const field of PHOTO_FIELDS) {
    const value = next[field];
    if (value?.startsWith('data:image')) next[field] = await shrinkPhoto(value).catch(() => value);
  }
  return next;
}

/** Uploads a photo still held as raw data and returns its permanent address. */
export async function uploadPhoto(value: string): Promise<string> {
  if (!value.startsWith('data:')) return value;
  const image = await shrinkPhoto(value).catch(() => value);
  const res = await fetch('/api/upload/cloudinary', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image, folder: 'oyo_election_monitor' }),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.url) throw new Error('Photo upload failed');
  return json.url;
}

async function uploadPhotos<T extends Partial<Result>>(result: T): Promise<T> {
  const next = { ...result };
  for (const field of PHOTO_FIELDS) {
    const value = next[field];
    if (value) next[field] = await uploadPhoto(value);
  }
  return next;
}

async function post(body: unknown): Promise<SaveOutcome> {
  const res = await fetch('/api/results/store', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => null);
  if (res.ok && json?.result) return { result: json.result };
  return {
    error: json?.error || 'The server did not accept this result. Please try again.',
    // 401: the agent signs in again and the same entry goes through
    retryable: res.status >= 500 || res.status === 401,
  };
}

const OFFLINE: SaveOutcome = { error: 'No connection to the server.', retryable: true };

export async function submitResult(result: Partial<Result>): Promise<SaveOutcome> {
  try {
    const { polling_unit: _pu, ...payload } = await uploadPhotos(result);
    void _pu;
    // The second location stamp: where the phone is when the result actually goes out
    if (payload.evidence) payload.evidence = { ...payload.evidence, upload: await takeStamp(8000) };
    return await post({ action: 'submit', result: payload });
  } catch {
    return OFFLINE;
  }
}

export async function updateResultOnServer(id: string, updates: Partial<Result>): Promise<SaveOutcome> {
  try {
    return await post({ action: 'update', id, updates: await uploadPhotos(updates) });
  } catch {
    return OFFLINE;
  }
}

/** Master admin: removes a result. The agent can then send Form EC8A again. */
export async function deleteResultOnServer(id: string): Promise<SaveOutcome> {
  try {
    return await post({ action: 'delete', id });
  } catch {
    return OFFLINE;
  }
}

/** Master admin: replaces the figures on a result, with a reason kept on the record. */
export async function overrideResultOnServer(
  id: string,
  figures: { accredited_voters: number; invalid_votes: number; party_votes: Record<string, number> },
  reason: string,
): Promise<SaveOutcome> {
  try {
    return await post({ action: 'override', id, figures, reason });
  } catch {
    return OFFLINE;
  }
}

/** Every result that counts right now, or null if the server could not be reached. */
export async function fetchAllResults(): Promise<{ results: Result[]; modes: ElectionModes } | null> {
  try {
    const all: Result[] = [];
    let cursor: string | null = null;
    let modes: ElectionModes;
    do {
      const query = new URLSearchParams();
      if (!localStorage.getItem('oyo_session_role')) query.set('public', '1');
      if (cursor) query.set('cursor', cursor);
      const res = await fetch(`/api/results/store?${query}`, { cache: 'no-store' });
      if (!res.ok) return null;
      const page = await res.json();
      all.push(...page.results);
      modes = page.modes;
      cursor = page.next;
    } while (cursor);
    return { results: mergeResults([], all, modes), modes };
  } catch {
    return null;
  }
}

let pollingUnits: Map<string, PollingUnit> | null = null;

/** Adds back the polling unit, party and candidate details that are not sent over the network. */
function hydrate(result: Result): Result {
  pollingUnits ??= new Map(OYO_POLLING_UNITS.map((p) => [p.id, p]));
  const electionId = normalizeElectionId(result.election_id);
  const candidates = ELECTION_CANDIDATES_MAP[electionId] ?? [];
  return {
    ...result,
    polling_unit: result.polling_unit ?? pollingUnits.get(result.polling_unit_id),
    entries: result.entries?.map((entry) => {
      const party =
        entry.party ??
        MOCK_PARTIES.find(
          (p) => p.id === entry.party_id || `party-${p.abbreviation.toLowerCase()}` === entry.party_id,
        );
      const standing = candidates.find((c) => c.partyAcronym === party?.abbreviation);
      return {
        ...entry,
        party,
        candidate:
          entry.candidate ??
          (standing && party
            ? {
                id: entry.candidate_id,
                election_id: result.election_id,
                party_id: party.id,
                full_name: standing.candidateName,
                position: electionId === PRESIDENTIAL_ELECTION_ID ? 'President' : 'Governor',
                photo_url: null,
                is_active: true,
                created_at: result.created_at,
              }
            : undefined),
      };
    }),
  };
}

const unitKey = (r: Result) => `${normalizeElectionId(r.election_id)}|${r.polling_unit_id}`;

/**
 * Combines result lists, keeping the newest result for each election and polling unit so a
 * corrected return replaces the old one instead of being counted twice.
 */
export function mergeResults(current: Result[], incoming: Result[], modes: ElectionModes | null): Result[] {
  const merged = new Map(current.map((r) => [unitKey(r), r]));
  for (const next of incoming) {
    if (modes && Boolean(next.is_training) !== (getElectionMode(next.election_id, modes) === 'training')) continue;
    const key = unitKey(next);
    const existing = merged.get(key);
    if (existing && (existing.updated_at || '') > (next.updated_at || '')) continue;
    // Public updates arrive without personal details; keep any we already have
    const keep =
      existing?.id === next.id && existing.agent_id && !next.agent_id
        ? {
            agent_id: existing.agent_id,
            selfie_url: existing.selfie_url,
            morning_selfie_url: existing.morning_selfie_url,
            ai_analysis: existing.ai_analysis,
            agent: existing.agent,
            agent_phone: existing.agent_phone,
            evidence: existing.evidence,
            latitude: existing.latitude,
            longitude: existing.longitude,
            location_available: existing.location_available,
          }
        : {};
    merged.set(key, hydrate({ ...next, ...keep }));
  }
  return [...merged.values()].sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''));
}
