'use client';

import React from 'react';
import { CandidateVoteShare } from '@/lib/results/pu-vote-calculator';

interface CandidateBarGraphProps {
  candidates: CandidateVoteShare[];
  totalVotes: number;
  title?: string;
  compact?: boolean;        // Show fewer candidates, smaller height
  maxVisible?: number;      // Max bars to show (default 8, rest collapsed)
}

/**
 * Horizontal candidate bar graph with party colour bands.
 * Used in EC8D, EC8C, EC8B, and EC8A views.
 */
export function CandidateBarGraph({
  candidates,
  totalVotes,
  title,
  compact = false,
  maxVisible = 8,
}: CandidateBarGraphProps) {
  if (!candidates || candidates.length === 0) return null;

  const sorted = [...candidates].sort((a, b) => b.votes - a.votes);
  const topCandidates = sorted.slice(0, maxVisible);
  const hasMore = sorted.length > maxVisible;
  const winner = topCandidates[0];
  const maxVotes = winner?.votes || 1;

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
      {/* Header */}
      <div
        style={{
          padding: compact ? '10px 16px' : '14px 20px',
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
          <h3 style={{ margin: '1px 0 0 0', fontSize: compact ? 13 : 15, fontWeight: 600, color: 'var(--text-primary)' }}>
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

      {/* Bars */}
      <div style={{ padding: compact ? '10px 16px' : '14px 20px', display: 'flex', flexDirection: 'column', gap: compact ? 7 : 10 }}>
        {topCandidates.map((cand, idx) => {
          const pct = totalVotes > 0 ? ((cand.votes / totalVotes) * 100) : 0;
          const barWidth = maxVotes > 0 ? ((cand.votes / maxVotes) * 100) : 0;
          const isLeader = idx === 0;
          const colour = cand.partyColour || '#5A534D';

          return (
            <div key={cand.candidateId} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              {/* Top row: position + name + votes */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                  {/* Rank badge */}
                  <span
                    style={{
                      flexShrink: 0,
                      width: compact ? 18 : 20,
                      height: compact ? 18 : 20,
                      borderRadius: '50%',
                      backgroundColor: isLeader ? colour : '#ECE6DC',
                      color: isLeader ? '#FFFFFF' : 'var(--text-secondary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 9,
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
                      padding: compact ? '1px 6px' : '2px 7px',
                      borderRadius: 4,
                      backgroundColor: colour,
                      color: '#FFFFFF',
                      fontSize: compact ? 9 : 10,
                      fontWeight: 800,
                      letterSpacing: '0.02em',
                      minWidth: 28,
                      textAlign: 'center',
                    }}
                  >
                    {cand.partyAcronym}
                  </span>

                  {/* Candidate name */}
                  <span
                    style={{
                      fontSize: compact ? 11 : 12.5,
                      fontWeight: isLeader ? 700 : 500,
                      color: 'var(--text-primary)',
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
                      fontSize: compact ? 11.5 : 13,
                      fontWeight: isLeader ? 800 : 600,
                      color: isLeader ? colour : 'var(--text-primary)',
                    }}
                  >
                    {cand.votes.toLocaleString()}
                  </span>
                  <span
                    style={{
                      fontSize: compact ? 10 : 11,
                      fontWeight: 600,
                      color: 'var(--text-secondary)',
                      minWidth: 36,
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
                  height: compact ? 7 : 9,
                  borderRadius: 9999,
                  backgroundColor: '#F3F0EB',
                  overflow: 'hidden',
                  marginLeft: compact ? 25 : 27,
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${Math.max(barWidth, 0.4)}%`,
                    borderRadius: 9999,
                    backgroundColor: colour,
                    transition: 'width 0.5s ease',
                    opacity: isLeader ? 1 : 0.75,
                  }}
                />
              </div>
            </div>
          );
        })}

        {/* "And N more" row */}
        {hasMore && (
          <div
            style={{
              fontSize: 11,
              color: 'var(--text-muted)',
              paddingTop: 4,
              borderTop: '1px dashed #ECE6DC',
              textAlign: 'center',
            }}
          >
            + {sorted.length - maxVisible} additional parties (minor vote shares)
          </div>
        )}
      </div>
    </div>
  );
}

