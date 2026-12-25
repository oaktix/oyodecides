'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { TrainingBanner } from '@/components/common/TrainingBanner';
import { PollingUnitInspectionModal } from '@/components/public/PollingUnitInspectionModal';
import { useElectionData } from '@/contexts/ElectionDataContext';
import { OYO_LGAS, OYO_POLLING_UNITS, type DemoAccount } from '@/data/oyo-data';
import { isUsablePhone, whatsAppLink } from '@/lib/phone';
import {
  GOVERNORSHIP_ELECTION_ID,
  LGA_ELECTION_IDS,
  isLgaElectionWindow,
  resultBelongsToElection,
  type ElectionScope,
} from '@/lib/results/active-election';
import { assignedLgas } from '@/lib/roles';
import type { FieldAlert, Result, StaffActivity } from '@/types';

const MINUTE = 60 * 1000;
const SLOW_REVIEW_MINUTES = 30;
const ONLINE_MINUTES = 5;
const ROWS_SHOWN = 100;

const CARD: React.CSSProperties = { padding: 20 };
const HEADING: React.CSSProperties = { fontSize: '1.05rem', fontWeight: 800, margin: 0 };
const SMALL: React.CSSProperties = { fontSize: '12.5px', color: 'var(--text-secondary)' };
const NUM: React.CSSProperties = { textAlign: 'right' };
const SELECT: React.CSSProperties = { height: 40, padding: '0 14px', borderRadius: 9999, border: '1px solid #ECE6DC', background: '#FFFFFF', fontSize: '13px' };

const PU_COUNT = new Map<string, number>();
const PU_LGA = new Map<string, string>();
OYO_POLLING_UNITS.forEach((p) => {
  PU_LGA.set(p.id, p.lga_id);
  PU_COUNT.set(p.lga_id, (PU_COUNT.get(p.lga_id) ?? 0) + 1);
});

const isWaiting = (r: Result) => r.status === 'SUBMITTED' || r.status === 'UNDER_REVIEW';
const isApproved = (r: Result) => r.status === 'PUBLISHED' || r.verification_level === 'PUBLISHED';
const needsFix = (r: Result) => r.status === 'CLARIFICATION_REQUIRED' || r.status === 'REJECTED';
const isUnbalanced = (r: Result) => Boolean(r.has_mathematical_discrepancy) && !isApproved(r);

function ago(iso: string | null | undefined, now: number): string {
  if (!iso) return 'never';
  const minutes = Math.max(0, Math.round((now - Date.parse(iso)) / MINUTE));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  return hours < 48 ? `${hours} h ago` : `${Math.round(hours / 24)} days ago`;
}

function statusLabel(r: Result): string {
  if (isApproved(r)) return 'Approved';
  if (needsFix(r)) return r.clarification_escalated_at ? 'Correction overdue' : 'Correction asked';
  return isUnbalanced(r) ? 'Waiting, does not balance' : 'Waiting for review';
}

interface LgaRow {
  id: string;
  name: string;
  units: number;
  agents: number;
  checkedIn: number;
  results: Result[];
  waiting: Result[];
  approved: number;
  corrections: number;
  reviewers: DemoAccount[];
  issues: Array<{ text: string; urgent: boolean }>;
}

/** The State Field Supervisor's view of every LGA, its reviewers and anything going wrong. */
export function OversightView({ onOpenIncidents }: { onOpenIncidents: () => void }) {
  const { results, users, refreshUsers } = useElectionData();
  const [now, setNow] = useState(() => Date.now());
  const [scope, setScope] = useState<ElectionScope>(() => (isLgaElectionWindow() ? 'lga' : 'governorship'));
  const [lgaId, setLgaId] = useState<string | null>(null);
  const [activity, setActivity] = useState<StaffActivity[]>([]);
  const [seen, setSeen] = useState<Record<string, string>>({});
  const [alerts, setAlerts] = useState<FieldAlert[]>([]);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [staff, field] = await Promise.all(
          ['/api/oversight', '/api/incidents'].map((url) => fetch(url, { cache: 'no-store' })),
        );
        if (!staff.ok || !field.ok) throw new Error();
        const s = await staff.json();
        setActivity(s.activity);
        setSeen(s.seen);
        setAlerts((await field.json()).alerts);
        setLoadError(false);
      } catch {
        setLoadError(true);
      }
      setNow(Date.now());
    };
    load();
    const timer = setInterval(load, 20000);
    const usersTimer = setInterval(refreshUsers, MINUTE);
    return () => {
      clearInterval(timer);
      clearInterval(usersTimer);
    };
  }, [refreshUsers]);

  const rows = useMemo<LgaRow[]>(() => {
    const lgas = scope === 'lga' ? OYO_LGAS.filter((l) => LGA_ELECTION_IDS[l.id]) : OYO_LGAS;
    const byLga = new Map<string, Result[]>(lgas.map((l) => [l.id, []]));
    results.forEach((r) => {
      const id = PU_LGA.get(r.polling_unit_id);
      if (!id) return;
      const electionId = scope === 'lga' ? LGA_ELECTION_IDS[id] : GOVERNORSHIP_ELECTION_ID;
      if (electionId && resultBelongsToElection(r, electionId)) byLga.get(id)?.push(r);
    });
    const agents = new Map<string, DemoAccount[]>();
    users.filter((u) => u.role === 'FIELD_AGENT' && u.assigned_lga_id).forEach((u) => {
      agents.set(u.assigned_lga_id!, [...(agents.get(u.assigned_lga_id!) ?? []), u]);
    });
    const online = (u: DemoAccount) => Boolean(seen[u.id]) && now - Date.parse(seen[u.id]) < ONLINE_MINUTES * MINUTE;

    return lgas
      .map((l) => {
        const list = byLga.get(l.id)!;
        const waiting = list.filter(isWaiting).sort((a, b) => a.updated_at.localeCompare(b.updated_at));
        const slow = waiting.filter((r) => now - Date.parse(r.updated_at) > SLOW_REVIEW_MINUTES * MINUTE).length;
        const unbalanced = list.filter(isUnbalanced).filter(isWaiting).length;
        const overdue = list.filter((r) => needsFix(r) && r.clarification_escalated_at).length;
        const reviewers = users.filter(
          (u) => u.role === 'REVIEWER' && (assignedLgas(u).includes(l.id) || assignedLgas(u).includes('all')),
        );
        const reachable = reviewers.filter((u) => isUsablePhone(u.phone) && u.account_status !== 'SUSPENDED' && u.account_status !== 'DEACTIVATED');
        const sos = alerts.filter((a) => a.kind === 'SOS' && a.status !== 'RESOLVED' && a.lga_id === l.id);
        const reports = alerts.filter((a) => a.kind === 'REPORT' && a.status === 'OPEN' && a.lga_id === l.id).length;

        const issues: LgaRow['issues'] = [];
        const add = (count: number, one: string, many: string, urgent: boolean) => {
          if (count > 0) issues.push({ text: count === 1 ? `1 ${one}` : `${count} ${many}`, urgent });
        };
        add(sos.filter((a) => !a.drill).length, 'SOS not resolved', 'SOS alerts not resolved', true);
        add(sos.filter((a) => a.drill).length, 'SOS drill not resolved', 'SOS drills not resolved', false);
        if (reachable.length === 0) issues.push({ text: 'No reviewer who can sign in', urgent: true });
        else if (waiting.length > 0 && !reachable.some(online)) issues.push({ text: 'Results waiting, reviewer not online', urgent: true });
        add(slow, `result waiting over ${SLOW_REVIEW_MINUTES} min`, `results waiting over ${SLOW_REVIEW_MINUTES} min`, true);
        add(overdue, 'correction overdue', 'corrections overdue', true);
        add(unbalanced, 'result does not balance', 'results do not balance', false);
        add(reports, 'incident report open', 'incident reports open', false);

        const team = agents.get(l.id) ?? [];
        return {
          id: l.id,
          name: l.name,
          units: PU_COUNT.get(l.id) ?? 0,
          agents: team.length,
          checkedIn: team.filter((a) => a.morning_selfie_taken).length,
          results: list,
          waiting,
          approved: list.filter(isApproved).length,
          corrections: list.filter(needsFix).length,
          reviewers,
          issues,
        };
      })
      .sort(
        (a, b) =>
          b.issues.filter((i) => i.urgent).length - a.issues.filter((i) => i.urgent).length ||
          b.issues.length - a.issues.length ||
          a.name.localeCompare(b.name),
      );
  }, [results, users, alerts, seen, scope, now]);

  const total = (pick: (r: LgaRow) => number) => rows.reduce((sum, r) => sum + pick(r), 0);
  const units = total((r) => r.units);
  const received = total((r) => r.results.length);
  const openSos = alerts.filter((a) => a.kind === 'SOS' && a.status !== 'RESOLVED').length;
  const tiles = [
    { label: 'Results received', value: received, note: `of ${units.toLocaleString()} polling units (${units ? ((received / units) * 100).toFixed(1) : 0}%)` },
    { label: 'Waiting for review', value: total((r) => r.waiting.length), note: 'not yet checked' },
    { label: 'Approved', value: total((r) => r.approved), note: 'by reviewers' },
    { label: 'Corrections asked', value: total((r) => r.corrections), note: 'waiting for agents' },
    { label: 'Agents checked in', value: total((r) => r.checkedIn), note: `of ${total((r) => r.agents).toLocaleString()} assigned` },
  ];
  const selected = rows.find((r) => r.id === lgaId) ?? null;

  return (
    <div style={{ maxWidth: 1440, margin: '0 auto', width: '100%', paddingBottom: 'var(--space-12)', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <TrainingBanner electionId={scope === 'lga' ? Object.values(LGA_ELECTION_IDS)[0] : GOVERNORSHIP_ELECTION_ID} />
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 style={{ fontSize: 'clamp(1.4rem, 2.4vw, 2rem)', fontWeight: 700, margin: 0 }}>
            {selected ? `${selected.name} LGA` : 'State Oversight'}
          </h1>
          <div style={SMALL}>{selected ? 'Reviewers, results and activity' : 'LGAs needing attention come first. Select one for details.'}</div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {selected && <button type="button" className="btn btn-secondary" onClick={() => setLgaId(null)}>All LGAs</button>}
          <select aria-label="Election" value={scope} onChange={(e) => { setScope(e.target.value as ElectionScope); setLgaId(null); }} style={SELECT}>
            <option value="lga">LGA elections</option>
            <option value="governorship">Governorship election</option>
          </select>
        </div>
      </div>

      {loadError && (
        <div role="alert" style={{ padding: '12px 16px', borderRadius: 12, backgroundColor: '#FEF2F2', color: '#B91C1C', fontSize: '13px', fontWeight: 600 }}>
          Staff activity and alerts could not be refreshed. What you see may be out of date. Trying again shortly.
        </div>
      )}
      {openSos > 0 && (
        <button type="button" onClick={onOpenIncidents} style={{ padding: '14px 18px', borderRadius: 12, border: 'none', backgroundColor: '#B91C1C', color: '#FFFFFF', fontSize: '14px', fontWeight: 800, textAlign: 'left', cursor: 'pointer' }}>
          {openSos} SOS alert{openSos === 1 ? '' : 's'} not resolved. Open SOS &amp; Incidents
        </button>
      )}

      {selected ? (
        <LgaDetail key={`${scope}-${selected.id}`} row={selected} now={now} seen={seen} activity={activity} users={users} />
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
            {tiles.map((t) => (
              <div key={t.label} className="card" style={{ padding: 16 }}>
                <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)' }}>{t.label}</div>
                <div className="font-mono" style={{ fontSize: '24px', fontWeight: 800, marginTop: 4 }}>{t.value.toLocaleString()}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{t.note}</div>
              </div>
            ))}
          </div>

          <div className="table-container">
            <table className="table" style={{ fontSize: '12.5px' }}>
              <thead>
                <tr>
                  <th>LGA</th>
                  <th>Needs attention</th>
                  <th>Reviewer</th>
                  <th style={NUM}>Received</th>
                  <th style={NUM}>Waiting</th>
                  <th style={NUM}>Approved</th>
                  <th style={NUM}>Agents in</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <button type="button" onClick={() => setLgaId(r.id)} style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)', textDecoration: 'underline', cursor: 'pointer' }}>
                        {r.name}
                      </button>
                    </td>
                    <td>
                      {r.issues.length === 0 ? (
                        <span style={{ color: '#15803D', fontWeight: 600 }}>No problems</span>
                      ) : (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                          {r.issues.map((i) => <span key={i.text} className={`badge ${i.urgent ? 'badge-critical' : 'badge-review'}`}>{i.text}</span>)}
                        </div>
                      )}
                    </td>
                    <td>
                      {r.reviewers.length === 0
                        ? 'Not assigned'
                        : r.reviewers.map((u) => (
                            <div key={u.id}>
                              {u.name} <span style={{ color: 'var(--text-muted)' }}>({isUsablePhone(u.phone) ? `seen ${ago(seen[u.id], now)}` : 'no phone number'})</span>
                            </div>
                          ))}
                    </td>
                    <td className="font-mono" style={NUM}>{r.results.length} / {r.units}</td>
                    <td className="font-mono" style={NUM}>{r.waiting.length}</td>
                    <td className="font-mono" style={NUM}>{r.approved}</td>
                    <td className="font-mono" style={NUM}>{r.checkedIn} / {r.agents}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ActivityList title="Latest staff activity" entries={activity.slice(0, 50)} now={now} />
        </>
      )}
    </div>
  );
}

function LgaDetail({ row, now, seen, activity, users }: { row: LgaRow; now: number; seen: Record<string, string>; activity: StaffActivity[]; users: DemoAccount[] }) {
  const [filter, setFilter] = useState<'waiting' | 'problems' | 'approved' | 'all'>('all');
  const [inspected, setInspected] = useState<Result | null>(null);
  const supervisors = users.filter((u) => u.role === 'SUPERVISOR' && assignedLgas(u).includes(row.id));
  const list = row.results.filter(
    (r) =>
      filter === 'all' ||
      (filter === 'waiting' && isWaiting(r)) ||
      (filter === 'approved' && isApproved(r)) ||
      (filter === 'problems' && (needsFix(r) || isUnbalanced(r))),
  );

  return (
    <>
      {row.issues.length > 0 && (
        <div className="card" style={{ ...CARD, borderColor: '#FCA5A5' }}>
          <h2 style={HEADING}>Needs attention</h2>
          <ul style={{ margin: '8px 0 0', paddingLeft: 18, fontSize: '13.5px' }}>
            {row.issues.map((i) => <li key={i.text} style={{ color: i.urgent ? '#B91C1C' : undefined, fontWeight: i.urgent ? 700 : 400 }}>{i.text}</li>)}
          </ul>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
        {row.reviewers.map((u) => {
          const handled = row.results.filter((r) => r.reviewed_by === u.name);
          const approved = handled.filter(isApproved);
          const minutes = approved
            .filter((r) => r.reviewed_at)
            .map((r) => (Date.parse(r.reviewed_at!) - Date.parse(r.created_at)) / MINUTE);
          const average = minutes.length ? Math.round(minutes.reduce((a, b) => a + b, 0) / minutes.length) : null;
          const last = activity.find((a) => a.staff_id === u.id);
          const reminder = `Hello ${u.name}, ${row.waiting.length} result(s) are waiting for your review in ${row.name}. Please attend to them now.`;
          return (
            <PersonCard
              key={u.id}
              person={u}
              role="Reviewer"
              message={row.waiting.length > 0 ? reminder : undefined}
              facts={[
                ['Last on the portal', ago(seen[u.id], now)],
                ['Last action', last ? `${last.action}${last.subject ? `: ${last.subject}` : ''} (${ago(last.at, now)})` : 'None recorded'],
                ['Approved here', String(approved.length)],
                ['Corrections asked here', String(handled.filter(needsFix).length)],
                ['Average time to approve', average === null ? '-' : `${average} min`],
                ['Oldest result waiting', row.waiting[0] ? ago(row.waiting[0].updated_at, now) : 'None'],
              ]}
            />
          );
        })}
        {supervisors.map((u) => (
          <PersonCard key={u.id} person={u} role="LGA Supervisor" facts={[['Last on the portal', ago(seen[u.id], now)]]} />
        ))}
        <div className="card" style={CARD}>
          <h2 style={HEADING}>Field agents</h2>
          <Facts
            facts={[
              ['Polling units', row.units.toLocaleString()],
              ['With an agent', `${row.agents.toLocaleString()} (${(row.units - row.agents).toLocaleString()} still needed)`],
              ['Checked in today', `${row.checkedIn} of ${row.agents}`],
              ['Results received', `${row.results.length} of ${row.units}`],
            ]}
          />
        </div>
      </div>

      <div className="card" style={CARD}>
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2 style={HEADING}>Results</h2>
          <select aria-label="Show results" value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} style={SELECT}>
            <option value="all">All ({row.results.length})</option>
            <option value="waiting">Waiting ({row.waiting.length})</option>
            <option value="problems">Problems ({row.results.filter((r) => needsFix(r) || isUnbalanced(r)).length})</option>
            <option value="approved">Approved ({row.approved})</option>
          </select>
        </div>
        {list.length === 0 ? (
          <p style={{ ...SMALL, margin: '14px 0 0' }}>No results to show.</p>
        ) : (
          <div className="table-container" style={{ marginTop: 14 }}>
            <table className="table" style={{ fontSize: '12.5px' }}>
              <thead>
                <tr><th>Polling unit</th><th>Agent</th><th>Received</th><th>State</th><th>Reviewed by</th><th aria-label="Open" /></tr>
              </thead>
              <tbody>
                {list.slice(0, ROWS_SHOWN).map((r) => (
                  <tr key={r.id}>
                    <td><strong>{r.polling_unit?.name}</strong><div className="font-mono text-muted" style={{ fontSize: '11px' }}>{r.polling_unit?.code}</div></td>
                    <td>{r.agent?.full_name || users.find((u) => u.id === r.agent_id)?.name || '-'}<div className="text-muted" style={{ fontSize: '11px' }}>{r.agent_phone}</div></td>
                    <td>{ago(r.created_at, now)}</td>
                    <td><span className={`badge ${isApproved(r) ? 'badge-verified' : needsFix(r) || isUnbalanced(r) ? 'badge-critical' : 'badge-review'}`}>{statusLabel(r)}</span></td>
                    <td>{r.reviewed_by ? `${r.reviewed_by}, ${ago(r.reviewed_at, now)}` : '-'}</td>
                    <td style={NUM}><button type="button" className="btn btn-secondary btn-sm" onClick={() => setInspected(r)}>View</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {list.length > ROWS_SHOWN && <p style={{ ...SMALL, padding: 12, margin: 0 }}>Showing the latest {ROWS_SHOWN} of {list.length}.</p>}
          </div>
        )}
      </div>

      <ActivityList title={`Staff activity in ${row.name}`} entries={activity.filter((a) => a.lga_id === row.id || row.reviewers.some((u) => u.id === a.staff_id && !assignedLgas(u).includes('all'))).slice(0, 100)} now={now} />
      {inspected && <PollingUnitInspectionModal result={inspected} onClose={() => setInspected(null)} />}
    </>
  );
}

function Facts({ facts }: { facts: Array<[string, string]> }) {
  return (
    <dl style={{ margin: '12px 0 0', display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '6px 14px', fontSize: '13px' }}>
      {facts.map(([label, value]) => (
        <React.Fragment key={label}>
          <dt style={{ color: 'var(--text-secondary)' }}>{label}</dt>
          <dd style={{ margin: 0, fontWeight: 600, textAlign: 'right' }}>{value}</dd>
        </React.Fragment>
      ))}
    </dl>
  );
}

function PersonCard({ person, role, facts, message }: { person: DemoAccount; role: string; facts: Array<[string, string]>; message?: string }) {
  return (
    <div className="card" style={CARD}>
      <h2 style={HEADING}>{person.name}</h2>
      <div style={SMALL}>{role}{isUsablePhone(person.phone) ? ` • ${person.phone}` : ''}</div>
      {isUsablePhone(person.phone) ? (
        <div className="flex items-center gap-2" style={{ marginTop: 12 }}>
          <a className="btn btn-secondary btn-sm" href={`tel:${person.phone}`}>Call</a>
          <a className="btn btn-secondary btn-sm" target="_blank" rel="noreferrer" href={whatsAppLink(person.phone) + (message ? `?text=${encodeURIComponent(message)}` : '')}>
            {message ? 'Send WhatsApp reminder' : 'WhatsApp'}
          </a>
        </div>
      ) : (
        <p style={{ fontSize: '13px', fontWeight: 700, color: '#B91C1C', margin: '10px 0 0' }}>No real phone number, so they cannot sign in. Ask the admin to add it.</p>
      )}
      <Facts facts={facts} />
    </div>
  );
}

function ActivityList({ title, entries, now }: { title: string; entries: StaffActivity[]; now: number }) {
  return (
    <div className="card" style={CARD}>
      <h2 style={HEADING}>{title}</h2>
      {entries.length === 0 ? (
        <p style={{ ...SMALL, margin: '10px 0 0' }}>Nothing recorded yet.</p>
      ) : (
        <ul style={{ listStyle: 'none', margin: '10px 0 0', padding: 0, maxHeight: 420, overflowY: 'auto' }}>
          {entries.map((a, i) => (
            <li key={`${a.at}-${i}`} style={{ padding: '9px 0', borderTop: i ? '1px solid var(--border-subtle)' : 'none', fontSize: '13px', display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <span>
                <strong>{a.name}</strong> {a.action.charAt(0).toLowerCase() + a.action.slice(1)}{a.subject ? `: ${a.subject}` : ''}
                {a.lga_id ? `, ${OYO_LGAS.find((l) => l.id === a.lga_id)?.name}` : ''}{a.training ? ' (training)' : ''}
              </span>
              <span className="text-muted" style={{ whiteSpace: 'nowrap' }}>{ago(a.at, now)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
