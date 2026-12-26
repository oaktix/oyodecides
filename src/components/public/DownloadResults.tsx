'use client';

import React, { useState } from 'react';
import { AreaPicker, BreakdownChoice, WHOLE_ELECTION, validBreakdown, type Area } from '@/components/reports/AreaPicker';
import { useElectionData } from '@/contexts/ElectionDataContext';
import { downloadFile } from '@/lib/download-file';
import { getElectionMode } from '@/lib/results/active-election';

/** Lets anyone save this election's results as a PDF, for all of it or one LGA, ward or polling unit. */
export function DownloadResults({ electionId }: { electionId: string }) {
  const { modes } = useElectionData();
  const [open, setOpen] = useState(false);
  const [area, setArea] = useState<Area>(WHOLE_ELECTION);
  const [by, setBy] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isLive = modes ? getElectionMode(electionId, modes) === 'live' : false;

  const download = async () => {
    setBusy(true);
    setError(null);
    const query = new URLSearchParams({ election: electionId });
    for (const [key, value] of Object.entries({ ...area, by })) if (value) query.set(key, value);
    setError(await downloadFile(`/api/reports/public?${query}`));
    setBusy(false);
  };

  return (
    <section
      aria-label="Download results"
      style={{ backgroundColor: '#FFFFFF', border: '1px solid var(--border-subtle, #ECE6DC)', borderRadius: 24, padding: '18px 24px' }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: '16px', fontWeight: 700, margin: 0 }}>Download results (PDF)</h2>
          <p style={{ fontSize: '13px', margin: '4px 0 0', color: 'var(--text-secondary, #5A534D)' }}>
            {isLive || !modes
              ? 'Votes for each party, and rejected votes, for the whole election or any LGA, ward or polling unit.'
              : 'Available once this election is live. The results shown now are for training only.'}
          </p>
        </div>
        <button type="button" className="btn btn-primary" disabled={!isLive} style={{ opacity: isLive ? 1 : 0.45 }} aria-expanded={open} onClick={() => setOpen(!open)}>
          Download results
        </button>
      </div>

      {open && isLive && (
        <div style={{ marginTop: 16, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12, alignItems: 'end' }}>
          <AreaPicker
            electionId={electionId}
            area={area}
            onChange={(next) => {
              setArea(next);
              setBy(validBreakdown(electionId, next, by));
            }}
          />
          <BreakdownChoice electionId={electionId} area={area} value={by} onChange={setBy} />
          <button type="button" className="btn btn-primary" style={{ height: 42, justifyContent: 'center' }} disabled={busy} onClick={download}>
            {busy ? 'Preparing...' : 'Get PDF'}
          </button>
        </div>
      )}
      {error && <p role="alert" style={{ color: '#B91C1C', fontSize: '13px', margin: '12px 0 0' }}>{error}</p>}
    </section>
  );
}
