'use client';

import React, { useState, useMemo } from 'react';
import { OYO_LGAS, OYO_WARDS } from '@/data/oyo-data';
import { useElectionData } from '@/contexts/ElectionDataContext';
import { SupabaseDataService } from '@/lib/supabase/data-service';
import { broadcastLiveEvent } from '@/lib/sync/live-sync';
import {
  IconAlertTriangle,
  IconCheck,
  IconEye,
  IconFileText,
  IconSearch,
  IconClock,
  IconShield,
  IconMessageSquare,
  IconChevronRight,
  IconCheckCircle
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

export function DiscrepancyWorkspaceView() {
  const { results, updateResult, refreshResults } = useElectionData();
  const [selectedDiscId, setSelectedDiscId] = useState<string>('');
  const [inspectedObject, setInspectedObject] = useState<InspectionObject | null>(null);
  const [clarificationSent, setClarificationSent] = useState<string | null>(null);

  // Derive multi-agent discrepancies purely from live results that have mathematical discrepancies or rejections
  const discrepancies: MultiAgentDiscrepancy[] = useMemo(() => {
    const list: MultiAgentDiscrepancy[] = [];
    const flaggedLive = results.filter(
      (r) => r.has_mathematical_discrepancy || r.status === 'REJECTED' || r.status === 'CLARIFICATION_REQUIRED'
    );

    flaggedLive.forEach((r) => {
      const lga = OYO_LGAS.find((l) => l.id === r.polling_unit?.lga_id)?.name || 'Local Government';
      const ward = OYO_WARDS.find((w) => w.id === r.polling_unit?.ward_id)?.name || 'Ward';
      const entries = r.entries || [];
      const primaryVotes = entries.map((e) => ({
        party: e.party?.abbreviation || e.party_id.replace('party-', '').toUpperCase(),
        count: e.votes,
      }));

      list.push({
        id: r.id,
        puCode: r.polling_unit?.delimitation_code || r.polling_unit?.code || r.polling_unit_id,
        puName: r.polling_unit?.name || 'PU Reported Return',
        lgaName: lga,
        wardName: ward,
        discrepancySummary: r.discrepancy_explanation || 'Mathematical tally discrepancy detected during field intake.',
        severity: 'CRITICAL',
        agentA: {
          name: r.agent?.full_name || 'Primary Observer',
          agentId: r.agent_id || 'agent-1',
          submittedAt: new Date(r.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          bvasAccredited: r.accredited_voters || 0,
          votesCast: r.total_votes_cast || 0,
          votes: primaryVotes,
          ec8aUrl: r.result_sheet_url || '',
        },
        agentB: {
          name: 'Parallel Audit Desk',
          agentId: 'agent-parallel',
          submittedAt: new Date(r.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          bvasAccredited: r.accredited_voters || 0,
          votesCast: r.total_votes_cast || 0,
          votes: primaryVotes,
          ec8aUrl: r.result_sheet_url || '',
        },
        differenceDetected: r.discrepancy_explanation || 'Audit variance between field return and parallel tally',
        status: (r.verification_level === 'PUBLISHED' ? 'RESOLVED' : 'PENDING_AUDIT') as any,
      });
    });

    return list;
  }, [results]);

  const selectedDisc = discrepancies.find((d) => d.id === selectedDiscId) || discrepancies[0] || null;

  const handleRequestClarification = async (discId: string) => {
    if (!selectedDisc) return;
    const { error, alertProblem } = await SupabaseDataService.requestClarification({
      resultId: discId,
      reason: selectedDisc.differenceDetected,
    });
    if (error) {
      window.alert(`Not sent: ${error}`);
      return;
    }
    if (alertProblem) window.alert(`The correction request is saved.\n\n${alertProblem}`);
    setClarificationSent(`Correction requested for ${selectedDisc.puCode}`);
    setTimeout(() => setClarificationSent(null), 4000);
    refreshResults();
  };

  const handleResolveAndCertify = (discId: string) => {
    if (!selectedDisc) return;
    updateResult(discId, {
      verification_level: 'PUBLISHED',
      status: 'PUBLISHED',
      has_mathematical_discrepancy: false,
      discrepancy_explanation: null,
      published_at: new Date().toISOString(),
    });
    broadcastLiveEvent('AUDIT_APPROVED', {
      resultId: discId,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
    setClarificationSent(`Discrepancy reconciled and certified for ${selectedDisc.puCode}`);
    setTimeout(() => setClarificationSent(null), 4000);
  };

  const handleInspectPhoto = (title: string, url: string, agentName: string) => {
    if (!selectedDisc) return;
    setInspectedObject({
      type: 'result',
      id: selectedDisc.puCode,
      title: `${title} • ${selectedDisc.puName}`,
      subtitle: `Agent: ${agentName} • ${selectedDisc.lgaName}`,
      status: selectedDisc.status === 'RESOLVED' ? 'RESOLVED' : 'REQUIRES AUDIT',
      statusType: selectedDisc.status === 'RESOLVED' ? 'verified' : 'critical',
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
    <div style={{ maxWidth: 1400, margin: '0 auto', width: '100%', padding: '0 0 var(--space-12) 0' }}>
      {/* 1. HEADER */}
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
              fontSize: '12px',
              fontWeight: 600,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: 'var(--color-mustard, #C99A27)',
              marginBottom: 8,
            }}
          >
            Reviewer Desk
          </div>
          <h1
            style={{
              fontSize: 'clamp(1.5rem, 2.5vw, 2rem)',
              fontWeight: 700,
              letterSpacing: '-0.025em',
              color: 'var(--text-primary, #24211F)',
              margin: '0 0 4px 0',
              lineHeight: 1.2,
            }}
          >
            Result Discrepancies
          </h1>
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

      {/* 2. RESPONSIVE TWO-COLUMN WORKSPACE (FLAWLESS ALIGNMENT) OR EMPTY STATE */}
      {discrepancies.length === 0 || !selectedDisc ? (
        <div
          className="card text-center"
          style={{
            padding: '72px 24px',
            backgroundColor: '#FFFFFF',
            borderRadius: 'var(--radius-purity-card, 20px)',
            border: '1px solid #ECE6DC',
            boxShadow: 'var(--shadow-purity-card, 0px 3.5px 5.5px rgba(42, 28, 22, 0.02))',
          }}
        >
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: '50%',
              backgroundColor: 'rgba(5, 177, 105, 0.1)',
              color: 'var(--color-status-verified, #059669)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 16,
            }}
          >
            <IconCheckCircle size={32} />
          </div>
          <h2 style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: 8 }}>
            Zero Discrepancy Audits Pending
          </h2>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', maxWidth: 520, margin: '0 auto', lineHeight: 1.5 }}>
            All submitted polling unit returns have passed automated mathematical tally checks without variance. New discrepancy items will populate here automatically as field agents submit conflicting reports or arithmetic variances.
          </p>
        </div>
      ) : (
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(280px, 340px) minmax(0, 1fr)',
          gap: '24px',
          alignItems: 'start',
        }}
        className="discrepancy-main-grid"
      >
        {/* LEFT COLUMN: Discrepancy Selector List */}
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-secondary)', marginBottom: 12 }}>
            DISCREPANCY QUEUE ({discrepancies.length})
          </div>

          <div className="flex flex-col gap-2.5">
            {discrepancies.map((disc) => {
              const isSelected = selectedDisc.id === disc.id;
              return (
                <div
                  key={disc.id}
                  onClick={() => setSelectedDiscId(disc.id)}
                  style={{
                    padding: '16px',
                    backgroundColor: isSelected ? '#FAF8F2' : '#FFFFFF',
                    border: `1.5px solid ${isSelected ? 'var(--color-primary, #2A1C16)' : '#ECE6DC'}`,
                    borderRadius: '16px',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                    boxShadow: isSelected ? '0 2px 8px rgba(42, 28, 22, 0.08)' : '0 1px 3px rgba(42, 28, 22, 0.03)',
                  }}
                >
                  <div className="flex items-center justify-between" style={{ marginBottom: 6 }}>
                    <span
                      className="font-mono"
                      style={{
                        fontSize: '12px',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: 9999,
                        backgroundColor: disc.status === 'RESOLVED' ? 'rgba(5, 177, 105, 0.1)' : 'rgba(220, 38, 38, 0.1)',
                        color: disc.status === 'RESOLVED' ? 'var(--color-status-verified)' : 'var(--color-status-critical)',
                        border: `1px solid ${disc.status === 'RESOLVED' ? 'rgba(5, 177, 105, 0.25)' : 'rgba(220, 38, 38, 0.25)'}`,
                      }}
                    >
                      {disc.puCode}
                    </span>
                    <span
                      className="font-mono"
                      style={{
                        fontSize: '12px',
                        fontWeight: 600,
                        padding: '2px 8px',
                        borderRadius: 9999,
                        backgroundColor: disc.status === 'RESOLVED' ? 'rgba(5, 177, 105, 0.1)' : 'rgba(217, 119, 6, 0.1)',
                        color: disc.status === 'RESOLVED' ? 'var(--color-status-verified)' : 'var(--color-status-review)',
                        border: `1px solid ${disc.status === 'RESOLVED' ? 'rgba(5, 177, 105, 0.25)' : 'rgba(217, 119, 6, 0.25)'}`,
                      }}
                    >
                      {disc.status.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.3 }}>
                    {disc.puName}
                  </div>

                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: 4, lineHeight: 1.4, wordBreak: 'break-word' }}>
                    {disc.discrepancySummary}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT COLUMN: SIDE-BY-SIDE COMPARISON WORKSPACE */}
        <div style={{ minWidth: 0 }}>
          <div
            className="purity-card"
            style={{
              background: '#FFFFFF',
              border: '1px solid #ECE6DC',
              borderRadius: 'var(--radius-purity-card, 20px)',
              padding: '24px',
              boxShadow: 'var(--shadow-purity-card)',
            }}
          >
            {/* Header of Selected PU */}
            <div className="flex items-start justify-between flex-wrap gap-3" style={{ paddingBottom: '16px', borderBottom: '1px solid #ECE6DC' }}>
              <div style={{ minWidth: 0, flex: 1 }}>
                <span className="font-mono" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  {selectedDisc.lgaName} &bull; {selectedDisc.wardName} &bull; {selectedDisc.puCode}
                </span>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700, letterSpacing: '-0.025em', color: 'var(--text-primary)', margin: '4px 0 0 0', wordBreak: 'break-word' }}>
                  {selectedDisc.puName}
                </h2>
              </div>
              <span
                className="font-mono"
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  padding: '4px 12px',
                  borderRadius: 9999,
                  backgroundColor: selectedDisc.status === 'RESOLVED' ? 'rgba(5, 177, 105, 0.1)' : 'rgba(220, 38, 38, 0.1)',
                  color: selectedDisc.status === 'RESOLVED' ? 'var(--color-status-verified)' : 'var(--color-status-critical)',
                  border: `1px solid ${selectedDisc.status === 'RESOLVED' ? 'rgba(5, 177, 105, 0.25)' : 'rgba(220, 38, 38, 0.25)'}`,
                }}
              >
                {selectedDisc.status === 'RESOLVED' ? 'Reconciled & Certified' : 'Discrepancy Active'}
              </span>
            </div>

            {/* Difference Highlight Banner */}
            <div
              style={{
                margin: '16px 0',
                padding: '12px 18px',
                background: selectedDisc.status === 'RESOLVED' ? 'rgba(5, 177, 105, 0.08)' : 'rgba(217, 119, 6, 0.08)',
                border: `1px solid ${selectedDisc.status === 'RESOLVED' ? 'rgba(5, 177, 105, 0.25)' : 'rgba(217, 119, 6, 0.25)'}`,
                borderRadius: '14px',
                fontSize: '13px',
                color: selectedDisc.status === 'RESOLVED' ? 'var(--color-status-verified)' : 'var(--color-status-review)',
                fontWeight: 600,
                wordBreak: 'break-word',
              }}
            >
              <strong>Detected Variance:</strong> {selectedDisc.differenceDetected}
            </div>

            {/* SIDE BY SIDE SUBMISSION CARDS (RESPONSIVE AUTO-FIT) */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: '16px', margin: '20px 0' }}>
              {/* AGENT A SUBMISSION */}
              <div style={{ padding: '18px', background: '#FAF8F2', border: '1px solid #ECE6DC', borderRadius: '18px', minWidth: 0 }}>
                <div className="flex items-center justify-between" style={{ marginBottom: 12 }}>
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-chocolate, #5C3D2E)', letterSpacing: '0.04em' }}>
                      AGENT A SUBMISSION
                    </div>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)', marginTop: 2 }}>
                      {selectedDisc.agentA.name}
                    </div>
                  </div>
                  <span className="font-mono" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                    {selectedDisc.agentA.submittedAt}
                  </span>
                </div>

                {/* Vote Totals Table */}
                <div className="table-container" style={{ marginBottom: 14, borderRadius: 12, border: '1px solid #ECE6DC', backgroundColor: '#FFFFFF', overflowX: 'auto' }}>
                  <table className="table" style={{ width: '100%' }}>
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
                    fontWeight: 600,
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
              <div style={{ padding: '18px', background: '#FAF8F2', border: '1px solid #ECE6DC', borderRadius: '18px', minWidth: 0 }}>
                <div className="flex items-center justify-between" style={{ marginBottom: 12 }}>
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-chocolate, #5C3D2E)', letterSpacing: '0.04em' }}>
                      AGENT B SUBMISSION
                    </div>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)', marginTop: 2 }}>
                      {selectedDisc.agentB.name}
                    </div>
                  </div>
                  <span className="font-mono" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                    {selectedDisc.agentB.submittedAt}
                  </span>
                </div>

                {/* Vote Totals Table */}
                <div className="table-container" style={{ marginBottom: 14, borderRadius: 12, border: '1px solid #ECE6DC', backgroundColor: '#FFFFFF', overflowX: 'auto' }}>
                  <table className="table" style={{ width: '100%' }}>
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
                                <span className="badge badge-critical font-mono" style={{ fontSize: '12px', marginLeft: 6, borderRadius: 9999 }}>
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
                    fontWeight: 600,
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
            <div className="flex items-center justify-end flex-wrap gap-3" style={{ paddingTop: '16px', borderTop: '1px solid #ECE6DC' }}>
              <button
                type="button"
                onClick={() => handleRequestClarification(selectedDisc.id)}
                className="btn btn-secondary"
                style={{ height: 40, padding: '0 18px', fontSize: '13px', fontWeight: 600, borderRadius: 9999 }}
              >
                <IconMessageSquare size={14} />
                <span>Request Supervisor Clarification</span>
              </button>

              <button
                type="button"
                onClick={() => handleResolveAndCertify(selectedDisc.id)}
                className="btn btn-primary"
                style={{ height: 40, padding: '0 20px', fontSize: '13px', fontWeight: 600, borderRadius: 9999 }}
              >
                <IconCheckCircle size={15} />
                <span>Resolve &amp; Certify Result</span>
              </button>
            </div>
          </div>
        </div>
      </div>
      )}

      {/* 3. SIDE INSPECTION DRAWER */}
      <InspectionDrawer
        object={inspectedObject}
        onClose={() => setInspectedObject(null)}
        onApprove={(id) => handleResolveAndCertify(id)}
      />
    </div>
  );
}
