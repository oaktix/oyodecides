import type { DemoAccount } from '@/data/oyo-data';
import { electionNow } from './election-modes';
import { getSetting, listSettings, setSetting } from './settings-store';

// Each agent's attendance for the day, one row each: `checkin:<date>:<agent id>`.

const ONLINE_MS = 10 * 60 * 1000;
export const CHECKLIST_ITEMS = 6;

export interface CheckIn {
  selfie_url?: string;
  selfie_at?: string;
  checklist_done?: number;
  battery?: number | null;
  /** Last contact from the portal; WhatsApp does not count as being online */
  portal_seen_at?: string;
}

const today = () => new Date(electionNow().getTime() + 60 * 60 * 1000).toISOString().slice(0, 10); // WAT
const prefix = () => `checkin:${today()}:`;

/** Today's attendance, with its date so a phone that was offline can tell if it is out of date. */
export async function getCheckIn(agentId: string): Promise<CheckIn & { date: string }> {
  return { ...(await getSetting<CheckIn>(prefix() + agentId)), date: today() };
}

/**
 * Adds to today's attendance, shared by the portal and WhatsApp. The first selfie of the day is
 * kept and a completed checklist stays completed, whichever of the two sends the next update.
 */
export async function recordCheckIn(agentId: string, update: CheckIn): Promise<CheckIn & { date: string }> {
  const key = prefix() + agentId;
  const current = (await getSetting<CheckIn>(key)) ?? {};
  const next: CheckIn = { ...current, ...update };
  if (current.selfie_url) next.selfie_url = current.selfie_url;
  else if (update.selfie_url) next.selfie_at = new Date().toISOString();
  if ((current.checklist_done ?? 0) >= CHECKLIST_ITEMS) next.checklist_done = current.checklist_done;
  await setSetting(key, next);
  return { ...next, date: today() };
}

/** Adds today's attendance to agent accounts for the staff roster. */
export async function withCheckIns(accounts: DemoAccount[]): Promise<DemoAccount[]> {
  const start = prefix();
  const attendance = new Map(
    (await listSettings<CheckIn>(start)).map((row) => [row.key.slice(start.length), row.value]),
  );
  return accounts.map((account) => {
    const c = attendance.get(account.id);
    if (!c) return account;
    return {
      ...account,
      morning_selfie_taken: Boolean(c.selfie_url),
      morning_selfie_url: c.selfie_url ?? null,
      morning_selfie_taken_at: c.selfie_at ?? null,
      checklist_verified_count: c.checklist_done ?? 0,
      battery_percentage: c.battery ?? null,
      is_online: Boolean(c.portal_seen_at && Date.now() - Date.parse(c.portal_seen_at) < ONLINE_MS),
    };
  });
}
