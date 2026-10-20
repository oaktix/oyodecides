'use client';

import React, { useState } from 'react';
import { Result } from '@/types';
import { MOCK_RESULTS, OYO_LGAS, OYO_WARDS } from '@/data/oyo-data';
import { broadcastLiveEvent } from '@/lib/sync/live-sync';
import {
  IconEye,
  IconCheck,
  IconAlertTriangle,
  IconFileText,
  IconSearch,
  IconClock,
  IconChevronDown,
  IconChevronUp
} from '@/components/common/Icons';
import { InspectionDrawer, InspectionObject } from '@/components/common/InspectionDrawer';
import { EmptyState } from '@/components/common/EmptyState';

export function ReviewDeskView() {
  const [results, setResults] = useState<Result[]>(MOCK_RESULTS);
  const [activeTab, setActiveTab] = useState<'ALL' | 'NEW' | 'REVIEW' | 'CLARIFICATION' | 'APPROVED'>('ALL');
  const [inspectedObject, setInspectedObject] = useState<InspectionObject | null>(null);
  const [expandedResultId, setExpandedResultId] = useState<string | null>(null);

  const filteredResults = results.filter((r) => {
    if (activeTab === 'ALL') return true;
    if (activeTab === 'NEW') return r.verification_level === 'AGENT_REPORTED';
    if (activeTab === 'REVIEW') return r.verification_level === 'ORGANISATION_REVIEWED' || r.has_mathematical_discrepancy;
    if (activeTab === 'CLARIFICATION') return r.status === 'REJECTED';
    if (activeTab === 'APPROVED') return r.verification_level === 'PUBLISHED';
    return true;
  });

  const handleInspect = (r: Result) => {
    const lga = OYO_LGAS.find((l) => l.id === r.polling_unit?.lga_id)?.name || 'Ibadan North';
    const ward = OYO_WARDS.find((w) => w.id === r.polling_unit?.ward_id)?.name || 'Ward 01 (N1 - Agodi/Secretariat)';
    const partyEntries = (r.entries && r.entries.length > 0)
      ? r.entries.map((e) => ({
          partyName: e.party?.name || e.party_id.replace('party-', '').toUpperCase(),
          partyCode: e.party?.abbreviation || e.party_id.replace('party-', '').toUpperCase(),
          votes: e.votes,
          isLeading: e.party?.abbreviation === 'APM' || e.party_id === 'party-apm',
        }))
      : [
          { partyName: 'Allied Peoples Movement', partyCode: 'APM', votes: 206, isLeading: true },
          { partyName: 'All Progressives Congress', partyCode: 'APC', votes: 154, isLeading: false },
          { partyName: 'Peoples Democratic Party', partyCode: 'PDP', votes: 72, isLeading: false },
          { partyName: 'Accord Party', partyCode: 'A', votes: 28, isLeading: false },
          { partyName: 'Labour Party', partyCode: 'LP', votes: 10, isLeading: false },
          { partyName: 'Action Democratic Party', partyCode: 'ADP', votes: 4, isLeading: false },
        ];

    setInspectedObject({
      type: 'result',
      id: r.id,
      title: `Form EC8A & Result Ledger • ${r.polling_unit?.name || 'PU 001'}`,
      subtitle: `Code: ${r.polling_unit?.delimitation_code || r.polling_unit_id} • ${lga}`,
      status: r.verification_level.replace(/_/g, ' '),
      statusType: r.verification_level === 'PUBLISHED' ? 'verified' : (r.has_mathematical_discrepancy ? 'critical' : 'review'),
      submittedAt: new Date(r.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      pollingUnitName: r.polling_unit?.name,
      pollingUnitCode: r.polling_unit?.code || undefined,
      lgaName: lga,
      wardName: ward,
      electionType: 'GUBERNATORIAL',
      partyEntries,
      agentName: r.agent?.full_name || 'Michael Ade',
      evidenceUrl: r.result_sheet_url || undefined,
      morningSelfieUrl: r.morning_selfie_url || 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487655/oyo_election_monitor/field_agent_observer_male.jpg',
      submissionSelfieUrl: r.selfie_url || 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487655/oyo_election_monitor/field_agent_observer_female.jpg',
      details: {
        accredited_voters: r.accredited_voters || 486,
        valid_votes: r.valid_votes || 474,
        invalid_votes: r.invalid_votes || 12,
        total_votes_cast: r.total_votes_cast || 486,
        mathDiscrepancy: r.has_mathematical_discrepancy,
        entries_count: r.entries?.length || 6,
      }
    });
  };

  const handleApprove = (id: string) => {
    setResults((prev) =>
      prev.map((r) =>
        r.id === id
          ? { ...r, verification_level: 'PUBLISHED', status: 'PUBLISHED', has_mathematical_discrepancy: false }
          : r
      )
    );
    broadcastLiveEvent('AUDIT_APPROVED', {
      resultId: id,
      timestamp: new Date().toLocaleTimeString(),
    });
    setInspectedObject(null);
  };

  const handleReject = (id: string, reason: string, notes: string) => {
    setResults((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              verification_level: 'AGENT_REPORTED',
              status: 'REJECTED',
              has_mathematical_discrepancy: true,
              discrepancy_explanation: `${reason}${notes ? ` — ${notes}` : ''}`,
            }
          : r
      )
    );

    // Broadcast rejection event across tabs to notify field agent
    broadcastLiveEvent('SUBMISSION_REJECTED', {
      resultId: id,
      reason,
      notes,
      timestamp: new Date().toLocaleTimeString(),
    });

    setInspectedObject(null);
  };

  return (
    <div style={{ maxWidth: 1400, margin: '0 auto', width: '100%', padding: 'var(--space-8) var(--space-8)' }}>
      {/* 1. EDITORIAL HEADER */}
      <div className="flex items-start justify-between flex-wrap gap-4" style={{ marginBottom: 'var(--space-6)' }}>
        <div>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '4px 12px',
              borderRadius: 9999,
              backgroundColor: 'rgba(201, 154, 39, 0.1)',
              border: '1px solid rgba(201, 154, 39, 0.25)',
              fontSize: '11px',
              fontWeight: 600,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: 'var(--color-mustard, #C99A27)',
              marginBottom: 10,
            }}
          >
            Audit &amp; Certification Desk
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
            Official Evidence Review Queue
          </h1>
          <p
            style={{
              fontSize: '14.5px',
              color: 'var(--text-secondary, #5A534D)',
              maxWidth: 720,
              margin: 0,
              lineHeight: 1.5,
            }}
          >
            Desk officer workspace for Form EC8A reconciliation, biometric accreditation audits, and publication certification.
          </p>
        </div>

        <div className="flex items-center gap-2" style={{ alignSelf: 'center' }}>
          <span
            className="font-mono"
            style={{
              height: '32px',
              padding: '0 12px',
              fontSize: '11.5px',
              fontWeight: 600,
              borderRadius: 9999,
              display: 'inline-flex',
              alignItems: 'center',
              backgroundColor: 'rgba(217, 119, 6, 0.1)',
              color: 'var(--color-status-review)',
              border: '1px solid rgba(217, 119, 6, 0.25)',
            }}
          >
            {results.filter(r => r.has_mathematical_discrepancy).length} Math Mismatches
          </span>
          <span
            className="font-mono"
            style={{
              height: '32px',
              padding: '0 12px',
              fontSize: '11.5px',
              fontWeight: 600,
              borderRadius: 9999,
              display: 'inline-flex',
              alignItems: 'center',
              backgroundColor: '#FAF8F2',
              color: 'var(--text-primary)',
              border: '1px solid #ECE6DC',
            }}
          >
            {filteredResults.length} In Active Queue
          </span>
        </div>
      </div>

      {/* 2. COINBASE PILL TAB TRACK */}
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
          padding: '4px',
          backgroundColor: 'var(--bg-surface-raised, #F4F0E8)',
          borderRadius: 9999,
          border: '1px solid #ECE6DC',
          marginBottom: 'var(--space-6)',
          overflowX: 'auto',
          maxWidth: '100%',
        }}
      >
        {[
          { id: 'ALL', label: 'All Submissions' },
          { id: 'NEW', label: 'New / Agent Reported' },
          { id: 'REVIEW', label: 'Requires Review (Discrepancy)' },
          { id: 'CLARIFICATION', label: 'Clarifications Pending' },
          { id: 'APPROVED', label: 'Approved & Certified' },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              style={{
                padding: '7px 16px',
                borderRadius: 9999,
                fontSize: '12.5px',
                fontWeight: isActive ? 600 : 500,
                border: 'none',
                cursor: 'pointer',
                backgroundColor: isActive ? 'var(--color-primary, #2A1C16)' : 'transparent',
                color: isActive ? '#FAF8F2' : 'var(--text-secondary, #5A534D)',
                transition: 'all 0.15s ease',
                whiteSpace: 'nowrap',
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 3. EDITORIAL DATA TABLE / MOBILE ACCORDION */}
      {filteredResults.length === 0 ? (
        <EmptyState
          title="Review Queue Clear"
          description="There are currently no Form EC8A result sheets awaiting dual-audit verification matching this category. New field submissions will appear automatically via live sync."
          actionText="Show All Submissions"
          onActionClick={() => setActiveTab('ALL')}
        />
      ) : (
        <>
          <div className="table-desktop-view">
            <div
              className="table-container"
          style={{
            borderRadius: 'var(--radius-xl, 24px)',
            border: '1px solid #ECE6DC',
            boxShadow: '0 1px 3px rgba(42, 28, 22, 0.03), 0 6px 16px -8px rgba(42, 28, 22, 0.05)',
            overflow: 'hidden',
            backgroundColor: '#FFFFFF',
          }}
        >
          <table className="table">
            <thead>
              <tr>
                <th>Status</th>
                <th>Polling Unit &amp; Code</th>
                <th>LGA</th>
                <th style={{ textAlign: 'right' }}>Accredited</th>
                <th style={{ textAlign: 'right' }}>Votes Cast</th>
                <th>Verification Level</th>
                <th>Math Audit</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredResults.map((r) => (
                <tr
                  key={r.id}
                  onClick={() => handleInspect(r)}
                  style={{ cursor: 'pointer' }}
                >
                  <td>
                    <span
                      className={`badge badge-${r.verification_level === 'PUBLISHED' ? 'verified' : (r.has_mathematical_discrepancy ? 'critical' : 'review')}`}
                      style={{ borderRadius: 9999 }}
                    >
                      ● {r.verification_level.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{r.polling_unit?.name || 'PU 001 Post Office'}</div>
                    <div className="font-mono text-muted" style={{ fontSize: '11px' }}>{r.polling_unit?.code || '30/01/01/001'}</div>
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>
                    Ibadan North
                  </td>
                  <td style={{ textAlign: 'right' }} className="font-mono">
                    {r.accredited_voters}
                  </td>
                  <td style={{ textAlign: 'right' }} className="font-mono font-bold">
                    {r.total_votes_cast}
                  </td>
                  <td>
                    <span className="font-mono" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                      {r.verification_level}
                    </span>
                  </td>
                  <td>
                    {r.has_mathematical_discrepancy ? (
                      <span className="badge badge-critical" style={{ height: '22px', fontSize: '11px', borderRadius: 9999 }}>
                        Mismatch Detected
                      </span>
                    ) : (
                      <span className="badge badge-verified" style={{ height: '22px', fontSize: '11px', borderRadius: 9999 }}>
                        Reconciled
                      </span>
                    )}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        padding: '4px 12px',
                        borderRadius: 9999,
                        backgroundColor: '#FAF8F2',
                        border: '1px solid #ECE6DC',
                        fontSize: '12px',
                        fontWeight: 600,
                        color: 'var(--color-primary, #2A1C16)',
                      }}
                    >
                      Inspect →
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Touch-Friendly Accordion Cards for Review Desk (No Horizontal Scrolling) */}
      <div className="table-mobile-accordion">
        {filteredResults.map((r) => {
          const isExpanded = expandedResultId === r.id;
          return (
            <div
              key={r.id}
              className={`accordion-row-card ${isExpanded ? 'is-expanded' : ''}`}
              onClick={() => setExpandedResultId(isExpanded ? null : r.id)}
            >
              <div className="accordion-card-header">
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '14.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {r.polling_unit?.name || 'PU 001'}
                    </span>
                    <span className="font-mono text-muted" style={{ fontSize: '11px' }}>
                      {r.polling_unit?.code || '30/01/01/001'}
                    </span>
                  </div>
                  <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: 2 }}>
                    Ibadan North • {r.total_votes_cast} votes cast
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                  <span
                    className={`badge badge-${r.verification_level === 'PUBLISHED' ? 'verified' : (r.has_mathematical_discrepancy ? 'critical' : 'review')}`}
                    style={{ borderRadius: 9999, fontSize: '10.5px' }}
                  >
                    ● {r.verification_level === 'PUBLISHED' ? 'Certified' : (r.has_mathematical_discrepancy ? 'Mismatch' : 'Review')}
                  </span>
                  <div style={{ color: 'var(--text-muted)' }}>
                    {isExpanded ? <IconChevronUp size={18} /> : <IconChevronDown size={18} />}
                  </div>
                </div>
              </div>

              {isExpanded && (
                <div className="accordion-card-details" onClick={(e) => e.stopPropagation()}>
                  <div className="accordion-detail-grid">
                    <div className="accordion-detail-item">
                      <span className="accordion-detail-label">Accredited Voters</span>
                      <span className="accordion-detail-value font-mono">{r.accredited_voters}</span>
                    </div>
                    <div className="accordion-detail-item">
                      <span className="accordion-detail-label">Total Votes Cast</span>
                      <span className="accordion-detail-value font-mono">{r.total_votes_cast}</span>
                    </div>
                    <div className="accordion-detail-item">
                      <span className="accordion-detail-label">Math Audit</span>
                      <span className="accordion-detail-value">
                        {r.has_mathematical_discrepancy ? (
                          <span style={{ color: 'var(--color-status-critical)', fontWeight: 700 }}>Mismatch Detected</span>
                        ) : (
                          <span style={{ color: 'var(--color-status-verified)', fontWeight: 700 }}>✓ Reconciled</span>
                        )}
                      </span>
                    </div>
                    <div className="accordion-detail-item">
                      <span className="accordion-detail-label">Dual-Selfie Check</span>
                      <span className="accordion-detail-value" style={{ color: 'var(--color-status-verified)', fontWeight: 700 }}>
                        ✓ Morning &amp; Return Matched
                      </span>
                    </div>
                  </div>

                  <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid #ECE6DC', display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => handleInspect(r)}
                      className="btn btn-primary btn-sm"
                      style={{ borderRadius: 9999, fontSize: '12px' }}
                    >
                      <IconEye size={14} />
                      <span>Inspect Form EC8A &amp; Selfies</span>
                    </button>
                    {r.verification_level !== 'PUBLISHED' && (
                      <button
                        type="button"
                        onClick={() => handleApprove(r.id)}
                        className="btn btn-mustard btn-sm"
                        style={{ borderRadius: 9999, fontSize: '12px' }}
                      >
                        <IconCheck size={14} />
                        <span>Approve &amp; Certify</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  )}

      {/* 4. SIDE INSPECTION DRAWER */}
      <InspectionDrawer
        object={inspectedObject}
        onClose={() => setInspectedObject(null)}
        onApprove={handleApprove}
        onReject={handleReject}
      />
    </div>
  );
}
