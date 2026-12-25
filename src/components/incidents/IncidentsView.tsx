'use client';

import React, { useState, useEffect } from 'react';
import { MOCK_INCIDENTS, OYO_LGAS, OYO_POLLING_UNITS } from '@/data/oyo-data';
import { Incident } from '@/types';
import { subscribeToLiveEvents, broadcastLiveEvent } from '@/lib/sync/live-sync';
import { GOVERNORSHIP_ELECTION_ID, getElectionForLga } from '@/lib/results/active-election';
import {
  IconAlertTriangle,
  IconCheck,
  IconSearch,
  IconMapPin,
  IconShield,
  IconRefresh
} from '@/components/common/Icons';

interface IncidentsViewProps {
  assignedLgaId?: string;
  assignedLgaName?: string;
  currentRole?: string;
}

export function IncidentsView({ assignedLgaId, assignedLgaName, currentRole }: IncidentsViewProps = {}) {
  // Infer assigned LGA from props or active persona
  const effectiveAssignedLga = assignedLgaId || (
    typeof window !== 'undefined' && localStorage.getItem('oyo_session_role') === 'SUPERVISOR'
      ? 'lga-ibadan-north'
      : (currentRole === 'SUPERVISOR' || currentRole === 'FIELD_AGENT' ? 'lga-ibadan-north' : undefined)
  );

  const [selectedLga, setSelectedLga] = useState<string>(effectiveAssignedLga || 'lga-ibadan-north');
  const [incidentsList, setIncidentsList] = useState<Incident[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('oyo_election_monitor_incidents_v3');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch {}
    }
    return MOCK_INCIDENTS;
  });

  const [filterSeverity, setFilterSeverity] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Subscribe to live incident broadcasts from field agents
  useEffect(() => {
    const unsub = subscribeToLiveEvents((event) => {
      if (event.type === 'INCIDENT_RECORDED' && event.payload) {
        const payload = event.payload;
        const newInc: Incident = {
          id: `inc-live-${Date.now()}`,
          idempotency_key: `idem-inc-${Date.now()}`,
          report_id: null,
          agent_id: payload.agent_id || 'usr-ag-001',
          election_id: getElectionForLga(OYO_POLLING_UNITS.find((p) => p.id === payload.polling_unit_id)?.lga_id)?.electionId ?? GOVERNORSHIP_ELECTION_ID,
          polling_unit_id: payload.polling_unit_id || 'pu-001',
          category: payload.category || 'SECURITY_PRESENCE',
          severity: payload.severity || 'CRITICAL',
          title: payload.category ? `Field Report: ${payload.category.replace(/_/g, ' ')}` : 'Urgent Polling Unit Incident',
          description: payload.notes || payload.description || 'Live report transmitted by polling unit field observer.',
          selfie_url: payload.photo_url || null,
          selfie_cloudinary_id: null,
          latitude: 7.3775,
          longitude: 3.9470,
          location_available: true,
          device_timestamp: new Date().toISOString(),
          server_received_at: new Date().toISOString(),
          is_emergency: payload.is_emergency || false,
          ai_analysis: null,
          status: 'REPORTED' as const,
          acknowledged_at: null,
          acknowledged_by: null,
          resolved_at: null,
          resolved_by: null,
          closed_at: null,
          closed_by: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          polling_unit: {
            id: 'pu-001',
            ward_id: 'ward-01',
            lga_id: 'lga-ibadan-north',
            name: 'PU 001 — Agodi Post Office Area',
            code: '30/01/01/001',
            delimitation_code: '30/01/01/001',
            registered_voters: 742,
            latitude: 7.3775,
            longitude: 3.9470,
            address: 'Agodi Post Office, Secretariat Road, Ibadan North',
          } as any,
        };

        setIncidentsList((prev) => {
          const next = [newInc, ...prev];
          try {
            localStorage.setItem('oyo_election_monitor_incidents_v3', JSON.stringify(next));
          } catch {}
          return next;
        });
      }
    });

    return () => unsub();
  }, []);

  const handleResolveIncident = (incidentId: string) => {
    setIncidentsList((prev) => {
      const next = prev.map((inc) =>
        inc.id === incidentId ? { ...inc, status: 'RESOLVED' as const, acknowledged_at: new Date().toISOString() } : inc
      );
      try {
        localStorage.setItem('oyo_election_monitor_incidents_v3', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const filteredIncidents = incidentsList.filter((inc) => {
    // LGA match
    const matchesLga =
      selectedLga === 'all' ||
      inc.polling_unit?.lga_id === selectedLga ||
      (selectedLga === 'lga-ibadan-north' &&
        (!inc.polling_unit?.lga_id ||
          inc.polling_unit?.lga_id === 'lga-ibadan-north' ||
          inc.polling_unit?.name?.toLowerCase().includes('ibadan north') ||
          inc.polling_unit?.name?.toLowerCase().includes('agodi') ||
          inc.polling_unit?.name?.toLowerCase().includes('bodija')));

    const matchesSeverity = filterSeverity === 'all' || inc.severity === filterSeverity;
    const matchesStatus =
      filterStatus === 'all' || (filterStatus === 'ACTIVE' ? inc.status !== 'RESOLVED' : inc.status === 'RESOLVED');
    const q = searchQuery.toLowerCase();
    const titleMatch = (inc.title || '').toLowerCase().includes(q);
    const descMatch = (inc.description || '').toLowerCase().includes(q);
    const puMatch = (inc.polling_unit?.name || '').toLowerCase().includes(q);

    return matchesLga && matchesSeverity && matchesStatus && (titleMatch || descMatch || puMatch);
  });

  const activeCount = filteredIncidents.filter((i) => i.status !== 'RESOLVED').length;
  const criticalCount = filteredIncidents.filter((i) => i.status !== 'RESOLVED' && i.severity === 'CRITICAL').length;
  const currentLgaName = OYO_LGAS.find((l) => l.id === selectedLga)?.name || (selectedLga === 'all' ? 'All 33 LGAs' : 'Ibadan North');

  return (
    <div style={{ maxWidth: 1400, margin: '0 auto', width: '100%', padding: '0 0 var(--space-12) 0' }}>
      {/* Metrics & Filter Row (Purity UI Elevated Card) */}
      <div
        className="purity-card"
        style={{
          padding: '16px 20px',
          marginBottom: 'var(--space-6)',
          backgroundColor: '#FFFFFF',
          border: '1px solid #ECE6DC',
          borderRadius: 'var(--radius-purity-card, 20px)',
          boxShadow: 'var(--shadow-purity-card)',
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
                All ({filteredIncidents.length})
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

            {/* LGA Jurisdictional Filter (Assigned LGA by Default) */}
            <select
              style={{
                height: 38,
                fontSize: '12.5px',
                borderRadius: 9999,
                border: '1px solid #ECE6DC',
                backgroundColor: '#FAF8F2',
                padding: '0 14px',
                outline: 'none',
                color: 'var(--text-primary)',
                fontWeight: 600,
              }}
              value={selectedLga}
              onChange={(e) => setSelectedLga(e.target.value)}
            >
              <option value="lga-ibadan-north">Ibadan North (Assigned Jurisdiction)</option>
              <option value="all">All 33 LGAs (Statewide)</option>
              {OYO_LGAS.filter(l => l.id !== 'lga-ibadan-north').map((lga) => (
                <option key={lga.id} value={lga.id}>
                  {lga.name} LGA
                </option>
              ))}
            </select>

            {/* Severity Filter */}
            <select
              style={{
                height: 38,
                fontSize: '12.5px',
                width: 150,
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
              <option value="CRITICAL">Critical ({criticalCount})</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>

            {/* Assigned LGA indicator tag */}
            {selectedLga === 'lga-ibadan-north' && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '4px 12px',
                  borderRadius: 9999,
                  backgroundColor: 'rgba(201, 154, 39, 0.12)',
                  border: '1px solid rgba(201, 154, 39, 0.25)',
                  fontSize: '12px',
                  fontWeight: 700,
                  color: 'var(--color-chocolate, #5C3D2E)',
                }}
              >
                <IconMapPin size={12} />
                <span>Assigned LGA: Ibadan North</span>
              </span>
            )}
          </div>

          {/* Search Box */}
          <div style={{ position: 'relative', width: 'min(260px, 100%)' }}>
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
      {filteredIncidents.length === 0 ? (
        <div
          style={{
            padding: '48px 24px',
            textAlign: 'center',
            backgroundColor: '#FFFFFF',
            border: '1px solid #ECE6DC',
            borderRadius: 'var(--radius-xl, 24px)',
          }}
        >
          <IconCheck size={32} style={{ color: 'var(--color-status-verified)', margin: '0 auto 12px' }} />
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            No Incidents Reported in {currentLgaName}
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: 4 }}>
            Polling units in this jurisdiction have reported peaceful operations. New field alerts appear automatically in real time.
          </p>
        </div>
      ) : (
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
                    <span className="font-mono text-muted" style={{ fontSize: '12px' }}>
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
                    <span className="badge badge-verified" style={{ fontSize: '12px', height: '22px' }}>
                      <IconCheck size={12} /> Resolved
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
