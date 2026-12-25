import type { DemoAccount } from '@/data/oyo-data';
import type { StaffActivity } from '@/types';
import { listSettings, pageSettings, setSetting } from './settings-store';

// What staff do, one row per action, and when each was last using the portal.

const ACTIVITY = 'activity:';
const SEEN = 'staff-seen:';

export async function logActivity(
  account: DemoAccount,
  action: string,
  details: { lgaId?: string | null; subject?: string | null; training?: boolean } = {},
): Promise<void> {
  const entry: StaffActivity = {
    at: new Date().toISOString(),
    staff_id: account.id,
    name: account.name,
    role: account.role,
    action,
    lga_id: details.lgaId ?? null,
    subject: details.subject ?? null,
    training: Boolean(details.training),
  };
  // Rows are read in key order, so counting down puts the newest first
  const order = String(1e14 - Date.now()).padStart(15, '0');
  await setSetting(`${ACTIVITY}${order}:${Math.random().toString(36).slice(2, 7)}`, entry).catch((err) =>
    console.error('[staff-activity] not recorded:', err),
  );
}

export async function recentActivity(limit: number): Promise<StaffActivity[]> {
  return (await pageSettings<StaffActivity>(ACTIVITY, null, limit)).map((row) => row.value);
}

export async function trainingActivityKeys(): Promise<string[]> {
  return (await listSettings<StaffActivity>(ACTIVITY)).filter((r) => r.value.training).map((r) => r.key);
}

export async function markSeen(accountId: string): Promise<void> {
  await setSetting(SEEN + accountId, { at: new Date().toISOString() }).catch(() => {});
}

export async function lastSeen(): Promise<Record<string, string>> {
  const rows = await listSettings<{ at: string }>(SEEN);
  return Object.fromEntries(rows.map((row) => [row.key.slice(SEEN.length), row.value.at]));
}
