'use client';

import React from 'react';
import { Ward, LGA, PollingUnit, Result } from '@/types';
import { WardVoteBreakdown, CandidateVoteShare, PuVoteBreakdown } from '@/lib/results/pu-vote-calculator';
import { CandidateBarGraph } from './CandidateBarGraph';
import {
  IconArrowUpRight,
  IconCheckCircle,
  IconClock,
  IconFileText,
  IconBarChart2,
  IconChevronRight,
} from '@/components/common/Icons';

interface FormEC8BViewProps {
  ward: Ward;
  lga: LGA;
  electionName: string;
  wardBreakdown: WardVoteBreakdown;
  wardPUs: PollingUnit[];
  puBreakdowns: PuVoteBreakdown[];
  savedResults: Result[];
  onDrillUpToLga: () => void;
  onDrillDownToPu: (pu: PollingUnit) => void;
}

export function FormEC8BView({
  ward,
  lga,
  electionName,
  wardBreakdown,
  wardPUs,
  puBreakdowns,
  savedResults,
  onDrillUpToLga,
  onDrillDownToPu,
}: FormEC8BViewProps) {
  const {
    totalPUs,
    registeredVoters,
    accreditedVoters,
    validVotes,
    invalidVotes,
    totalVotesCast,
    turnoutPercentage,
    leadingCandidate,
    candidateTotals,
  } = wardBreakdown;

  const maxVotes = Math.max(...candidateTotals.map((c) => c.votes), 1);

  return (
    <div className="animate-fade-in" style={{ width: '100%' }}>
      {/* Navigation Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <button
            type="button"
            onClick={onDrillUpToLga}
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
            ← Drill Up to LGA Collation (Form EC8C)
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
              Statutory Layer 2 • Form EC8B
            </span>
            <span className="font-mono text-muted" style={{ fontSize: 12 }}>
              Ward Code: {ward.code || '01'}
            </span>
          </div>

          <h2 style={{ margin: '6px 0 2px 0', fontSize: 'clamp(1.5rem, 2.2vw, 1.95rem)', fontWeight: 600 }}>
            {ward.name} Ward Collation
          </h2>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            {lga.name} Local Government Area • {electionName} • {totalPUs} Polling Units
          </div>
        </div>

        {/* Leading Party Banner */}
        <div
          style={{
            padding: '10px 18px',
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
              Ward Leading Candidate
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

      {/* Ward Aggregate Metrics Row */}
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
          <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>Total ward registry</div>
        </div>

        <div style={{ padding: 16, borderRadius: 16, backgroundColor: '#FFFFFF', border: '1px solid #ECE6DC' }}>
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            BVAS Accredited
          </div>
          <div className="font-mono" style={{ fontSize: 24, fontWeight: 700, color: '#1E40AF', marginTop: 4 }}>
            {accreditedVoters.toLocaleString()}
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
            {turnoutPercentage}% turnout rate
          </div>
        </div>

        <div style={{ padding: 16, borderRadius: 16, backgroundColor: '#FFFFFF', border: '1px solid #ECE6DC' }}>
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            Valid Votes Cast
          </div>
          <div className="font-mono" style={{ fontSize: 24, fontWeight: 700, color: '#16A34A', marginTop: 4 }}>
            {validVotes.toLocaleString()}
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>Sum of candidate votes</div>
        </div>

        <div style={{ padding: 16, borderRadius: 16, backgroundColor: '#FFFFFF', border: '1px solid #ECE6DC' }}>
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            Rejected / Invalid
          </div>
          <div className="font-mono" style={{ fontSize: 24, fontWeight: 700, color: '#DC2626', marginTop: 4 }}>
            {invalidVotes.toLocaleString()}
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>Ballots rejected</div>
        </div>
      </div>

      {/* GRAPH OF CANDIDATES LEADING & FULL VOTE BREAKDOWN IN WARD */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: 20,
          marginBottom: 28,
        }}
      >
        {/* Visual Graph: Candidate Leading Bar Chart */}
        <div>
          <CandidateBarGraph
            candidates={candidateTotals}
            totalVotes={validVotes}
            title={`${ward.name} - Candidate Leading Graph (Ward Level)`}
            maxVisible={8}
          />
        </div>

        {/* Full Candidate Vote Table in this Ward */}
        <div
          style={{
            padding: 24,
            borderRadius: 20,
            backgroundColor: '#FFFFFF',
            border: '1px solid #ECE6DC',
          }}
        >
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
            Official Collation Ledger
          </div>
          <h3 style={{ margin: '4px 0 16px 0', fontSize: 16, fontWeight: 600 }}>
            Full Vote per Candidate in Ward
          </h3>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #ECE6DC', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '8px 10px', textAlign: 'left', fontWeight: 600 }}>Party</th>
                  <th style={{ padding: '8px 10px', textAlign: 'left', fontWeight: 600 }}>Candidate</th>
                  <th style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 600 }}>Ward Votes</th>
                  <th style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 600 }}>Share</th>
                </tr>
              </thead>
              <tbody>
                {candidateTotals.map((cand, idx) => (
                  <tr
                    key={cand.candidateId}
                    style={{
                      borderBottom: '1px solid #F3F4F6',
                      backgroundColor: idx === 0 ? 'rgba(30, 64, 175, 0.03)' : undefined,
                    }}
                  >
                    <td style={{ padding: '8px 10px' }}>
                      <span
                        style={{
                          padding: '2px 6px',
                          borderRadius: 4,
                          backgroundColor: cand.partyColour || '#1e40af',
                          color: '#FFFFFF',
                          fontSize: 10,
                          fontWeight: 700,
                        }}
                      >
                        {cand.partyAcronym}
                      </span>
                    </td>
                    <td style={{ padding: '8px 10px', fontWeight: idx === 0 ? 700 : 500 }}>
                      {cand.candidateName}
                    </td>
                    <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700 }} className="font-mono">
                      {cand.votes.toLocaleString()}
                    </td>
                    <td style={{ padding: '8px 10px', textAlign: 'right', color: 'var(--text-secondary)' }} className="font-mono">
                      {cand.sharePercentage}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* CONSTITUENT FORM EC8A POLLING UNITS (Drill-Down Point) */}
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
              Drill-Down to Polling Units
            </div>
            <h3 style={{ margin: '2px 0 0 0', fontSize: 17, fontWeight: 600 }}>
              Constituent Polling Units (Form EC8A Submissions)
            </h3>
          </div>
          <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            Click any Polling Unit to inspect Form EC8A sheet &amp; document
          </span>
        </div>

        {/* Table of Polling Units */}
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #ECE6DC', color: 'var(--text-secondary)', backgroundColor: '#FFFFFF' }}>
                <th style={{ padding: '12px 18px', textAlign: 'left', fontWeight: 600 }}>Polling Unit &amp; Code</th>
                <th style={{ padding: '12px 18px', textAlign: 'right', fontWeight: 600 }}>Registered</th>
                <th style={{ padding: '12px 18px', textAlign: 'right', fontWeight: 600 }}>Accredited</th>
                <th style={{ padding: '12px 18px', textAlign: 'right', fontWeight: 600 }}>Valid Cast</th>
                <th style={{ padding: '12px 18px', textAlign: 'left', fontWeight: 600 }}>Lead Candidate</th>
                <th style={{ padding: '12px 18px', textAlign: 'left', fontWeight: 600 }}>EC8A Document</th>
                <th style={{ padding: '12px 18px', textAlign: 'right', fontWeight: 600 }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {wardPUs.map((pu, idx) => {
                const puBreakdown = puBreakdowns.find((pb) => pb.pollingUnit.id === pu.id);
                const matchedResult = savedResults.find((r) => r.polling_unit_id === pu.id);
                const hasImage = Boolean(matchedResult?.result_sheet_url);

                const accredited = puBreakdown?.accreditedVoters || 380;
                const valid = puBreakdown?.validVotes || 372;
                const lead = puBreakdown?.leadingCandidate;

                return (
                  <tr
                    key={pu.id}
                    onClick={() => onDrillDownToPu(pu)}
                    style={{
                      borderBottom: '1px solid #F3F4F6',
                      cursor: 'pointer',
                      transition: 'background-color 0.15s ease',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#FAF8F2')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <td style={{ padding: '12px 18px' }}>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{pu.name}</div>
                      <div className="font-mono text-muted" style={{ fontSize: 11.5 }}>
                        {pu.delimitation_code || pu.code}
                      </div>
                    </td>

                    <td style={{ padding: '12px 18px', textAlign: 'right' }} className="font-mono">
                      {(pu.registered_voters || 750).toLocaleString()}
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
                        </div>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>

                    <td style={{ padding: '12px 18px' }}>
                      {hasImage ? (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            padding: '3px 8px',
                            borderRadius: 9999,
                            backgroundColor: '#F0FDF4',
                            color: '#166534',
                            border: '1px solid #BBF7D0',
                            fontSize: 11,
                            fontWeight: 700,
                          }}
                        >
                          <IconCheckCircle size={12} />
                          Form EC8A Attached
                        </span>
                      ) : (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            padding: '3px 8px',
                            borderRadius: 9999,
                            backgroundColor: '#FFFBEB',
                            color: '#B45309',
                            border: '1px solid #FDE68A',
                            fontSize: 11,
                            fontWeight: 600,
                          }}
                        >
                          <IconClock size={12} />
                          Published (Photo Pending)
                        </span>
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
                        Form EC8A →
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

