'use client';

import React, { useState } from 'react';
import { PollingUnit, Ward, LGA, Result } from '@/types';
import { CandidateVoteShare } from '@/lib/results/pu-vote-calculator';
import {
  IconArrowUpRight,
  IconCheckCircle,
  IconClock,
  IconFileText,
  IconShield,
  IconChevronDown,
  IconChevronUp,
} from '@/components/common/Icons';

interface FormEC8AViewProps {
  pollingUnit: PollingUnit;
  ward: Ward;
  lga: LGA;
  electionId: string;
  electionName: string;
  candidateVotes: CandidateVoteShare[];
  registeredVoters: number;
  accreditedVoters: number;
  validVotes: number;
  invalidVotes: number;
  totalVotesCast: number;
  matchedResult?: Result | null;
  onDrillUpToWard: () => void;
}

export function FormEC8AView({
  pollingUnit,
  ward,
  lga,
  electionName,
  candidateVotes,
  registeredVoters,
  accreditedVoters,
  validVotes,
  invalidVotes,
  totalVotesCast,
  matchedResult,
  onDrillUpToWard,
}: FormEC8AViewProps) {
  const [imageZoom, setImageZoom] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const hasPhoto = Boolean(matchedResult?.result_sheet_url);
  const photoUrl = matchedResult?.result_sheet_url || 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487654/oyo_election_monitor/ec8a_result_sheet_certified.jpg';
  const isCertified = matchedResult?.verification_level === 'PUBLISHED' && hasPhoto;
  const isPublishedTally = matchedResult?.verification_level === 'PUBLISHED' && !hasPhoto;

  return (
    <div className="animate-fade-in" style={{ width: '100%' }}>
      {/* Navigation Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <button
            type="button"
            onClick={onDrillUpToWard}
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
            ← Drill Up to Ward Collation (Form EC8B)
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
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
              Statutory Layer 1 • Form EC8A
            </span>
            <span className="font-mono text-muted" style={{ fontSize: 12 }}>
              Delimitation Code: {pollingUnit.delimitation_code || pollingUnit.code}
            </span>
          </div>

          <h2 style={{ margin: '6px 0 2px 0', fontSize: 'clamp(1.5rem, 2vw, 1.85rem)', fontWeight: 600 }}>
            {pollingUnit.name}
          </h2>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            {ward.name} • {lga.name} Local Government • {electionName}
          </div>
        </div>

        {/* Status Badge */}
        <div>
          {isCertified ? (
            <div
              style={{
                padding: '8px 16px',
                borderRadius: 12,
                backgroundColor: '#F0FDF4',
                border: '1px solid #BBF7D0',
                color: '#166534',
                fontSize: 13,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <IconCheckCircle size={16} />
              Official Form EC8A Certified
            </div>
          ) : isPublishedTally ? (
            <div
              style={{
                padding: '8px 16px',
                borderRadius: 12,
                backgroundColor: '#FFFBEB',
                border: '1px solid #FDE68A',
                color: '#B45309',
                fontSize: 13,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <IconClock size={16} />
              Published Tally Active (EC8A Scan Pending)
            </div>
          ) : (
            <div
              style={{
                padding: '8px 16px',
                borderRadius: 12,
                backgroundColor: '#EFF6FF',
                border: '1px solid #BFDBFE',
                color: '#1D4ED8',
                fontSize: 13,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <IconShield size={16} />
              Audited Observer Return
            </div>
          )}
        </div>
      </div>

      {/* Grid: Tally Summary & Candidate Votes vs EC8A Photograph */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 20,
          marginBottom: 24,
        }}
      >
        {/* Left Column: Statutory Figures & Candidate Ledger */}
        <div>
          {/* Statutory Metrics Card */}
          <div
            style={{
              padding: 20,
              borderRadius: 20,
              backgroundColor: '#FFFFFF',
              border: '1px solid #ECE6DC',
              marginBottom: 16,
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 12 }}>
              Statutory Accreditation &amp; Ballot Audit
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
              <div style={{ padding: 12, borderRadius: 12, backgroundColor: '#FAF8F2' }}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Registered Voters</div>
                <div className="font-mono" style={{ fontSize: 20, fontWeight: 700, marginTop: 2 }}>
                  {registeredVoters.toLocaleString()}
                </div>
              </div>

              <div style={{ padding: 12, borderRadius: 12, backgroundColor: '#FAF8F2' }}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>BVAS Accredited</div>
                <div className="font-mono" style={{ fontSize: 20, fontWeight: 700, color: '#1E40AF', marginTop: 2 }}>
                  {accreditedVoters.toLocaleString()}
                </div>
              </div>

              <div style={{ padding: 12, borderRadius: 12, backgroundColor: '#FAF8F2' }}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Valid Votes</div>
                <div className="font-mono" style={{ fontSize: 20, fontWeight: 700, color: '#16A34A', marginTop: 2 }}>
                  {validVotes.toLocaleString()}
                </div>
              </div>

              <div style={{ padding: 12, borderRadius: 12, backgroundColor: '#FAF8F2' }}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Rejected Votes</div>
                <div className="font-mono" style={{ fontSize: 20, fontWeight: 700, color: '#DC2626', marginTop: 2 }}>
                  {invalidVotes.toLocaleString()}
                </div>
              </div>
            </div>

            <div
              style={{
                marginTop: 14,
                padding: '10px 14px',
                borderRadius: 10,
                backgroundColor: '#F8FAFC',
                border: '1px solid #E2E8F0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span style={{ fontSize: 12, fontWeight: 600 }}>Total Votes Cast (Valid + Rejected):</span>
              <span className="font-mono" style={{ fontSize: 16, fontWeight: 800 }}>
                {totalVotesCast.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Candidate Breakdown Table */}
          <div
            style={{
              borderRadius: 20,
              backgroundColor: '#FFFFFF',
              border: '1px solid #ECE6DC',
              overflow: 'hidden',
            }}
          >
            <div style={{ padding: '14px 20px', borderBottom: '1px solid #ECE6DC', backgroundColor: '#FAF8F2' }}>
              <span style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-primary)' }}>
                Certified Candidate Votes Cast
              </span>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #ECE6DC', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '10px 16px', textAlign: 'left', fontWeight: 600 }}>Party</th>
                  <th style={{ padding: '10px 16px', textAlign: 'left', fontWeight: 600 }}>Candidate</th>
                  <th style={{ padding: '10px 16px', textAlign: 'right', fontWeight: 600 }}>Votes</th>
                  <th style={{ padding: '10px 16px', textAlign: 'right', fontWeight: 600 }}>Share</th>
                </tr>
              </thead>
              <tbody>
                {candidateVotes.map((cv, idx) => (
                  <tr
                    key={cv.candidateId}
                    style={{
                      borderBottom: '1px solid #F3F4F6',
                      backgroundColor: idx === 0 ? 'rgba(30, 64, 175, 0.03)' : undefined,
                    }}
                  >
                    <td style={{ padding: '10px 16px' }}>
                      <span
                        style={{
                          padding: '3px 8px',
                          borderRadius: 6,
                          backgroundColor: cv.partyColour || '#1e40af',
                          color: '#FFFFFF',
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        {cv.partyAcronym}
                      </span>
                    </td>
                    <td style={{ padding: '10px 16px', fontWeight: idx === 0 ? 700 : 500 }}>
                      {cv.candidateName}
                      {idx === 0 && (
                        <span style={{ marginLeft: 6, fontSize: 11, color: '#16A34A', fontWeight: 700 }}>
                          ★ Lead
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '10px 16px', textAlign: 'right', fontWeight: 700 }} className="font-mono">
                      {cv.votes.toLocaleString()}
                    </td>
                    <td style={{ padding: '10px 16px', textAlign: 'right', color: 'var(--text-secondary)' }} className="font-mono">
                      {cv.sharePercentage}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: High-Res Form EC8A Photographic Document */}
        <div
          style={{
            borderRadius: 20,
            backgroundColor: '#FFFFFF',
            border: '1px solid #ECE6DC',
            padding: 20,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                Photographic Form EC8A Evidence
              </div>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                Scanned Result Sheet &amp; Endorsements
              </div>
            </div>

            {/* Controls */}
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                onClick={() => setImageZoom((z) => Math.min(z + 0.25, 2.5))}
                style={{
                  padding: '4px 10px',
                  borderRadius: 6,
                  border: '1px solid #ECE6DC',
                  backgroundColor: '#FAF8F2',
                  cursor: 'pointer',
                  fontWeight: 700,
                }}
              >
                +
              </button>
              <button
                type="button"
                onClick={() => setImageZoom(1)}
                style={{
                  padding: '4px 8px',
                  borderRadius: 6,
                  border: '1px solid #ECE6DC',
                  backgroundColor: '#FAF8F2',
                  cursor: 'pointer',
                  fontSize: 11,
                }}
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setImageZoom((z) => Math.max(z - 0.25, 0.6))}
                style={{
                  padding: '4px 10px',
                  borderRadius: 6,
                  border: '1px solid #ECE6DC',
                  backgroundColor: '#FAF8F2',
                  cursor: 'pointer',
                  fontWeight: 700,
                }}
              >
                -
              </button>
            </div>
          </div>

          {/* Document Viewer Frame */}
          <div
            style={{
              flex: 1,
              minHeight: 460,
              maxHeight: 620,
              overflow: 'auto',
              borderRadius: 14,
              border: '1px solid #ECE6DC',
              backgroundColor: '#F8FAFC',
              textAlign: 'center',
              padding: 12,
              position: 'relative',
            }}
          >
            {hasPhoto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photoUrl}
                alt={`Official Form EC8A for ${pollingUnit.name}`}
                style={{
                  transform: `scale(${imageZoom})`,
                  transformOrigin: 'top center',
                  transition: 'transform 0.15s ease',
                  maxWidth: '100%',
                  borderRadius: 6,
                  boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
                }}
              />
            ) : (
              <div
                style={{
                  height: '100%',
                  minHeight: 380,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 24,
                }}
              >
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 16,
                    backgroundColor: 'rgba(201, 154, 39, 0.12)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#B45309',
                    marginBottom: 14,
                  }}
                >
                  <IconFileText size={28} />
                </div>
                <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>
                  Photographic Form EC8A Pending
                </div>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', maxWidth: 380, marginTop: 6, lineHeight: 1.5 }}>
                  The numerical results were ingested via API and published directly by the Reviewer Desk. The physical
                  Form EC8A photograph will appear here once uploaded by the audit reviewer.
                </p>
                <div
                  style={{
                    marginTop: 12,
                    padding: '6px 12px',
                    borderRadius: 9999,
                    backgroundColor: '#F0FDF4',
                    border: '1px solid #BBF7D0',
                    color: '#166534',
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  ✓ Transcribed numbers active in collation
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

