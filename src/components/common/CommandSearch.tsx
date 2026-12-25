'use client';

import React, { useState } from 'react';
import { IconAlertTriangle, IconFileText, IconMapPin, IconPhone, IconSearch } from '@/components/common/Icons';
import { useElectionData } from '@/contexts/ElectionDataContext';
import { OYO_LGAS, OYO_POLLING_UNITS } from '@/data/oyo-data';

interface CommandSearchProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (route: string) => void;
}

const ROW: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  width: '100%',
  padding: '9px 10px',
  border: 'none',
  borderRadius: 'var(--radius-sm)',
  background: 'transparent',
  color: 'var(--text-primary)',
  fontSize: '13px',
  textAlign: 'left',
  textDecoration: 'none',
  cursor: 'pointer',
};
const HEADING: React.CSSProperties = {
  fontSize: '11px',
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.06em',
  color: 'var(--text-muted)',
  padding: '8px 10px 4px',
};

export function CommandSearch(props: CommandSearchProps) {
  // Mounted only while open, so every search starts empty
  return props.isOpen ? <SearchDialog {...props} /> : null;
}

function SearchDialog({ onClose, onNavigate }: CommandSearchProps) {
  const { users } = useElectionData();
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const has = (...values: Array<string | null | undefined>) => values.some((v) => v?.toLowerCase().includes(q));

  const lgas = q ? OYO_LGAS.filter((l) => has(l.name, l.code)).slice(0, 4) : [];
  const people = q ? users.filter((u) => has(u.name, u.phone, u.title, u.jurisdiction)).slice(0, 6) : [];
  const units = q.length > 1 ? OYO_POLLING_UNITS.filter((p) => has(p.name, p.code, p.delimitation_code)).slice(0, 6) : [];
  const agentAt = (puId: string) => users.find((u) => u.assigned_polling_unit_id === puId);

  const go = (route: string) => {
    onNavigate(route);
    onClose();
  };

  return (
    <div className="command-palette-backdrop" onClick={onClose}>
      <div
        role="dialog"
        aria-label="Search"
        className="command-palette animate-fade-in"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.key === 'Escape' && onClose()}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', borderBottom: '1px solid var(--border-default)' }}>
          <IconSearch size={18} style={{ color: 'var(--text-muted)' }} />
          <input
            autoFocus
            type="text"
            aria-label="Search"
            placeholder="Search polling units, LGAs, agents or staff..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ flex: 1, border: 'none', outline: 'none', fontSize: '14px', color: 'var(--text-primary)', background: 'transparent' }}
          />
          <span className="badge badge-neutral font-mono" style={{ fontSize: '10px' }}>ESC</span>
        </div>

        <div style={{ maxHeight: 420, overflowY: 'auto', padding: 8 }}>
          {!q && (
            <>
              <div style={HEADING}>Go to</div>
              <button type="button" style={ROW} onClick={() => go('/incidents')}><IconAlertTriangle size={14} /> SOS and incidents</button>
              <button type="button" style={ROW} onClick={() => go('/verification')}><IconFileText size={14} /> Results waiting for review</button>
              <button type="button" style={ROW} onClick={() => go('/lga-desks')}><IconMapPin size={14} /> LGA desks</button>
            </>
          )}

          {people.length > 0 && <div style={HEADING}>People</div>}
          {people.map((u) => (
            <a key={u.id} href={`tel:${u.phone}`} style={ROW}>
              <IconPhone size={14} />
              <span style={{ flex: 1 }}>
                <strong>{u.name}</strong>
                <span style={{ display: 'block', fontSize: '11.5px', color: 'var(--text-muted)' }}>{u.jurisdiction || u.title}</span>
              </span>
              <span className="font-mono" style={{ fontSize: '12px' }}>{u.phone}</span>
            </a>
          ))}

          {units.length > 0 && <div style={HEADING}>Polling units</div>}
          {units.map((p) => {
            const agent = agentAt(p.id);
            return (
              <button key={p.id} type="button" style={ROW} onClick={() => go('/lga-desks')}>
                <IconMapPin size={14} />
                <span style={{ flex: 1 }}>
                  <strong>{p.name}</strong>
                  <span style={{ display: 'block', fontSize: '11.5px', color: 'var(--text-muted)' }}>
                    {p.code} • {agent ? `${agent.name}, ${agent.phone}` : 'No agent assigned'}
                  </span>
                </span>
              </button>
            );
          })}

          {lgas.length > 0 && <div style={HEADING}>Local governments</div>}
          {lgas.map((l) => (
            <button key={l.id} type="button" style={ROW} onClick={() => go('/lga-desks')}><IconMapPin size={14} /> {l.name}</button>
          ))}

          {q && lgas.length + people.length + units.length === 0 && (
            <div style={{ padding: 24, textAlign: 'center', fontSize: '13px', color: 'var(--text-muted)' }}>Nothing found for “{query}”.</div>
          )}
        </div>
      </div>
    </div>
  );
}
