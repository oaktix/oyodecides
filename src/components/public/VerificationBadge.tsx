'use client';

import React from 'react';
import { PublicVerificationStatus } from '@/types';
import {
  IconCheckCircle,
  IconClock,
  IconAlertTriangle,
  IconShield,
  IconFileText,
  IconXCircle,
  IconBarChart2,
} from '@/components/common/Icons';

interface VerificationBadgeProps {
  status: PublicVerificationStatus | string;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
  className?: string;
}

export function VerificationBadge({
  status,
  size = 'md',
  showIcon = true,
  className = '',
}: VerificationBadgeProps) {
  // Normalize status
  const normalized = (status || '').toUpperCase().replace(/[\s-]/g, '_');

  let label = 'Reported';
  let bg = 'var(--bg-surface-raised)';
  let color = 'var(--text-secondary)';
  let border = 'var(--border-default)';
  let IconComponent = IconClock;

  switch (normalized) {
    case 'ORGANISATION_VERIFIED':
    case 'VERIFIED':
      label = 'Organisation-Verified';
      bg = 'var(--color-status-verified-bg, #EEF7F1)';
      color = 'var(--color-status-verified, #1F6B38)';
      border = 'var(--color-status-verified-border, #C9E6D2)';
      IconComponent = IconCheckCircle;
      break;

    case 'PROJECTED_WINNER':
    case 'PROJECTED':
      label = 'Projected Winner';
      bg = '#E0F2FE';
      color = '#0369A1';
      border = '#BAE6FD';
      IconComponent = IconBarChart2;
      break;

    case 'WON_NOT_DECLARED':
    case 'WON':
      label = 'Won (Awaiting Declaration)';
      bg = '#FEF3C7';
      color = '#B45309';
      border = '#FCD34D';
      IconComponent = IconClock;
      break;

    case 'DECLARED_WINNER':
    case 'DECLARED':
    case 'OFFICIALLY_DECLARED':
    case 'OFFICIAL':
      label = 'Officially Declared Winner';
      bg = '#DCFCE7';
      color = '#15803D';
      border = '#86EFAC';
      IconComponent = IconCheckCircle;
      break;

    case 'UNDER_REVIEW':
    case 'SYSTEM_VERIFIED':
      label = 'Under Review';
      bg = 'var(--color-status-review-bg, #FFFBEB)';
      color = 'var(--color-status-review, #B45309)';
      border = 'var(--color-status-review-border, #FDE68A)';
      IconComponent = IconClock;
      break;

    case 'DISCREPANCY_DETECTED':
    case 'DISCREPANCY':
    case 'CRITICAL':
      label = 'Discrepancy Detected';
      bg = 'var(--color-status-critical-bg, #FDF2F2)';
      color = 'var(--color-status-critical, #9E2A2B)';
      border = 'var(--color-status-critical-border, #F5C6C7)';
      IconComponent = IconAlertTriangle;
      break;

    case 'EVIDENCE_UNAVAILABLE':
      label = 'Evidence Unavailable';
      bg = 'var(--color-status-inactive-bg, #F0ECE5)';
      color = 'var(--color-status-inactive, #595550)';
      border = 'var(--border-default)';
      IconComponent = IconFileText;
      break;

    case 'NO_REPORT_RECEIVED':
    case 'PENDING':
      label = 'No Report Received';
      bg = 'transparent';
      color = 'var(--text-muted, #5A534D)';
      border = 'var(--border-subtle, #ECE6DC)';
      IconComponent = IconXCircle;
      break;

    case 'REPORTED':
    default:
      label = 'Observer Reported';
      bg = 'var(--bg-surface-raised, #F4F0E8)';
      color = 'var(--text-secondary, #5A534D)';
      border = 'var(--border-default, #DED8CE)';
      IconComponent = IconClock;
      break;
  }

  const paddingStyle =
    size === 'sm'
      ? '3px 8px'
      : size === 'lg'
      ? '6px 14px'
      : '4px 10px';

  const fontStyle =
    size === 'sm'
      ? { fontSize: '11px', fontWeight: 600 }
      : size === 'lg'
      ? { fontSize: '13px', fontWeight: 650 }
      : { fontSize: '12px', fontWeight: 600 };

  const iconSize = size === 'sm' ? 12 : size === 'lg' ? 15 : 13;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full ${className}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        padding: paddingStyle,
        backgroundColor: bg,
        color: color,
        border: `1px solid ${border}`,
        borderRadius: '9999px',
        lineHeight: 1.2,
        letterSpacing: '0.01em',
        whiteSpace: 'nowrap',
        ...fontStyle,
      }}
      role="status"
      aria-label={`Verification status: ${label}`}
    >
      {showIcon && <IconComponent size={iconSize} style={{ flexShrink: 0 }} />}
      <span>{label}</span>
    </span>
  );
}
