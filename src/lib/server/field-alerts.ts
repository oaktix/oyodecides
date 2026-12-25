import { OYO_LGAS, OYO_WARDS } from '@/data/oyo-data';
import { sendWhatsApp } from '@/lib/numa/client';
import { formatPhone, isUsablePhone, phoneKey } from '@/lib/phone';
import { isElectionDay } from '@/lib/results/active-election';
import type { FieldAlert } from '@/types';
import { coversLga, isSuspended, listStaff, puById } from './accounts';
import { electionNow } from './election-modes';
import { getSetting, listSettings, setSetting } from './settings-store';

// SOS alerts and incident reports, one row each: `sos:<phone>:<time>` and `report:<phone>:<time>`.

const REPEAT_WINDOW_MS = 2 * 60 * 1000;

interface Reporter {
  name: string;
  phone: string;
  /** False for a training login or an unknown number, whose polling unit is not confirmed */
  registered: boolean;
  puId?: string | null;
  lgaId?: string | null;
  source: FieldAlert['source'];
}

function buildAlert(kind: FieldAlert['kind'], reporter: Reporter): FieldAlert {
  const pu = puById.get(reporter.puId ?? '');
  const lgaId = pu?.lga_id ?? reporter.lgaId ?? null;
  const now = new Date().toISOString();
  return {
    id: `${kind === 'SOS' ? 'sos' : 'report'}:${phoneKey(reporter.phone) ?? 'unknown'}:${now}`,
    kind,
    drill: !isElectionDay(lgaId, electionNow()),
    location_confirmed: reporter.registered && Boolean(pu),
    agent_name: reporter.name,
    agent_phone: formatPhone(reporter.phone) || reporter.phone,
    pu_name: pu?.name ?? null,
    pu_code: pu?.code ?? null,
    ward_name: OYO_WARDS.find((w) => w.id === pu?.ward_id)?.name ?? null,
    lga_id: lgaId,
    lga_name: OYO_LGAS.find((l) => l.id === lgaId)?.name ?? null,
    category: kind === 'SOS' ? 'SOS' : 'INCIDENT',
    description: '',
    photo_url: null,
    source: reporter.source,
    status: 'OPEN',
    notified: 0,
    created_at: now,
  };
}

export async function saveReport(
  reporter: Reporter,
  report: { category: string; description: string; photoUrl: string | null },
): Promise<FieldAlert> {
  const alert: FieldAlert = {
    ...buildAlert('REPORT', reporter),
    category: report.category,
    description: report.description,
    photo_url: report.photoUrl,
  };
  await setSetting(alert.id, alert);
  return alert;
}

/**
 * Saves an SOS and sends it by WhatsApp to the LGA's supervisors and the situation room, or to
 * the Super Admins if none of them has a real number. Pressing again within two minutes does
 * not send a second round.
 */
export async function raiseSos(reporter: Reporter, note: string): Promise<FieldAlert> {
  const alert: FieldAlert = { ...buildAlert('SOS', reporter), description: note };
  const previous = await listSettings<FieldAlert>(alert.id.slice(0, alert.id.indexOf(':', 4) + 1));
  const recent = previous.at(-1)?.value;
  if (recent?.status === 'OPEN' && Date.now() - Date.parse(recent.created_at) < REPEAT_WINDOW_MS) return recent;

  await setSetting(alert.id, alert); // on screens first; WhatsApp may be slow

  const staff = (await listStaff()).filter(
    (a) => !isSuspended(a) && isUsablePhone(a.phone) && phoneKey(a.phone) !== phoneKey(reporter.phone),
  );
  const responders = staff.filter(
    (a) => a.role === 'OWNER' || (a.role === 'SUPERVISOR' && coversLga(a, alert.lga_id)),
  );
  const recipients = responders.length > 0 ? responders : staff.filter((a) => a.role === 'SUPER_ADMIN');
  const phones = [...new Set(recipients.map((a) => formatPhone(a.phone)))];

  const place = alert.pu_name
    ? `${alert.pu_name} (${alert.pu_code}), ${alert.ward_name}, ${alert.lga_name} LGA` +
      (alert.location_confirmed ? '' : ' — location NOT confirmed, ask them')
    : 'NOT KNOWN — call them now';
  const message =
    (alert.drill ? `🟡 *SOS DRILL — OYO DECIDES*\n_Training mode. Call to confirm it is only practice._\n\n` : `🚨 *SOS ALERT — OYO DECIDES*\n\n`) +
    `*Agent:* ${alert.agent_name}\n*Call:* ${alert.agent_phone}\n*Location:* ${place}\n` +
    (note ? `*Message:* ${note}\n` : '') +
    `*Time:* ${new Date().toLocaleTimeString('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit' })} WAT`;

  const sent = await Promise.all(phones.map((p) => sendWhatsApp(p, message, { reference: `${alert.id}-${p}` })));
  const notified = sent.filter((r) => r.success).length;
  // Read again: someone may already have acknowledged it on screen
  const saved = { ...((await getSetting<FieldAlert>(alert.id)) ?? alert), notified };
  await setSetting(alert.id, saved);
  return saved;
}

export async function listAlerts(openSosOnly: boolean): Promise<FieldAlert[]> {
  const rows = openSosOnly
    ? await listSettings<FieldAlert>('sos:')
    : [...(await listSettings<FieldAlert>('sos:')), ...(await listSettings<FieldAlert>('report:'))];
  return rows
    .map((row) => row.value)
    .filter((a) => !openSosOnly || a.status === 'OPEN')
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function getAlert(id: string): Promise<FieldAlert | null> {
  return /^(sos|report):/.test(id) ? getSetting<FieldAlert>(id) : null;
}

export async function setAlertStatus(
  alert: FieldAlert,
  status: 'ACKNOWLEDGED' | 'RESOLVED',
  by: string,
): Promise<FieldAlert> {
  const updated: FieldAlert = { ...alert, status, handled_by: by, handled_at: new Date().toISOString() };
  await setSetting(alert.id, updated);
  return updated;
}
