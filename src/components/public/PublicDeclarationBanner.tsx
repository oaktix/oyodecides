'use client';

import React from 'react';
import { DeclarationAnalysis } from '@/lib/results/declaration-engine';
import {
  IconCheckCircle,
  IconClock,
  IconBarChart2,
  IconShield,
  IconLayers,
} from '@/components/common/Icons';

interface PublicDeclarationBannerProps {
  analysis: DeclarationAnalysis | null;
  onAdminDeclareClick?: () => void;
  onAdminToggleAllReturned?: () => void;
  isAdmin?: boolean;
}

export function PublicDeclarationBanner({
  analysis,
  onAdminDeclareClick,
  onAdminToggleAllReturned,
  isAdmin = false,
}: PublicDeclarationBannerProps) {
  if (!analysis) return null;

  const {
    status,
    statusBadgeText,
    headline,
    subheadline,
    isAllReturned,
    isDeclared,
    leadingCandidate,
    runnerUp,
    marginOfLead,
    coveragePercentage,
    pusReporting,
    totalEligiblePUs,
    remainingPUs,
    explanation,
  } = analysis;

  const isAwaitingReturns = pusReporting === 0 || leadingCandidate.verifiedVotes === 0;

  // Visual Theme configuration based on status
  const theme = isAwaitingReturns
    ? {
        border: '1px solid #ECE6DC',
        bg: 'linear-gradient(135deg, #FAF8F2 0%, #FFFFFF 100%)',
        badgeBg: 'rgba(201, 154, 39, 0.12)',
        badgeText: 'var(--color-mustard, #C99A27)',
        badgeBorder: 'rgba(201, 154, 39, 0.25)',
        leadIcon: IconClock,
        accentColor: 'var(--color-mustard, #C99A27)',
        tag: 'COLLATION STANDBY',
      }
    : {
        DECLARED_WINNER: {
          border: '2px solid #16A34A',
          bg: 'linear-gradient(135deg, #F0FDF4 0%, #FFFFFF 100%)',
          badgeBg: '#DCFCE7',
          badgeText: '#15803D',
          badgeBorder: '#86EFAC',
          leadIcon: IconCheckCircle,
          accentColor: '#16A34A',
          tag: 'OFFICIAL INSPEC & CERTIFIED RETURN',
        },
        WON_NOT_DECLARED: {
          border: '2px solid #D97706',
          bg: 'linear-gradient(135deg, #FFFBEB 0%, #FFFFFF 100%)',
          badgeBg: '#FEF3C7',
          badgeText: '#B45309',
          badgeBorder: '#FCD34D',
          leadIcon: IconClock,
          accentColor: '#D97706',
          tag: 'ALL 100% UNITS RETURNED • WON TALLY',
        },
        PROJECTED_WINNER: {
          border: '2px solid #0284C7',
          bg: 'linear-gradient(135deg, #F0F9FF 0%, #FFFFFF 100%)',
          badgeBg: '#E0F2FE',
          badgeText: '#0369A1',
          badgeBorder: '#BAE6FD',
          leadIcon: IconBarChart2,
          accentColor: '#0284C7',
          tag: 'MATHEMATICAL PROJECTION',
        },
        LEADING: {
          border: '1px solid #ECE6DC',
          bg: 'linear-gradient(135deg, #FAF8F2 0%, #FFFFFF 100%)',
          badgeBg: '#F3E8FF',
          badgeText: '#7E22CE',
          badgeBorder: '#E9D5FF',
          leadIcon: IconLayers,
          accentColor: '#7E22CE',
          tag: 'RACE IN PROGRESS',
        },
      }[status];

  const LeadIcon = theme.leadIcon;
  const partyColor = leadingCandidate.partyAcronym === 'APC'
    ? '#0284C7'
    : leadingCandidate.partyAcronym === 'PDP'
    ? '#15803D'
    : leadingCandidate.partyAcronym === 'A'
    ? '#D97706'
    : leadingCandidate.partyAcronym === 'LP'
    ? '#DC2626'
    : '#1E40AF';

  return (
    <div
      style={{
        borderRadius: 22,
        border: theme.border,
        background: theme.bg,
        padding: '24px 28px',
        boxShadow: '0 8px 24px -4px rgba(42, 28, 22, 0.08)',
        marginBottom: 28,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Top Banner Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 12px',
              borderRadius: 9999,
              backgroundColor: theme.badgeBg,
              color: theme.badgeText,
              border: `1px solid ${theme.badgeBorder}`,
              fontSize: '11px',
              fontWeight: 800,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
            }}
          >
            <LeadIcon size={14} />
            <span>{isAwaitingReturns ? 'AWAITING RETURNS' : statusBadgeText}</span>
          </span>

          <span
            style={{
              fontSize: '11px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: 'var(--text-muted, #8C8278)',
            }}
          >
            {theme.tag}
          </span>
        </div>

        {/* Polling unit return rate indicator */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span
            className="font-mono"
            style={{
              fontSize: '12px',
              fontWeight: 700,
              color: isAllReturned ? '#15803D' : 'var(--text-secondary, #5A534D)',
            }}
          >
            {isAllReturned ? '100% of Units Returned' : `${coveragePercentage}% Reported (${pusReporting.toLocaleString()} / ${totalEligiblePUs.toLocaleString()} PUs)`}
          </span>
        </div>
      </div>

      {/* Main Candidate Headline & Identity */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 16,
          paddingBottom: 16,
          borderBottom: '1px solid rgba(236, 230, 220, 0.8)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          {/* Party Avatar / Candidate Badge */}
          {isAwaitingReturns ? (
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: 14,
                backgroundColor: 'rgba(201, 154, 39, 0.12)',
                color: 'var(--color-mustard, #C99A27)',
                border: '1px solid rgba(201, 154, 39, 0.25)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <IconClock size={24} />
            </div>
          ) : (
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: 14,
                backgroundColor: partyColor,
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '17px',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.12)',
                flexShrink: 0,
              }}
            >
              {leadingCandidate.partyAcronym}
            </div>
          )}

          <div>
            <h2
              style={{
                margin: 0,
                fontSize: 'clamp(1.25rem, 2vw, 1.6rem)',
                fontWeight: 700,
                letterSpacing: '-0.02em',
                color: 'var(--text-primary, #24211F)',
              }}
            >
              {headline}
            </h2>
            <div style={{ fontSize: '13px', color: 'var(--text-secondary, #5A534D)', marginTop: 2 }}>
              {subheadline}
            </div>
          </div>
        </div>

        {/* Admin Action Trigger (If Admin viewing or on Situation Room) */}
        {isAdmin && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {onAdminToggleAllReturned && (
              <button
                type="button"
                onClick={onAdminToggleAllReturned}
                style={{
                  height: 36,
                  padding: '0 12px',
                  borderRadius: 9999,
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #ECE6DC',
                  fontSize: '11.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  color: 'var(--text-secondary)',
                }}
              >
                {isAllReturned ? 'Simulate In-Progress (84%)' : 'Simulate 100% PUs Returned'}
              </button>
            )}

            {onAdminDeclareClick && (
              <button
                type="button"
                onClick={onAdminDeclareClick}
                style={{
                  height: 36,
                  padding: '0 16px',
                  borderRadius: 9999,
                  backgroundColor: isDeclared ? '#FEF2F2' : '#15803D',
                  color: isDeclared ? '#DC2626' : '#FFFFFF',
                  border: isDeclared ? '1px solid #FCA5A5' : 'none',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  boxShadow: '0 2px 6px rgba(0,0,0,0.1)',
                }}
              >
                {isDeclared ? '✕ Revoke Declaration' : '⚡ Click to Declare Winner'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Numerical Metrics Summary Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: 16,
          paddingTop: 16,
        }}
      >
        {isAwaitingReturns ? (
          <>
            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted, #8C8278)', textTransform: 'uppercase', fontWeight: 600 }}>
                Collation Status
              </div>
              <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)', marginTop: 2 }}>
                Standby Mode
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                Awaiting PU field returns
              </div>
            </div>

            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted, #8C8278)', textTransform: 'uppercase', fontWeight: 600 }}>
                Verified Votes Cast
              </div>
              <div className="font-mono" style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', marginTop: 2 }}>
                0
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                Share: <strong>0.0%</strong> of Valid Votes
              </div>
            </div>

            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted, #8C8278)', textTransform: 'uppercase', fontWeight: 600 }}>
                Margin of Victory / Lead
              </div>
              <div className="font-mono" style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-muted, #8C8278)', marginTop: 2 }}>
                —
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                No returns received yet
              </div>
            </div>

            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted, #8C8278)', textTransform: 'uppercase', fontWeight: 600 }}>
                Reporting Coverage
              </div>
              <div className="font-mono" style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', marginTop: 2 }}>
                0.0%
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                {totalEligiblePUs.toLocaleString()} PUs outstanding
              </div>
            </div>
          </>
        ) : (
          <>
            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted, #8C8278)', textTransform: 'uppercase', fontWeight: 600 }}>
                {status === 'DECLARED_WINNER' ? 'Certified Winner' : 'Leading Candidate'}
              </div>
              <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)', marginTop: 2 }}>
                {leadingCandidate.candidateName}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                Party: <strong>{leadingCandidate.partyName}</strong> ({leadingCandidate.partyAcronym})
              </div>
            </div>

            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted, #8C8278)', textTransform: 'uppercase', fontWeight: 600 }}>
                Verified Votes Cast
              </div>
              <div className="font-mono" style={{ fontSize: '18px', fontWeight: 800, color: theme.accentColor, marginTop: 2 }}>
                {leadingCandidate.verifiedVotes.toLocaleString()}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                Share: <strong>{leadingCandidate.percentageShare}%</strong> of Valid Votes
              </div>
            </div>

            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted, #8C8278)', textTransform: 'uppercase', fontWeight: 600 }}>
                Margin of Victory / Lead
              </div>
              <div className="font-mono" style={{ fontSize: '18px', fontWeight: 800, color: '#1E40AF', marginTop: 2 }}>
                +{marginOfLead.toLocaleString()}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                {runnerUp ? `Ahead of ${runnerUp.candidateName} (${runnerUp.partyAcronym})` : 'Undisputed lead'}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted, #8C8278)', textTransform: 'uppercase', fontWeight: 600 }}>
                Reporting Coverage
              </div>
              <div className="font-mono" style={{ fontSize: '18px', fontWeight: 800, color: isAllReturned ? '#15803D' : 'var(--text-primary)', marginTop: 2 }}>
                {coveragePercentage}%
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                {isAllReturned ? 'All 33 LGAs complete' : `${remainingPUs.toLocaleString()} PUs outstanding`}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Explanatory Legal / Audit Footer */}
      <div
        style={{
          marginTop: 14,
          paddingTop: 12,
          borderTop: '1px dashed rgba(236, 230, 220, 0.9)',
          fontSize: '12px',
          color: 'var(--text-secondary, #5A534D)',
          lineHeight: 1.45,
        }}
      >
        <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Statutory Notice: </span>
        {explanation}
      </div>
    </div>
  );
}

