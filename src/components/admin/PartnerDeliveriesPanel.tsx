'use client';

import React, { useCallback, useEffect, useState } from 'react';

interface Deliveries {
  configured: boolean;
  failingCount: number;
  failing: Array<{ key: string; version: number; attempts: number; last_error: string | null; next_attempt_at: string }>;
  log: Array<{ id: number; at: string; direction: 'IN' | 'OUT'; reference: string; version: number | null; http_status: number | null; detail: string | null }>;
}

const NOTE: React.CSSProperties = { fontSize: '13px', color: 'var(--text-secondary)', margin: '4px 0 0' };
const time = (iso: string) => new Date(iso).toLocaleString('en-GB');

/** What has not reached the partner platform, with a retry, and the latest messages both ways. */
export function PartnerDeliveriesPanel() {
  const [data, setData] = useState<Deliveries | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    () =>
      fetch('/api/partner/deliveries', { cache: 'no-store' })
        .then(async (res) => {
          const json = await res.json();
          if (res.ok) setData(json);
          else setMessage(json.error);
        })
        .catch(() => setMessage('No connection. Trying again shortly.')),
    [],
  );
  useEffect(() => {
    load();
    const timer = setInterval(load, 20000);
    return () => clearInterval(timer);
  }, [load]);

  const resend = async (key?: string) => {
    setBusy(true);
    try {
      const res = await fetch('/api/partner/deliveries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key }),
      });
      const json = await res.json();
      setMessage(res.ok ? `${json.sent} sent, ${json.failed} failed.` : json.error);
    } catch {
      setMessage('No connection. Please try again.');
    }
    setBusy(false);
    load();
  };

  return (
    <div className="card" style={{ padding: 20, marginTop: 16 }}>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 800, margin: 0 }}>Partner platform</h3>
          <p style={NOTE}>
            {!data
              ? 'Loading...'
              : !data.configured
                ? 'Not connected yet. Changes are being kept and will be sent once PARTNER_API_URL and PARTNER_API_KEY are set.'
                : data.failingCount === 0
                  ? 'No failed deliveries.'
                  : `${data.failingCount.toLocaleString()} result(s) could not be delivered. They are retried automatically.`}
          </p>
        </div>
        {data?.configured && data.failingCount > 0 && (
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => resend()}>
            {busy ? 'Sending...' : 'Resend all'}
          </button>
        )}
      </div>
      {message && <p role="status" style={{ ...NOTE, fontWeight: 700 }}>{message}</p>}

      {data && data.failing.length > 0 && (
        <ul style={{ margin: '14px 0 0', padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {data.failing.map((row) => (
            <li key={row.key} className="flex items-center justify-between gap-3 flex-wrap" style={{ fontSize: '13px' }}>
              <div style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                <strong className="font-mono">{row.key}</strong>
                <div style={{ color: '#B91C1C' }}>{row.last_error}</div>
                <div style={{ color: 'var(--text-muted)' }}>{row.attempts} attempt(s), next at {time(row.next_attempt_at)}</div>
              </div>
              <button type="button" className="btn btn-secondary" disabled={busy || !data.configured} onClick={() => resend(row.key)}>Resend</button>
            </li>
          ))}
        </ul>
      )}

      {data && data.log.length > 0 && (
        <details style={{ marginTop: 14 }}>
          <summary style={{ cursor: 'pointer', fontSize: '13px', fontWeight: 700 }}>Latest messages</summary>
          <div className="table-container" style={{ marginTop: 10, maxHeight: 360, overflow: 'auto' }}>
            <table className="data-table" style={{ width: '100%', fontSize: '12.5px' }}>
              <thead>
                <tr><th>Time</th><th>Direction</th><th>Reference</th><th>Version</th><th>Status</th><th>Detail</th></tr>
              </thead>
              <tbody>
                {data.log.map((row) => (
                  <tr key={row.id}>
                    <td>{time(row.at)}</td>
                    <td>{row.direction === 'IN' ? 'Received' : 'Sent'}</td>
                    <td className="font-mono">{row.reference}</td>
                    <td>{row.version ?? '-'}</td>
                    <td>{row.http_status ?? '-'}</td>
                    <td>{row.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </div>
  );
}
