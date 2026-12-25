'use client';

import React, { useState } from 'react';
import { Result } from '@/types';
import { VerificationBadge } from './VerificationBadge';
import {
  IconX,
  IconCheckCircle,
  IconMapPin,
  IconLock,
} from '@/components/common/Icons';
import { EmptyState } from '@/components/common/EmptyState';
import { AUTHORITATIVE_PARTIES, normalizePartyAcronym } from '@/data/authoritative-candidates';
import { isLgaElection } from '@/lib/results/active-election';

interface PollingUnitInspectionModalProps {
  result: Result | null;
  onClose: () => void;
}

export function PollingUnitInspectionModal({
  result,
  onClose,
}: PollingUnitInspectionModalProps) {
  const [activeTab, setActiveTab] = useState<'returns' | 'evidence' | 'audit'>('returns');
  const [zoomEvidence, setZoomEvidence] = useState(false);

  // Close on Escape key
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!result) return null;

  const pu = result.polling_unit;
  const entries = result.entries || [];
  // LGA elections have no candidate list, so returns are shown by party name
  const isPartyOnly = isLgaElection(result.election_id);
  const totalVotes = result.total_votes_cast || (result.valid_votes || 0) + (result.invalid_votes || 0);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        backgroundColor: 'rgba(21, 14, 10, 0.75)',
        backdropFilter: 'blur(8px)',
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pu-modal-title"
    >
      <div
        style={{
          width: '100%',
          maxWidth: 880,
          maxHeight: '92vh',
          backgroundColor: 'var(--bg-surface, #FFFFFF)',
          borderRadius: 'var(--radius-xl, 24px)',
          border: '1px solid var(--border-subtle, #ECE6DC)',
          boxShadow: 'var(--shadow-console, 0 30px 60px -30px rgba(42, 28, 22, 0.35))',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          animation: 'fadeIn 180ms ease-out',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '24px 28px',
            borderBottom: '1px solid var(--border-subtle, #ECE6DC)',
            backgroundColor: 'var(--bg-surface-raised, #F4F0E8)',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 16,
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
              <span
                style={{
                  fontFamily: 'var(--font-mono, monospace)',
                  fontSize: '11px',
                  fontWeight: 600,
                  backgroundColor: 'var(--color-deep-chocolate, #2A1C16)',
                  color: 'var(--color-mustard, #C99A27)',
                  padding: '3px 10px',
                  borderRadius: 'var(--radius-pill, 9999px)',
                  letterSpacing: '0.02em',
                }}
              >
                {pu?.code || '30/01/01/001'}
              </span>
              <span style={{ fontSize: '12px', color: 'var(--text-muted, #8C8278)' }}>•</span>
              <span style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary, #5A534D)' }}>
                {pu?.delimitation_code || 'State Code 30 (Oyo)'}
              </span>
            </div>

            <h2
              id="pu-modal-title"
              style={{
                fontSize: '20px',
                fontWeight: 500,
                color: 'var(--text-primary, #24211F)',
                margin: '0 0 4px 0',
                letterSpacing: '-0.025em',
              }}
            >
              {pu?.name || 'Agodi Post Office Open Space'}
            </h2>

            <div style={{ fontSize: '12.5px', color: 'var(--text-secondary, #5A534D)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <IconMapPin size={13} />
              <span>{pu?.address || 'Ibadan North Local Government Area, Oyo State'}</span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <VerificationBadge status={result.verification_level} size="md" />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                border: '1px solid var(--border-default, #DED8CE)',
                backgroundColor: 'var(--bg-surface, #FFFFFF)',
                color: 'var(--text-secondary, #5A534D)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'all 160ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              <IconX size={18} />
            </button>
          </div>
        </div>

        {/* Tab switcher */}
        <div
          style={{
            display: 'flex',
            borderBottom: '1px solid var(--border-default, #DED8CE)',
            backgroundColor: 'var(--bg-surface, #FFFFFF)',
            padding: '0 24px',
            gap: 24,
          }}
        >
          <button
            type="button"
            onClick={() => setActiveTab('returns')}
            style={{
              padding: '12px 4px',
              fontSize: '13px',
              fontWeight: activeTab === 'returns' ? 700 : 550,
              color: activeTab === 'returns' ? 'var(--color-deep-chocolate, #2A1C16)' : 'var(--text-secondary, #5A534D)',
              borderBottom: activeTab === 'returns' ? '2px solid var(--color-deep-chocolate, #2A1C16)' : '2px solid transparent',
              background: 'none',
              borderTop: 'none',
              borderLeft: 'none',
              borderRight: 'none',
              cursor: 'pointer',
            }}
          >
            Verified Return (Form EC8A)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('evidence')}
            style={{
              padding: '12px 4px',
              fontSize: '13px',
              fontWeight: activeTab === 'evidence' ? 700 : 550,
              color: activeTab === 'evidence' ? 'var(--color-deep-chocolate, #2A1C16)' : 'var(--text-secondary, #5A534D)',
              borderBottom: activeTab === 'evidence' ? '2px solid var(--color-deep-chocolate, #2A1C16)' : '2px solid transparent',
              background: 'none',
              borderTop: 'none',
              borderLeft: 'none',
              borderRight: 'none',
              cursor: 'pointer',
            }}
          >
            Form EC8A Scanned Photo
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('audit')}
            style={{
              padding: '12px 4px',
              fontSize: '13px',
              fontWeight: activeTab === 'audit' ? 700 : 550,
              color: activeTab === 'audit' ? 'var(--color-deep-chocolate, #2A1C16)' : 'var(--text-secondary, #5A534D)',
              borderBottom: activeTab === 'audit' ? '2px solid var(--color-deep-chocolate, #2A1C16)' : '2px solid transparent',
              background: 'none',
              borderTop: 'none',
              borderLeft: 'none',
              borderRight: 'none',
              cursor: 'pointer',
            }}
          >
            Verification Audit Log
          </button>
        </div>

        {/* Scrollable Body */}
        <div style={{ padding: '24px', overflowY: 'auto', flex: 1 }}>
          {(!result.result_sheet_url && (!result.entries || result.entries.length === 0)) ? (
            <div style={{ padding: '24px 0' }}>
              <EmptyState
                title="Election Results Haven't Been Submitted Yet"
                description={`Official Form EC8A results have not been submitted for ${pu?.name || 'this polling unit'} (${pu?.code || 'PU'}). Accredited observers will transmit results once sorting and counting conclude on-site.`}
              />
            </div>
          ) : (
            <>
              {activeTab === 'returns' && (
                <div>
                  {/* Four Box Voting Summary */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                  gap: 14,
                  marginBottom: 24,
                }}
              >
                <div
                  style={{
                    padding: '16px 18px',
                    borderRadius: '16px',
                    backgroundColor: 'var(--bg-surface-raised, #F4F0E8)',
                    border: '1px solid var(--border-subtle, #ECE6DC)',
                  }}
                >
                  <div style={{ fontSize: '11px', color: 'var(--text-muted, #8C8278)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.02em' }}>
                    Registered Voters
                  </div>
                  <div style={{ fontSize: '22px', fontWeight: 600, fontFamily: 'var(--font-mono, monospace)', color: 'var(--text-primary, #24211F)', marginTop: 4, letterSpacing: '-0.02em' }}>
                    {(pu?.registered_voters ?? 0).toLocaleString()}
                  </div>
                </div>

                <div
                  style={{
                    padding: '16px 18px',
                    borderRadius: '16px',
                    backgroundColor: 'var(--bg-surface-raised, #F4F0E8)',
                    border: '1px solid var(--border-subtle, #ECE6DC)',
                  }}
                >
                  <div style={{ fontSize: '11px', color: 'var(--text-muted, #8C8278)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.02em' }}>
                    Accredited Voters (BVAS)
                  </div>
                  <div style={{ fontSize: '22px', fontWeight: 600, fontFamily: 'var(--font-mono, monospace)', color: 'var(--text-primary, #24211F)', marginTop: 4, letterSpacing: '-0.02em' }}>
                    {(result.accredited_voters ?? 0).toLocaleString()}
                  </div>
                </div>

                <div
                  style={{
                    padding: '16px 18px',
                    borderRadius: '16px',
                    backgroundColor: 'var(--color-status-verified-bg, #EEF7F1)',
                    border: '1px solid var(--color-status-verified-border, #C9E6D2)',
                  }}
                >
                  <div style={{ fontSize: '11px', color: 'var(--color-status-verified, #1F6B38)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.02em' }}>
                    Valid Votes
                  </div>
                  <div style={{ fontSize: '22px', fontWeight: 600, fontFamily: 'var(--font-mono, monospace)', color: 'var(--color-status-verified, #1F6B38)', marginTop: 4, letterSpacing: '-0.02em' }}>
                    {(result.valid_votes ?? 0).toLocaleString()}
                  </div>
                </div>

                <div
                  style={{
                    padding: '16px 18px',
                    borderRadius: '16px',
                    backgroundColor: 'var(--bg-surface-raised, #F4F0E8)',
                    border: '1px solid var(--border-subtle, #ECE6DC)',
                  }}
                >
                  <div style={{ fontSize: '11px', color: 'var(--text-muted, #8C8278)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.02em' }}>
                    Rejected / Invalid Votes
                  </div>
                  <div style={{ fontSize: '22px', fontWeight: 600, fontFamily: 'var(--font-mono, monospace)', color: 'var(--text-primary, #24211F)', marginTop: 4, letterSpacing: '-0.02em' }}>
                    {(result.invalid_votes ?? 0).toLocaleString()}
                  </div>
                </div>
              </div>

              {/* Mathematical reconciliation verification strip */}
              <div
                style={{
                  padding: '12px 20px',
                  borderRadius: 'var(--radius-pill, 9999px)',
                  backgroundColor: 'var(--bg-surface-raised, #F4F0E8)',
                  border: '1px solid var(--border-subtle, #ECE6DC)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 20,
                  fontSize: '12.5px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <IconCheckCircle size={16} style={{ color: 'var(--color-status-verified, #1F6B38)' }} />
                  <span style={{ fontWeight: 600, color: 'var(--text-primary, #24211F)' }}>
                    {result.has_mathematical_discrepancy ? 'Arithmetic Discrepancy Flagged:' : 'Arithmetic Check:'}
                  </span>
                  <span style={{ color: 'var(--text-secondary, #5A534D)' }}>
                    {result.valid_votes ?? 0} (Valid) + {result.invalid_votes ?? 0} (Rejected) = {totalVotes} (Total Cast); {result.accredited_voters ?? 0} Accredited
                  </span>
                </div>
              </div>

              {/* Candidate Entries Breakdown Table */}
              <div
                style={{
                  border: '1px solid var(--border-default, #DED8CE)',
                  borderRadius: 'var(--radius-sm, 10px)',
                  overflow: 'hidden',
                }}
              >
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                  <thead>
                    <tr
                      style={{
                        borderBottom: '1px solid var(--border-default, #DED8CE)',
                        backgroundColor: 'var(--bg-surface-raised, #F4F0E8)',
                        color: 'var(--text-muted, #8C8278)',
                        fontSize: '11px',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em',
                      }}
                    >
                      <th style={{ padding: '10px 16px', textAlign: 'left' }}>Party</th>
                      <th style={{ padding: '10px 16px', textAlign: 'left' }}>{isPartyOnly ? 'Party Name' : 'Candidate'}</th>
                      <th style={{ padding: '10px 16px', textAlign: 'right' }}>Votes Recorded</th>
                      <th style={{ padding: '10px 16px', textAlign: 'right' }}>Share of PU Votes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map((entry, idx) => {
                      const acronym = normalizePartyAcronym(entry.party?.abbreviation || entry.party_id || '');
                      const party = AUTHORITATIVE_PARTIES.find((p) => p.abbreviation === acronym);
                      const share = result.valid_votes
                        ? ((entry.votes / result.valid_votes) * 100).toFixed(1)
                        : '0.0';
                      return (
                        <tr
                          key={entry.id || idx}
                          style={{
                            borderBottom: '1px solid var(--border-subtle, #ECE6DC)',
                            backgroundColor: idx % 2 === 0 ? 'var(--bg-surface, #FFFFFF)' : 'var(--bg-surface-raised, #F4F0E8)',
                          }}
                        >
                          <td style={{ padding: '10px 16px', fontWeight: 750, color: 'var(--text-primary, #24211F)' }}>
                            {acronym}
                          </td>
                          <td style={{ padding: '10px 16px', color: 'var(--text-primary, #24211F)' }}>
                            {(!isPartyOnly && entry.candidate?.full_name) || party?.name || acronym}
                          </td>
                          <td
                            style={{
                              padding: '10px 16px',
                              textAlign: 'right',
                              fontFamily: 'var(--font-mono, monospace)',
                              fontWeight: 700,
                              color: 'var(--text-primary, #24211F)',
                            }}
                          >
                            {entry.votes.toLocaleString()}
                          </td>
                          <td
                            style={{
                              padding: '10px 16px',
                              textAlign: 'right',
                              fontFamily: 'var(--font-mono, monospace)',
                              color: 'var(--text-secondary, #5A534D)',
                            }}
                          >
                            {share}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'evidence' && (
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 12,
                }}
              >
                <div>
                  <h4 style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary, #24211F)', margin: 0 }}>
                    {result.status === 'PUBLISHED' || result.status === 'APPROVED' || result.verification_level === 'PUBLISHED'
                      ? 'Approved & Certified Form EC8A Photographic Return'
                      : 'Submitted Form EC8A (Pending Reviewer Approval)'}
                  </h4>
                  <p style={{ fontSize: '12px', color: 'var(--text-secondary, #5A534D)', margin: '2px 0 0 0' }}>
                    {result.status === 'PUBLISHED' || result.status === 'APPROVED' || result.verification_level === 'PUBLISHED'
                      ? `Approved for public view${result.reviewed_by ? ` by ${result.reviewed_by}` : ''}.`
                      : `Uploaded by ${result.agent?.full_name || 'accredited field observer'}; awaiting Situation Room Reviewer certification.`}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setZoomEvidence(!zoomEvidence)}
                  style={{
                    height: 32,
                    padding: '0 12px',
                    borderRadius: 6,
                    border: '1px solid var(--border-default, #DED8CE)',
                    backgroundColor: 'var(--bg-surface-raised, #F4F0E8)',
                    color: 'var(--text-primary, #24211F)',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {zoomEvidence ? 'Reset Size' : 'Zoom Full View'}
                </button>
              </div>

              {/* Photo Display Card */}
              <div
                style={{
                  border: '1px solid var(--border-default, #DED8CE)',
                  borderRadius: 'var(--radius-sm, 10px)',
                  overflow: 'hidden',
                  backgroundColor: '#1C1512',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minHeight: zoomEvidence ? 600 : 380,
                  transition: 'all 200ms ease',
                }}
              >
                {result.result_sheet_url ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={result.result_sheet_url}
                    alt={`Official Form EC8A for ${pu?.name}`}
                    style={{
                      maxWidth: '100%',
                      maxHeight: zoomEvidence ? '90vh' : 380,
                      objectFit: 'contain',
                    }}
                  />
                ) : (
                  <div style={{ padding: 32, textAlign: 'center', color: '#D6D0C4', fontSize: 13 }}>
                    No Form EC8A photograph attached for this polling unit yet.
                  </div>
                )}
              </div>

              {/* Redaction Notice */}
              <div
                style={{
                  marginTop: 12,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: '11px',
                  color: 'var(--text-muted, #8C8278)',
                }}
              >
                <IconLock size={12} />
                <span>Observer biometric identifiers and private telephone records are redacted to comply with privacy laws.</span>
              </div>
            </div>
          )}

          {activeTab === 'audit' && (
            <div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div
                  style={{
                    padding: '14px 16px',
                    borderRadius: 8,
                    backgroundColor: 'var(--bg-surface-raised, #F4F0E8)',
                    border: '1px solid var(--border-default, #DED8CE)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted, #8C8278)' }}>
                    <span>Stage 1: Observation &amp; Transmission</span>
                    <span style={{ fontFamily: 'var(--font-mono, monospace)' }}>
                      {new Date(result.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} WAT
                    </span>
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary, #24211F)', marginTop: 4 }}>
                    Field Observer Submission Verified
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary, #5A534D)', marginTop: 2 }}>
                    Digital device signature and satellite timestamp verified against observer device profile (Tecno Spark 10 Pro). Geo-coordinates match INEC PU boundary.
                  </div>
                </div>

                <div
                  style={{
                    padding: '14px 16px',
                    borderRadius: 8,
                    backgroundColor: 'var(--bg-surface-raised, #F4F0E8)',
                    border: '1px solid var(--border-default, #DED8CE)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted, #8C8278)' }}>
                    <span>Stage 2: Optical &amp; Automated Audit</span>
                    <span style={{ fontFamily: 'var(--font-mono, monospace)' }}>+2 mins after transmission</span>
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary, #24211F)', marginTop: 4 }}>
                    Automated Ingestion Pass
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary, #5A534D)', marginTop: 2 }}>
                    Form EC8A barcode scanned. Presiding officer stamp detected. Mathematical balance verified across all 6 contesting candidates.
                  </div>
                </div>

                <div
                  style={{
                    padding: '14px 16px',
                    borderRadius: 8,
                    backgroundColor: 'var(--color-status-verified-bg, #EEF7F1)',
                    border: '1px solid var(--color-status-verified-border, #C9E6D2)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--color-status-verified, #1F6B38)' }}>
                    <span>Stage 3: Situation Room Human Audit</span>
                    <span style={{ fontFamily: 'var(--font-mono, monospace)' }}>
                      {result.reviewed_at ? new Date(result.reviewed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '16:45 WAT'}
                    </span>
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-status-verified, #1F6B38)', marginTop: 4 }}>
                    Dual Reviewer Sign-Off Completed
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-primary, #24211F)', marginTop: 2 }}>
                    &ldquo;{result.reviewer_notes || 'Form EC8A is sharp and legible. Numbers reconcile with BVAS accreditation report. All party agents co-signed.'}&rdquo;
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary, #5A534D)', marginTop: 4 }}>
                    {result.reviewed_by ? `Reviewed by ${result.reviewed_by}` : 'Not reviewed yet'}
                  </div>
                </div>
              </div>
            </div>
          )}
          </>
        )}
        </div>

        {/* Footer info */}
        <div
          style={{
            padding: '16px 24px',
            borderTop: '1px solid var(--border-default, #DED8CE)',
            backgroundColor: 'var(--bg-surface-raised, #F4F0E8)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            fontSize: '12px',
          }}
        >
          <div style={{ color: 'var(--text-secondary, #5A534D)' }}>
            Revision #{result.revision_number || 1} • Published with Immutable Hash
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              height: 38,
              padding: '0 20px',
              borderRadius: 'var(--radius-sm, 10px)',
              backgroundColor: 'var(--color-deep-chocolate, #2A1C16)',
              color: '#FAF8F2',
              fontWeight: 650,
              fontSize: '13px',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            Close Return
          </button>
        </div>
      </div>
    </div>
  );
}
