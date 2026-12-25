import { OYO_LGAS, OYO_POLLING_UNITS, OYO_WARDS, type DemoAccount } from '@/data/oyo-data';
import { formatPhone, isUsablePhone, phoneKey } from '@/lib/phone';
import type { PollingUnit } from '@/types';
import {
  deleteSettings,
  findSettingsByField,
  getSetting,
  listSettings,
  setSetting,
  setSettings,
} from './settings-store';

// Staff (reviewers, supervisors, situation room, admin) share one small list.
// Polling unit agents have one row each, keyed by phone: `agent:<phoneKey>`.

const STAFF_KEY = 'live_user_accounts';
const AGENT_PREFIX = 'agent:';

interface AgentRecord {
  name: string;
  phone: string;
  pu_id: string;
  created_at: string;
}

export interface RegisteredAccount {
  account: DemoAccount;
  /** False for the old sample agent accounts, which may only be used for training */
  registered: boolean;
}

export const puById = new Map<string, PollingUnit>(OYO_POLLING_UNITS.map((p) => [p.id, p]));
const normalizeCode = (code: string) => code.trim().replace(/[\s_/]+/g, '-').toLowerCase();
const puByCode = new Map<string, PollingUnit>();
for (const pu of OYO_POLLING_UNITS) {
  for (const code of [pu.code, pu.delimitation_code]) if (code) puByCode.set(normalizeCode(code), pu);
}

export function findPollingUnitByCode(code: string): PollingUnit | undefined {
  return puByCode.get(normalizeCode(code));
}

export function agentAccount(id: string, name: string, phone: string, pu: PollingUnit): DemoAccount {
  const ward = OYO_WARDS.find((w) => w.id === pu.ward_id);
  const lga = OYO_LGAS.find((l) => l.id === pu.lga_id);
  return {
    id,
    role: 'FIELD_AGENT',
    name,
    full_name: name,
    title: 'Polling Unit Agent',
    email: '',
    phone: formatPhone(phone),
    jurisdiction: [pu.name, ward?.name, lga?.name].filter(Boolean).join(', '),
    assigned_lga_id: pu.lga_id,
    assigned_ward_id: pu.ward_id,
    assigned_polling_unit_id: pu.id,
    account_status: 'ACTIVE',
  };
}

function toAccount(key: string, record: AgentRecord): DemoAccount | null {
  const pu = puById.get(record.pu_id);
  return pu ? agentAccount(`agent-${key.slice(AGENT_PREFIX.length)}`, record.name, record.phone, pu) : null;
}

// ─── Lookup ──────────────────────────────────────────────────────────────────

async function readStaffList(): Promise<DemoAccount[]> {
  const list = await getSetting<DemoAccount[]>(STAFF_KEY);
  return Array.isArray(list) ? list : [];
}

export async function listStaff(): Promise<DemoAccount[]> {
  return (await readStaffList()).filter((a) => a.role !== 'FIELD_AGENT');
}

export async function findAccountByPhone(phone: string): Promise<RegisteredAccount | null> {
  const key = phoneKey(phone);
  if (!key || !isUsablePhone(phone)) return null;

  const [agent, accounts] = await Promise.all([
    getSetting<AgentRecord>(AGENT_PREFIX + key),
    readStaffList(),
  ]);
  const matches = accounts.filter((a) => phoneKey(a.phone) === key);
  const staff = matches.find((a) => a.role !== 'FIELD_AGENT');
  if (staff) return { account: withoutPassword(staff), registered: true };

  const account = agent && toAccount(AGENT_PREFIX + key, agent);
  if (account) return { account, registered: true };

  const sample = matches.find((a) => puById.has(a.assigned_polling_unit_id ?? ''));
  return sample ? { account: withoutPassword(sample), registered: false } : null;
}

export function withoutPassword(account: DemoAccount): DemoAccount {
  const { password: _password, ...safe } = account;
  void _password;
  return safe;
}

export function isSuspended(account: DemoAccount): boolean {
  return account.account_status === 'SUSPENDED' || account.account_status === 'DEACTIVATED';
}

/** Whether a staff member's assignment includes this LGA. */
export function coversLga(account: DemoAccount, lgaId: string | null | undefined): boolean {
  if (account.role === 'SUPER_ADMIN' || account.role === 'OWNER') return true;
  if (!lgaId) return false;
  const assigned = account.assigned_lga_ids?.length ? account.assigned_lga_ids : [account.assigned_lga_id];
  return assigned.includes('all') || assigned.includes(lgaId);
}

// ─── Staff changes ───────────────────────────────────────────────────────────

export async function saveStaff(incoming: DemoAccount): Promise<string | null> {
  if (!isUsablePhone(incoming.phone)) {
    return 'Enter a valid Nigerian WhatsApp number. Staff sign in with their phone number.';
  }
  const key = phoneKey(incoming.phone)!;
  const accounts = await readStaffList();
  const clash = accounts.find(
    (a) => a.id !== incoming.id && a.role !== 'FIELD_AGENT' && phoneKey(a.phone) === key,
  );
  if (clash) return `This phone number is already used by ${clash.name}.`;
  if (await getSetting(AGENT_PREFIX + key)) return 'This phone number belongs to a polling unit agent.';

  const existing = accounts.find((a) => a.id === incoming.id);
  if (existing?.role === 'SUPER_ADMIN' && incoming.role !== 'SUPER_ADMIN' && !hasOtherAdmin(accounts, incoming.id)) {
    return 'This is the only Super Admin who can sign in. Add another one first.';
  }
  const saved = { ...existing, ...incoming, phone: formatPhone(incoming.phone) };
  await setSetting(STAFF_KEY, existing ? accounts.map((a) => (a.id === saved.id ? saved : a)) : [...accounts, saved]);
  return null;
}

export async function deleteAccount(id: string): Promise<string | null> {
  if (id.startsWith('agent-')) {
    await deleteSettings([AGENT_PREFIX + id.slice('agent-'.length)]);
    return null;
  }
  const accounts = await readStaffList();
  if (accounts.find((a) => a.id === id)?.role === 'SUPER_ADMIN' && !hasOtherAdmin(accounts, id)) {
    return 'This is the only Super Admin who can sign in. Add another one first.';
  }
  await setSetting(STAFF_KEY, accounts.filter((a) => a.id !== id));
  return null;
}

function hasOtherAdmin(accounts: DemoAccount[], id: string): boolean {
  return accounts.some((a) => a.id !== id && a.role === 'SUPER_ADMIN' && !isSuspended(a) && isUsablePhone(a.phone));
}

// ─── Agent roster ────────────────────────────────────────────────────────────

export async function listAgents(): Promise<DemoAccount[]> {
  const rows = await listSettings<AgentRecord>(AGENT_PREFIX);
  return rows.flatMap((row) => toAccount(row.key, row.value) ?? []);
}

export async function saveAgent(input: {
  name: string;
  phone: string;
  puId: string;
  previousId?: string;
  replace?: boolean;
}): Promise<{ error?: string; needsReplace?: boolean }> {
  const name = input.name.trim();
  const pu = puById.get(input.puId);
  if (!name) return { error: "Enter the agent's name." };
  if (!pu) return { error: 'Choose a valid polling unit.' };
  if (!isUsablePhone(input.phone)) return { error: 'Enter a valid Nigerian WhatsApp number.' };

  const key = AGENT_PREFIX + phoneKey(input.phone)!;
  const previousKey = input.previousId?.startsWith('agent-')
    ? AGENT_PREFIX + input.previousId.slice('agent-'.length)
    : null;

  const staff = (await listStaff()).find((a) => phoneKey(a.phone) === phoneKey(input.phone));
  if (staff) return { error: `This phone number belongs to ${staff.name} (staff).` };

  const samePhone = await getSetting<AgentRecord>(key);
  if (samePhone && key !== previousKey && samePhone.pu_id !== pu.id) {
    return { error: `This phone number is already assigned to ${puById.get(samePhone.pu_id)?.name ?? 'another polling unit'}.` };
  }
  const samePu = (await findSettingsByField<AgentRecord>(AGENT_PREFIX, 'pu_id', pu.id)).filter(
    (row) => row.key !== key && row.key !== previousKey,
  );
  if (samePu.length > 0 && !input.replace) {
    return { error: `${pu.name} is already assigned to ${samePu[0].value.name}.`, needsReplace: true };
  }

  await setSetting<AgentRecord>(key, {
    name,
    phone: formatPhone(input.phone),
    pu_id: pu.id,
    created_at: samePhone?.created_at ?? new Date().toISOString(),
  });
  const outdated = samePu.map((row) => row.key);
  if (previousKey && previousKey !== key) outdated.push(previousKey);
  if (outdated.length > 0) await deleteSettings(outdated);
  return {};
}

function parseDelimited(text: string): string[][] {
  const firstLine = text.split(/\r?\n/, 1)[0];
  const delimiter = ['\t', ';', ','].find((d) => firstLine.includes(d)) ?? ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === delimiter) { row.push(cell.trim()); cell = ''; }
    else if (c === '\n') { row.push(cell.trim()); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  row.push(cell.trim());
  rows.push(row);
  return rows.filter((r) => r.some(Boolean));
}

export interface ImportReport {
  valid: number;
  added: number;
  replaced: number;
  errors: Array<{ line: number; message: string }>;
}

/** Imports `pu_code, name, phone` rows. Rows with problems are skipped and reported. */
export async function importAgents(csv: string, dryRun: boolean): Promise<ImportReport> {
  const rows = parseDelimited(csv.replace(/^\uFEFF/, ''));
  const errors: ImportReport['errors'] = [];

  let columns = { pu: 0, name: 1, phone: 2 };
  const header = (rows[0] ?? []).map((h) => h.toLowerCase().replace(/[^a-z]/g, ''));
  const hasHeader = header.some((h) => h.includes('phone')) || header.some((h) => h === 'name');
  if (hasHeader) {
    const find = (...names: string[]) => header.findIndex((h) => names.includes(h));
    columns = {
      pu: find('pucode', 'pu', 'code', 'pollingunitcode', 'pollingunit'),
      name: find('name', 'fullname', 'agentname', 'agent'),
      phone: find('phone', 'phonenumber', 'agentphone', 'whatsapp', 'whatsappnumber'),
    };
    if (columns.pu < 0 || columns.name < 0 || columns.phone < 0) {
      return { valid: 0, added: 0, replaced: 0, errors: [{ line: 1, message: 'The header must have pu_code, name and phone columns.' }] };
    }
  }

  const [staff, existing] = await Promise.all([listStaff(), listSettings<AgentRecord>(AGENT_PREFIX)]);
  const staffPhones = new Map(staff.map((a) => [phoneKey(a.phone), a.name]));
  const puOfPhone = new Map(existing.map((r) => [r.key, r.value.pu_id]));
  const phoneOfPu = new Map(existing.map((r) => [r.value.pu_id, r.key]));

  const accepted = new Map<string, AgentRecord>(); // by phone row key
  const lineOfPu = new Map<string, number>();
  const lineOfPhone = new Map<string, number>();

  rows.slice(hasHeader ? 1 : 0).forEach((cells, index) => {
    const line = index + (hasHeader ? 2 : 1);
    const fail = (message: string) => errors.push({ line, message });
    const code = cells[columns.pu] ?? '';
    const name = cells[columns.name] ?? '';
    const phone = cells[columns.phone] ?? '';

    const pu = findPollingUnitByCode(code);
    if (!pu) return fail(`Polling unit code "${code}" was not found`);
    if (!name) return fail('Name is missing');
    if (!isUsablePhone(phone)) return fail(`Phone number "${phone}" is not valid`);

    const phoneId = phoneKey(phone)!;
    const key = AGENT_PREFIX + phoneId;
    if (staffPhones.has(phoneId)) return fail(`Phone number belongs to ${staffPhones.get(phoneId)} (staff)`);
    if (lineOfPhone.has(key)) return fail(`Same phone number as line ${lineOfPhone.get(key)}`);
    if (lineOfPu.has(pu.id)) return fail(`Same polling unit as line ${lineOfPu.get(pu.id)}`);
    lineOfPhone.set(key, line);
    lineOfPu.set(pu.id, line);
    accepted.set(key, { name, phone: formatPhone(phone), pu_id: pu.id, created_at: new Date().toISOString() });
  });

  // Moving a phone to a new unit is fine only if the file also covers it; otherwise flag it
  for (const [key, record] of [...accepted]) {
    const currentPu = puOfPhone.get(key);
    if (currentPu && currentPu !== record.pu_id && !lineOfPu.has(currentPu)) {
      errors.push({
        line: lineOfPhone.get(key)!,
        message: `Phone number is already assigned to ${puById.get(currentPu)?.code ?? currentPu}. Remove that agent first`,
      });
      accepted.delete(key);
    }
  }

  const outdated: string[] = [];
  for (const [key, record] of accepted) {
    const holder = phoneOfPu.get(record.pu_id);
    if (holder && holder !== key && !accepted.has(holder)) outdated.push(holder);
  }
  const replaced = [...accepted.values()].filter((r) => phoneOfPu.has(r.pu_id)).length;

  if (!dryRun && accepted.size > 0) {
    await setSettings([...accepted].map(([key, value]) => ({ key, value })));
    await deleteSettings(outdated);
  }
  errors.sort((a, b) => a.line - b.line);
  return { valid: accepted.size, added: accepted.size - replaced, replaced, errors };
}
