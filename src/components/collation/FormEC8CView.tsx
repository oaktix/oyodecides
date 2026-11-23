'use client';

import React from 'react';
import { LGA, Ward } from '@/types';
import { LgaVoteBreakdown, WardVoteBreakdown } from '@/lib/results/pu-vote-calculator';
import { CandidateBarGraph } from './CandidateBarGraph';
import {
  IconArrowUpRight,
  IconCheckCircle,
  IconShield,
  IconBarChart2,
  IconChevronRight,
  IconFileText,
} from '@/components/common/Icons';

interface FormEC8CViewProps {
  lga: LGA;
  electionId: string;
  electionType: string;
  electionName: string;
  lgaBreakdown: LgaVoteBreakdown;
  lgaWards: Ward[];
  wardBreakdowns: WardVoteBreakdown[];
  onDrillUpToState: () => void;
  onDrillDownToWard: (ward: Ward) => void;
}

export function FormEC8CView({
  lga,
  electionType,
  electionName,
  lgaBreakdown,
  lgaWards,
  wardBreakdowns,
  onDrillUpToState,
  onDrillDownToWard,
}: FormEC8CViewProps) {
  const isStateAssembly = electionType === 'STATE_HOUSE_OF_ASSEMBLY';
  const {
    totalPUs,
    registeredVoters,
    accreditedVoters,
    validVotes,
    invalidVotes,
    turnoutPercentage,
    leadingCandidate,
    topParties,
  } = lgaBreakdown;

  return (
    <div className="animate-fade-in" style={{ width: '100%' }}>
      {/* Navigation Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <button
            type="button"
            onClick={onDrillUpToState}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 14px',
              borderRadius: 9999,
              backgroundColor: '#FFFFFF',
              border: '1px solid #ECE6DC',
              fontSize: 12.5,
              fontWeight: 600,
              color: 'var(--text-primary)',
              cursor: 'pointer',
              marginBottom: 10,
            }}
          >
            ← Drill Up to State / District Collation (Form EC8D)
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span
              style={{
                display: 'inline-block',
                padding: '3px 10px',
                borderRadius: 9999,
                backgroundColor: 'rgba(201, 154, 39, 0.15)',
                color: '#B45309',
                fontSize: 11,
                fontWeight: 700,
                textTransform: 'uppercase',
              }}
            >
              Statutory Layer 3 • Form EC8C
            </span>
            <span className="font-mono text-muted" style={{ fontSize: 12 }}>
              LGA Code: {lga.code || '14'}
            </span>
          </div>

          <h2 style={{ margin: '6px 0 2px 0', fontSize: 'clamp(1.5rem, 2.2vw, 1.95rem)', fontWeight: 600 }}>
            {lga.name} Local Government Collation
          </h2>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            Oyo State • {electionName} • {lgaWards.length} Wards • {totalPUs} Polling Units
          </div>
        </div>

        {/* Lead Summary */}
        <div
          style={{
            padding: '12px 20px',
            borderRadius: 16,
            backgroundColor: '#FFFFFF',
            border: '1px solid #ECE6DC',
            boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              backgroundColor: leadingCandidate.partyColour || '#1e40af',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: 14,
            }}
          >
            {leadingCandidate.partyAcronym}
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              LGA Collation Lead
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>
              {leadingCandidate.candidateName}
            </div>
            <div className="font-mono" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              {leadingCandidate.votes.toLocaleString()} votes ({leadingCandidate.sharePercentage}%)
            </div>
          </div>
        </div>
      </div>

      {/* STATUTORY DECLARATION CERTIFICATE BANNER (FOR STATE HOUSE OF ASSEMBLY) */}
      {isStateAssembly && (
        <div
          style={{
            marginBottom: 24,
            borderRadius: 20,
            border: '2px solid #C99A27',
            backgroundColor: '#FFFCF5',
            padding: '24px 28px',
            boxShadow: '0 8px 24px -4px rgba(201, 154, 39, 0.15)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 9999,
                  backgroundColor: '#C99A27',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 800,
                  fontSize: 16,
                }}
              >
                ★
              </div>
              <div>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    color: '#B45309',
                  }}
                >
                  INEC Official Return &amp; Declaration Point (Form EC8E)
                </span>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>
                  State House of Assembly Constituency Declaration
                </h3>
              </div>
            </div>

            <span
              style={{
                padding: '4px 12px',
                borderRadius: 9999,
                backgroundColor: '#DCFCE7',
                border: '1px solid #86EFAC',
                color: '#15803D',
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              ✓ OFFICIAL DECLARATION CONCLUDED
            </span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 16,
              paddingTop: 12,
              borderTop: '1px dashed rgba(201, 154, 39, 0.3)',
            }}
          >
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                Declared Member-Elect
              </div>
              <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginTop: 2 }}>
                {leadingCandidate.candidateName}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Party: <strong>{leadingCandidate.partyAcronym}</strong> ({leadingCandidate.partyName})
              </div>
            </div>

            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                Total Valid Votes
              </div>
              <div className="font-mono" style={{ fontSize: 18, fontWeight: 800, color: '#15803D', marginTop: 2 }}>
                {leadingCandidate.votes.toLocaleString()}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Vote Share: {leadingCandidate.sharePercentage}%
              </div>
            </div>

            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                Statutory Authority
              </div>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', marginTop: 2 }}>
                LGA Collation Centre
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                Final return issued by LGA Returning Officer
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Aggregate Metrics Row */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
          gap: 12,
          marginBottom: 24,
        }}
      >
        <div style={{ padding: 16, borderRadius: 16, backgroundColor: '#FFFFFF', border: '1px solid #ECE6DC' }}>
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            Wards in LGA
          </div>
          <div className="font-mono" style={{ fontSize: 24, fontWeight: 700, marginTop: 4 }}>
            {lgaWards.length}
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>Constituent Wards</div>
        </div>

        <div style={{ padding: 16, borderRadius: 16, backgroundColor: '#FFFFFF', border: '1px solid #ECE6DC' }}>
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            Total Polling Units
          </div>
          <div className="font-mono" style={{ fontSize: 24, fontWeight: 700, marginTop: 4 }}>
            {totalPUs}
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>Form EC8A Returns</div>
        </div>

        <div style={{ padding: 16, borderRadius: 16, backgroundColor: '#FFFFFF', border: '1px solid #ECE6DC' }}>
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            Registered Voters
          </div>
          <div className="font-mono" style={{ fontSize: 24, fontWeight: 700, marginTop: 4 }}>
            {registeredVoters.toLocaleString()}
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>LGA Registry total</div>
        </div>

        <div style={{ padding: 16, borderRadius: 16, backgroundColor: '#FFFFFF', border: '1px solid #ECE6DC' }}>
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            BVAS Accredited
          </div>
          <div className="font-mono" style={{ fontSize: 24, fontWeight: 700, color: '#1E40AF', marginTop: 4 }}>
            {accreditedVoters.toLocaleString()}
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>{turnoutPercentage}% Turnout</div>
        </div>

        <div style={{ padding: 16, borderRadius: 16, backgroundColor: '#FFFFFF', border: '1px solid #ECE6DC' }}>
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            Valid Votes Cast
          </div>
          <div className="font-mono" style={{ fontSize: 24, fontWeight: 700, color: '#16A34A', marginTop: 4 }}>
            {validVotes.toLocaleString()}
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>Sum of ward votes</div>
        </div>
      </div>

      {/* CANDIDATE LEADING GRAPH & VOTE DISTRIBUTION (WITH IDENTIFYING PARTY COLOURS) */}
      <div style={{ marginBottom: 24 }}>
        <CandidateBarGraph
          candidates={lgaBreakdown.candidateTotals || lgaBreakdown.topParties}
          totalVotes={validVotes}
          title={`${lga.name} LGA - Candidate Leading Graph & Standings (Form EC8C)`}
          maxVisible={8}
        />
      </div>

      {/* CONSTITUENT FORM EC8B WARDS (Drill-Down Point) */}
      <div
        style={{
          borderRadius: 20,
          backgroundColor: '#FFFFFF',
          border: '1px solid #ECE6DC',
          overflow: 'hidden',
          boxShadow: '0 1px 3px rgba(42, 28, 22, 0.03)',
        }}
      >
        <div
          style={{
            padding: '16px 24px',
            backgroundColor: '#FAF8F2',
            borderBottom: '1px solid #ECE6DC',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Drill-Down to Wards
            </div>
            <h3 style={{ margin: '2px 0 0 0', fontSize: 17, fontWeight: 600 }}>
              Constituent Wards (Form EC8B Collation Summaries)
            </h3>
          </div>
          <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            Click any Ward to inspect Form EC8B candidate graphs &amp; full tallies
          </span>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #ECE6DC', color: 'var(--text-secondary)', backgroundColor: '#FFFFFF' }}>
                <th style={{ padding: '12px 18px', textAlign: 'left', fontWeight: 600 }}>Ward Name &amp; Code</th>
                <th style={{ padding: '12px 18px', textAlign: 'right', fontWeight: 600 }}>Polling Units</th>
                <th style={{ padding: '12px 18px', textAlign: 'right', fontWeight: 600 }}>Registered</th>
                <th style={{ padding: '12px 18px', textAlign: 'right', fontWeight: 600 }}>Accredited</th>
                <th style={{ padding: '12px 18px', textAlign: 'right', fontWeight: 600 }}>Valid Cast</th>
                <th style={{ padding: '12px 18px', textAlign: 'left', fontWeight: 600 }}>Leading Candidate</th>
                <th style={{ padding: '12px 18px', textAlign: 'right', fontWeight: 600 }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {lgaWards.map((w, idx) => {
                const wardBreakdown = wardBreakdowns.find((wb) => wb.ward.id === w.id);
                const lead = wardBreakdown?.leadingCandidate;
                const pUsCount = wardBreakdown?.totalPUs || 12;
                const accredited = wardBreakdown?.accreditedVoters || 4500;
                const valid = wardBreakdown?.validVotes || 4420;
                const registered = wardBreakdown?.registeredVoters || 7500;

                return (
                  <tr
                    key={w.id}
                    onClick={() => onDrillDownToWard(w)}
                    style={{
                      borderBottom: '1px solid #F3F4F6',
                      cursor: 'pointer',
                      transition: 'background-color 0.15s ease',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#FAF8F2')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <td style={{ padding: '12px 18px' }}>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{w.name}</div>
                      <div className="font-mono text-muted" style={{ fontSize: 11.5 }}>
                        Ward Code: {w.code || `0${idx + 1}`}
                      </div>
                    </td>

                    <td style={{ padding: '12px 18px', textAlign: 'right' }} className="font-mono">
                      {pUsCount} PUs
                    </td>

                    <td style={{ padding: '12px 18px', textAlign: 'right' }} className="font-mono">
                      {registered.toLocaleString()}
                    </td>

                    <td style={{ padding: '12px 18px', textAlign: 'right' }} className="font-mono">
                      {accredited.toLocaleString()}
                    </td>

                    <td style={{ padding: '12px 18px', textAlign: 'right', fontWeight: 700 }} className="font-mono">
                      {valid.toLocaleString()}
                    </td>

                    <td style={{ padding: '12px 18px' }}>
                      {lead ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span
                            style={{
                              padding: '2px 6px',
                              borderRadius: 4,
                              backgroundColor: lead.partyColour || '#1e40af',
                              color: '#FFFFFF',
                              fontSize: 10,
                              fontWeight: 700,
                            }}
                          >
                            {lead.partyAcronym}
                          </span>
                          <span style={{ fontSize: 12 }}>{lead.candidateName}</span>
                          <span className="font-mono text-muted" style={{ fontSize: 11 }}>
                            ({lead.votes.toLocaleString()})
                          </span>
                        </div>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>

                    <td style={{ padding: '12px 18px', textAlign: 'right' }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '4px 12px',
                          borderRadius: 9999,
                          backgroundColor: '#FAF8F2',
                          border: '1px solid #ECE6DC',
                          fontSize: 12,
                          fontWeight: 600,
                          color: 'var(--color-primary, #2A1C16)',
                        }}
                      >
                        Form EC8B →
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

