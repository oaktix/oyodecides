'use client';

import React, { useState } from 'react';
import { MOCK_RESULTS, OYO_POLLING_UNITS, MOCK_PARTIES } from '@/data/oyo-data';
import {
  IconAlertTriangle,
  IconCheck,
  IconEye,
  IconFileText,
  IconSearch,
  IconClock,
  IconShield,
  IconMessageSquare,
  IconChevronRight
} from '@/components/common/Icons';
import { InspectionDrawer, InspectionObject } from '@/components/common/InspectionDrawer';

interface MultiAgentDiscrepancy {
  id: string;
  puCode: string;
  puName: string;
  lgaName: string;
  wardName: string;
  discrepancySummary: string;
  severity: 'CRITICAL' | 'WARNING';
  agentA: {
    name: string;
    agentId: string;
    submittedAt: string;
    bvasAccredited: number;
    votesCast: number;
    votes: { party: string; count: number }[];
    ec8aUrl: string;
  };
  agentB: {
    name: string;
    agentId: string;
    submittedAt: string;
    bvasAccredited: number;
    votesCast: number;
    votes: { party: string; count: number }[];
    ec8aUrl: string;
  };
  differenceDetected: string;
  status: 'PENDING_AUDIT' | 'CLARIFICATION_SENT' | 'RESOLVED';
}

const MOCK_DISCREPANCIES: MultiAgentDiscrepancy[] = [
  {
    id: 'disc-001',
    puCode: '30-01-01-019',
    puName: 'PU 019 — Agodi Gate Post Office Area',
    lgaName: 'Ibadan North',
    wardName: 'Ward 07',
    discrepancySummary: 'PDP vote total discrepancy between primary and parallel field observer submissions (+5 variance).',
    severity: 'CRITICAL',
    agentA: {
      name: 'Michael Ade (Primary Observer)',
      agentId: 'user-field-agent-1',
      submittedAt: '10:42 AM WAT',
      bvasAccredited: 272,
      votesCast: 272,
      votes: [
        { party: 'APC', count: 122 },
        { party: 'PDP', count: 113 },
        { party: 'LP', count: 37 },
      ],
      ec8aUrl: 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487654/oyo_election_monitor/ec8a_result_sheet_certified.jpg',
    },
    agentB: {
      name: 'Bilikisu Adeyemi (Parallel Monitor)',
      agentId: 'user-field-agent-4',
      submittedAt: '10:46 AM WAT',
      bvasAccredited: 277,
      votesCast: 277,
      votes: [
        { party: 'APC', count: 122 },
        { party: 'PDP', count: 118 },
        { party: 'LP', count: 37 },
      ],
      ec8aUrl: 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487656/oyo_election_monitor/ec8a_result_sheet_audit_2.jpg',
    },
    differenceDetected: 'PDP +5 votes in Agent B submission (118 vs 113) • BVAS Accreditation delta of +5',
    status: 'PENDING_AUDIT',
  },
  {
    id: 'disc-002',
    puCode: '30-03-02-004',
    puName: 'PU 004 — Ogbomoso Community Town Hall',
    lgaName: 'Ogbomoso North',
    wardName: 'Ward 02',
    discrepancySummary: 'Total votes cast exceeds registered accredited voters in Agent A log.',
    severity: 'CRITICAL',
    agentA: {
      name: 'Oluwaseun Alabi (Observer A)',
      agentId: 'user-field-agent-2',
      submittedAt: '11:15 AM WAT',
      bvasAccredited: 390,
      votesCast: 402,
      votes: [
        { party: 'APC', count: 198 },
        { party: 'PDP', count: 184 },
        { party: 'LP', count: 20 },
      ],
      ec8aUrl: 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487654/oyo_election_monitor/ec8a_result_sheet_certified.jpg',
    },
    agentB: {
      name: 'Chidubem Okafor (Observer B)',
      agentId: 'user-field-agent-3',
      submittedAt: '11:20 AM WAT',
      bvasAccredited: 390,
      votesCast: 390,
      votes: [
        { party: 'APC', count: 190 },
        { party: 'PDP', count: 180 },
        { party: 'LP', count: 20 },
      ],
      ec8aUrl: 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487656/oyo_election_monitor/ec8a_result_sheet_audit_2.jpg',
    },
    differenceDetected: 'Over-voting flag in Agent A log (+12 votes cast beyond BVAS cap of 390)',
    status: 'PENDING_AUDIT',
  },
];

export function DiscrepancyWorkspaceView() {
  const [discrepancies, setDiscrepancies] = useState<MultiAgentDiscrepancy[]>(MOCK_DISCREPANCIES);
  const [selectedDisc, setSelectedDisc] = useState<MultiAgentDiscrepancy>(MOCK_DISCREPANCIES[0]);
  const [inspectedObject, setInspectedObject] = useState<InspectionObject | null>(null);
  const [clarificationSent, setClarificationSent] = useState<string | null>(null);

  const handleRequestClarification = (discId: string) => {
    setDiscrepancies((prev) =>
      prev.map((d) => (d.id === discId ? { ...d, status: 'CLARIFICATION_SENT' } : d))
    );
    setClarificationSent(`Clarification dispatched to LGA Supervisor for ${selectedDisc.puCode}`);
    setTimeout(() => setClarificationSent(null), 4000);
  };

  const handleInspectPhoto = (title: string, url: string, agentName: string) => {
    setInspectedObject({
      type: 'result',
      id: selectedDisc.puCode,
      title: `${title} • ${selectedDisc.puName}`,
      subtitle: `Agent: ${agentName} • ${selectedDisc.lgaName}`,
      status: 'REQUIRES AUDIT',
      statusType: 'critical',
      submittedAt: '10:42 AM WAT',
      evidenceUrl: url,
      details: {
        polling_unit: selectedDisc.puName,
        lga: selectedDisc.lgaName,
        ward: selectedDisc.wardName,
        variance: selectedDisc.differenceDetected,
      }
    });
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
            Result Verification &amp; Reconciliation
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
            Result Discrepancy Workspace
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
            Side-by-side multi-agent submission comparison, Form EC8A evidence reconciliation, and supervisory clarification dispatch.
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
              backgroundColor: 'rgba(220, 38, 38, 0.1)',
              color: 'var(--color-status-critical)',
              border: '1px solid rgba(220, 38, 38, 0.25)',
            }}
          >
            {discrepancies.filter(d => d.status === 'PENDING_AUDIT').length} Active Discrepancies
          </span>
        </div>
      </div>

      {clarificationSent && (
        <div
          style={{
            padding: '10px 18px',
            backgroundColor: 'rgba(5, 177, 105, 0.1)',
            border: '1px solid rgba(5, 177, 105, 0.25)',
            borderRadius: 9999,
            fontSize: '12.5px',
            fontWeight: 600,
            color: 'var(--color-status-verified)',
            marginBottom: 'var(--space-6)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <IconCheck size={16} />
          <span>{clarificationSent}</span>
        </div>
      )}

      {/* 2. TWO-COLUMN WORKSPACE (DISCREPANCY LIST ON LEFT, SIDE-BY-SIDE ON RIGHT) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 'var(--space-6)' }}>
        {/* LEFT COLUMN: Discrepancy Selector List */}
        <div style={{ minWidth: 0, gridColumn: 'span 1' }}>
          <div style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-secondary)', marginBottom: 12 }}>
            DISCREPANCY QUEUE ({discrepancies.length})
          </div>

          <div className="flex flex-col gap-2.5">
            {discrepancies.map((disc) => {
              const isSelected = selectedDisc.id === disc.id;
              return (
                <div
                  key={disc.id}
                  onClick={() => setSelectedDisc(disc)}
                  style={{
                    padding: '16px',
                    backgroundColor: isSelected ? '#FAF8F2' : '#FFFFFF',
                    border: `1px solid ${isSelected ? 'var(--color-primary)' : '#ECE6DC'}`,
                    borderRadius: '16px',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                    boxShadow: isSelected ? '0 1px 3px rgba(42, 28, 22, 0.04)' : 'none',
                  }}
                >
                  <div className="flex items-center justify-between" style={{ marginBottom: 6 }}>
                    <span
                      className="font-mono"
                      style={{
                        fontSize: '10.5px',
                        fontWeight: 600,
                        padding: '2px 8px',
                        borderRadius: 9999,
                        backgroundColor: 'rgba(220, 38, 38, 0.1)',
                        color: 'var(--color-status-critical)',
                        border: '1px solid rgba(220, 38, 38, 0.25)',
                      }}
                    >
                      {disc.puCode}
                    </span>
                    <span
                      className="font-mono"
                      style={{
                        fontSize: '10.5px',
                        fontWeight: 600,
                        padding: '2px 8px',
                        borderRadius: 9999,
                        backgroundColor: 'rgba(217, 119, 6, 0.1)',
                        color: 'var(--color-status-review)',
                        border: '1px solid rgba(217, 119, 6, 0.25)',
                      }}
                    >
                      {disc.status.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.3 }}>
                    {disc.puName}
                  </div>

                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: 4, lineHeight: 1.4 }}>
                    {disc.discrepancySummary}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT COLUMN: SIDE-BY-SIDE COMPARISON WORKSPACE */}
        <div style={{ minWidth: 0, gridColumn: 'span 2' }}>
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #ECE6DC',
              borderRadius: 'var(--radius-xl, 24px)',
              padding: '28px 24px',
              boxShadow: '0 1px 3px rgba(42, 28, 22, 0.03), 0 6px 16px -8px rgba(42, 28, 22, 0.05)',
            }}
          >
            {/* Header of Selected PU */}
            <div className="flex items-start justify-between flex-wrap gap-3" style={{ paddingBottom: '16px', borderBottom: '1px solid #ECE6DC' }}>
              <div>
                <span className="font-mono" style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                  {selectedDisc.lgaName} &bull; {selectedDisc.wardName} &bull; {selectedDisc.puCode}
                </span>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 500, letterSpacing: '-0.025em', color: 'var(--text-primary)', margin: '4px 0 0 0' }}>
                  {selectedDisc.puName}
                </h2>
              </div>
              <span
                className="font-mono"
                style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  padding: '4px 12px',
                  borderRadius: 9999,
                  backgroundColor: 'rgba(220, 38, 38, 0.1)',
                  color: 'var(--color-status-critical)',
                  border: '1px solid rgba(220, 38, 38, 0.25)',
                }}
              >
                Mathematical Discrepancy Flagged
              </span>
            </div>

            {/* Difference Highlight Banner */}
            <div
              style={{
                margin: '16px 0',
                padding: '12px 18px',
                background: 'rgba(217, 119, 6, 0.08)',
                border: '1px solid rgba(217, 119, 6, 0.25)',
                borderRadius: '14px',
                fontSize: '13px',
                color: 'var(--color-status-review)',
                fontWeight: 500,
              }}
            >
              <strong>Detected Variance:</strong> {selectedDisc.differenceDetected}
            </div>

            {/* SIDE BY SIDE COLUMNS (AGENT A vs AGENT B) */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', margin: '20px 0' }}>
              {/* AGENT A SUBMISSION */}
              <div style={{ padding: '18px', background: '#FAF8F2', border: '1px solid #ECE6DC', borderRadius: '18px' }}>
                <div className="flex items-center justify-between" style={{ marginBottom: 12 }}>
                  <div>
                    <div style={{ fontSize: '10.5px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--color-chocolate)', letterSpacing: '0.04em' }}>
                      AGENT A SUBMISSION
                    </div>
                    <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--text-primary)', marginTop: 2 }}>
                      {selectedDisc.agentA.name}
                    </div>
                  </div>
                  <span className="font-mono" style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                    {selectedDisc.agentA.submittedAt}
                  </span>
                </div>

                {/* Vote Totals Table */}
                <div className="table-container" style={{ marginBottom: 14, borderRadius: 12, border: '1px solid #ECE6DC', backgroundColor: '#FFFFFF' }}>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Party</th>
                        <th style={{ textAlign: 'right' }}>Logged Votes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedDisc.agentA.votes.map((v) => (
                        <tr key={v.party}>
                          <td style={{ fontWeight: 600 }}>{v.party}</td>
                          <td style={{ textAlign: 'right' }} className="font-mono font-bold">{v.count}</td>
                        </tr>
                      ))}
                      <tr style={{ background: '#FAF8F2', fontWeight: 700 }}>
                        <td>Total Cast</td>
                        <td style={{ textAlign: 'right' }} className="font-mono">{selectedDisc.agentA.votesCast}</td>
                      </tr>
                      <tr>
                        <td style={{ color: 'var(--text-muted)' }}>BVAS Accredited</td>
                        <td style={{ textAlign: 'right' }} className="font-mono text-muted">{selectedDisc.agentA.bvasAccredited}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <button
                  type="button"
                  onClick={() => handleInspectPhoto('Form EC8A (Agent A)', selectedDisc.agentA.ec8aUrl, selectedDisc.agentA.name)}
                  style={{
                    width: '100%',
                    height: 38,
                    borderRadius: 9999,
                    border: '1px solid #ECE6DC',
                    backgroundColor: '#FFFFFF',
                    color: 'var(--text-primary)',
                    fontSize: '12.5px',
                    fontWeight: 500,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    cursor: 'pointer',
                  }}
                >
                  <IconFileText size={14} />
                  <span>Inspect Form EC8A (Agent A)</span>
                </button>
              </div>

              {/* AGENT B SUBMISSION */}
              <div style={{ padding: '18px', background: '#FAF8F2', border: '1px solid #ECE6DC', borderRadius: '18px' }}>
                <div className="flex items-center justify-between" style={{ marginBottom: 12 }}>
                  <div>
                    <div style={{ fontSize: '10.5px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--color-chocolate)', letterSpacing: '0.04em' }}>
                      AGENT B SUBMISSION
                    </div>
                    <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--text-primary)', marginTop: 2 }}>
                      {selectedDisc.agentB.name}
                    </div>
                  </div>
                  <span className="font-mono" style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                    {selectedDisc.agentB.submittedAt}
                  </span>
                </div>

                {/* Vote Totals Table */}
                <div className="table-container" style={{ marginBottom: 14, borderRadius: 12, border: '1px solid #ECE6DC', backgroundColor: '#FFFFFF' }}>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Party</th>
                        <th style={{ textAlign: 'right' }}>Logged Votes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedDisc.agentB.votes.map((v) => {
                        const agentAVote = selectedDisc.agentA.votes.find(x => x.party === v.party)?.count || 0;
                        const diff = v.count - agentAVote;

                        return (
                          <tr key={v.party}>
                            <td style={{ fontWeight: 600 }}>
                              {v.party}
                              {diff !== 0 && (
                                <span className="badge badge-critical font-mono" style={{ fontSize: '9px', marginLeft: 6, borderRadius: 9999 }}>
                                  {diff > 0 ? `+${diff}` : diff}
                                </span>
                              )}
                            </td>
                            <td style={{ textAlign: 'right' }} className="font-mono font-bold">{v.count}</td>
                          </tr>
                        );
                      })}
                      <tr style={{ background: '#FAF8F2', fontWeight: 700 }}>
                        <td>Total Cast</td>
                        <td style={{ textAlign: 'right' }} className="font-mono">{selectedDisc.agentB.votesCast}</td>
                      </tr>
                      <tr>
                        <td style={{ color: 'var(--text-muted)' }}>BVAS Accredited</td>
                        <td style={{ textAlign: 'right' }} className="font-mono text-muted">{selectedDisc.agentB.bvasAccredited}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <button
                  type="button"
                  onClick={() => handleInspectPhoto('Form EC8A (Agent B)', selectedDisc.agentB.ec8aUrl, selectedDisc.agentB.name)}
                  style={{
                    width: '100%',
                    height: 38,
                    borderRadius: 9999,
                    border: '1px solid #ECE6DC',
                    backgroundColor: '#FFFFFF',
                    color: 'var(--text-primary)',
                    fontSize: '12.5px',
                    fontWeight: 500,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    cursor: 'pointer',
                  }}
                >
                  <IconFileText size={14} />
                  <span>Inspect Form EC8A (Agent B)</span>
                </button>
              </div>
            </div>

            {/* ACTION DISPATCH BAR */}
            <div className="flex items-center justify-between flex-wrap gap-3" style={{ paddingTop: '16px', borderTop: '1px solid #ECE6DC' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                <em>Note: System never automatically selects a "correct" result without human audit certification.</em>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleRequestClarification(selectedDisc.id)}
                  className="coinbase-pill-primary"
                  style={{ height: 40, padding: '0 20px', fontSize: '13px', fontWeight: 500 }}
                >
                  <IconMessageSquare size={14} />
                  <span>Request Supervisor Clarification</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. SIDE INSPECTION DRAWER */}
      <InspectionDrawer
        object={inspectedObject}
        onClose={() => setInspectedObject(null)}
      />
    </div>
  );
}
