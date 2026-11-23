'use client';

import React, { useState } from 'react';
import { CandidateStanding, GUBERNATORIAL_CANDIDATES } from '@/data/oyo-data';
import { VerificationBadge } from './VerificationBadge';
import {
  IconFileText,
  IconInfo,
  IconChevronDown,
  IconChevronUp,
  IconCheckCircle,
  IconClock,
} from '@/components/common/Icons';
import { EmptyState } from '@/components/common/EmptyState';

interface CandidateStandingsTableProps {
  candidates?: CandidateStanding[];
  electionName?: string;
  totalValidVotes?: number;
  coveragePercentage?: number;
  isIncomplete?: boolean;
  declarationStatus?: 'PROJECTED_WINNER' | 'WON_NOT_DECLARED' | 'DECLARED_WINNER' | 'LEADING';
  isAllReturned?: boolean;
  isDeclared?: boolean;
}

export function CandidateStandingsTable({
  candidates = GUBERNATORIAL_CANDIDATES,
  electionName = 'Oyo State Governorship Election 2027',
  totalValidVotes = 0,
  coveragePercentage = 0,
  isIncomplete = true,
  declarationStatus,
  isAllReturned = false,
  isDeclared = false,
}: CandidateStandingsTableProps) {
  const [sortBy, setSortBy] = useState<'votes' | 'name' | 'party'>('votes');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [expandedCandidateId, setExpandedCandidateId] = useState<string | null>(null);

  const handleSort = (field: 'votes' | 'name' | 'party') => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder(field === 'votes' ? 'desc' : 'asc');
    }
  };

  if (candidates.length === 0) {
    return (
      <EmptyState
        title="No Candidates Declared Yet"
        description="No official candidate list has been declared or accredited for this election type yet. Candidates and verified tallies will be activated here immediately once certified."
        actionText="View Active Elections"
        actionHref="/results"
      />
    );
  }

  const sortedCandidates = [...candidates].sort((a, b) => {
    let comp = 0;
    if (sortBy === 'votes') comp = a.verifiedVotes - b.verifiedVotes;
    else if (sortBy === 'name') comp = a.candidateName.localeCompare(b.candidateName);
    else if (sortBy === 'party') comp = a.partyAcronym.localeCompare(b.partyAcronym);

    return sortOrder === 'desc' ? -comp : comp;
  });

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-surface, #FFFFFF)',
        border: '1px solid var(--border-subtle, #ECE6DC)',
        borderRadius: 'var(--radius-xl, 24px)',
        overflow: 'hidden',
        boxShadow: '0 1px 3px rgba(42, 28, 22, 0.03), 0 6px 16px -8px rgba(42, 28, 22, 0.05)',
      }}
    >
      {/* Header and prominent Incomplete / Status Notice */}
      <div
        style={{
          padding: '22px 28px',
          borderBottom: '1px solid var(--border-subtle, #ECE6DC)',
          backgroundColor: 'var(--bg-surface-raised, #F4F0E8)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 600,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                color: 'var(--color-mustard, #C99A27)',
              }}
            >
              Independent Parallel Tally
            </span>
            <span style={{ fontSize: '12px', color: 'var(--text-muted, #8C8278)' }}>•</span>
            <span style={{ fontSize: '12.5px', fontWeight: 500, color: 'var(--text-secondary, #5A534D)' }}>
              {electionName}
            </span>
          </div>

          <h3
            style={{
              fontSize: '19px',
              fontWeight: 500,
              color: 'var(--text-primary, #24211F)',
              margin: 0,
              letterSpacing: '-0.025em',
            }}
          >
            Candidate Standings &amp; Verified Returns
          </h3>
        </div>

        {/* Sorting Toggles */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: '12px', color: 'var(--text-secondary, #5A534D)', fontWeight: 550 }}>
            Sort by:
          </span>
          <button
            type="button"
            onClick={() => handleSort('votes')}
            style={{
              height: 32,
              padding: '0 12px',
              borderRadius: '9999px',
              border: sortBy === 'votes'
                ? '1px solid var(--color-deep-chocolate, #2A1C16)'
                : '1px solid var(--border-default, #DED8CE)',
              backgroundColor: sortBy === 'votes'
                ? 'var(--color-deep-chocolate, #2A1C16)'
                : 'var(--bg-surface, #FFFFFF)',
              color: sortBy === 'votes' ? '#FAF8F2' : 'var(--text-secondary, #5A534D)',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <span>Verified Votes</span>
            {sortBy === 'votes' && (sortOrder === 'desc' ? '↓' : '↑')}
          </button>
          <button
            type="button"
            onClick={() => handleSort('name')}
            style={{
              height: 32,
              padding: '0 12px',
              borderRadius: '9999px',
              border: sortBy === 'name'
                ? '1px solid var(--color-deep-chocolate, #2A1C16)'
                : '1px solid var(--border-default, #DED8CE)',
              backgroundColor: sortBy === 'name'
                ? 'var(--color-deep-chocolate, #2A1C16)'
                : 'var(--bg-surface, #FFFFFF)',
              color: sortBy === 'name' ? '#FAF8F2' : 'var(--text-secondary, #5A534D)',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <span>Candidate Name</span>
            {sortBy === 'name' && (sortOrder === 'desc' ? '↓' : '↑')}
          </button>
        </div>
      </div>

      {/* Prominent Statutory & Declaration Banner */}
      {declarationStatus === 'DECLARED_WINNER' || isDeclared ? (
        <div
          style={{
            padding: '12px 24px',
            backgroundColor: '#F0FDF4',
            borderBottom: '1px solid #BBF7D0',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            fontSize: '12.5px',
            lineHeight: 1.5,
            color: '#15803D',
          }}
        >
          <IconCheckCircle size={17} style={{ flexShrink: 0, color: '#16A34A' }} />
          <div>
            <strong>Officially Declared &amp; Certified:</strong> Returning Officer has concluded statutory declaration on Form EC8E. The certified winner is recognized under the Electoral Act.
          </div>
        </div>
      ) : declarationStatus === 'WON_NOT_DECLARED' || isAllReturned ? (
        <div
          style={{
            padding: '12px 24px',
            backgroundColor: '#FFFBEB',
            borderBottom: '1px solid #FDE68A',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            fontSize: '12.5px',
            lineHeight: 1.5,
            color: '#B45309',
          }}
        >
          <IconClock size={17} style={{ flexShrink: 0, color: '#D97706' }} />
          <div>
            <strong>100% of Polling Units Returned • Won Tally (Awaiting Declaration):</strong> All polling units have reported and the leading candidate has won the tally. Official declaration pending Returning Officer certification.
          </div>
        </div>
      ) : declarationStatus === 'PROJECTED_WINNER' ? (
        <div
          style={{
            padding: '12px 24px',
            backgroundColor: '#F0F9FF',
            borderBottom: '1px solid #BAE6FD',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            fontSize: '12.5px',
            lineHeight: 1.5,
            color: '#0369A1',
          }}
        >
          <IconInfo size={17} style={{ flexShrink: 0, color: '#0284C7' }} />
          <div>
            <strong>Projected Winner ({coveragePercentage}% returned):</strong> The leading candidate has established an unassailable lead exceeding the remaining unreturned polling unit votes. Formal declaration will occur once all returns are audited.
          </div>
        </div>
      ) : isIncomplete ? (
        <div
          style={{
            padding: '12px 24px',
            backgroundColor: 'var(--color-status-review-bg, #FFFBEB)',
            borderBottom: '1px solid var(--color-status-review-border, #FDE68A)',
            display: 'flex',
            alignItems: 'flex-start',
            gap: 12,
            fontSize: '12px',
            lineHeight: 1.5,
            color: 'var(--color-status-review, #B45309)',
          }}
        >
          <IconInfo size={16} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            {totalValidVotes === 0 || coveragePercentage === 0 ? (
              <>
                <strong>Awaiting Field Returns (0% returned):</strong> Field monitors and collation desks are stationed in standby. No verified Form EC8A returns have been submitted yet. Candidate tallies and vote shares will compute dynamically as polling units submit verified results.
              </>
            ) : (
              <>
                <strong>Reporting In Progress ({coveragePercentage}% of eligible polling units reporting):</strong>{' '}
                Results are based solely on independently captured and verified Form EC8A returns from civil society observers.
                This tally is an open verification ledger and is <strong>not an official declaration of winner</strong>. Only INEC Returning Officers hold constitutional authority to declare election results.
              </>
            )}
          </div>
        </div>
      ) : null}

      {/* Responsive Table for Desktop / Cards for Mobile */}
      <div className="table-desktop-view">
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            textAlign: 'left',
            fontSize: '13px',
          }}
        >
          <thead>
            <tr
              style={{
                borderBottom: '1px solid var(--border-default, #DED8CE)',
                backgroundColor: 'var(--bg-surface, #FFFFFF)',
                color: 'var(--text-muted, #8C8278)',
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
              }}
            >
              <th style={{ padding: '12px 20px', width: '38%' }}>Candidate &amp; Party</th>
              <th style={{ padding: '12px 16px', textAlign: 'right' }}>Verified Votes</th>
              <th style={{ padding: '12px 16px', textAlign: 'right' }}>Valid Vote Share</th>
              <th style={{ padding: '12px 16px', textAlign: 'center' }}>Form EC8A Sheets</th>
              <th style={{ padding: '12px 20px', textAlign: 'right' }}>Verification Status</th>
            </tr>
          </thead>
          <tbody>
            {sortedCandidates.map((c, idx) => (
              <tr
                key={c.id}
                style={{
                  borderBottom: '1px solid var(--border-subtle, #ECE6DC)',
                  backgroundColor: idx % 2 === 0 ? 'var(--bg-surface, #FFFFFF)' : 'var(--bg-surface-raised, #F4F0E8)',
                  transition: 'background-color 120ms ease',
                }}
              >
                {/* Candidate & Party Info */}
                <td style={{ padding: '14px 20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: '50%',
                        backgroundColor: 'var(--border-subtle, #ECE6DC)',
                        color: 'var(--text-primary, #24211F)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 800,
                        fontSize: '12px',
                        flexShrink: 0,
                        border: '1px solid var(--border-default, #DED8CE)',
                        overflow: 'hidden',
                      }}
                    >
                      {c.photoUrl ? (
                        <img
                          src={c.photoUrl}
                          alt={c.candidateName}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        c.partyAcronym
                      )}
                    </div>
                    <div>
                      <div
                        style={{
                          fontSize: '14px',
                          fontWeight: 700,
                          color: 'var(--text-primary, #24211F)',
                          lineHeight: 1.25,
                        }}
                      >
                        {c.candidateName}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-secondary, #5A534D)', marginTop: 2 }}>
                        {c.partyName} {c.runningMate && <span>• Running Mate: <strong>{c.runningMate}</strong></span>}
                        {c.age && <span> • Age {c.age} ({c.gender})</span>}
                      </div>
                      {c.qualifications && (
                        <div style={{ fontSize: '10px', color: 'var(--text-muted, #8C8278)', marginTop: 2 }}>
                          Qualifications: {c.qualifications}
                        </div>
                      )}
                    </div>
                  </div>
                </td>

                {/* Verified Votes Count (Plex Mono tabular) */}
                <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                  <div
                    style={{
                      fontFamily: 'var(--font-mono, monospace)',
                      fontWeight: 750,
                      fontSize: '15px',
                      color: 'var(--text-primary, #24211F)',
                    }}
                  >
                    {c.verifiedVotes.toLocaleString()}
                  </div>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted, #8C8278)', marginTop: 2 }}>
                    verified tally
                  </div>
                </td>

                {/* Share % and subtle progress bar */}
                <td style={{ padding: '14px 16px', textAlign: 'right', minWidth: 140 }}>
                  <div
                    style={{
                      fontFamily: 'var(--font-mono, monospace)',
                      fontWeight: 750,
                      fontSize: '14px',
                      color: 'var(--text-primary, #24211F)',
                    }}
                  >
                    {c.percentageShare.toFixed(1)}%
                  </div>
                  {/* Restrained horizontal bar */}
                  <div
                    style={{
                      width: '100%',
                      height: 5,
                      backgroundColor: 'var(--border-subtle, #ECE6DC)',
                      borderRadius: 'var(--radius-pill, 9999px)',
                      marginTop: 4,
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${Math.min(100, c.percentageShare)}%`,
                        height: '100%',
                        backgroundColor: 'var(--color-deep-chocolate, #2A1C16)',
                        borderRadius: 'var(--radius-pill, 9999px)',
                      }}
                    />
                  </div>
                </td>

                {/* Evidence Sheets Available */}
                <td style={{ padding: '14px 16px', textAlign: 'center' }}>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: '4px 10px',
                      borderRadius: 'var(--radius-pill, 9999px)',
                      backgroundColor: 'var(--bg-surface-raised, #F4F0E8)',
                      border: '1px solid var(--border-default, #DED8CE)',
                      fontSize: '11px',
                      fontWeight: 600,
                      color: 'var(--text-secondary, #5A534D)',
                      fontFamily: 'var(--font-mono, monospace)',
                    }}
                  >
                    <IconFileText size={12} />
                    <span>{c.evidenceSheetsCount.toLocaleString()} EC8A</span>
                  </span>
                </td>

                {/* Verification Status */}
                <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                  {idx === 0 && declarationStatus ? (
                    <VerificationBadge status={declarationStatus} size="sm" />
                  ) : (
                    <VerificationBadge status={c.verificationStatus || 'ORGANISATION_VERIFIED'} size="sm" />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Touch-Friendly Accordion Cards (No Horizontal Scrolling) */}
      <div className="table-mobile-accordion" style={{ padding: '16px' }}>
        {sortedCandidates.map((c) => {
          const isExpanded = expandedCandidateId === c.id;
          return (
            <div
              key={c.id}
              className={`accordion-row-card ${isExpanded ? 'is-expanded' : ''}`}
              onClick={() => setExpandedCandidateId(isExpanded ? null : c.id)}
            >
              <div className="accordion-card-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: '50%',
                      backgroundColor: 'var(--border-subtle, #ECE6DC)',
                      color: 'var(--text-primary, #24211F)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 800,
                      fontSize: '12px',
                      flexShrink: 0,
                      border: '1px solid var(--border-default, #DED8CE)',
                      overflow: 'hidden',
                    }}
                  >
                    {c.photoUrl ? (
                      <img
                        src={c.photoUrl}
                        alt={c.candidateName}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      c.partyAcronym
                    )}
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: '14.5px', fontWeight: 700, color: 'var(--text-primary, #24211F)', lineHeight: 1.25, overflowWrap: 'break-word', wordBreak: 'break-word' }}>
                      {c.candidateName}
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-secondary, #5A534D)', marginTop: 2 }}>
                      <span style={{ fontWeight: 700 }}>{c.partyAcronym}</span> • {c.partyName}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontFamily: 'var(--font-mono, monospace)', fontWeight: 750, fontSize: '15px', color: 'var(--text-primary, #24211F)' }}>
                      {c.verifiedVotes.toLocaleString()}
                    </div>
                    <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                      {c.percentageShare}%
                    </div>
                  </div>
                  <div style={{ color: 'var(--text-muted, #8C8278)', display: 'flex', alignItems: 'center' }}>
                    {isExpanded ? <IconChevronUp size={18} /> : <IconChevronDown size={18} />}
                  </div>
                </div>
              </div>

              {/* Vote share bar */}
              <div style={{ width: '100%', height: 4, backgroundColor: 'var(--border-subtle, #ECE6DC)', borderRadius: 2, marginTop: 10, overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${Math.min(c.percentageShare, 100)}%`,
                    height: '100%',
                    backgroundColor: 'var(--color-primary, #2A1C16)',
                    borderRadius: 2,
                  }}
                />
              </div>

              {/* Accordion Downward Expansion Details */}
              {isExpanded && (
                <div className="accordion-card-details" onClick={(e) => e.stopPropagation()}>
                  <div className="accordion-detail-grid">
                    {c.runningMate && (
                      <div className="accordion-detail-item" style={{ gridColumn: '1 / -1' }}>
                        <span className="accordion-detail-label">Running Mate</span>
                        <span className="accordion-detail-value">{c.runningMate}</span>
                      </div>
                    )}
                    {c.qualifications && (
                      <div className="accordion-detail-item" style={{ gridColumn: '1 / -1' }}>
                        <span className="accordion-detail-label">Qualifications</span>
                        <span className="accordion-detail-value" style={{ fontSize: '11.5px', fontWeight: 500 }}>{c.qualifications}</span>
                      </div>
                    )}
                    {c.age && (
                      <div className="accordion-detail-item">
                        <span className="accordion-detail-label">Age &amp; Gender</span>
                        <span className="accordion-detail-value">{c.age} yrs ({c.gender === 'M' ? 'Male' : 'Female'})</span>
                      </div>
                    )}
                    <div className="accordion-detail-item">
                      <span className="accordion-detail-label">Leading LGAs</span>
                      <span className="accordion-detail-value">{c.lgasLeadingCount} of 33</span>
                    </div>
                    <div className="accordion-detail-item">
                      <span className="accordion-detail-label">EC8A Result Sheets</span>
                      <span className="accordion-detail-value" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <IconFileText size={13} style={{ color: 'var(--color-mustard, #C99A27)' }} />
                        {c.evidenceSheetsCount.toLocaleString()} verified
                      </span>
                    </div>
                    <div className="accordion-detail-item">
                      <span className="accordion-detail-label">Status</span>
                      <div style={{ marginTop: 2 }}>
                        <VerificationBadge status={c.verificationStatus} size="sm" />
                      </div>
                    </div>
                  </div>
                  <div style={{ fontSize: '10.5px', color: 'var(--text-muted, #8C8278)', borderTop: '1px solid var(--border-subtle, #ECE6DC)', paddingTop: 8, marginTop: 4 }}>
                    Audit timestamp: {c.lastUpdated}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer denominator transparency */}
      <div
        style={{
          padding: '16px 28px',
          borderTop: '1px solid var(--border-subtle, #ECE6DC)',
          backgroundColor: 'var(--bg-surface-raised, #F4F0E8)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          fontSize: '11.5px',
          color: 'var(--text-secondary, #5A534D)',
        }}
      >
        <div>
          <span>Total Valid Verified Votes: </span>
          <strong style={{ fontFamily: 'var(--font-mono, monospace)', color: 'var(--text-primary, #24211F)' }}>
            {totalValidVotes.toLocaleString()}
          </strong>
          <span style={{ marginLeft: 12 }}>Valid Vote Share Denominator: Sum of all verified candidate valid votes</span>
        </div>

        <div style={{ color: 'var(--text-muted, #8C8278)' }}>
          Updated continuously across 33 LGA verification network
        </div>
      </div>
    </div>
  );
}
