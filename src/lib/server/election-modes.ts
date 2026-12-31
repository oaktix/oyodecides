import { DEFAULT_ELECTION_MODES, ELECTION_MODES, type ElectionMode, type ElectionModes, type ElectionScope } from '@/lib/results/active-election';
import { getSetting, setSetting } from './settings-store';

const MODES_KEY = 'election_modes';

export async function getElectionModes(): Promise<ElectionModes> {
  const stored = await getSetting<Partial<ElectionModes>>(MODES_KEY);
  const read = (scope: ElectionScope): ElectionMode =>
    ELECTION_MODES.find((mode) => mode === stored?.[scope]) ?? DEFAULT_ELECTION_MODES[scope];
  return { president: read('president'), governorship: read('governorship') };
}

export async function saveElectionModes(modes: ElectionModes, changedBy: string): Promise<void> {
  await setSetting(MODES_KEY, { ...modes, changed_by: changedBy, changed_at: new Date().toISOString() });
}

/** Server clock. ELECTION_TEST_NOW lets automated tests move the date and is ignored in production. */
export function electionNow(): Date {
  const override = process.env.NODE_ENV !== 'production' ? process.env.ELECTION_TEST_NOW : undefined;
  return override ? new Date(override) : new Date();
}
