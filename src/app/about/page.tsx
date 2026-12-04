'use client';

export const revalidate = 60;

import React from 'react';
import { PublicHeader } from '@/components/public/PublicHeader';
import { PublicFooter } from '@/components/public/PublicFooter';
import { IconLock } from '@/components/common/Icons';

export default function AboutPage() {
  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--bg-canvas, #FAF8F2)',
        color: 'var(--text-primary, #24211F)',
        fontFamily: 'var(--font-sans, system-ui, sans-serif)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <PublicHeader />

      <main style={{ flex: 1, padding: 'clamp(40px, 6vw, 72px) 20px 80px' }}>
        <div style={{ maxWidth: 960, margin: '0 auto' }}>
          {/* Header */}
          <div style={{ marginBottom: 44 }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: '4px 12px',
                borderRadius: 9999,
                backgroundColor: 'rgba(201, 154, 39, 0.1)',
                border: '1px solid rgba(201, 154, 39, 0.25)',
                fontSize: '11px',
                fontWeight: 600,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                color: 'var(--color-mustard, #C99A27)',
                marginBottom: 14,
              }}
            >
              Independent Civil Society Oversight
            </div>
            <h1
              style={{
                fontSize: 'clamp(2rem, 3.4vw, 3rem)',
                fontWeight: 400,
                color: 'var(--text-primary, #24211F)',
                margin: '0 0 16px 0',
                letterSpacing: '-0.025em',
                lineHeight: 1.15,
              }}
            >
              About the Monitoring Mission
            </h1>
            <p
              style={{
                fontSize: '16px',
                lineHeight: 1.6,
                color: 'var(--text-secondary, #5A534D)',
                maxWidth: 720,
                margin: 0,
              }}
            >
              A non-partisan election observation coalition dedicated to verifiable transparency and evidence-based democracy across Oyo State, Nigeria.
            </p>
          </div>

          {/* Mission Charter Card */}
          <div
            style={{
              backgroundColor: 'var(--bg-surface, #FFFFFF)',
              border: '1px solid #ECE6DC',
              borderRadius: 'var(--radius-xl, 24px)',
              padding: '36px 32px',
              marginBottom: 32,
              boxShadow: '0 1px 3px rgba(42, 28, 22, 0.03), 0 6px 16px -8px rgba(42, 28, 22, 0.05)',
            }}
          >
            <h2 style={{ fontSize: '22px', fontWeight: 500, letterSpacing: '-0.025em', color: 'var(--text-primary, #24211F)', margin: '0 0 14px 0' }}>
              Our Non-Partisan Charter
            </h2>
            <p style={{ fontSize: '14px', lineHeight: 1.7, color: 'var(--text-secondary, #5A534D)', margin: '0 0 16px 0' }}>
              The Oyo State Independent Election Monitoring Platform operates under a strict neutrality charter. We do not endorse candidates, political parties, or campaigns. Our sole allegiance is to the integrity of the ballot and the constitutional rights of the citizens of Oyo State.
            </p>
            <p style={{ fontSize: '14px', lineHeight: 1.7, color: 'var(--text-secondary, #5A534D)', margin: 0 }}>
              By deploying verified observers to polling units and capturing high-resolution Form EC8A returns at the point of counting, we create a public ledger that deters malpractice, informs election tribunals, and protects democratic accountability.
            </p>
          </div>

          {/* Data Protection & Observer Privacy */}
          <div
            id="privacy"
            style={{
              backgroundColor: 'var(--bg-surface, #FFFFFF)',
              border: '1px solid #ECE6DC',
              borderRadius: 'var(--radius-xl, 24px)',
              padding: '36px 32px',
              marginBottom: 32,
              boxShadow: '0 1px 3px rgba(42, 28, 22, 0.03), 0 6px 16px -8px rgba(42, 28, 22, 0.05)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <IconLock size={20} style={{ color: 'var(--color-mustard, #C99A27)' }} />
              <h2 style={{ fontSize: '22px', fontWeight: 500, letterSpacing: '-0.025em', color: 'var(--text-primary, #24211F)', margin: 0 }}>
                Data Protection &amp; Observer Privacy
              </h2>
            </div>
            <p style={{ fontSize: '14px', lineHeight: 1.7, color: 'var(--text-secondary, #5A534D)', margin: '0 0 16px 0' }}>
              Field observers operating in high-tension environments require ironclad digital security. Our platform enforces strict privacy measures:
            </p>
            <ul style={{ paddingLeft: 20, margin: 0, fontSize: '13px', lineHeight: 1.7, color: 'var(--text-secondary, #5A534D)' }}>
              <li><strong>Personal Identifiers Redacted:</strong> Observer names, personal phone numbers, and biometric check-in photos are cryptographically quarantined and never exposed on public pages.</li>
              <li><strong>Device Telemetry Protection:</strong> IMEI numbers and IMSI data are hashed using salted cryptographic keys.</li>
              <li><strong>Secure Operations Infrastructure:</strong> Internal dispatch alerts and sensitive incident reports are accessible only to authorized Verification Operations personnel with multi-factor authentication.</li>
            </ul>
          </div>

          {/* Contact Operations Hub */}
          <div
            id="contact"
            style={{
              backgroundColor: 'var(--color-deep-chocolate, #2A1C16)',
              color: '#FAF8F2',
              borderRadius: 'var(--radius-xl, 24px)',
              padding: '36px 32px',
              marginBottom: 36,
              boxShadow: '0 8px 24px -12px rgba(42, 28, 22, 0.3)',
            }}
          >
            <h2 style={{ fontSize: '22px', fontWeight: 500, letterSpacing: '-0.025em', color: '#FAF8F2', margin: '0 0 12px 0' }}>
              Central Operations Hub Contact
            </h2>
            <p style={{ fontSize: '14px', lineHeight: 1.6, color: '#B8AFA6', margin: '0 0 24px 0' }}>
              Accredited civil society partners, media desks, and election observation groups may coordinate directly with our central operations dispatch team in Ibadan.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 20 }}>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--color-muted-mustard, #E2C675)', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                  Operations Hub Base
                </div>
                <div style={{ fontSize: '13px', color: '#FAF8F2', marginTop: 6, lineHeight: 1.5 }}>
                  Secretariat Corridor, Agodi, Ibadan, Oyo State, Nigeria
                </div>
              </div>

              <div>
                <div style={{ fontSize: '11px', color: 'var(--color-muted-mustard, #E2C675)', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                  Official Email
                </div>
                <div style={{ fontSize: '13px', color: '#FAF8F2', marginTop: 6, fontFamily: 'var(--font-mono, monospace)' }}>
                  operations.hub@oyomonitor.org
                </div>
              </div>

              <div>
                <div style={{ fontSize: '11px', color: 'var(--color-muted-mustard, #E2C675)', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                  Observer Verification Desk
                </div>
                <div style={{ fontSize: '13px', color: '#FAF8F2', marginTop: 6, fontFamily: 'var(--font-mono, monospace)' }}>
                  verification.desk@oyomonitor.org
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
