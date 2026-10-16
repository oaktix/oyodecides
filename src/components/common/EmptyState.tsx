'use client';

import React from 'react';
import Link from 'next/link';
import { IconFileText, IconSearch, IconCheckCircle } from '@/components/common/Icons';

export interface EmptyStateProps {
  icon?: any;
  title: string;
  description: string;
  actionText?: string;
  onActionClick?: () => void;
  actionHref?: string;
  secondaryText?: string;
  onSecondaryClick?: () => void;
  compact?: boolean;
}

export function EmptyState({
  icon: IconComponent = IconFileText,
  title,
  description,
  actionText,
  onActionClick,
  actionHref,
  secondaryText,
  onSecondaryClick,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className="card animate-fade-in"
      style={{
        padding: compact ? '28px 20px' : '48px 24px',
        textAlign: 'center',
        background: 'var(--bg-surface)',
        border: '1px dashed var(--border-default)',
        borderRadius: 'var(--radius-lg, 16px)',
        margin: '12px 0',
      }}
    >
      <div
        style={{
          width: compact ? 44 : 56,
          height: compact ? 44 : 56,
          borderRadius: '50%',
          backgroundColor: 'rgba(201, 154, 39, 0.1)',
          color: 'var(--color-mustard, #C99A27)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 14px',
        }}
      >
        <IconComponent size={compact ? 22 : 28} />
      </div>

      <h3
        style={{
          fontSize: compact ? '1.1rem' : '1.25rem',
          fontWeight: 700,
          color: 'var(--text-primary)',
          margin: '0 0 6px 0',
          letterSpacing: '-0.015em',
        }}
      >
        {title}
      </h3>

      <p
        style={{
          fontSize: '13px',
          color: 'var(--text-secondary)',
          maxWidth: 440,
          margin: '0 auto 18px',
          lineHeight: 1.5,
        }}
      >
        {description}
      </p>

      {(actionText || secondaryText) && (
        <div className="flex items-center justify-center gap-2 flex-wrap">
          {actionHref && actionText && (
            <Link
              href={actionHref}
              className="btn btn-primary btn-sm"
              style={{ minHeight: 38, padding: '0 18px', fontWeight: 700 }}
            >
              {actionText}
            </Link>
          )}

          {!actionHref && actionText && onActionClick && (
            <button
              type="button"
              onClick={onActionClick}
              className="btn btn-primary btn-sm"
              style={{ minHeight: 38, padding: '0 18px', fontWeight: 700 }}
            >
              {actionText}
            </button>
          )}

          {secondaryText && onSecondaryClick && (
            <button
              type="button"
              onClick={onSecondaryClick}
              className="btn btn-secondary btn-sm"
              style={{ minHeight: 38, padding: '0 16px' }}
            >
              {secondaryText}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
