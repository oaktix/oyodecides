'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { DemoAccount, UserRole } from '@/types';
import { OYO_LGAS, OYO_POLLING_UNITS, OYO_WARDS } from '@/data/oyo-data';
import { useElectionData } from '@/contexts/ElectionDataContext';
import {
  IconUsers,
  IconSearch,
  IconPhone,
  IconCheckCircle,
  IconAlertTriangle,
  IconShield,
} from '@/components/common/Icons';
import { EmptyState } from '@/components/common/EmptyState';
import { whatsAppLink } from '@/lib/phone';

function lgaNameForId(lgaId?: string | null): string {
  if (!lgaId || lgaId === 'all') return 'All LGAs';
  return OYO_LGAS.find((l) => l.id === lgaId)?.name || 'Unknown LGA';
}

function wardNameForId(wardId?: string | null): string {
  if (!wardId) return 'Unassigned';
  return OYO_WARDS.find((w) => w.id === wardId)?.name || 'Unknown Ward';
}

const PU_BY_ID = new Map(OYO_POLLING_UNITS.map((p) => [p.id, p]));
const ROWS_SHOWN = 200;

function pollingUnitForId(puId?: string | null) {
  return PU_BY_ID.get(puId ?? '') ?? null;
}

function batteryColor(level?: number | null) {
  if (level == null) return '#94A3B8';
  if (level >= 60) return '#15803D';
  if (level >= 30) return '#B45309';
  return '#DC2626';
}

function agentBelongsToLga(agent: DemoAccount, lgaId?: string): boolean {
  if (!lgaId || lgaId === 'all') return true;
  const lgas = agent.assigned_lga_ids && agent.assigned_lga_ids.length > 0
    ? agent.assigned_lga_ids
    : agent.assigned_lga_id ? [agent.assigned_lga_id] : [];
  return lgas.includes(lgaId);
}

interface ReviewerAgentManagementViewProps {
  currentRole?: UserRole;
  assignedLgaId?: string;
  assignedLgaName?: string;
}

export function ReviewerAgentManagementView({
  assignedLgaId,
  assignedLgaName,
}: ReviewerAgentManagementViewProps = {}) {
  const [searchTerm, setSearchTerm] = useState('');
  const { users, refreshUsers, results } = useElectionData();
  useEffect(() => {
    const timer = setInterval(refreshUsers, 60000);
    return () => clearInterval(timer);
  }, [refreshUsers]);

  const resolvedLgaName = assignedLgaName || lgaNameForId(assignedLgaId);

  // Live agent roster sourced from ElectionDataContext users (Supabase + live SSE sync)
  const allAgents = useMemo(() => {
    return (users || []).filter((a) => a.role === 'FIELD_AGENT');
  }, [users]);

  const agents = useMemo(() => {
    return allAgents.filter((a) => agentBelongsToLga(a, assignedLgaId));
  }, [allAgents, assignedLgaId]);

  const filteredAgents = useMemo(() => {
    if (!searchTerm.trim()) return agents;
    const q = searchTerm.toLowerCase().trim();
    return agents.filter((a) => {
      const name = (a.full_name || a.name || '').toLowerCase();
      const phone = (a.phone || '').toLowerCase();
      const pu = pollingUnitForId(a.assigned_polling_unit_id);
      const puName = pu?.name?.toLowerCase() || '';
      const puCode = (pu?.delimitation_code || pu?.code || '').toLowerCase();
      return name.includes(q) || phone.includes(q) || puName.includes(q) || puCode.includes(q) || (a.jurisdiction || '').toLowerCase().includes(q);
    });
  }, [agents, searchTerm]);

  // Polling units whose live result has been approved by the Review Desk
  const approvedPuIds = useMemo(() => {
    return new Set(
      results
        .filter((r) => !r.is_training && (r.status === 'PUBLISHED' || r.verification_level === 'PUBLISHED'))
        .map((r) => r.polling_unit_id),
    );
  }, [results]);

  const totalAgents = agents.length;
  const onlineCount = agents.filter((a) => a.is_online).length;
  const checkedInCount = agents.filter((a) => a.morning_selfie_taken).length;
  const lowBatteryCount = agents.filter((a) => {
    const b = a.battery_percentage;
    return b != null && b < 30;
  }).length;

  if (filteredAgents.length === 0 && agents.length > 0) {
    return (
      <EmptyState
        title="No agents match your search"
        description="Try adjusting the search term or clear the filter to see all assigned PU agents."
        actionText="Clear Search"
        onActionClick={() => setSearchTerm('')}
      />
    );
  }

  return (
    <div style={{ maxWidth: 1440, margin: '0 auto', width: '100%', padding: '0 0 var(--space-12) 0' }}>
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4" style={{ marginBottom: 'var(--space-6)' }}>
        <div>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 12px',
              borderRadius: 9999,
              backgroundColor: 'rgba(42, 28, 22, 0.1)',
              border: '1px solid rgba(42, 28, 22, 0.2)',
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: 'var(--color-primary, #2A1C16)',
              marginBottom: 10,
            }}
          >
            <IconShield size={13} />
            PU Agent Management
          </div>
          <h1
            style={{
              fontSize: 'clamp(1.75rem, 2.5vw, 2.25rem)',
              fontWeight: 400,
              letterSpacing: '-0.025em',
              color: 'var(--text-primary, #24211F)',
              margin: '0 0 8px 0',
              lineHeight: 1.2,
            }}
          >
            Assigned Field Agents &mdash; {resolvedLgaName}
          </h1>
          <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-secondary)', maxWidth: 740, lineHeight: 1.5 }}>
            Every agent assigned to a polling unit here, with today&rsquo;s check-in. Updates every minute.
          </p>
        </div>

        <div className="flex items-center gap-2" style={{ alignSelf: 'center' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              height: 38,
              padding: '0 16px',
              borderRadius: 9999,
              backgroundColor: '#FFFFFF',
              border: '1px solid #ECE6DC',
              color: 'var(--text-primary, #24211F)',
              fontSize: '12.5px',
              fontWeight: 600,
              boxShadow: 'var(--shadow-purity-card)',
            }}
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                backgroundColor: '#16A34A',
                boxShadow: '0 0 0 3px rgba(22, 163, 74, 0.2)',
              }}
            />
            <span>Live roster</span>
          </div>
        </div>
      </div>

      {/* Stat Strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 16,
          marginBottom: 'var(--space-6)',
        }}
      >
        {/* Total Agents */}
        <div className="purity-stat-card">
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
              Total Agents
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--color-primary, #2A1C16)', marginTop: 4, letterSpacing: '-0.02em' }}>
              {totalAgents}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
              Assigned to {resolvedLgaName}
            </div>
          </div>
          <div
            className="purity-icon-box"
            style={{ backgroundColor: 'rgba(42, 28, 22, 0.1)', color: 'var(--color-primary, #2A1C16)' }}
          >
            <IconUsers size={20} />
          </div>
        </div>

        {/* Online */}
        <div className="purity-stat-card">
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
              Online Now
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#15803D', marginTop: 4, letterSpacing: '-0.02em' }}>
              {onlineCount}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
              Of {totalAgents} agents connected
            </div>
          </div>
          <div
            className="purity-icon-box"
            style={{ backgroundColor: 'rgba(21, 128, 61, 0.12)', color: '#15803D' }}
          >
            <IconShield size={20} />
          </div>
        </div>

        {/* Morning Attendance */}
        <div className="purity-stat-card">
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
              Morning Selfie
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#15803D', marginTop: 4, letterSpacing: '-0.02em' }}>
              {checkedInCount}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
              Attendance verified today
            </div>
          </div>
          <div
            className="purity-icon-box"
            style={{ backgroundColor: 'rgba(21, 128, 61, 0.12)', color: '#15803D' }}
          >
            <IconCheckCircle size={20} />
          </div>
        </div>

        {/* Low Battery */}
        <div className="purity-stat-card">
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
              Low Battery (&lt;30%)
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: lowBatteryCount > 0 ? '#DC2626' : '#15803D', marginTop: 4, letterSpacing: '-0.02em' }}>
              {lowBatteryCount}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
              Agents needing power
            </div>
          </div>
          <div
            className="purity-icon-box"
            style={{ backgroundColor: lowBatteryCount > 0 ? 'rgba(220, 38, 38, 0.1)' : 'rgba(21, 128, 61, 0.12)', color: lowBatteryCount > 0 ? '#DC2626' : '#15803D' }}
          >
            <IconAlertTriangle size={20} />
          </div>
        </div>
      </div>

      {/* Search bar */}
      <div
        style={{
          position: 'relative',
          flex: 1,
          minWidth: 260,
          marginBottom: 'var(--space-6)',
        }}
      >
        <IconSearch
          size={16}
          style={{
            position: 'absolute',
            left: 14,
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--text-muted)',
          }}
        />
        <input
          type="text"
          placeholder="Search agent name, phone, or polling unit code..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{
            width: '100%',
            height: 40,
            paddingLeft: 40,
            paddingRight: 16,
            borderRadius: 'var(--radius-purity-pill, 15px)',
            border: '1px solid #ECE6DC',
            backgroundColor: '#FFFFFF',
            fontSize: '13px',
            outline: 'none',
            boxShadow: 'var(--shadow-purity-card)',
          }}
        />
      </div>

      {/* Agent Roster */}
      <div
        style={{
          borderRadius: 'var(--radius-purity-card, 20px)',
          border: '1px solid #ECE6DC',
          boxShadow: 'var(--shadow-purity-card)',
          overflow: 'hidden',
          backgroundColor: '#FFFFFF',
        }}
      >
        <table className="table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ backgroundColor: '#FAF8F2', borderBottom: '1px solid #ECE6DC' }}>
              <th style={{ padding: '10px 14px', textAlign: 'left', fontWeight: 700, color: 'var(--text-muted)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Agent
              </th>
              <th style={{ padding: '10px 14px', textAlign: 'left', fontWeight: 700, color: 'var(--text-muted)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Phone
              </th>
              <th style={{ padding: '10px 14px', textAlign: 'left', fontWeight: 700, color: 'var(--text-muted)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Assigned PU &amp; Ward
              </th>
              <th style={{ padding: '10px 14px', textAlign: 'center', fontWeight: 700, color: 'var(--text-muted)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Battery
              </th>
              <th style={{ padding: '10px 14px', textAlign: 'center', fontWeight: 700, color: 'var(--text-muted)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Morning Attendance
              </th>
              <th style={{ padding: '10px 14px', textAlign: 'center', fontWeight: 700, color: 'var(--text-muted)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Checklist
              </th>
              <th style={{ padding: '10px 14px', textAlign: 'center', fontWeight: 700, color: 'var(--text-muted)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Status
              </th>
              <th style={{ padding: '10px 14px', textAlign: 'center', fontWeight: 700, color: 'var(--text-muted)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Result
              </th>
              <th style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 700, color: 'var(--text-muted)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredAgents.slice(0, ROWS_SHOWN).map((agent) => {
              const pu = pollingUnitForId(agent.assigned_polling_unit_id);
              const ward = wardNameForId(agent.assigned_ward_id);
              const battery = agent.battery_percentage;
              const hasBattery = battery != null;
              const batColor = batteryColor(battery);
              const checklistDone = agent.checklist_verified_count ?? 0;
              const checklistTotal = agent.checklist_total_count ?? 6;
              const checklistPct = checklistTotal > 0 ? Math.round((checklistDone / checklistTotal) * 100) : 0;
              const isOnline = agent.is_online ?? false;
              const hasMorning = Boolean(agent.morning_selfie_taken);

              return (
                <tr
                  key={agent.id}
                  style={{
                    borderBottom: '1px solid #F1F5F9',
                    transition: 'background 0.15s ease',
                  }}
                >
                  {/* Agent */}
                  <td style={{ padding: '12px 14px', verticalAlign: 'middle' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: '50%',
                          background: 'rgba(42, 28, 22, 0.08)',
                          border: '1px solid #ECE6DC',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 800,
                          color: 'var(--color-primary, #2A1C16)',
                          fontSize: '13px',
                        }}
                      >
                        {(agent.avatarInitials || (agent.full_name || agent.name).slice(0, 2).toUpperCase())}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '13.5px' }}>
                          {agent.full_name || agent.name}
                        </div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                          {agent.title || 'Accredited PU Field Agent'}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Phone */}
                  <td style={{ padding: '12px 14px', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '12.5px', color: 'var(--text-primary)', fontWeight: 600 }}>
                      <IconPhone size={14} style={{ color: 'var(--text-muted)' }} />
                      <span style={{ fontFamily: "'JetBrains Mono', monospace" }}>{agent.phone || '—'}</span>
                    </div>
                  </td>

                  {/* PU & Ward */}
                  <td style={{ padding: '12px 14px', verticalAlign: 'middle' }}>
                    <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '13px' }}>
                      {pu ? pu.name : 'Unassigned PU'}
                    </div>
                    <div className="font-mono text-muted" style={{ fontSize: '11px' }}>
                      {pu ? pu.delimitation_code || pu.code : '—'} &bull; {ward}
                    </div>
                    {pu && (
                      <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', marginTop: 2 }}>
                        {pu.lga_id ? lgaNameForId(pu.lga_id) : '—'}
                      </div>
                    )}
                  </td>

                  {/* Battery */}
                  <td style={{ padding: '12px 14px', verticalAlign: 'middle', textAlign: 'center' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexDirection: 'column' }}>
                      <div
                        style={{
                          width: 34,
                          height: 16,
                          borderRadius: 4,
                          border: `1.5px solid ${batColor}`,
                          background: hasBattery ? 'rgba(255,255,255,0.6)' : '#F1F5F9',
                          position: 'relative',
                          overflow: 'hidden',
                        }}
                      >
                        {hasBattery && (
                          <div
                            style={{
                              position: 'absolute',
                              left: 0,
                              top: 0,
                              bottom: 0,
                              width: `${Math.max(0, Math.min(100, battery))}%`,
                              backgroundColor: batColor,
                              transition: 'width 0.3s ease',
                            }}
                          />
                        )}
                      </div>
                      <div
                        style={{
                          fontSize: '11.5px',
                          fontWeight: 800,
                          fontFamily: "'JetBrains Mono', monospace",
                          color: hasBattery ? batColor : '#64748B',
                        }}
                      >
                        {hasBattery ? `${battery}%` : '—'}
                      </div>
                    </div>
                  </td>

                  {/* Morning Attendance */}
                  <td style={{ padding: '12px 14px', verticalAlign: 'middle', textAlign: 'center' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexDirection: 'column' }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '2px 8px',
                          borderRadius: 9999,
                          background: hasMorning ? '#F0FDF4' : '#FEF2F2',
                          border: `1px solid ${hasMorning ? '#BBF7D0' : '#FECACA'}`,
                          color: hasMorning ? '#166534' : '#991B1B',
                          fontSize: '10.5px',
                          fontWeight: 700,
                        }}
                      >
                        {hasMorning ? <IconCheckCircle size={10} /> : <IconAlertTriangle size={10} />}
                        {hasMorning ? 'Received' : 'Missing'}
                      </span>
                      {agent.morning_selfie_url && (
                        <a href={agent.morning_selfie_url} target="_blank" rel="noreferrer" style={{ fontSize: '11px', fontWeight: 600 }}>View photo</a>
                      )}
                      {agent.morning_selfie_taken_at && (
                        <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', fontFamily: "'JetBrains Mono', monospace" }}>
                          {new Date(agent.morning_selfie_taken_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      )}
                    </div>
                  </td>

                  {/* Checklist */}
                  <td style={{ padding: '12px 14px', verticalAlign: 'middle', textAlign: 'center' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexDirection: 'column' }}>
                      <div
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: '50%',
                          border: `2px solid ${checklistPct === 100 ? '#16A34A' : checklistPct > 0 ? '#C99A27' : '#ECE6DC'}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: checklistPct === 100 ? '#F0FDF4' : '#FAF8F2',
                        }}
                      >
                        <span style={{ fontSize: '11px', fontWeight: 800, color: checklistPct === 100 ? '#16A34A' : checklistPct > 0 ? '#92400E' : '#64748B' }}>
                          {checklistPct}%
                        </span>
                      </div>
                      <div style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>
                        {checklistDone}/{checklistTotal}
                      </div>
                    </div>
                  </td>

                  {/* Status */}
                  <td style={{ padding: '12px 14px', verticalAlign: 'middle', textAlign: 'center' }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        padding: '3px 10px',
                        borderRadius: 9999,
                        background: isOnline ? '#F0FDF4' : '#F1F5F9',
                        border: `1px solid ${isOnline ? '#BBF7D0' : '#ECE6DC'}`,
                        color: isOnline ? '#166534' : '#64748B',
                        fontSize: '11px',
                        fontWeight: 700,
                      }}
                    >
                      <span style={{ width: 6, height: 6, borderRadius: '50%', background: isOnline ? '#16A34A' : '#94A3B8' }} />
                      {isOnline ? 'Online' : 'Offline'}
                    </span>
                  </td>

                  {/* Result approved by the Review Desk */}
                  <td style={{ padding: '12px 14px', verticalAlign: 'middle', textAlign: 'center' }}>
                    {agent.assigned_polling_unit_id && approvedPuIds.has(agent.assigned_polling_unit_id) ? (
                      <span
                        title="Result submitted and approved"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '3px 10px',
                          borderRadius: 9999,
                          background: '#F0FDF4',
                          border: '1px solid #BBF7D0',
                          color: '#166534',
                          fontSize: '11px',
                          fontWeight: 700,
                        }}
                      >
                        <IconCheckCircle size={11} />
                        Approved
                      </span>
                    ) : (
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>&mdash;</span>
                    )}
                  </td>

                  {/* Actions */}
                  <td style={{ padding: '12px 14px', verticalAlign: 'middle', textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: 6 }}>
                      <a className="btn btn-secondary btn-sm" href={`tel:${agent.phone}`}>Call</a>
                      <a className="btn btn-secondary btn-sm" href={whatsAppLink(agent.phone)} target="_blank" rel="noreferrer">WhatsApp</a>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {filteredAgents.length > ROWS_SHOWN && (
        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: 12 }}>
          Showing {ROWS_SHOWN} of {filteredAgents.length.toLocaleString()}. Search by name, phone, polling unit, ward or LGA to find others.
        </p>
      )}

      {filteredAgents.length === 0 && agents.length === 0 && (
        <EmptyState
          title="No Field Agents Assigned"
          description={`There are currently no polling unit field agents assigned to ${resolvedLgaName}. Agents are assigned by the System Administrator.`}
        />
      )}
    </div>
  );
}
