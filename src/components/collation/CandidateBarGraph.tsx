'use client';

import React from 'react';
import { CandidateVoteShare } from '@/lib/results/pu-vote-calculator';

interface CandidateBarGraphProps {
  candidates: CandidateVoteShare[];
  totalVotes: number;
  title?: string;
  compact?: boolean;        // Show smaller rows
}

const APM_BLUE = '#1e40af';

/**
 * Horizontal candidate bar graph with party colour bands.
 * Shows every party. On desktop the list fills two columns (first half left,
 * second half right) so all parties fit on one screen. Stacks on mobile.
 * APM rows are highlighted for focus.
 * Used in EC8D, EC8C, EC8B, and EC8A views.
 */
export function CandidateBarGraph({
  candidates,
  totalVotes,
  title,
  compact = false,
}: CandidateBarGraphProps) {
  if (!candidates || candidates.length === 0) return null;

  const sorted = [...candidates].sort((a, b) => b.votes - a.votes);
  const winner = sorted[0];
  const maxVotes = winner?.votes || 1;
  const rows = Math.ceil(sorted.length / 2);

  return (
    <div
      style={{
        borderRadius: compact ? 15 : 20,
        backgroundColor: '#FFFFFF',
        border: '1px solid #ECE6DC',
        overflow: 'hidden',
        boxShadow: 'var(--shadow-purity-card, 0px 3.5px 5.5px rgba(42, 28, 22, 0.02), 0px 20px 27px 0px rgba(42, 28, 22, 0.04))',
      }}
    >
      <style>{`
        .cbg-grid { display: grid; grid-template-columns: 1fr; gap: 8px 28px; }
        @media (min-width: 900px) {
          .cbg-grid { grid-template-columns: 1fr 1fr; grid-auto-flow: column; grid-template-rows: repeat(var(--cbg-rows), auto); }
        }
      `}</style>

      {/* Header */}
      <div
        style={{
          padding: '8px 14px',
          backgroundColor: '#FAF8F2',
          borderBottom: '1px solid #ECE6DC',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div>
          <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.06em' }}>
            Live Standings
          </div>
          <h3 style={{ margin: '1px 0 0 0', fontSize: compact ? 13 : 14, fontWeight: 600, color: 'var(--text-primary)' }}>
            {title || 'Candidate Vote Distribution'}
          </h3>
        </div>
        {totalVotes > 0 && (
          <div
            className="font-mono"
            style={{
              fontSize: 11,
              fontWeight: 700,
              padding: '3px 10px',
              borderRadius: 9999,
              backgroundColor: '#ECE6DC',
              color: 'var(--text-primary)',
            }}
          >
            {totalVotes.toLocaleString()} valid votes
          </div>
        )}
      </div>

      {/* Bars: all parties, two columns on desktop */}
      <div
        className="cbg-grid"
        style={{ padding: '10px 14px', ['--cbg-rows' as string]: rows } as React.CSSProperties}
      >
        {sorted.map((cand, idx) => {
          const pct = totalVotes > 0 ? ((cand.votes / totalVotes) * 100) : 0;
          const barWidth = maxVotes > 0 ? ((cand.votes / maxVotes) * 100) : 0;
          const isLeader = idx === 0;
          const isApm = cand.partyAcronym === 'APM';
          const colour = isApm ? APM_BLUE : (cand.partyColour || '#5A534D');

          return (
            <div
              key={cand.candidateId}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: isApm ? 4 : 2,
                padding: isApm ? '6px 10px' : 0,
                borderRadius: isApm ? 10 : 0,
                backgroundColor: isApm ? '#EFF6FF' : 'transparent',
                border: isApm ? '1px solid #93C5FD' : '1px solid transparent',
              }}
            >
              {/* Top row: position + name + votes */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                  {/* Rank badge */}
                  <span
                    style={{
                      flexShrink: 0,
                      width: isApm ? 24 : compact ? 18 : 19,
                      height: isApm ? 24 : compact ? 18 : 19,
                      borderRadius: '50%',
                      backgroundColor: isLeader || isApm ? colour : '#ECE6DC',
                      color: isLeader || isApm ? '#FFFFFF' : 'var(--text-secondary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: isApm ? 11 : 9,
                      fontWeight: 800,
                    }}
                  >
                    {idx + 1}
                  </span>

                  {/* Party colour pill */}
                  <span
                    style={{
                      flexShrink: 0,
                      display: 'inline-block',
                      padding: isApm ? '3px 9px' : compact ? '1px 6px' : '2px 7px',
                      borderRadius: 4,
                      backgroundColor: colour,
                      color: '#FFFFFF',
                      fontSize: isApm ? 13 : compact ? 9 : 10,
                      fontWeight: 800,
                      letterSpacing: '0.02em',
                      minWidth: isApm ? 40 : 28,
                      textAlign: 'center',
                    }}
                  >
                    {cand.partyAcronym}
                  </span>

                  {/* Candidate name */}
                  <span
                    style={{
                      fontSize: isApm ? 15 : compact ? 11 : 12,
                      fontWeight: isApm || isLeader ? 800 : 500,
                      color: isApm ? APM_BLUE : 'var(--text-primary)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {cand.candidateName}
                    {isLeader && (
                      <span
                        style={{
                          marginLeft: 6,
                          fontSize: 9,
                          fontWeight: 700,
                          padding: '1px 5px',
                          borderRadius: 4,
                          backgroundColor: 'rgba(22, 163, 74, 0.12)',
                          color: '#15803D',
                          textTransform: 'uppercase',
                        }}
                      >
                        LEADING
                      </span>
                    )}
                  </span>
                </div>

                {/* Votes & share */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                  <span
                    className="font-mono"
                    style={{
                      fontSize: isApm ? 17 : compact ? 11.5 : 12.5,
                      fontWeight: isApm || isLeader ? 800 : 600,
                      color: isApm || isLeader ? colour : 'var(--text-primary)',
                    }}
                  >
                    {cand.votes.toLocaleString()}
                  </span>
                  <span
                    style={{
                      fontSize: isApm ? 12.5 : compact ? 10 : 11,
                      fontWeight: 600,
                      color: isApm ? APM_BLUE : 'var(--text-secondary)',
                      minWidth: 40,
                      textAlign: 'right',
                    }}
                  >
                    {pct.toFixed(1)}%
                  </span>
                </div>
              </div>

              {/* Bar track */}
              <div
                style={{
                  height: isApm ? 12 : compact ? 6 : 7,
                  borderRadius: 9999,
                  backgroundColor: '#F3F0EB',
                  overflow: 'hidden',
                  marginLeft: isApm ? 31 : compact ? 25 : 26,
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${Math.max(barWidth, 0.4)}%`,
                    borderRadius: 9999,
                    backgroundColor: colour,
                    transition: 'width 0.5s ease',
                    opacity: isLeader || isApm ? 1 : 0.75,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
