'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useElectionData } from '@/contexts/ElectionDataContext';
import { OYO_LGAS, OYO_POLLING_UNITS } from '@/data/oyo-data';
import { isUsablePhone } from '@/lib/phone';
import { readSpreadsheet } from '@/lib/spreadsheet';
import {
  ELECTION_MODES,
  ELECTION_SCOPES,
  getElectionTitle,
  getLiveScope,
  getSubmissionWindow,
  type ElectionMode,
  type ElectionScope,
} from '@/lib/results/active-election';

interface ImportReport {
  valid: number;
  added: number;
  replaced: number;
  errors: Array<{ line: number; message: string }>;
  placements: Array<{ code: string; place: string; people: number }>;
}

type UploadKind = 'agents' | 'reviewers';

// The example phone numbers are placeholders the server refuses, so a leftover row is never saved
const UPLOADS: Array<{ kind: UploadKind; title: string; columns: string; note: string; template: string }> = [
  {
    kind: 'agents',
    title: 'Upload agents',
    columns: 'pu_code, name, phone',
    note: 'You can upload again at any time; an agent in the file replaces the one already on that polling unit.',
    template: 'pu_code,name,phone\n30/06/01/001,Example Agent,08030000000\n',
  },
  {
    kind: 'reviewers',
    title: 'Upload reviewers',
    columns: 'lga, name, phone',
    note: 'Write the LGA name, e.g. Saki East, or All for every LGA. An LGA can have several reviewers. A phone number that is already a reviewer is updated.',
    template: 'lga,name,phone\nSaki East,Example Reviewer,08030000000\n',
  },
];

interface PhotoLogEntry {
  at: string;
  outcome: 'SAVED' | 'NOT_A_PHOTO' | 'ENCRYPTED' | 'NO_FILE' | 'UNREADABLE' | 'SAVE_FAILED';
  detail: string;
  fields: string[];
}

const PHOTO_OUTCOMES: Record<PhotoLogEntry['outcome'], string> = {
  SAVED: 'Opened and saved',
  NOT_A_PHOTO: 'Not a photo (voice note, video or sticker). Refused correctly.',
  ENCRYPTED: "Numa passed on WhatsApp's encrypted copy. Numa must download and decrypt the photo first.",
  NO_FILE: 'Numa said a photo came but sent no link to it.',
  UNREADABLE: 'The link did not open as a photo.',
  SAVE_FAILED: 'The photo opened but Cloudinary did not save it.',
};

const MODE_NAMES: Record<ElectionMode, string> = { training: 'Training', live: 'Live', closed: 'Closed' };
const ALL_LGA_IDS = OYO_LGAS.map((l) => l.id);
const PUS_BY_LGA = new Map(
  OYO_LGAS.map((l) => [l.id, OYO_POLLING_UNITS.filter((p) => p.lga_id === l.id).length]),
);
const CARD: React.CSSProperties = { padding: 20 };
const HEADING: React.CSSProperties = { fontSize: '1.05rem', fontWeight: 800, margin: 0 };
const NOTE: React.CSSProperties = { fontSize: '13px', color: 'var(--text-secondary)', margin: '4px 0 0' };

/** Election mode switches and the list of agents attached to polling units. */
export function AgentRosterPanel() {
  const { users, modes, setModes, refreshUsers, refreshResults } = useElectionData();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);
  const [upload, setUpload] = useState<{ kind: UploadKind; name: string; text: string; report: ImportReport } | null>(null);

  const [photos, setPhotos] = useState<PhotoLogEntry[]>([]);
  useEffect(() => {
    const load = () =>
      fetch('/api/training-data', { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => json && setPhotos(json.photos))
        .catch(() => {});
    load();
    const timer = setInterval(load, 15000);
    return () => clearInterval(timer);
  }, []);

  const agentsByLga = useMemo(() => {
    const counts = new Map<string, number>();
    users
      .filter((u) => u.role === 'FIELD_AGENT' && u.assigned_polling_unit_id)
      .forEach((u) => counts.set(u.assigned_lga_id!, (counts.get(u.assigned_lga_id!) ?? 0) + 1));
    return counts;
  }, [users]);
  const staffWithoutPhone = users.filter((u) => u.role !== 'FIELD_AGENT' && !isUsablePhone(u.phone));

  const coverage = (lgaIds: string[]) => ({
    assigned: lgaIds.reduce((sum, id) => sum + (agentsByLga.get(id) ?? 0), 0),
    total: lgaIds.reduce((sum, id) => sum + (PUS_BY_LGA.get(id) ?? 0), 0),
  });

  const post = async (url: string, body: unknown, method = 'POST') => {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) return json;
      setMessage({ text: json.error || 'Something went wrong. Please try again.', isError: true });
    } catch {
      setMessage({ text: 'No connection. Please try again.', isError: true });
    } finally {
      setBusy(false);
    }
    return null;
  };

  const liveScope = modes && getLiveScope(modes);
  const switchMode = async (scope: ElectionScope, mode: ElectionMode) => {
    const title = getElectionTitle(scope);
    const { assigned, total } = coverage(ALL_LGA_IDS);
    const question =
      mode === 'live'
        ? `Switch ${title} to LIVE?\n\n` +
          `• ${assigned.toLocaleString()} of ${total.toLocaleString()} polling units have an agent. The rest can only be entered by a reviewer.\n` +
          (staffWithoutPhone.length > 0 ? `• ${staffWithoutPhone.length} staff account(s) have no valid phone number and cannot sign in.\n` : '') +
          `• Submissions open on ${getSubmissionWindow(scope).label}, for registered phone numbers only.\n` +
          `• Training results will be hidden and never counted.\n` +
          `• Tests for every other election stop until you close this one.`
        : mode === 'closed'
          ? `Close the ${title}?\n\nOfficial results stay visible. Agents can no longer send results or corrections, and you can practise for the next election.`
          : `Switch ${title} back to TRAINING?\n\nLive results are kept but hidden from every page until you switch to Live again. Agents will only be able to practise.`;
    if (!window.confirm(question)) return;
    const json = await post('/api/election-mode', { scope, mode });
    if (!json) return;
    setModes(json.modes);
    setMessage({ text: `${title} is now in ${MODE_NAMES[mode]} mode.${json.warning ? ` ${json.warning}` : ''}`, isError: Boolean(json.warning) });
    refreshResults();
  };

  const chooseFile = async (kind: UploadKind, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUpload(null);
    setMessage(null);
    let text: string;
    try {
      text = await readSpreadsheet(file);
    } catch {
      setMessage({ text: `${file.name} could not be read. Use a CSV, XLS or XLSX file without a password.`, isError: true });
      return;
    }
    const report = await post('/api/agents/import', { kind, csv: text, dryRun: true });
    if (report) setUpload({ kind, name: file.name, text, report });
  };

  const confirmImport = async () => {
    if (!upload) return;
    const { kind, text } = upload;
    const report: ImportReport | null = await post('/api/agents/import', { kind, csv: text, dryRun: false });
    if (!report) return;
    setMessage({ text: `${report.valid.toLocaleString()} ${kind} saved.`, isError: false });
    setUpload(null);
    refreshUsers();
  };

  const clearTraining = async () => {
    if (!window.confirm('Delete all training results, practice WhatsApp chats and SOS drills?\n\nLive results, agents and staff are not touched. This cannot be undone.')) return;
    const json = await post('/api/training-data', {}, 'DELETE');
    if (!json) return;
    setPhotos([]);
    setMessage({ text: `Training data cleared (${json.results.toLocaleString()} results).`, isError: false });
    refreshResults();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {message && (
        <div
          role="status"
          style={{
            padding: '12px 16px',
            borderRadius: 12,
            fontSize: '13px',
            fontWeight: 600,
            backgroundColor: message.isError ? '#FEF2F2' : '#F0FDF4',
            color: message.isError ? '#B91C1C' : '#15803D',
          }}
        >
          {message.text}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
        {ELECTION_SCOPES.map((scope) => {
          const { assigned, total } = coverage(ALL_LGA_IDS);
          const { opensAt, closesAt, label } = getSubmissionWindow(scope);
          const isLive = modes?.[scope] === 'live';
          const now = new Date();
          const missedSwitch = modes?.[scope] === 'training' && now >= opensAt && now < closesAt;
          return (
            <div key={scope} className="card" style={CARD}>
              <div className="flex items-center justify-between gap-3">
                <h3 style={HEADING}>{getElectionTitle(scope)}</h3>
                <span className={`badge ${isLive ? 'badge-verified' : 'badge-mustard'}`}>
                  {modes ? MODE_NAMES[modes[scope]].toUpperCase() : '...'}
                </span>
              </div>
              <p style={NOTE}>Election day: {label}</p>
              {missedSwitch && (
                <p style={{ ...NOTE, color: '#B91C1C', fontWeight: 700 }}>
                  Election day has started and this is still in Training. Results sent now are not counted.
                </p>
              )}
              <div style={{ margin: '14px 0 6px', fontSize: '13px', fontWeight: 700 }}>
                {assigned.toLocaleString()} of {total.toLocaleString()} polling units assigned
              </div>
              <div style={{ height: 8, borderRadius: 4, backgroundColor: 'var(--border-subtle, #ECE6DC)', overflow: 'hidden' }}>
                <div style={{ width: `${(assigned / total) * 100}%`, height: '100%', backgroundColor: 'var(--color-mustard, #C99A27)' }} />
              </div>
              <div className="flex gap-2 flex-wrap" style={{ marginTop: 16 }}>
                {ELECTION_MODES.filter((mode) => mode !== modes?.[scope]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    disabled={busy || !modes || (mode === 'live' && Boolean(liveScope))}
                    onClick={() => switchMode(scope, mode)}
                    className={`btn ${mode === 'live' ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ flex: 1, justifyContent: 'center' }}
                  >
                    {mode === 'closed' ? 'Close election' : `Switch to ${MODE_NAMES[mode]}`}
                  </button>
                ))}
              </div>
              {liveScope && liveScope !== scope && (
                <p style={NOTE}>Tests are off while the {getElectionTitle(liveScope)} is live.</p>
              )}
            </div>
          );
        })}
      </div>

      {staffWithoutPhone.length > 0 && (
        <div className="card" style={{ ...CARD, borderColor: '#FCA5A5' }}>
          <h3 style={{ ...HEADING, color: '#B91C1C' }}>Staff who cannot sign in</h3>
          <p style={NOTE}>Add a real WhatsApp number for each of these in Users &amp; Observers.</p>
          <ul style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: '13px' }}>
            {staffWithoutPhone.map((u) => (
              <li key={u.id}>{u.name} ({u.title || u.role})</li>
            ))}
          </ul>
        </div>
      )}

      {UPLOADS.map(({ kind, title, columns, note, template }) => (
        <div key={kind} className="card" style={CARD}>
          <h3 style={HEADING}>{title}</h3>
          <p style={NOTE}>
            CSV or Excel file (.csv, .xls, .xlsx) with the columns <strong>{columns}</strong>. {note} In Excel, only the
            first sheet with data is read.
          </p>
          <div className="flex items-center gap-3 flex-wrap" style={{ marginTop: 14 }}>
            <label className="btn btn-primary" style={{ cursor: busy ? 'wait' : 'pointer' }}>
              {busy ? 'Working...' : 'Choose file'}
              <input type="file" accept=".csv,.tsv,.txt,.xls,.xlsx" onChange={(e) => chooseFile(kind, e)} disabled={busy} style={{ display: 'none' }} />
            </label>
            <a className="btn btn-secondary" download={`${kind}-template.csv`} href={`data:text/csv,${encodeURIComponent(template)}`}>
              Download template
            </a>
          </div>

          {upload?.kind === kind && (
            <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '14px', fontWeight: 700 }}>
                {upload.name}: {upload.report.valid.toLocaleString()} ready ({upload.report.added.toLocaleString()} new, {upload.report.replaced.toLocaleString()} updated), {upload.report.errors.length.toLocaleString()} with problems
              </div>
              {upload.report.placements.length > 0 && (
                <>
                  <p style={NOTE}>Check that these are the right places before you save:</p>
                  <ul style={{ maxHeight: 220, overflowY: 'auto', margin: '10px 0', paddingLeft: 18, fontSize: '12.5px' }}>
                    {upload.report.placements.map((p) => (
                      <li key={p.code}>
                        <span className="font-mono">{p.code}</span> <strong>{p.place}</strong>: {p.people.toLocaleString()}
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {upload.report.errors.length > 0 && (
                <ul style={{ maxHeight: 220, overflowY: 'auto', margin: '10px 0', paddingLeft: 18, fontSize: '12.5px', color: '#B91C1C' }}>
                  {upload.report.errors.map((e) => (
                    <li key={`${e.line}-${e.message}`}>Line {e.line}: {e.message}</li>
                  ))}
                </ul>
              )}
              <div className="flex items-center gap-3" style={{ marginTop: 12 }}>
                <button type="button" className="btn btn-primary" disabled={busy || upload.report.valid === 0} onClick={confirmImport}>
                  Save {upload.report.valid.toLocaleString()} {kind}
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => setUpload(null)}>Cancel</button>
              </div>
            </div>
          )}
        </div>
      ))}

      <div className="card" style={CARD}>
        <h3 style={HEADING}>WhatsApp photo check</h3>
        <p style={NOTE}>The latest photos sent to the WhatsApp number. Send one while practising to test it.</p>
        {photos.length === 0 ? (
          <p style={{ ...NOTE, marginTop: 12 }}>No photos received yet.</p>
        ) : (
          <ul style={{ margin: '12px 0 0', padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {photos.map((p) => (
              <li key={p.at} style={{ fontSize: '13px' }}>
                <strong style={{ color: p.outcome === 'SAVED' ? '#15803D' : '#B91C1C' }}>{PHOTO_OUTCOMES[p.outcome]}</strong>
                <div className="font-mono" style={{ fontSize: '11.5px', color: 'var(--text-muted)', overflowWrap: 'anywhere' }}>
                  {new Date(p.at).toLocaleString()} • {p.detail}
                  {p.outcome !== 'SAVED' && ` • fields: ${p.fields.join(', ')}`}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card" style={CARD}>
        <h3 style={HEADING}>Clear training data</h3>
        <p style={NOTE}>Deletes practice results, practice WhatsApp chats and SOS drills. Live results, agents and staff stay.</p>
        <button type="button" className="btn btn-secondary" disabled={busy} onClick={clearTraining} style={{ marginTop: 14 }}>
          Clear training data
        </button>
      </div>

      <div className="card" style={CARD}>
        <h3 style={HEADING}>Coverage by LGA</h3>
        <div className="table-container" style={{ marginTop: 12 }}>
          <table className="table" style={{ fontSize: '12.5px' }}>
            <thead>
              <tr><th>LGA</th><th style={{ textAlign: 'right' }}>Assigned</th><th style={{ textAlign: 'right' }}>Still needed</th></tr>
            </thead>
            <tbody>
              {OYO_LGAS.map((l) => {
                const { assigned, total } = coverage([l.id]);
                return (
                  <tr key={l.id}>
                    <td>{l.name}</td>
                    <td className="font-mono" style={{ textAlign: 'right' }}>{assigned} / {total}</td>
                    <td className="font-mono" style={{ textAlign: 'right' }}>{total - assigned}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
