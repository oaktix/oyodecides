'use client';

export const revalidate = 60;

import React from 'react';
import Link from 'next/link';
import { PublicHeader } from '@/components/public/PublicHeader';
import { PublicFooter } from '@/components/public/PublicFooter';
import { VERIFICATION_STAGES } from '@/data/oyo-data';
import {
  IconShield,
  IconArrowRight,
} from '@/components/common/Icons';

export default function MethodologyPage() {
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
        <div style={{ maxWidth: 1040, margin: '0 auto' }}>
          {/* Header */}
          <div style={{ marginBottom: 48 }}>
            <div
              style={{
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                color: 'var(--color-mustard, #C99A27)',
                marginBottom: 6,
              }}
            >
              Public Transparency Standard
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
              Election Verification Methodology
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
              Our verification architecture establishes a verifiable, immutable audit trail for every observation and result published across Oyo State.
            </p>
          </div>

          {/* Statutory Distinction Box */}
          <div
            id="inec-distinction"
            style={{
              padding: '24px 28px',
              backgroundColor: 'var(--bg-surface, #FFFFFF)',
              borderRadius: 'var(--radius-xl, 24px)',
              border: '1px solid var(--border-subtle, #ECE6DC)',
              boxShadow: '0 1px 3px rgba(42, 28, 22, 0.03), 0 6px 16px -8px rgba(42, 28, 22, 0.05)',
              marginBottom: 48,
              display: 'flex',
              alignItems: 'flex-start',
              gap: 16,
            }}
          >
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 'var(--radius-pill, 9999px)',
                backgroundColor: 'rgba(102, 62, 158, 0.12)',
                color: '#663E9E',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <IconShield size={22} />
            </div>
            <div>
              <h3 style={{ fontSize: '17px', fontWeight: 500, color: 'var(--text-primary, #24211F)', margin: '0 0 6px 0', letterSpacing: '-0.015em' }}>
                Constitutional Separation: Civil Society Verification vs. INEC Declaration
              </h3>
              <p style={{ fontSize: '13.5px', lineHeight: 1.6, color: 'var(--text-secondary, #5A534D)', margin: 0 }}>
                This platform is an independent civil society oversight instrument. It is <strong>not</strong> an agency of the Independent National Electoral Commission (INEC).
                Under the Constitution of the Federal Republic of Nigeria and the Electoral Act 2022, <strong>only INEC Returning Officers possess legal authority to declare official election winners and issue Certificates of Return</strong>.
                Our role is to observe, record, verify, and publish primary source records (Form EC8A) to empower citizens and election stakeholders with transparent evidence.
              </p>
            </div>
          </div>

          {/* The 5-Step Verification Ladder */}
          <div style={{ marginBottom: 56 }}>
            <h2
              style={{
                fontSize: '24px',
                fontWeight: 400,
                color: 'var(--text-primary, #24211F)',
                margin: '0 0 24px 0',
                letterSpacing: '-0.025em',
              }}
            >
              The 5-Stage Verification Ladder
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {VERIFICATION_STAGES.map((stage) => (
                <div
                  key={stage.step}
                  style={{
                    backgroundColor: 'var(--bg-surface, #FFFFFF)',
                    border: '1px solid var(--border-subtle, #ECE6DC)',
                    borderRadius: 'var(--radius-xl, 24px)',
                    padding: '28px',
                    boxShadow: '0 1px 3px rgba(42, 28, 22, 0.03), 0 6px 16px -8px rgba(42, 28, 22, 0.05)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 'var(--radius-pill, 9999px)',
                          backgroundColor: 'var(--color-deep-chocolate, #2A1C16)',
                          color: 'var(--color-mustard, #C99A27)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 600,
                          fontSize: '13px',
                          fontFamily: 'var(--font-mono, monospace)',
                        }}
                      >
                        0{stage.step}
                      </span>
                      <h3 style={{ fontSize: '18px', fontWeight: 500, color: 'var(--text-primary, #24211F)', margin: 0, letterSpacing: '-0.015em' }}>
                        {stage.name}
                      </h3>
                    </div>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        backgroundColor: 'var(--bg-surface-raised, #F4F0E8)',
                        padding: '4px 12px',
                        borderRadius: 'var(--radius-pill, 9999px)',
                        color: 'var(--text-secondary, #5A534D)',
                        border: '1px solid var(--border-subtle, #ECE6DC)',
                      }}
                    >
                      {stage.actor}
                    </span>
                  </div>

                  <p style={{ fontSize: '14px', lineHeight: 1.6, color: 'var(--text-secondary, #5A534D)', margin: '0 0 16px 0' }}>
                    {stage.description}
                  </p>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                      gap: 16,
                      backgroundColor: 'var(--bg-surface-raised, #F4F0E8)',
                      borderRadius: '16px',
                      padding: '16px 20px',
                      border: '1px solid var(--border-subtle, #ECE6DC)',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted, #8C8278)', textTransform: 'uppercase', letterSpacing: '0.02em' }}>
                        Rigorous Protocol Rule
                      </div>
                      <div style={{ fontSize: '12.5px', color: 'var(--text-primary, #24211F)', marginTop: 4, lineHeight: 1.5 }}>
                        {stage.technicalRule}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted, #8C8278)', textTransform: 'uppercase', letterSpacing: '0.02em' }}>
                        Public Transparency Output
                      </div>
                      <div style={{ fontSize: '12.5px', color: 'var(--color-status-verified, #1F6B38)', fontWeight: 600, marginTop: 4, lineHeight: 1.5 }}>
                        {stage.transparencyArtifact}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Mathematical Audit Formula Deep Dive */}
          <div
            id="arithmetic"
            style={{
              backgroundColor: 'var(--bg-surface, #FFFFFF)',
              border: '1px solid var(--border-subtle, #ECE6DC)',
              borderRadius: 'var(--radius-xl, 24px)',
              padding: '32px 28px',
              marginBottom: 48,
              boxShadow: '0 1px 3px rgba(42, 28, 22, 0.03), 0 6px 16px -8px rgba(42, 28, 22, 0.05)',
            }}
          >
            <h2 style={{ fontSize: '22px', fontWeight: 500, color: 'var(--text-primary, #24211F)', margin: '0 0 12px 0', letterSpacing: '-0.02em' }}>
              Mathematical Validation Formula
            </h2>
            <p style={{ fontSize: '14.5px', lineHeight: 1.6, color: 'var(--text-secondary, #5A534D)', margin: '0 0 20px 0' }}>
              Every Form EC8A result submission is evaluated against the statutory balance equation. Any violation triggers immediate quarantine and reviewer escalation.
            </p>

            <div
              style={{
                padding: '20px 24px',
                backgroundColor: 'var(--color-deep-chocolate, #2A1C16)',
                color: '#FAF8F2',
                borderRadius: '16px',
                fontFamily: 'var(--font-mono, monospace)',
                fontSize: '14px',
                lineHeight: 1.7,
                marginBottom: 20,
                boxShadow: '0 12px 32px -8px rgba(26, 17, 13, 0.45)',
              }}
            >
              <div><strong>Statutory Integrity Rule:</strong></div>
              <div style={{ color: 'var(--color-mustard, #C99A27)', marginTop: 6, fontWeight: 600 }}>
                Valid Votes + Rejected Votes == Total Votes Cast
              </div>
              <div style={{ color: 'var(--color-muted-mustard, #E2C675)', marginTop: 4 }}>
                Total Votes Cast &le; Accredited Voters (BVAS count) &le; Registered Voters
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
              <div style={{ padding: '18px', borderRadius: '16px', backgroundColor: 'var(--bg-surface-raised, #F4F0E8)', border: '1px solid var(--border-subtle, #ECE6DC)' }}>
                <div style={{ fontWeight: 600, fontSize: '13.5px', color: 'var(--text-primary, #24211F)' }}>
                  OCR &amp; Handwriting Ingestion
                </div>
                <div style={{ fontSize: '12.5px', color: 'var(--text-secondary, #5A534D)', marginTop: 6, lineHeight: 1.5 }}>
                  High-resolution Form EC8A photographs are transcribed by OCR, verifying that each handwritten figure matches the sum of individual party scores.
                </div>
              </div>

              <div style={{ padding: '18px', borderRadius: '16px', backgroundColor: 'var(--bg-surface-raised, #F4F0E8)', border: '1px solid var(--border-subtle, #ECE6DC)' }}>
                <div style={{ fontWeight: 600, fontSize: '13.5px', color: 'var(--text-primary, #24211F)' }}>
                  Co-Signature &amp; Stamp Validation
                </div>
                <div style={{ fontSize: '12.5px', color: 'var(--text-secondary, #5A534D)', marginTop: 6, lineHeight: 1.5 }}>
                  Forms must exhibit the official INEC ink stamp and co-signatures from multiple party agents present at the conclusion of vote counting.
                </div>
              </div>
            </div>
          </div>

          {/* Conflict Resolution Protocol */}
          <div
            id="discrepancy"
            style={{
              backgroundColor: 'var(--bg-surface, #FFFFFF)',
              border: '1px solid var(--border-subtle, #ECE6DC)',
              borderRadius: 'var(--radius-xl, 24px)',
              padding: '32px 28px',
              marginBottom: 48,
              boxShadow: '0 1px 3px rgba(42, 28, 22, 0.03), 0 6px 16px -8px rgba(42, 28, 22, 0.05)',
            }}
          >
            <h2 style={{ fontSize: '22px', fontWeight: 500, color: 'var(--text-primary, #24211F)', margin: '0 0 12px 0', letterSpacing: '-0.02em' }}>
              Discrepancy &amp; Conflict Resolution Protocol
            </h2>
            <p style={{ fontSize: '14.5px', lineHeight: 1.6, color: 'var(--text-secondary, #5A534D)', margin: '0 0 16px 0' }}>
              Unlike commercial analytics systems, our platform <strong>never computes averages</strong> when two or three field observers record conflicting returns.
            </p>

            <ul style={{ paddingLeft: 20, margin: '0 0 24px 0', fontSize: '13.5px', lineHeight: 1.7, color: 'var(--text-secondary, #5A534D)' }}>
              <li><strong>Immediate Public Quarantine:</strong> The polling unit return is marked with a red/amber &ldquo;Discrepancy Detected&rdquo; badge.</li>
              <li><strong>Dual-Lead Investigation:</strong> The Verification Portal Desk Lead and LGA Supervisor initiate an inquiry with the field observers.</li>
              <li><strong>Form EC8A Re-Ingestion:</strong> Higher resolution scans and party agent carbon copy slips are cross-examined.</li>
              <li><strong>Full Audit Logging:</strong> If a discrepancy is successfully resolved, the complete revision history remains visible in the polling unit inspection drawer.</li>
            </ul>

            <Link
              href="/results"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '12px 24px',
                borderRadius: 'var(--radius-pill, 9999px)',
                backgroundColor: 'var(--color-deep-chocolate, #2A1C16)',
                color: '#FAF8F2',
                fontSize: '13.5px',
                fontWeight: 500,
                textDecoration: 'none',
                transition: 'all 160ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              <span>Explore Verified Results in Results Explorer</span>
              <IconArrowRight size={14} />
            </Link>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
