'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { EmptyState } from '@/components/common/EmptyState';
import { whatsAppLink } from '@/lib/phone';
import type { FieldAlert } from '@/types';

const CONTROL: React.CSSProperties = {
  height: 40,
  padding: '0 14px',
  borderRadius: 9999,
  border: '1px solid #ECE6DC',
  backgroundColor: '#FFFFFF',
  color: 'var(--text-primary)',
  fontSize: '13px',
};

/** SOS alerts and incident reports from agents in the signed-in staff member's area. */
export function IncidentsView() {
  const [alerts, setAlerts] = useState<FieldAlert[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<'open' | 'all'>('open');
  const [lgaId, setLgaId] = useState('all');
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/incidents', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setAlerts(json.alerts);
      setError(null);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Could not load alerts.');
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(load, 0);
    const timer = setInterval(load, 15000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [load]);

  const update = async (id: string, next: 'ACKNOWLEDGED' | 'RESOLVED') => {
    const res = await fetch('/api/incidents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'status', id, status: next }),
    }).catch(() => null);
    if (!res?.ok) window.alert('This change was not saved. Please try again.');
    load();
  };

  const all = alerts ?? [];
  const lgas = [...new Map(all.filter((a) => a.lga_id).map((a) => [a.lga_id!, a.lga_name!]))].sort((a, b) => a[1].localeCompare(b[1]));
  const query = search.trim().toLowerCase();
  const visible = all.filter(
    (a) =>
      (status === 'all' || a.status !== 'RESOLVED') &&
      (lgaId === 'all' || a.lga_id === lgaId) &&
      (!query || [a.agent_name, a.agent_phone, a.pu_name, a.pu_code, a.description].some((v) => v?.toLowerCase().includes(query))),
  );

  return (
    <div style={{ maxWidth: 1400, margin: '0 auto', width: '100%', paddingBottom: 'var(--space-12)' }}>
      <div className="flex items-center gap-3 flex-wrap" style={{ marginBottom: 20 }}>
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value as 'open' | 'all')} style={CONTROL}>
          <option value="open">Not resolved ({all.filter((a) => a.status !== 'RESOLVED').length})</option>
          <option value="all">All ({all.length})</option>
        </select>
        {lgas.length > 1 && (
          <select aria-label="LGA" value={lgaId} onChange={(e) => setLgaId(e.target.value)} style={CONTROL}>
            <option value="all">All LGAs</option>
            {lgas.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        )}
        <input
          type="search"
          aria-label="Search alerts"
          placeholder="Search agent, phone or polling unit..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ ...CONTROL, flex: '1 1 220px', maxWidth: 360 }}
        />
      </div>

      {error && (
        <div role="alert" style={{ padding: '12px 16px', marginBottom: 16, borderRadius: 12, backgroundColor: '#FEF2F2', color: '#B91C1C', fontSize: '13px', fontWeight: 600 }}>
          {error} Trying again shortly.
        </div>
      )}

      {alerts && visible.length === 0 ? (
        <EmptyState title="No alerts" description="SOS alerts and incident reports from agents appear here within a few seconds." />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
          {visible.map((a) => {
            const isSos = a.kind === 'SOS';
            return (
              <article
                key={a.id}
                className="card"
                style={{ padding: 18, borderLeft: `5px solid ${isSos && !a.drill ? '#B91C1C' : '#C99A27'}`, opacity: a.status === 'RESOLVED' ? 0.7 : 1 }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`badge ${isSos && !a.drill ? 'badge-critical' : 'badge-review'}`}>
                    {a.drill ? 'DRILL • ' : ''}{a.category.replace(/_/g, ' ')}
                  </span>
                  <span className="font-mono text-muted" style={{ fontSize: '12px' }}>
                    {new Date(a.created_at).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <h3 style={{ fontSize: '15px', fontWeight: 700, margin: '10px 0 2px' }}>{a.agent_name}</h3>
                <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                  {a.pu_name ? `${a.pu_name} (${a.pu_code}), ${a.ward_name}, ${a.lga_name}` : 'Location not known'}
                  {a.pu_name && !a.location_confirmed ? ' — not confirmed' : ''}
                </div>
                {a.description && <p style={{ fontSize: '13px', margin: '8px 0 0', lineHeight: 1.5 }}>{a.description}</p>}
                {a.photo_url && (
                  <a href={a.photo_url} target="_blank" rel="noreferrer" style={{ display: 'inline-block', marginTop: 8, fontSize: '13px', fontWeight: 600 }}>
                    View photo
                  </a>
                )}
                {a.handled_by && (
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: 8 }}>
                    {a.status === 'RESOLVED' ? 'Resolved' : 'Being handled'} by {a.handled_by}
                  </div>
                )}
                <div className="flex items-center gap-2 flex-wrap" style={{ marginTop: 14 }}>
                  <a className="btn btn-secondary btn-sm" href={`tel:${a.agent_phone}`}>Call</a>
                  <a className="btn btn-secondary btn-sm" href={whatsAppLink(a.agent_phone)} target="_blank" rel="noreferrer">WhatsApp</a>
                  {a.status === 'OPEN' && (
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => update(a.id, 'ACKNOWLEDGED')}>I am handling this</button>
                  )}
                  {a.status !== 'RESOLVED' && (
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => update(a.id, 'RESOLVED')}>Resolve</button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
