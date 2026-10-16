'use client';

import React from 'react';
import Link from 'next/link';
import { IconLock } from '@/components/common/Icons';

export function PublicFooter() {
  const currentYear = new Date().getFullYear();

  return (
    <footer
      style={{
        backgroundColor: 'var(--color-deep-chocolate, #2A1C16)',
        color: '#FAF8F2',
        borderTop: '1px solid var(--border-default, #3D2B22)',
        padding: '56px 20px 32px',
        fontSize: '13px',
      }}
    >
      <div
        style={{
          maxWidth: 1320,
          margin: '0 auto',
        }}
      >
        {/* Main Columns Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 40,
            marginBottom: 48,
          }}
        >
          {/* Col 1: Platform Identity */}
          <div style={{ maxWidth: 320 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  backgroundColor: 'var(--color-mustard, #C99A27)',
                  color: 'var(--color-deep-chocolate, #2A1C16)',
                  fontWeight: 800,
                  fontSize: '15px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                OY
              </div>
              <div style={{ fontSize: '15px', fontWeight: 750, color: '#FAF8F2' }}>
                Oyo Election Monitor
              </div>
            </div>
            <p
              style={{
                fontSize: '13px',
                lineHeight: 1.6,
                color: '#B8AFA6',
                margin: '0 0 16px 0',
              }}
            >
              Independent civil society election observation and evidence-backed verification ledger for Oyo State, Nigeria (State Code 30).
            </p>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 10px',
                borderRadius: '9999px',
                backgroundColor: 'rgba(201, 154, 39, 0.15)',
                border: '1px solid rgba(201, 154, 39, 0.3)',
                color: 'var(--color-mustard, #C99A27)',
                fontSize: '11px',
                fontWeight: 650,
              }}
            >
              <span>Non-Governmental • Non-Partisan</span>
            </div>
          </div>

          {/* Col 2: Public Exploration */}
          <div>
            <div
              style={{
                fontSize: '12px',
                fontWeight: 700,
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
                color: 'var(--color-muted-mustard, #E2C675)',
                marginBottom: 16,
              }}
            >
              Election Explorer
            </div>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <li>
                <Link href="/results" style={{ color: '#FAF8F2', textDecoration: 'none', opacity: 0.85 }}>
                  Governorship Results
                </Link>
              </li>
              <li>
                <Link href="/results?type=senate" style={{ color: '#FAF8F2', textDecoration: 'none', opacity: 0.85 }}>
                  Oyo Senatorial Districts
                </Link>
              </li>
              <li>
                <Link href="/results?type=reps" style={{ color: '#FAF8F2', textDecoration: 'none', opacity: 0.85 }}>
                  Federal House of Representatives
                </Link>
              </li>
              <li>
                <Link href="/results?type=assembly" style={{ color: '#FAF8F2', textDecoration: 'none', opacity: 0.85 }}>
                  State House of Assembly
                </Link>
              </li>
              <li>
                <Link href="/coverage" style={{ color: '#FAF8F2', textDecoration: 'none', opacity: 0.85 }}>
                  33 LGAs Coverage Matrix
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Verification & Integrity */}
          <div>
            <div
              style={{
                fontSize: '12px',
                fontWeight: 700,
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
                color: 'var(--color-muted-mustard, #E2C675)',
                marginBottom: 16,
              }}
            >
              Methodology &amp; Trust
            </div>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <li>
                <Link href="/methodology" style={{ color: '#FAF8F2', textDecoration: 'none', opacity: 0.85 }}>
                  5-Stage Verification Ladder
                </Link>
              </li>
              <li>
                <Link href="/methodology#arithmetic" style={{ color: '#FAF8F2', textDecoration: 'none', opacity: 0.85 }}>
                  Arithmetic &amp; OCR Validation
                </Link>
              </li>
              <li>
                <Link href="/methodology#discrepancy" style={{ color: '#FAF8F2', textDecoration: 'none', opacity: 0.85 }}>
                  Conflict Resolution Protocol
                </Link>
              </li>
              <li>
                <Link href="/methodology#inec-distinction" style={{ color: '#FAF8F2', textDecoration: 'none', opacity: 0.85 }}>
                  INEC Statutory Distinction
                </Link>
              </li>
              <li>
                <Link href="/#faq" style={{ color: '#FAF8F2', textDecoration: 'none', opacity: 0.85 }}>
                  Frequently Asked Questions
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Platform Access & Mission */}
          <div>
            <div
              style={{
                fontSize: '12px',
                fontWeight: 700,
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
                color: 'var(--color-muted-mustard, #E2C675)',
                marginBottom: 16,
              }}
            >
              Governance &amp; Portal
            </div>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <li>
                <Link href="/about" style={{ color: '#FAF8F2', textDecoration: 'none', opacity: 0.85 }}>
                  About the Monitoring Mission
                </Link>
              </li>
              <li>
                <Link href="/about#privacy" style={{ color: '#FAF8F2', textDecoration: 'none', opacity: 0.85 }}>
                  Observer Privacy &amp; Data Security
                </Link>
              </li>
              <li>
                <Link href="/about#contact" style={{ color: '#FAF8F2', textDecoration: 'none', opacity: 0.85 }}>
                  Contact Observation Desk
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Legal Disclaimer Box */}
        <div
          style={{
            borderTop: '1px solid rgba(255, 255, 255, 0.1)',
            paddingTop: 24,
            marginBottom: 24,
            fontSize: '11px',
            lineHeight: 1.6,
            color: '#B8AFA6',
          }}
        >
          <strong style={{ color: '#FAF8F2' }}>Constitutional Notice:</strong> This election monitoring and verification platform is independently maintained by civil society organizations accredited for domestic election observation in Oyo State. It is not an agency of the Independent National Electoral Commission (INEC). By law, only the Returning Officers appointed by INEC possess statutory authority to officially declare winners of Nigerian elections. All figures published herein reflect parallel observer evidence, Form EC8A returns, and civil society verification audits.
        </div>

        {/* Bottom copyright and metadata */}
        <div
          style={{
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            paddingTop: 20,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            fontSize: '12px',
            color: '#8C8278',
          }}
        >
          <div>
            &copy; {currentYear} Oyo State Independent Election Observation &amp; Verification Mission. All rights reserved.
          </div>
          <div style={{ display: 'flex', gap: 18 }}>
            <Link href="/about#privacy" style={{ color: '#B8AFA6', textDecoration: 'none' }}>
              Privacy Statement
            </Link>
            <Link href="/about#terms" style={{ color: '#B8AFA6', textDecoration: 'none' }}>
              Terms of Transparency
            </Link>
            <Link href="/methodology" style={{ color: '#B8AFA6', textDecoration: 'none' }}>
              Open Methodology
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
