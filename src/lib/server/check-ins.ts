import type { DemoAccount } from '@/data/oyo-data';
import { electionNow } from './election-modes';
import { getSetting, listSettings, setSetting } from './settings-store';

// Each agent's attendance for the day, one row each: `checkin:<date>:<agent id>`.

const ONLINE_MS = 10 * 60 * 1000;

interface CheckIn {
  selfie_url?: string;
  selfie_at?: string;
  checklist_done?: number;
  battery?: number | null;
  /** Last contact from the portal; WhatsApp does not count as being online */
  portal_seen_at?: string;
}

const prefix = () => {
  const lagos = new Date(electionNow().getTime() + 60 * 60 * 1000);
  return `checkin:${lagos.toISOString().slice(0, 10)}:`;
};

export async function recordCheckIn(agentId: string, update: CheckIn): Promise<void> {
  const key = prefix() + agentId;
  const current = (await getSetting<CheckIn>(key)) ?? {};
  const next: CheckIn = { ...current, ...update };
  if (update.selfie_url && !current.selfie_at) next.selfie_at = new Date().toISOString();
  await setSetting(key, next);
}

/** Adds today's attendance to agent accounts for the staff roster. */
export async function withCheckIns(accounts: DemoAccount[]): Promise<DemoAccount[]> {
  const start = prefix();
  const today = new Map(
    (await listSettings<CheckIn>(start)).map((row) => [row.key.slice(start.length), row.value]),
  );
  return accounts.map((account) => {
    const c = today.get(account.id);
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
