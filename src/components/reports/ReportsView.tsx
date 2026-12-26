'use client';

import React, { useEffect, useState } from 'react';
import { useElectionData } from '@/contexts/ElectionDataContext';
import { PUBLIC_ELECTIONS } from '@/data/oyo-data';
import { downloadFile } from '@/lib/download-file';
import { getElectionMode } from '@/lib/results/active-election';
import { AreaPicker, BreakdownChoice, Choice, WHOLE_ELECTION, validBreakdown, type Area } from './AreaPicker';

interface Summary {
  training: boolean;
  units: number;
  results: number;
  approved: number;
  review: number;
  correction: number;
  rejected: number;
  forms: number;
  bothSelfies: number;
  formParts: number;
  agentParts: number;
  /** Set when one polling unit is chosen and it has a result */
  resultId: string | null;
}

const CARD: React.CSSProperties = { padding: 20 };
const HEADING: React.CSSProperties = { fontSize: '1.05rem', fontWeight: 800, margin: 0 };
const NOTE: React.CSSProperties = { fontSize: '13px', color: 'var(--text-secondary)', margin: '4px 0 0' };
const GRID: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, alignItems: 'end' };

/** Downloads for the Super Admin, Situation Room and State Field Supervisor. */
export function ReportsView() {
  const { modes } = useElectionData();
  const [electionId, setElectionId] = useState(PUBLIC_ELECTIONS[0].id);
  const [area, setArea] = useState<Area>(WHOLE_ELECTION);
  const [status, setStatus] = useState('');
  const [channel, setChannel] = useState('');
  const [data, setData] = useState('');
  const [by, setBy] = useState('');
  const [loaded, setLoaded] = useState<{ query: string; summary: Summary | null; error: string | null } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const params = new URLSearchParams({ election: electionId });
  for (const [key, value] of Object.entries({ ...area, status, channel, data })) if (value) params.set(key, value);
  const query = params.toString();

  useEffect(() => {
    let current = true;
    fetch(`/api/reports?type=summary&${query}`, { cache: 'no-store' })
      .then(async (res) => {
        const json = await res.json();
        return res.ok ? { query, summary: json as Summary, error: null } : { query, summary: null, error: json.error as string };
      })
      .catch(() => ({ query, summary: null, error: 'No connection. Please try again.' }))
      .then((next) => current && setLoaded(next));
    return () => {
      current = false;
    };
  }, [query]);
  const ready = loaded?.query === query ? loaded : null;
  const summary = ready?.summary ?? null;

  const get = async (id: string, url: string) => {
    setBusy(id);
    setError(null);
    setError(await downloadFile(url));
    setBusy(null);
  };
  const button = (type: string, label: string, { extra = '', disabled = false, primary = false } = {}) => {
    const id = `${type}${extra}`;
    const off = !summary || busy !== null || disabled;
    return (
      <button
        key={id}
        type="button"
        className={`btn ${primary ? 'btn-primary' : 'btn-secondary'}`}
        disabled={off}
        style={{ opacity: off && busy !== id ? 0.45 : 1 }}
        onClick={() => get(id, `/api/reports?type=${type}&${query}${extra}`)}
      >
        {busy === id ? 'Preparing...' : label}
      </button>
    );
  };
  const parts = (type: string, label: string, count: number) =>
    count <= 1
      ? button(type, label, { primary: true, disabled: count === 0 })
      : Array.from({ length: count }, (_, i) => button(type, `Part ${i + 1} of ${count}`, { extra: `&part=${i + 1}` }));

  const mode = modes ? getElectionMode(electionId, modes) : null;
  const isFiltered = Boolean(status || channel);

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 0 48px', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: 0 }}>Reports &amp; Downloads</h1>
        <p style={NOTE}>Choose an election and area, then download. Every download here is recorded with your name.</p>
      </div>

      <div className="card" style={CARD}>
        <div style={GRID}>
          <Choice
            label="Election"
            value={electionId}
            onChange={(id) => {
              setElectionId(id);
              setArea(WHOLE_ELECTION);
              setBy('');
            }}
          >
            {PUBLIC_ELECTIONS.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </Choice>
          <AreaPicker
            electionId={electionId}
            area={area}
            onChange={(next) => {
              setArea(next);
              setBy(validBreakdown(electionId, next, by));
            }}
          />
          <Choice label="Review status" value={status} onChange={setStatus}>
            <option value="">Any status</option>
            <option value="approved">Approved</option>
            <option value="review">Waiting for review</option>
            <option value="correction">Correction requested</option>
            <option value="rejected">Rejected</option>
          </Choice>
          <Choice label="Sent through" value={channel} onChange={setChannel}>
            <option value="">Any channel</option>
            <option value="web">Web portal</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="staff">Reviewer or partner feed</option>
          </Choice>
          <Choice label="Data" value={data} onChange={setData}>
            <option value="">Current mode{mode ? ` (${mode === 'live' ? 'Live' : 'Training'})` : ''}</option>
            <option value="live">Live results</option>
            <option value="training">Training results</option>
          </Choice>
        </div>

        <div role="status" style={{ marginTop: 16, fontSize: '13px', lineHeight: 1.7 }}>
          {!ready && 'Counting...'}
          {ready?.error && <span style={{ color: '#B91C1C' }}>{ready.error}</span>}
          {summary && (
            <>
              {summary.training && <div style={{ color: '#B91C1C', fontWeight: 700 }}>Training data. Every file is marked as not real.</div>}
              <strong>{summary.results.toLocaleString()}</strong> result(s) from {summary.units.toLocaleString()} polling unit(s):{' '}
              {summary.approved.toLocaleString()} approved, {summary.review.toLocaleString()} waiting, {summary.correction.toLocaleString()} to correct,{' '}
              {summary.rejected.toLocaleString()} rejected. {summary.forms.toLocaleString()} with Form EC8A, {summary.bothSelfies.toLocaleString()} with both selfies.
            </>
          )}
        </div>
      </div>

      {error && <div role="alert" className="card" style={{ ...CARD, color: '#B91C1C', fontSize: '13px', fontWeight: 600 }}>{error}</div>}

      <div className="card" style={CARD}>
        <h2 style={HEADING}>Results</h2>
        <p style={NOTE}>
          The Excel file has totals by LGA, ward and polling unit, with the agent, channel, times and review status.
          {isFiltered && ' With a status or channel filter on, the totals cover only matching results.'}
        </p>
        <div style={{ ...GRID, marginTop: 14 }}>
          <BreakdownChoice electionId={electionId} area={area} value={by} onChange={setBy} />
          {button('results-pdf', 'Download PDF', { extra: by ? `&by=${by}` : '', primary: true })}
          {button('results-xlsx', 'Download Excel', { primary: true })}
        </div>
      </div>

      <div className="card" style={CARD}>
        <h2 style={HEADING}>Form EC8A photos</h2>
        <p style={NOTE}>
          A ZIP file. Each photo is named by election, LGA, ward and polling unit, for example
          {' '}<span className="font-mono" style={{ overflowWrap: 'anywhere' }}>LGA-Election_Saki-East_Sepeteri-II_Town-Hall_30-31-09-001.jpg</span>. Results without a photo are listed inside.
        </p>
        <div className="flex gap-2 flex-wrap" style={{ marginTop: 14 }}>{parts('ec8a', 'Download ZIP', summary?.formParts ?? 0)}</div>
      </div>

      <div className="card" style={CARD}>
        <h2 style={HEADING}>Agent photo comparison</h2>
        <p style={NOTE}>
          A PDF with one record per polling unit: morning and closing selfies side by side with Form EC8A, times, locations, IP addresses
          and the audit log. A person must compare the faces; the app does not.
        </p>
        <div className="flex gap-2 flex-wrap" style={{ marginTop: 14 }}>
          {parts('agents', 'Download PDF', summary?.agentParts ?? 0)}
          {summary?.resultId && (
            <button
              type="button"
              className="btn btn-secondary"
              disabled={busy !== null}
              onClick={() => get('pack', `/api/evidence?result_id=${encodeURIComponent(summary.resultId!)}&download=1`)}
            >
              {busy === 'pack' ? 'Preparing...' : 'Original photos and evidence pack (ZIP)'}
            </button>
          )}
        </div>
        {!area.pu && <p style={NOTE}>Choose one polling unit to also get its untouched original photos.</p>}
      </div>

      <div className="card" style={CARD}>
        <h2 style={HEADING}>Audit log</h2>
        <p style={NOTE}>
          An Excel file of every submission, correction, refusal and review, with who, when, where, IP address and device, plus a check that
          the log has not been changed. WhatsApp does not share IP addresses or locations, so those are marked as not available.
        </p>
        <div className="flex gap-2 flex-wrap" style={{ marginTop: 14 }}>{button('audit', 'Download Excel', { primary: true })}</div>
        <p style={{ ...NOTE, color: '#92400E' }}>Confidential: contains phone numbers, locations and IP addresses.</p>
      </div>
    </div>
  );
}
