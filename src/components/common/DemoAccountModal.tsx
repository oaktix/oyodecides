'use client';

import React from 'react';
import { UserRole, DemoAccount } from '@/types';
import { DEMO_ACCOUNTS } from '@/data/oyo-data';
import {
  IconX,
  IconCheck,
  IconShield,
  IconUsers,
  IconEye,
  IconBarChart2,
  IconSettings,
  IconAlertTriangle,
  IconLock
} from './Icons';

interface DemoAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRole: UserRole;
  onSelectAccount: (account: DemoAccount) => void;
}

export function DemoAccountModal({
  isOpen,
  onClose,
  currentRole,
  onSelectAccount
}: DemoAccountModalProps) {
  if (!isOpen) return null;

  const roleIcons: Record<string, React.ComponentType<{ size?: number; style?: React.CSSProperties }>> = {
    FIELD_AGENT: IconShield,
    SUPERVISOR: IconUsers,
    REVIEWER: IconEye,
    OWNER: IconBarChart2,
    SUPER_ADMIN: IconSettings,
  };

  return (
    <div className="drawer-overlay" style={{ zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
      <div
        className="card animate-fade-in"
        role="dialog"
        aria-modal="true"
        aria-labelledby="demo-accounts-title"
        style={{
          width: '100%',
          maxWidth: 960,
          maxHeight: '90vh',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-overlay)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          zIndex: 310,
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '20px 24px',
            borderBottom: '1px solid var(--border-default)',
            background: 'var(--color-deep-chocolate)',
            color: '#FAF8F2',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div style={{ fontSize: '11px', color: 'var(--color-muted-mustard)', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              Independent Verification Infrastructure • Oyo State 2027
            </div>
            <h2 id="demo-accounts-title" style={{ fontSize: '1.25rem', fontWeight: 800, marginTop: 4, letterSpacing: '-0.02em', color: '#FAF8F2' }}>
              Operational Demo Accounts &amp; Differentiated Capabilities
            </h2>
            <div style={{ fontSize: '12.5px', color: '#B8AFA6', marginTop: 4 }}>
              As an internal verification platform without public pages, each operational persona has strictly differentiated capability boundaries.
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-ghost btn-icon"
            aria-label="Close dialog"
            style={{ color: '#FAF8F2', width: 36, height: 36 }}
          >
            <IconX size={20} />
          </button>
        </div>

        {/* Modal Content - Scrollable Grid of 5 accounts */}
        <div style={{ padding: '20px 24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
            {DEMO_ACCOUNTS.map((account) => {
              const isCurrent = currentRole === account.role;
              const Icon = roleIcons[account.role] || IconShield;

              return (
                <div
                  key={account.id}
                  style={{
                    border: isCurrent ? '2px solid var(--color-mustard)' : '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-md)',
                    background: isCurrent ? 'var(--color-warm-surface)' : 'var(--bg-surface)',
                    padding: '18px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    boxShadow: isCurrent ? 'var(--shadow-card-hover)' : 'var(--shadow-card)',
                    transition: 'all var(--transition-fast)',
                    position: 'relative',
                  }}
                >
                  {isCurrent && (
                    <div
                      style={{
                        position: 'absolute',
                        top: 12,
                        right: 12,
                        background: 'var(--color-mustard)',
                        color: 'var(--color-deep-chocolate)',
                        fontSize: '10px',
                        fontWeight: 800,
                        padding: '3px 8px',
                        borderRadius: 'var(--radius-xs)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em',
                      }}
                    >
                      Active Persona
                    </div>
                  )}

                  <div>
                    {/* Header line with role icon & name */}
                    <div className="flex items-center gap-3">
                      <div
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: 'var(--radius-sm)',
                          background: isCurrent ? 'var(--color-deep-chocolate)' : 'var(--bg-surface-sunken)',
                          color: isCurrent ? 'var(--color-mustard)' : 'var(--color-chocolate)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <Icon size={20} />
                      </div>
                      <div>
                        <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.2 }}>
                          {account.name}
                        </div>
                        <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-warm-brown)', marginTop: 2 }}>
                          {account.title}
                        </div>
                      </div>
                    </div>

                    {/* Operational Station & Email */}
                    <div style={{ margin: '14px 0 12px 0', padding: '10px 12px', background: 'var(--bg-canvas)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)', fontSize: '12px' }}>
                      <div style={{ fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span>📍 {account.jurisdiction}</span>
                      </div>
                      <div style={{ color: 'var(--text-muted)', marginTop: 4, fontSize: '11px' }}>
                        Device: {account.deviceInfo}
                      </div>
                    </div>

                    {/* Allowed Capabilities */}
                    <div style={{ marginBottom: 12 }}>
                      <div style={{ fontSize: '10.5px', textTransform: 'uppercase', fontWeight: 800, color: 'var(--color-status-verified)', letterSpacing: '0.04em', marginBottom: 6 }}>
                        ✓ Permitted Capabilities ({account.allowedCapabilities?.length || 0})
                      </div>
                      <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 5 }}>
                        {(account.allowedCapabilities || []).map((cap, idx) => (
                          <li key={idx} style={{ fontSize: '11.5px', color: 'var(--text-primary)', display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                            <span style={{ color: 'var(--color-status-verified)', fontWeight: 800, flexShrink: 0, marginTop: 1 }}>✓</span>
                            <span>{cap}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Restricted Boundaries */}
                    <div>
                      <div style={{ fontSize: '10.5px', textTransform: 'uppercase', fontWeight: 800, color: 'var(--color-status-critical)', letterSpacing: '0.04em', marginBottom: 6 }}>
                        ✕ Role Restrictions ({account.restrictedCapabilities?.length || 0})
                      </div>
                      <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 5 }}>
                        {(account.restrictedCapabilities || []).map((rest, idx) => (
                          <li key={idx} style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                            <span style={{ color: 'var(--color-status-critical)', fontWeight: 800, flexShrink: 0, marginTop: 1 }}>✕</span>
                            <span>{rest}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Switch button */}
                  <div style={{ marginTop: 16, paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
                    <button
                      type="button"
                      disabled={isCurrent}
                      onClick={() => {
                        onSelectAccount(account);
                        onClose();
                      }}
                      className={isCurrent ? 'btn btn-secondary' : 'btn btn-primary'}
                      style={{ width: '100%', height: 40, fontSize: '13px', fontWeight: 700 }}
                    >
                      {isCurrent ? 'Currently Logged In' : `Switch to ${account.name.split(' ')[0]}`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Modal Footer */}
        <div
          style={{
            padding: '14px 24px',
            borderTop: '1px solid var(--border-default)',
            background: 'var(--bg-canvas)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '12px',
            color: 'var(--text-secondary)',
          }}
        >
          <div>
            <strong>Architecture Notice:</strong> Roles are enforced application-side across separate demo accounts without database RLS gating.
          </div>
          <button type="button" onClick={onClose} className="btn btn-secondary" style={{ height: 36, padding: '0 16px' }}>
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}
