'use client';

import React, { useEffect, useState } from 'react';
import type { Result } from '@/types';
import { distanceMetres, hasFix, type GeoStamp, type PhotoEvidence, type ResultEvidence } from '@/lib/evidence/types';

interface EvidenceSummary {
  evidence: ResultEvidence | null;
  photos: Array<PhotoEvidence & { stored_at: string | null; has_exif: boolean | null }>;
  history: Array<{ recorded_at: string; event: string; by: string | null; revision: number | null; status: string | null }>;
}

const PHOTO_NAMES: Record<PhotoEvidence['kind'], string> = {
  EC8A: 'Form EC8A',
  CLOSING_SELFIE: 'Closing selfie',
  MORNING_SELFIE: 'Morning selfie',
  INCIDENT: 'Incident photo',
};

const NO_FIX: Record<GeoStamp['status'], string> = {
  OK: '',
  LAST_KNOWN: '',
  DENIED: 'the agent had location turned off or not allowed',
  UNAVAILABLE: 'the phone could not find its position',
  TIMEOUT: 'the phone did not get a GPS fix in time',
  UNSUPPORTED: 'the browser does not support location',
};

const EVENTS: Record<string, string> = {
  RESULT_SUBMITTED: 'Submitted',
  RESULT_CORRECTED: 'Submitted again',
  RESULT_REFUSED_DUPLICATE: 'Second submission refused',
  RESULT_REVIEWED: 'Reviewed',
  EVIDENCE_EXPORTED: 'Evidence pack downloaded',
};

const when = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { timeZone: 'Africa/Lagos', dateStyle: 'medium', timeStyle: 'medium' });
const metres = (m: number) => (m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${m} m`);
const label: React.CSSProperties = { fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' };
const box: React.CSSProperties = { backgroundColor: '#FAF8F2', borderRadius: 8, padding: 12, border: '1px solid #ECE6DC', fontSize: 12.5, lineHeight: 1.6 };

function Stamp({ title, stamp }: { title: string; stamp: GeoStamp | null }) {
  const located = hasFix(stamp);
  const clockError = stamp?.clock_offset_ms != null ? Math.round(Math.abs(stamp.clock_offset_ms) / 1000) : null;
  return (
    <div style={{ ...box, ...(located ? {} : { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' }) }}>
      <div style={label}>{title}</div>
      {located ? (
        <>
          <a href={`https://www.google.com/maps?q=${stamp.latitude},${stamp.longitude}`} target="_blank" rel="noreferrer" className="font-mono" style={{ fontWeight: 700 }}>
            {stamp.latitude.toFixed(6)}, {stamp.longitude.toFixed(6)}
          </a>
          <div>Accurate to about {stamp.accuracy_m ?? '?'} m</div>
          {stamp.status === 'LAST_KNOWN' && stamp.fix_at && (
            <div style={{ color: '#B45309', fontWeight: 600 }}>Older position, from {when(stamp.fix_at)}</div>
          )}
        </>
      ) : (
        <div style={{ color: '#92400E', fontWeight: 700 }}>No location{stamp ? `: ${NO_FIX[stamp.status]}` : ' recorded'}</div>
      )}
      {stamp && (
        <div style={{ color: 'var(--text-secondary)' }}>
          {when(stamp.device_at)} phone time, {stamp.online ? 'online' : 'offline'}
          {clockError !== null && clockError > 60 && (
            <span style={{ color: '#B45309' }}>. Phone clock was off by about {Math.round(clockError / 60)} min</span>
          )}
        </div>
      )}
    </div>
  );
}

/** Location stamps, original photos and history of one result, with a downloadable pack. */
export function EvidencePanel({ result }: { result: Result }) {
  const [summary, setSummary] = useState<EvidenceSummary | null>(null);
  const [failed, setFailed] = useState(false);
  const url = `/api/evidence?result_id=${encodeURIComponent(result.id)}`;

  useEffect(() => {
    let open = true;
    fetch(url, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((json) => open && setSummary(json))
      .catch(() => open && setFailed(true));
    return () => {
      open = false;
    };
  }, [url, result.updated_at]);

  const evidence = summary?.evidence ?? result.evidence ?? null;
  const apart = evidence?.submission && evidence.upload ? distanceMetres(evidence.submission, evidence.upload) : null;

  return (
    <div style={{ marginBottom: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
        <span style={label}>Location and photo evidence</span>
        <a href={`${url}&download=1`} className="btn btn-secondary btn-sm" download>
          Download evidence pack
        </a>
      </div>

      {evidence ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10 }}>
          <Stamp title="Where it was submitted" stamp={evidence.submission} />
          <Stamp title="Where it was sent from" stamp={evidence.upload} />
        </div>
      ) : (
        <div style={{ ...box, backgroundColor: '#FFFBEB', borderColor: '#FDE68A', color: '#92400E' }}>
          No location was recorded.{' '}
          {result.source === 'WHATSAPP' ? 'Results sent through WhatsApp do not include one.' : 'This result was not sent from the agent portal, or was sent before location stamps were added.'}
        </div>
      )}
      {apart !== null && (
        <div style={{ fontSize: 12.5, marginTop: 6, color: 'var(--text-secondary)' }}>The two positions are {metres(apart)} apart.</div>
      )}

      {failed && <div style={{ fontSize: 12.5, marginTop: 8, color: '#B91C1C' }}>Photo originals and history could not be loaded.</div>}
      {summary && summary.photos.length > 0 && (
        <div style={{ ...box, marginTop: 10 }}>
          <div style={label}>Original photos</div>
          {summary.photos.map((p) => (
            <div key={p.sha256} style={{ padding: '6px 0', borderTop: '1px solid #ECE6DC', marginTop: 6 }}>
              <strong>{PHOTO_NAMES[p.kind]}</strong>{' '}
              {p.stored_at ? (
                <>
                  <a href={`${url}&photo=${p.sha256}`} target="_blank" rel="noreferrer">Open original</a>
                  <span style={{ color: '#15803D' }}> Fingerprint checked. {p.has_exif ? 'Has EXIF data.' : 'No EXIF data.'}</span>
                </>
              ) : (
                <span style={{ color: '#B45309', fontWeight: 600 }}>Original not received from the phone yet</span>
              )}
              <div style={{ color: 'var(--text-secondary)' }}>
                Taken {when(p.captured.device_at)},{' '}
                {hasFix(p.captured) ? (
                  <a href={`https://www.google.com/maps?q=${p.captured.latitude},${p.captured.longitude}`} target="_blank" rel="noreferrer">
                    location (about {p.captured.accuracy_m ?? '?'} m{p.captured.status === 'LAST_KNOWN' ? ', older position' : ''})
                  </a>
                ) : (
                  'no location'
                )}
              </div>
              <div className="font-mono" style={{ fontSize: 10.5, color: 'var(--text-muted)', wordBreak: 'break-all' }}>SHA-256 {p.sha256}</div>
            </div>
          ))}
        </div>
      )}
      {summary && summary.history.length > 0 && (
        <details style={{ ...box, marginTop: 10 }}>
          <summary style={{ cursor: 'pointer', fontWeight: 700 }}>History ({summary.history.length})</summary>
          {summary.history.map((h, i) => (
            <div key={i}>
              {when(h.recorded_at)}: {EVENTS[h.event] ?? h.event}
              {h.by ? ` by ${h.by}` : ''}
              {h.revision ? ` (revision ${h.revision}, ${h.status})` : ''}
            </div>
          ))}
        </details>
      )}
    </div>
  );
}
