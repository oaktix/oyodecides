import { createClient } from '@supabase/supabase-js';

// Private key/value rows in `system_settings`, readable only with the service role key.
// Anything many people write at once (results, WhatsApp sessions, OTPs, agents) gets its
// own row, so simultaneous writes cannot overwrite each other.

export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

const TABLE = 'system_settings';
const PAGE_SIZE = 1000;
const UNIQUE_VIOLATION = '23505';

export interface SettingRow<T> {
  key: string;
  value: T;
}

const toRow = <T>({ key, value }: SettingRow<T>) => ({
  key,
  value,
  updated_at: new Date().toISOString(),
});

export async function getSetting<T>(key: string): Promise<T | null> {
  const { data, error } = await supabaseAdmin.from(TABLE).select('value').eq('key', key).maybeSingle();
  if (error) throw error;
  return (data?.value as T) ?? null;
}

export async function setSetting<T>(key: string, value: T): Promise<void> {
  await setSettings([{ key, value }]);
}

export async function setSettings<T>(rows: SettingRow<T>[]): Promise<void> {
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await supabaseAdmin
      .from(TABLE)
      .upsert(rows.slice(i, i + 500).map(toRow), { onConflict: 'key' });
    if (error) throw error;
  }
}

/** Creates the row only if it does not exist yet. Returns false if it already did. */
export async function insertSetting<T>(key: string, value: T): Promise<boolean> {
  const { error } = await supabaseAdmin.from(TABLE).insert(toRow({ key, value }));
  if (error?.code === UNIQUE_VIOLATION) return false;
  if (error) throw error;
  return true;
}

export async function deleteSettings(keys: string[]): Promise<void> {
  for (let i = 0; i < keys.length; i += 100) {
    const { error } = await supabaseAdmin.from(TABLE).delete().in('key', keys.slice(i, i + 100));
    if (error) throw error;
  }
}

/** One page of rows whose key starts with `prefix`, ordered by key, after `afterKey`. */
export async function pageSettings<T>(
  prefix: string,
  afterKey: string | null,
  limit: number,
): Promise<SettingRow<T>[]> {
  let query = supabaseAdmin.from(TABLE).select('key, value').like('key', `${prefix}%`);
  if (afterKey) query = query.gt('key', afterKey);
  const { data, error } = await query.order('key', { ascending: true }).limit(limit);
  if (error) throw error;
  return (data ?? []) as SettingRow<T>[];
}

export async function listSettings<T>(prefix: string): Promise<SettingRow<T>[]> {
  const all: SettingRow<T>[] = [];
  let after: string | null = null;
  for (;;) {
    const page: SettingRow<T>[] = await pageSettings<T>(prefix, after, PAGE_SIZE);
    all.push(...page);
    if (page.length < PAGE_SIZE) return all;
    after = page[page.length - 1].key;
  }
}

export async function findSettingsByField<T>(
  prefix: string,
  field: string,
  value: string,
): Promise<SettingRow<T>[]> {
  const { data, error } = await supabaseAdmin
    .from(TABLE)
    .select('key, value')
    .like('key', `${prefix}%`)
    .eq(`value->>${field}`, value)
    .limit(5);
  if (error) throw error;
  return (data ?? []) as SettingRow<T>[];
}
