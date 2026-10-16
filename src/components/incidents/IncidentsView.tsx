'use client';

import React, { useState } from 'react';
import { MOCK_INCIDENTS, OYO_LGAS } from '@/data/oyo-data';
import { Incident } from '@/types';
import {
  IconAlertTriangle,
  IconCheck,
  IconSearch,
  IconMapPin
} from '@/components/common/Icons';

export function IncidentsView() {
  const [incidentsList, setIncidentsList] = useState<Incident[]>(MOCK_INCIDENTS);
  const [filterSeverity, setFilterSeverity] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const handleResolveIncident = (incidentId: string) => {
    setIncidentsList((prev) =>
      prev.map((inc) =>
        inc.id === incidentId ? { ...inc, status: 'RESOLVED', acknowledged_at: new Date().toISOString() } : inc
      )
    );
  };

  const filteredIncidents = incidentsList.filter((inc) => {
    const matchesSeverity = filterSeverity === 'all' || inc.severity === filterSeverity;
    const matchesStatus = filterStatus === 'all' || (filterStatus === 'ACTIVE' ? inc.status !== 'RESOLVED' : inc.status === 'RESOLVED');
    const q = searchQuery.toLowerCase();
    const titleMatch = (inc.title || '').toLowerCase().includes(q);
    const descMatch = (inc.description || '').toLowerCase().includes(q);
    const puMatch = (inc.polling_unit?.name || '').toLowerCase().includes(q);
    return matchesSeverity && matchesStatus && (titleMatch || descMatch || puMatch);
  });

  const activeCount = incidentsList.filter(i => i.status !== 'RESOLVED').length;
  const criticalCount = incidentsList.filter(i => i.status !== 'RESOLVED' && i.severity === 'CRITICAL').length;

  return (
    <div style={{ maxWidth: 1400, margin: '0 auto', width: '100%', padding: '0 clamp(16px, 2.5vw, 32px) clamp(24px, 3vw, 40px)' }}>
      {/* Metrics & Filter Row */}
      <div
        style={{
          padding: '16px 24px',
          marginBottom: 'var(--space-6)',
          backgroundColor: '#FFFFFF',
          border: '1px solid #ECE6DC',
          borderRadius: 'var(--radius-xl, 24px)',
          boxShadow: '0 1px 3px rgba(42, 28, 22, 0.03)',
        }}
      >
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            {/* Status Pills Track */}
            <div
              className="flex items-center"
              style={{
                backgroundColor: 'var(--bg-surface-raised, #F4F0E8)',
                padding: '4px',
                borderRadius: 9999,
                border: '1px solid #ECE6DC',
                gap: 4,
              }}
            >
              <button
                type="button"
                onClick={() => setFilterStatus('all')}
                style={{
                  padding: '6px 14px',
                  fontSize: '12.5px',
                  fontWeight: filterStatus === 'all' ? 600 : 500,
                  borderRadius: 9999,
                  border: 'none',
                  background: filterStatus === 'all' ? 'var(--color-primary, #2A1C16)' : 'transparent',
                  color: filterStatus === 'all' ? '#FAF8F2' : 'var(--text-secondary)',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                All Incidents ({incidentsList.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterStatus('ACTIVE')}
                style={{
                  padding: '6px 14px',
                  fontSize: '12.5px',
                  fontWeight: filterStatus === 'ACTIVE' ? 600 : 500,
                  borderRadius: 9999,
                  border: 'none',
                  background: filterStatus === 'ACTIVE' ? 'var(--color-primary, #2A1C16)' : 'transparent',
                  color: filterStatus === 'ACTIVE' ? '#FAF8F2' : 'var(--text-secondary)',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                Active Only ({activeCount})
              </button>
            </div>

            {/* Severity Filter */}
            <select
              style={{
                height: 38,
                fontSize: '12.5px',
                width: 170,
                borderRadius: 9999,
                border: '1px solid #ECE6DC',
                backgroundColor: '#FAF8F2',
                padding: '0 14px',
                outline: 'none',
                color: 'var(--text-primary)',
              }}
              value={filterSeverity}
              onChange={(e) => setFilterSeverity(e.target.value)}
            >
              <option value="all">All Severities</option>
              <option value="CRITICAL">Critical Only ({criticalCount})</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>
          </div>

          {/* Search Box */}
          <div style={{ position: 'relative', width: 'min(300px, 100%)' }}>
            <input
              type="text"
              placeholder="Search incident notes or PU..."
              style={{
                height: 38,
                fontSize: '12.5px',
                paddingLeft: 34,
                paddingRight: 14,
                borderRadius: 9999,
                border: '1px solid #ECE6DC',
                backgroundColor: '#FAF8F2',
                width: '100%',
                outline: 'none',
              }}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <IconSearch size={14} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--text-muted)' }} />
          </div>
        </div>
      </div>

      {/* Incidents Stream Grid */}
      <div className="donezo-grid-3">
        {filteredIncidents.map((inc) => {
          const isResolved = inc.status === 'RESOLVED';
          return (
            <div
              key={inc.id}
              className="donezo-card flex flex-col justify-between"
              style={{
                borderLeft: `5px solid ${inc.severity === 'CRITICAL' ? 'var(--color-status-critical)' : (inc.severity === 'HIGH' ? 'var(--color-mustard)' : 'var(--border-default)')}`,
                opacity: isResolved ? 0.75 : 1,
              }}
            >
              <div>
                <div className="flex items-center justify-between" style={{ marginBottom: 10 }}>
                  <span className={`badge ${inc.severity === 'CRITICAL' ? 'badge-critical' : (inc.severity === 'HIGH' ? 'badge-review' : 'badge-neutral')}`}>
                    {inc.severity} &bull; {inc.category.replace(/_/g, ' ')}
                  </span>
                  <span className="font-mono text-muted" style={{ fontSize: '11px' }}>
                    {new Date(inc.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                <h3 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.3 }}>
                  {inc.title}
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: 6, lineHeight: 1.5 }}>
                  {inc.description}
                </p>
              </div>

              <div className="flex items-center justify-between" style={{ marginTop: 16, paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
                <div className="flex items-center gap-1.5 font-mono" style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                  <IconMapPin size={13} style={{ color: 'var(--color-mustard)' }} />
                  <span style={{ maxWidth: 170, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {inc.polling_unit?.name || 'PU 001 Agodi, Ibadan North'}
                  </span>
                </div>
                {!isResolved ? (
                  <button
                    type="button"
                    onClick={() => handleResolveIncident(inc.id)}
                    className="btn btn-secondary btn-sm"
                    style={{ height: 32, fontSize: '12px', padding: '0 12px', borderRadius: 'var(--radius-full)' }}
                  >
                    Resolve
                  </button>
                ) : (
                  <span className="badge badge-verified" style={{ fontSize: '11px', height: '22px' }}>
                    <IconCheck size={12} /> Resolved
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
