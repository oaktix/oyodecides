import { OYO_LGAS, OYO_POLLING_UNITS, OYO_WARDS, type DemoAccount } from '@/data/oyo-data';
import { formatPhone, isUsablePhone, phoneKey } from '@/lib/phone';
import { assignedLgas } from '@/lib/roles';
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

export async function findAccountByPhone(phone: string): Promise<DemoAccount | null> {
  const key = phoneKey(phone);
  if (!key || !isUsablePhone(phone)) return null;

  const [agent, accounts] = await Promise.all([
    getSetting<AgentRecord>(AGENT_PREFIX + key),
    readStaffList(),
  ]);
  const staff = accounts.find((a) => a.role !== 'FIELD_AGENT' && phoneKey(a.phone) === key);
  if (staff) return withoutPassword(staff);
  return agent ? toAccount(AGENT_PREFIX + key, agent) : null;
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
  const assigned = assignedLgas(account);
  return assigned.includes('all') || (Boolean(lgaId) && assigned.includes(lgaId!));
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
  return rows;
}

/**
 * Reads rows with the given columns, by header name or, without a header, by position.
 * Returns null when there is a header but a column is missing.
 */
function readTable<K extends string>(csv: string, columns: Record<K, string[]>) {
  const rows = parseDelimited(csv.replace(/^\uFEFF/, ''))
    .map((cells, i) => ({ line: i + 1, cells }))
    .filter((r) => r.cells.some(Boolean));
  const keys = Object.keys(columns) as K[];
  const header = (rows[0]?.cells ?? []).map((h) => h.toLowerCase().replace(/[^a-z]/g, ''));
  const hasHeader = header.some((h) => h.includes('phone') || h === 'name');
  const position = (key: K) => (hasHeader ? header.findIndex((h) => columns[key].includes(h)) : keys.indexOf(key));
  if (keys.some((key) => position(key) < 0)) return null;
  return rows.slice(hasHeader ? 1 : 0).map(({ line, cells }) => ({
    line,
    values: Object.fromEntries(keys.map((key) => [key, cells[position(key)] ?? ''])) as Record<K, string>,
  }));
}

const NAME_HEADERS = ['name', 'fullname', 'agentname', 'agent', 'reviewername', 'reviewer'];
const PHONE_HEADERS = ['phone', 'phonenumber', 'agentphone', 'reviewerphone', 'whatsapp', 'whatsappnumber'];

export interface ImportReport {
  valid: number;
  added: number;
  replaced: number;
  errors: Array<{ line: number; message: string }>;
  /** Where the accepted people will be placed, so a wrong LGA is seen before saving. */
  placements: Array<{ code: string; place: string; people: number }>;
}

const headerError = (message: string): ImportReport => ({
  valid: 0, added: 0, replaced: 0, placements: [], errors: [{ line: 1, message }],
});

/** Imports `pu_code, name, phone` rows. Rows with problems are skipped and reported. */
export async function importAgents(csv: string, dryRun: boolean): Promise<ImportReport> {
  const rows = readTable(csv, {
    pu: ['pucode', 'pu', 'code', 'pollingunitcode', 'pollingunit'],
    name: NAME_HEADERS,
    phone: PHONE_HEADERS,
  });
  if (!rows) return headerError('The header must have pu_code, name and phone columns.');
  const errors: ImportReport['errors'] = [];

  const [staff, existing] = await Promise.all([listStaff(), listSettings<AgentRecord>(AGENT_PREFIX)]);
  const staffPhones = new Map(staff.map((a) => [phoneKey(a.phone), a.name]));
  const puOfPhone = new Map(existing.map((r) => [r.key, r.value.pu_id]));
  const phoneOfPu = new Map(existing.map((r) => [r.value.pu_id, r.key]));

  const accepted = new Map<string, AgentRecord>(); // by phone row key
  const lineOfPu = new Map<string, number>();
  const lineOfPhone = new Map<string, number>();

  rows.forEach(({ line, values: { pu: code, name, phone } }) => {
    const fail = (message: string) => errors.push({ line, message });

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
  const agentsByWard = new Map<string, number>();
  for (const { pu_id } of accepted.values()) {
    const wardId = puById.get(pu_id)!.ward_id;
    agentsByWard.set(wardId, (agentsByWard.get(wardId) ?? 0) + 1);
  }
  const placements = OYO_WARDS.filter((w) => agentsByWard.has(w.id))
    .map((w) => ({
      code: w.code ?? '',
      place: `${OYO_LGAS.find((l) => l.id === w.lga_id)?.name}, ${w.name}`,
      people: agentsByWard.get(w.id)!,
    }))
    .sort((a, b) => a.code.localeCompare(b.code));

  errors.sort((a, b) => a.line - b.line);
  return { valid: accepted.size, added: accepted.size - replaced, replaced, errors, placements };
}

// ─── Reviewer list ───────────────────────────────────────────────────────────

const ALL_LGAS = { id: 'all', code: '30', name: 'All LGAs' };
const lgaKey = (text: string) =>
  text.toLowerCase().replace(/\b(lga|local government( area)?)\b/g, '').replace(/[^a-z0-9]/g, '');
const lgaByKey = new Map<string, { id: string; code: string; name: string }>([
  ['all', ALL_LGAS],
  ['alllgas', ALL_LGAS],
]);
// Names and full codes only. A bare "31" is refused: lists made before the INEC codes used other numbers
for (const { id, name, code } of OYO_LGAS) {
  const lga = { id, name, code: code ?? '' };
  for (const text of [name, lga.code]) lgaByKey.set(lgaKey(text), lga);
}

/** Imports `lga, name, phone` rows. A phone that is already a reviewer is updated. */
export async function importReviewers(csv: string, dryRun: boolean): Promise<ImportReport> {
  const rows = readTable(csv, {
    lga: ['lga', 'lganame', 'lgacode', 'localgovernment', 'localgovernmentarea'],
    name: NAME_HEADERS,
    phone: PHONE_HEADERS,
  });
  if (!rows) return headerError('The header must have lga, name and phone columns.');

  const [accounts, agents] = await Promise.all([readStaffList(), listSettings<AgentRecord>(AGENT_PREFIX)]);
  const agentKeys = new Set(agents.map((r) => r.key));
  const staffByPhone = new Map(
    accounts.filter((a) => a.role !== 'FIELD_AGENT').map((a) => [phoneKey(a.phone), a]),
  );
  const errors: ImportReport['errors'] = [];
  const accepted = new Map<string, DemoAccount>(); // by account id
  const lineOfPhone = new Map<string, number>();
  const placed = new Map<string, ImportReport['placements'][number]>();
  let replaced = 0;

  for (const { line, values } of rows) {
    const fail = (message: string) => errors.push({ line, message });
    const { name, phone } = values;
    const lga = lgaByKey.get(lgaKey(values.lga));
    if (!lga) { fail(`LGA "${values.lga}" was not found. Use the name, e.g. Saki East`); continue; }
    if (!name) { fail('Name is missing'); continue; }
    if (!isUsablePhone(phone)) { fail(`Phone number "${phone}" is not valid`); continue; }

    const key = phoneKey(phone)!;
    const existing = staffByPhone.get(key);
    if (existing && existing.role !== 'REVIEWER') { fail(`Phone number belongs to ${existing.name}, who is not a reviewer`); continue; }
    if (agentKeys.has(AGENT_PREFIX + key)) { fail('Phone number belongs to a polling unit agent'); continue; }
    if (lineOfPhone.has(key)) { fail(`Same phone number as line ${lineOfPhone.get(key)}`); continue; }
    lineOfPhone.set(key, line);

    if (existing) replaced++;
    const id = existing?.id ?? `account-${crypto.randomUUID()}`;
    accepted.set(id, {
      ...(existing ?? { id, role: 'REVIEWER', title: 'Reviewer', email: '' }),
      name,
      full_name: name,
      phone: formatPhone(phone),
      assigned_lga_id: lga.id,
      assigned_lga_ids: undefined,
      jurisdiction:
        lga.id === 'all'
          ? 'All Local Governments (Statewide Verification Desk)'
          : `${lga.name} (EC8A Audit Queue)`,
    });
    const placement = placed.get(lga.id) ?? { code: lga.code, place: lga.name, people: 0 };
    placement.people++;
    placed.set(lga.id, placement);
  }

  if (!dryRun && accepted.size > 0) {
    const known = new Set(accounts.map((a) => a.id));
    await setSetting(STAFF_KEY, [
      ...accounts.map((a) => accepted.get(a.id) ?? a),
      ...[...accepted.values()].filter((a) => !known.has(a.id)),
    ]);
  }
  const placements = [...placed.values()].sort((a, b) => a.code.localeCompare(b.code));
  return { valid: accepted.size, added: accepted.size - replaced, replaced, errors, placements };
}
