'use client';

import React from 'react';
import Link from 'next/link';
import { VerificationBadge } from './VerificationBadge';
import { SpotlightCard, RollingNumber } from '@/components/common/ReactBits';
import {
  IconCheckCircle,
  IconFileText,
  IconArrowRight,
} from '@/components/common/Icons';

export function HeroResultsPreview() {
  return (
    <SpotlightCard
      spotlightColor="rgba(201, 154, 39, 0.16)"
      spotlightRadius={420}
      borderRadius="var(--radius-md, 16px)"
      borderColor="var(--border-default, #DED8CE)"
      style={{
        boxShadow: 'var(--shadow-console, 0 30px 60px -30px rgba(42, 28, 22, 0.35))',
      }}
    >
      {/* Top Ledger Bar */}
      <div
        style={{
          padding: '14px 20px',
          borderBottom: '1px solid var(--border-default, #DED8CE)',
          backgroundColor: 'var(--color-deep-chocolate, #2A1C16)',
          color: '#FAF8F2',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              backgroundColor: 'var(--color-mustard, #C99A27)',
            }}
          />
          <span style={{ fontSize: '13px', fontWeight: 700, letterSpacing: '-0.01em' }}>
            Live Audit Ledger • Oyo State 2027
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span
            style={{
              fontSize: '11px',
              fontFamily: 'var(--font-mono, monospace)',
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
              padding: '2px 8px',
              borderRadius: 4,
              color: 'var(--color-muted-mustard, #E2C675)',
            }}
          >
            33 LGAs • 4,783 PUs
          </span>
          <VerificationBadge status="ORGANISATION_VERIFIED" size="sm" />
        </div>
      </div>

      {/* 4-Metric Grid (Real Platform Numbers from Situation Room) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
          gap: 1,
          backgroundColor: 'var(--border-subtle, #ECE6DC)',
          borderBottom: '1px solid var(--border-default, #DED8CE)',
        }}
      >
        <div style={{ padding: '16px', backgroundColor: 'var(--bg-surface, #FFFFFF)' }}>
          <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted, #8C8278)' }}>
            Reporting Units
          </div>
          <div style={{ fontSize: '22px', fontWeight: 800, fontFamily: 'var(--font-mono, monospace)', color: 'var(--text-primary, #24211F)', marginTop: 4 }}>
            <RollingNumber value={4032} duration={1400} />
          </div>
          <div style={{ fontSize: '11px', color: 'var(--color-mustard, #C99A27)', fontWeight: 650, marginTop: 2 }}>
            84.3% Coverage
          </div>
        </div>

        <div style={{ padding: '16px', backgroundColor: 'var(--bg-surface, #FFFFFF)' }}>
          <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted, #8C8278)' }}>
            Form EC8A Verified
          </div>
          <div style={{ fontSize: '22px', fontWeight: 800, fontFamily: 'var(--font-mono, monospace)', color: 'var(--color-status-verified, #1F6B38)', marginTop: 4 }}>
            <RollingNumber value={3202} duration={1600} />
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary, #5A534D)', marginTop: 2 }}>
            Dual-review certified
          </div>
        </div>

        <div style={{ padding: '16px', backgroundColor: 'var(--bg-surface, #FFFFFF)' }}>
          <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted, #8C8278)' }}>
            Under Review
          </div>
          <div style={{ fontSize: '22px', fontWeight: 800, fontFamily: 'var(--font-mono, monospace)', color: 'var(--color-status-review, #B45309)', marginTop: 4 }}>
            <RollingNumber value={142} duration={1200} />
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary, #5A534D)', marginTop: 2 }}>
            OCR / Image audit
          </div>
        </div>

        <div style={{ padding: '16px', backgroundColor: 'var(--bg-surface, #FFFFFF)' }}>
          <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted, #8C8278)' }}>
            Flagged Discrepancies
          </div>
          <div style={{ fontSize: '22px', fontWeight: 800, fontFamily: 'var(--font-mono, monospace)', color: 'var(--color-status-critical, #9E2A2B)', marginTop: 4 }}>
            <RollingNumber value={14} duration={1000} />
          </div>
          <div style={{ fontSize: '11px', color: 'var(--color-status-critical, #9E2A2B)', fontWeight: 600, marginTop: 2 }}>
            Quarantined
          </div>
        </div>
      </div>


      {/* Mini Polling Unit Return Ledger Card */}
      <div style={{ padding: '18px 20px', backgroundColor: 'var(--bg-surface-raised, #F4F0E8)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <IconFileText size={15} style={{ color: 'var(--color-deep-chocolate, #2A1C16)' }} />
            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary, #24211F)' }}>
              Sample Verified Return: PU 001 • Agodi Post Office
            </span>
          </div>
          <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono, monospace)', color: 'var(--text-muted, #8C8278)' }}>
            Code 30/01/01/001
          </span>
        </div>

        {/* Candidate votes preview rows */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            fontSize: '12px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '6px 12px',
              backgroundColor: 'rgba(30, 64, 175, 0.08)',
              borderRadius: 6,
              border: '1px solid rgba(30, 64, 175, 0.25)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: '10px', fontWeight: 800, backgroundColor: '#1e40af', color: '#fff', padding: '1px 5px', borderRadius: 3 }}>
                APM
              </span>
              <span style={{ fontWeight: 750, color: '#1e40af' }}>ADEKANMBI ABIMBOLA (Leading)</span>
            </div>
            <span style={{ fontFamily: 'var(--font-mono, monospace)', fontWeight: 800, color: '#1e40af' }}>
              206 votes (43.5%)
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '6px 12px',
              backgroundColor: 'var(--bg-surface, #FFFFFF)',
              borderRadius: 6,
              border: '1px solid var(--border-subtle, #ECE6DC)',
            }}
          >
            <span style={{ fontWeight: 650, color: 'var(--text-primary, #24211F)' }}>APC • ALLI SHARAFADEEN ABIODUN</span>
            <span style={{ fontFamily: 'var(--font-mono, monospace)', fontWeight: 750, color: 'var(--text-primary, #24211F)' }}>
              154 votes (32.5%)
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '6px 12px',
              backgroundColor: 'var(--bg-surface, #FFFFFF)',
              borderRadius: 6,
              border: '1px solid var(--border-subtle, #ECE6DC)',
            }}
          >
            <span style={{ fontWeight: 650, color: 'var(--text-primary, #24211F)' }}>PDP • GBOLARUMI HAZEEM OLA</span>
            <span style={{ fontFamily: 'var(--font-mono, monospace)', fontWeight: 750, color: 'var(--text-primary, #24211F)' }}>
              72 votes (15.2%)
            </span>
          </div>
        </div>

        {/* Audit pass statement */}
        <div
          style={{
            marginTop: 12,
            padding: '8px 12px',
            borderRadius: 6,
            backgroundColor: 'var(--color-status-verified-bg, #EEF7F1)',
            border: '1px solid var(--color-status-verified-border, #C9E6D2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '11px',
            color: 'var(--color-status-verified, #1F6B38)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <IconCheckCircle size={13} />
            <span>Form EC8A co-signed by 5 party agents • Stamp verified</span>
          </div>
          <Link
            href="/results"
            style={{
              color: 'var(--color-status-verified, #1F6B38)',
              fontWeight: 700,
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <span>Open Explorer</span>
            <IconArrowRight size={11} />
          </Link>
        </div>
      </div>
    </SpotlightCard>
  );
}
