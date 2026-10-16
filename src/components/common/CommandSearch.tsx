'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  IconSearch,
  IconMapPin,
  IconAlertTriangle,
  IconShield,
  IconFileText,
  IconUsers,
  IconX,
  IconCheckCircle
} from '@/components/common/Icons';
import { OYO_LGAS, MOCK_INCIDENTS, MOCK_USERS, MOCK_RESULTS } from '@/data/oyo-data';

interface CommandSearchProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (route: string) => void;
}

export function CommandSearch({ isOpen, onClose, onNavigate }: CommandSearchProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
        else onClose(); // parent toggles
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const q = query.toLowerCase().trim();

  // Search results
  const matchingLgas = OYO_LGAS.filter(
    (lga) => lga.name.toLowerCase().includes(q) || lga.code?.toLowerCase().includes(q)
  ).slice(0, 4);

  const matchingIncidents = MOCK_INCIDENTS.filter(
    (inc) =>
      (inc.title || '').toLowerCase().includes(q) ||
      (inc.description || '').toLowerCase().includes(q) ||
      (inc.polling_unit?.name || '').toLowerCase().includes(q)
  ).slice(0, 3);

  const matchingUsers = MOCK_USERS.filter(
    (u) => u.full_name.toLowerCase().includes(q) || (u.email && u.email.toLowerCase().includes(q)) || u.role.toLowerCase().includes(q)
  ).slice(0, 3);

  const quickFilters = [
    { label: 'Unacknowledged emergencies', route: '/incidents?filter=CRITICAL', icon: IconAlertTriangle },
    { label: 'Result discrepancies requiring review', route: '/verification?filter=DISCREPANCY', icon: IconFileText },
    { label: 'Agents awaiting check-in', route: '/operations/agents?filter=PENDING', icon: IconUsers },
    { label: '33 LGA Desks Overview', route: '/lga-desks', icon: IconMapPin },
  ];

  return (
    <div className="command-palette-backdrop" onClick={onClose}>
      <div className="command-palette animate-fade-in" onClick={(e) => e.stopPropagation()}>
        {/* Search Input Bar */}
        <div style={{ display: 'flex', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid var(--border-default)', gap: 10 }}>
          <IconSearch size={18} style={{ color: 'var(--text-muted)' }} />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search Polling Units, LGAs, Wards, Agents, Incidents, or Reviews... (ESC to exit)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              fontSize: '14px',
              fontFamily: 'var(--font-sans)',
              color: 'var(--text-primary)',
              background: 'transparent',
            }}
          />
          <span className="badge badge-neutral font-mono" style={{ fontSize: '10px' }}>ESC</span>
        </div>

        {/* Search Body */}
        <div style={{ maxHeight: 380, overflowY: 'auto', padding: '8px' }}>
          {!q ? (
            <div>
              <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', padding: '6px 10px' }}>
                Quick Operational Filters
              </div>
              <div className="flex flex-col gap-1">
                {quickFilters.map((qf, i) => {
                  const Icon = qf.icon;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        onNavigate(qf.route);
                        onClose();
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '8px 10px',
                        borderRadius: 'var(--radius-sm)',
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--text-primary)',
                        textAlign: 'left',
                        cursor: 'pointer',
                        fontSize: '13px',
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-surface-sunken)'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                    >
                      <Icon size={14} style={{ color: 'var(--color-mustard)' }} />
                      <span>{qf.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {/* LGAs */}
              {matchingLgas.length > 0 && (
                <div>
                  <div style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', padding: '4px 10px' }}>
                    Local Government Areas
                  </div>
                  {matchingLgas.map((lga) => (
                    <button
                      key={lga.id}
                      type="button"
                      onClick={() => {
                        onNavigate(`/lga-desks?lga=${lga.id}`);
                        onClose();
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        width: '100%',
                        padding: '8px 10px',
                        borderRadius: 'var(--radius-sm)',
                        border: 'none',
                        background: 'transparent',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-surface-sunken)'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                    >
                      <div className="flex items-center gap-2">
                        <IconMapPin size={14} style={{ color: 'var(--color-mustard)' }} />
                        <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>{lga.name}</span>
                      </div>
                      <span className="font-mono text-2xs text-muted">{lga.code}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Incidents */}
              {matchingIncidents.length > 0 && (
                <div>
                  <div style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', padding: '4px 10px' }}>
                    Incidents & Dispatch
                  </div>
                  {matchingIncidents.map((inc) => (
                    <button
                      key={inc.id}
                      type="button"
                      onClick={() => {
                        onNavigate(`/incidents?id=${inc.id}`);
                        onClose();
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        width: '100%',
                        padding: '8px 10px',
                        borderRadius: 'var(--radius-sm)',
                        border: 'none',
                        background: 'transparent',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-surface-sunken)'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                    >
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>{inc.title}</div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{inc.polling_unit?.name}</div>
                      </div>
                      <span className={`badge ${inc.severity === 'CRITICAL' ? 'badge-critical' : 'badge-review'}`}>
                        {inc.severity}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {/* Users */}
              {matchingUsers.length > 0 && (
                <div>
                  <div style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', padding: '4px 10px' }}>
                    Field Agents & Personnel
                  </div>
                  {matchingUsers.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        onNavigate(`/operations/agents?user=${u.id}`);
                        onClose();
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        width: '100%',
                        padding: '8px 10px',
                        borderRadius: 'var(--radius-sm)',
                        border: 'none',
                        background: 'transparent',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-surface-sunken)'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                    >
                      <div className="flex items-center gap-2">
                        <IconUsers size={14} style={{ color: 'var(--text-muted)' }} />
                        <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>{u.full_name}</span>
                      </div>
                      <span className="badge badge-neutral text-2xs">{u.role}</span>
                    </button>
                  ))}
                </div>
              )}

              {matchingLgas.length === 0 && matchingIncidents.length === 0 && matchingUsers.length === 0 && (
                <div style={{ padding: '24px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                  No matching polling units, LGAs, or reports found for &ldquo;{query}&rdquo;
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
