'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { PublicHeader } from '@/components/public/PublicHeader';
import { PublicFooter } from '@/components/public/PublicFooter';
import { OyoStateMap } from '@/components/public/OyoStateMap';
import { useElectionData } from '@/contexts/ElectionDataContext';
import { GUBERNATORIAL_CANDIDATES } from '@/data/oyo-data';

export default function OyoElectionMonitorLandingPage() {
  const { candidatesMap } = useElectionData();
  const [activeFaq, setActiveFaq] = useState<number | null>(0);
  const [selectedMapLgaId, setSelectedMapLgaId] = useState<string | null>('lga-ibadan-north');

  // Gubernatorial Standings (APM default winner per user instructions)
  const govCandidates = candidatesMap['elec-oyo-gov-2027'] || GUBERNATORIAL_CANDIDATES;
  const apmCandidate = govCandidates.find((c) => c.partyAcronym === 'APM') || GUBERNATORIAL_CANDIDATES[0];
  const apcCandidate = govCandidates.find((c) => c.partyAcronym === 'APC') || GUBERNATORIAL_CANDIDATES[1];
  const pdpCandidate = govCandidates.find((c) => c.partyAcronym === 'PDP') || GUBERNATORIAL_CANDIDATES[2];

  const faqItems = [
    {
      q: 'Is Oyo Election Monitor part of INEC?',
      a: 'No. Oyo Election Monitor is an independent, non-partisan civil society election intelligence platform. INEC remains the statutory authority for conducting official elections and declaring statutory winners.',
    },
    {
      q: 'How does the Result Math Verification System verify polling unit returns?',
      a: 'Every polling unit record is subjected to strict mathematical reconciliation: Total Votes Cast must equal the exact sum of all Valid Votes plus Rejected Ballots, and cannot exceed Total Accredited Voters. Any mathematical mismatch or over-voting is immediately flagged for review.',
    },
    {
      q: 'Where do the Form EC8A results come from?',
      a: 'Form EC8A result sheets are captured and uploaded directly at polling units by accredited civil society observers, verified with timestamped GPS coordinates, and cross-examined against public collation return transcripts.',
    },
    {
      q: 'Can election figures on this platform be retroactively altered?',
      a: 'No database record is ever silently rewritten. All verified entries are logged with cryptographic verification hashes in an append-only public audit ledger with full provenance and timestamping.',
    },
    {
      q: 'Why are drill-downs reserved for the Election Details Page?',
      a: 'To maintain an uncluttered and accessible overview on the main portal, the landing page provides high-level certified summaries. Detailed inspection—including ward collation, polling unit Form EC8A sheets, and observer logs—lives on the dedicated Election Details Page.',
    },
  ];

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#FFFFFF',
        color: '#0A0B0D',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* 1. INSTITUTIONAL TOP NAVIGATION */}
      <PublicHeader />

      <main style={{ flex: 1 }}>
        {/* ============================================================
            2. HERO SECTION (NEIS + COINBASE EDITORIAL CALM)
            Display weight 400, negative letter-spacing, pill CTAs,
            scale proof strip, and floating live collation console preview
           ============================================================ */}
        <section
          style={{
            padding: 'clamp(56px, 8vw, 96px) 24px',
            backgroundColor: '#FFFFFF',
            borderBottom: '1px solid #ECE6DC',
          }}
        >
          <div
            style={{
              maxWidth: 1240,
              margin: '0 auto',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: 'clamp(40px, 6vw, 64px)',
              alignItems: 'center',
            }}
          >
            {/* Left Copy Column */}
            <div style={{ maxWidth: 620 }}>
              {/* Eyebrow Pill */}
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '6px 14px',
                  borderRadius: '9999px',
                  backgroundColor: '#F4F0E8',
                  border: '1px solid #DED8CE',
                  marginBottom: 24,
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#2A1C16',
                  letterSpacing: '0.02em',
                }}
              >
                <span
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: '50%',
                    backgroundColor: '#05B169',
                    boxShadow: '0 0 0 3px rgba(5, 177, 105, 0.2)',
                  }}
                />
                <span>Independent · Non-partisan · Built for Oyo State</span>
              </div>

              {/* Display H1 Headline: Coinbase Weight 400 + Negative Letter Spacing */}
              <h1
                style={{
                  fontSize: 'clamp(2.4rem, 4.8vw, 3.8rem)',
                  fontWeight: 400,
                  lineHeight: 1.08,
                  letterSpacing: '-0.03em',
                  color: '#0A0B0D',
                  margin: '0 0 20px 0',
                }}
              >
                Election intelligence from the{' '}
                <span style={{ color: '#C99A27', fontWeight: 500 }}>
                  polling unit up.
                </span>
              </h1>

              {/* Lead Paragraph */}
              <p
                style={{
                  fontSize: '16px',
                  lineHeight: 1.6,
                  color: '#5B616E',
                  margin: '0 0 32px 0',
                  fontWeight: 400,
                  maxWidth: 560,
                }}
              >
                Follow Oyo State elections in real time, inspect polling-unit Form EC8A evidence,
                track 33 LGA collation coverage and verify mathematical integrity. One unified platform
                for citizens, newsrooms, observers and civic watchdogs.
              </p>

              {/* Hero Action Buttons (Coinbase Pill Geometry: 9999px) */}
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: 12,
                  marginBottom: 36,
                }}
              >
                <Link
                  href="#elections"
                  style={{
                    height: 52,
                    padding: '0 28px',
                    borderRadius: '9999px',
                    backgroundColor: '#2A1C16',
                    color: '#FAF8F2',
                    fontSize: '15px',
                    fontWeight: 600,
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    boxShadow: '0 2px 8px rgba(42, 28, 22, 0.16)',
                    transition: 'all 150ms ease',
                  }}
                >
                  <span>View Oyo Elections</span>
                  <span style={{ fontSize: '16px' }}>↗</span>
                </Link>

                <Link
                  href="/methodology"
                  style={{
                    height: 52,
                    padding: '0 24px',
                    borderRadius: '9999px',
                    backgroundColor: '#F4F0E8',
                    color: '#2A1C16',
                    border: '1px solid #DED8CE',
                    fontSize: '15px',
                    fontWeight: 600,
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    transition: 'all 150ms ease',
                  }}
                >
                  <span>Verification Methodology</span>
                  <span style={{ fontSize: '16px' }}>→</span>
                </Link>
              </div>

              {/* Operating Scale Proof Strip (NEIS Style Horizontal Strip) */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
                  gap: 16,
                  paddingTop: 24,
                  borderTop: '1px solid #ECE6DC',
                  marginBottom: 16,
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: '22px',
                      fontWeight: 500,
                      fontFamily: "'JetBrains Mono', monospace",
                      color: '#0A0B0D',
                      letterSpacing: '-0.02em',
                    }}
                  >
                    4,783
                  </div>
                  <div style={{ fontSize: '12px', color: '#7C828A', marginTop: 2 }}>
                    Polling units mapped
                  </div>
                </div>

                <div>
                  <div
                    style={{
                      fontSize: '22px',
                      fontWeight: 500,
                      fontFamily: "'JetBrains Mono', monospace",
                      color: '#0A0B0D',
                      letterSpacing: '-0.02em',
                    }}
                  >
                    351
                  </div>
                  <div style={{ fontSize: '12px', color: '#7C828A', marginTop: 2 }}>
                    Electoral wards
                  </div>
                </div>

                <div>
                  <div
                    style={{
                      fontSize: '22px',
                      fontWeight: 500,
                      fontFamily: "'JetBrains Mono', monospace",
                      color: '#0A0B0D',
                      letterSpacing: '-0.02em',
                    }}
                  >
                    33
                  </div>
                  <div style={{ fontSize: '12px', color: '#7C828A', marginTop: 2 }}>
                    Local government areas
                  </div>
                </div>

                <div>
                  <div
                    style={{
                      fontSize: '22px',
                      fontWeight: 500,
                      fontFamily: "'JetBrains Mono', monospace",
                      color: '#0A0B0D',
                      letterSpacing: '-0.02em',
                    }}
                  >
                    3.27M+
                  </div>
                  <div style={{ fontSize: '12px', color: '#7C828A', marginTop: 2 }}>
                    Registered voters
                  </div>
                </div>
              </div>

              {/* Statutory Disclaimer */}
              <p
                style={{
                  fontSize: '11px',
                  lineHeight: 1.5,
                  color: '#7C828A',
                  margin: 0,
                }}
              >
                Oyo Election Monitor is independent of INEC. INEC remains the statutory authority
                for official election declarations in Nigeria.
              </p>
            </div>

            {/* Right Live Collation Console Preview (NEIS Console Frame + Coinbase 24px Card) */}
            <div style={{ position: 'relative' }}>
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '24px',
                  border: '1px solid #DED8CE',
                  boxShadow: '0 20px 48px -12px rgba(42, 28, 22, 0.16)',
                  overflow: 'hidden',
                }}
              >
                {/* Console Bar */}
                <div
                  style={{
                    padding: '14px 20px',
                    backgroundColor: '#2A1C16',
                    color: '#FAF8F2',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: '50%',
                        backgroundColor: '#C99A27',
                        color: '#2A1C16',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 800,
                        fontSize: '11px',
                      }}
                    >
                      OY
                    </div>
                    <span style={{ fontSize: '13px', fontWeight: 600, letterSpacing: '-0.01em' }}>
                      Oyo Election Intelligence
                    </span>
                  </div>

                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: '11px',
                      fontFamily: "'JetBrains Mono', monospace",
                      fontWeight: 600,
                      backgroundColor: 'rgba(5, 177, 105, 0.18)',
                      color: '#05B169',
                      padding: '3px 10px',
                      borderRadius: '9999px',
                      border: '1px solid rgba(5, 177, 105, 0.3)',
                    }}
                  >
                    <span
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: '50%',
                        backgroundColor: '#05B169',
                      }}
                    />
                    LIVE DATA
                  </span>
                </div>

                {/* Console Head */}
                <div
                  style={{
                    padding: '20px 24px',
                    borderBottom: '1px solid #ECE6DC',
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    gap: 16,
                  }}
                >
                  <div>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        color: '#C99A27',
                        display: 'block',
                        marginBottom: 4,
                      }}
                    >
                      Oyo Governorship · 2027
                    </span>
                    <h2
                      style={{
                        fontSize: '22px',
                        fontWeight: 500,
                        margin: '0 0 4px 0',
                        color: '#0A0B0D',
                        letterSpacing: '-0.02em',
                      }}
                    >
                      State collation
                    </h2>
                    <p style={{ fontSize: '13px', color: '#5B616E', margin: 0 }}>
                      33 LGAs · 351 wards · 4,783 polling units
                    </p>
                  </div>

                  {/* Coverage Ring / Pill */}
                  <div
                    style={{
                      textAlign: 'center',
                      padding: '8px 14px',
                      borderRadius: '16px',
                      backgroundColor: '#F4F0E8',
                      border: '1px solid #DED8CE',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '18px',
                        fontWeight: 600,
                        fontFamily: "'JetBrains Mono', monospace",
                        color: '#05B169',
                      }}
                    >
                      72.7%
                    </div>
                    <div style={{ fontSize: '10px', color: '#7C828A', textTransform: 'uppercase' }}>
                      Reporting
                    </div>
                  </div>
                </div>

                {/* Status Metrics Strip */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: 1,
                    backgroundColor: '#ECE6DC',
                    borderBottom: '1px solid #ECE6DC',
                  }}
                >
                  <div style={{ padding: '12px 16px', backgroundColor: '#FFFFFF' }}>
                    <span style={{ fontSize: '10px', color: '#7C828A', display: 'block' }}>
                      PUs reporting
                    </span>
                    <strong
                      style={{
                        fontSize: '13px',
                        fontFamily: "'JetBrains Mono', monospace",
                        fontWeight: 600,
                        color: '#0A0B0D',
                      }}
                    >
                      3,480 / 4,783
                    </strong>
                  </div>

                  <div style={{ padding: '12px 16px', backgroundColor: '#FFFFFF' }}>
                    <span style={{ fontSize: '10px', color: '#7C828A', display: 'block' }}>
                      Evidence status
                    </span>
                    <strong
                      style={{
                        fontSize: '12px',
                        fontWeight: 600,
                        color: '#05B169',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      ✓ Verified EC8A
                    </strong>
                  </div>

                  <div style={{ padding: '12px 16px', backgroundColor: '#FFFFFF' }}>
                    <span style={{ fontSize: '10px', color: '#7C828A', display: 'block' }}>
                      Last refresh
                    </span>
                    <strong
                      style={{
                        fontSize: '13px',
                        fontFamily: "'JetBrains Mono', monospace",
                        fontWeight: 600,
                        color: '#0A0B0D',
                      }}
                    >
                      14:15 WAT
                    </strong>
                  </div>
                </div>

                {/* Candidate Results Table (APM Leading per User Instructions) */}
                <div style={{ padding: '16px 20px' }}>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1.4fr 0.6fr 1fr 1fr',
                      gap: 8,
                      fontSize: '11px',
                      fontWeight: 600,
                      color: '#7C828A',
                      paddingBottom: 8,
                      borderBottom: '1px solid #ECE6DC',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                    }}
                  >
                    <span>Candidate</span>
                    <span>Party</span>
                    <span style={{ textAlign: 'right' }}>Votes</span>
                    <span style={{ textAlign: 'right' }}>Share</span>
                  </div>

                  {/* APM Row (Leader) */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1.4fr 0.6fr 1fr 1fr',
                      gap: 8,
                      alignItems: 'center',
                      padding: '10px 0',
                      borderBottom: '1px solid #ECE6DC',
                      backgroundColor: 'rgba(30, 64, 175, 0.03)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: '50%',
                          backgroundColor: '#1E40AF',
                          color: '#FFFFFF',
                          fontSize: '10px',
                          fontWeight: 700,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        AA
                      </span>
                      <div>
                        <strong style={{ fontSize: '12px', color: '#1E40AF', display: 'block' }}>
                          {apmCandidate.candidateName}
                        </strong>
                        <small style={{ fontSize: '10px', color: '#05B169', fontWeight: 600 }}>
                          Declared Leader (24 LGAs)
                        </small>
                      </div>
                    </div>

                    <div>
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 700,
                          backgroundColor: '#1E40AF',
                          color: '#FFFFFF',
                          padding: '2px 8px',
                          borderRadius: '9999px',
                        }}
                      >
                        APM
                      </span>
                    </div>

                    <div
                      style={{
                        textAlign: 'right',
                        fontFamily: "'JetBrains Mono', monospace",
                        fontWeight: 600,
                        fontSize: '13px',
                        color: '#0A0B0D',
                      }}
                    >
                      {apmCandidate.verifiedVotes.toLocaleString()}
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div
                        style={{
                          fontFamily: "'JetBrains Mono', monospace",
                          fontWeight: 600,
                          fontSize: '13px',
                          color: '#1E40AF',
                        }}
                      >
                        {apmCandidate.percentageShare}%
                      </div>
                      <div
                        style={{
                          height: 4,
                          backgroundColor: '#ECE6DC',
                          borderRadius: 2,
                          overflow: 'hidden',
                          marginTop: 3,
                        }}
                      >
                        <div
                          style={{
                            width: `${apmCandidate.percentageShare}%`,
                            height: '100%',
                            backgroundColor: '#1E40AF',
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* APC Row */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1.4fr 0.6fr 1fr 1fr',
                      gap: 8,
                      alignItems: 'center',
                      padding: '10px 0',
                      borderBottom: '1px solid #ECE6DC',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: '50%',
                          backgroundColor: '#F4F0E8',
                          color: '#0A0B0D',
                          fontSize: '10px',
                          fontWeight: 700,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        FA
                      </span>
                      <div>
                        <strong style={{ fontSize: '12px', color: '#0A0B0D', display: 'block' }}>
                          {apcCandidate.candidateName}
                        </strong>
                        <small style={{ fontSize: '10px', color: '#7C828A' }}>
                          Challenger (6 LGAs)
                        </small>
                      </div>
                    </div>

                    <div>
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 700,
                          backgroundColor: '#E05A1B',
                          color: '#FFFFFF',
                          padding: '2px 8px',
                          borderRadius: '9999px',
                        }}
                      >
                        APC
                      </span>
                    </div>

                    <div
                      style={{
                        textAlign: 'right',
                        fontFamily: "'JetBrains Mono', monospace",
                        fontWeight: 500,
                        fontSize: '13px',
                        color: '#5B616E',
                      }}
                    >
                      {apcCandidate.verifiedVotes.toLocaleString()}
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div
                        style={{
                          fontFamily: "'JetBrains Mono', monospace",
                          fontWeight: 500,
                          fontSize: '13px',
                          color: '#5B616E',
                        }}
                      >
                        {apcCandidate.percentageShare}%
                      </div>
                      <div
                        style={{
                          height: 4,
                          backgroundColor: '#ECE6DC',
                          borderRadius: 2,
                          overflow: 'hidden',
                          marginTop: 3,
                        }}
                      >
                        <div
                          style={{
                            width: `${apcCandidate.percentageShare}%`,
                            height: '100%',
                            backgroundColor: '#E05A1B',
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* PDP Row */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1.4fr 0.6fr 1fr 1fr',
                      gap: 8,
                      alignItems: 'center',
                      padding: '10px 0',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: '50%',
                          backgroundColor: '#F4F0E8',
                          color: '#0A0B0D',
                          fontSize: '10px',
                          fontWeight: 700,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        AA
                      </span>
                      <div>
                        <strong style={{ fontSize: '12px', color: '#0A0B0D', display: 'block' }}>
                          {pdpCandidate.candidateName}
                        </strong>
                        <small style={{ fontSize: '10px', color: '#7C828A' }}>
                          Candidate (3 LGAs)
                        </small>
                      </div>
                    </div>

                    <div>
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 700,
                          backgroundColor: '#166534',
                          color: '#FFFFFF',
                          padding: '2px 8px',
                          borderRadius: '9999px',
                        }}
                      >
                        PDP
                      </span>
                    </div>

                    <div
                      style={{
                        textAlign: 'right',
                        fontFamily: "'JetBrains Mono', monospace",
                        fontWeight: 500,
                        fontSize: '13px',
                        color: '#5B616E',
                      }}
                    >
                      {pdpCandidate.verifiedVotes.toLocaleString()}
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div
                        style={{
                          fontFamily: "'JetBrains Mono', monospace",
                          fontWeight: 500,
                          fontSize: '13px',
                          color: '#5B616E',
                        }}
                      >
                        {pdpCandidate.percentageShare}%
                      </div>
                      <div
                        style={{
                          height: 4,
                          backgroundColor: '#ECE6DC',
                          borderRadius: 2,
                          overflow: 'hidden',
                          marginTop: 3,
                        }}
                      >
                        <div
                          style={{
                            width: `${pdpCandidate.percentageShare}%`,
                            height: '100%',
                            backgroundColor: '#166534',
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Console Footer */}
                <div
                  style={{
                    padding: '14px 20px',
                    backgroundColor: '#F4F0E8',
                    borderTop: '1px solid #ECE6DC',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '12px',
                  }}
                >
                  <span style={{ color: '#05B169', fontWeight: 600 }}>
                    ✓ Source-linked Form EC8A results
                  </span>
                  <Link
                    href="/results?election=elec-oyo-gov-2027"
                    style={{
                      color: '#2A1C16',
                      fontWeight: 700,
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <span>Open live results</span>
                    <span>↗</span>
                  </Link>
                </div>
              </div>

              {/* Floating Signal Badges (Layered Coinbase UI Pattern) */}
              <div
                style={{
                  position: 'absolute',
                  top: -12,
                  right: -12,
                  padding: '6px 14px',
                  borderRadius: '9999px',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #DED8CE',
                  boxShadow: '0 4px 12px rgba(42, 28, 22, 0.08)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: '12px',
                  color: '#2A1C16',
                }}
              >
                <span style={{ color: '#7C828A' }}>Reporting:</span>
                <strong style={{ fontFamily: "'JetBrains Mono', monospace", color: '#05B169' }}>
                  72.7%
                </strong>
              </div>

              <div
                style={{
                  position: 'absolute',
                  bottom: -12,
                  left: -12,
                  padding: '6px 14px',
                  borderRadius: '9999px',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #DED8CE',
                  boxShadow: '0 4px 12px rgba(42, 28, 22, 0.08)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: '12px',
                  color: '#2A1C16',
                }}
              >
                <span style={{ color: '#7C828A' }}>Footprint:</span>
                <strong style={{ fontFamily: "'JetBrains Mono', monospace", color: '#2A1C16' }}>
                  33 LGAs
                </strong>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            3. OBSERVER & STANDARDS TRACK STRIP
           ============================================================ */}
        <section
          style={{
            padding: '24px 24px',
            backgroundColor: '#FAF8F2',
            borderBottom: '1px solid #ECE6DC',
          }}
        >
          <div
            style={{
              maxWidth: 1240,
              margin: '0 auto',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
            }}
          >
            <span
              style={{
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                color: '#7C828A',
              }}
            >
              CITED &amp; MONITORED IN ACCORDANCE WITH CIVIC DATA STANDARDS
            </span>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: 20,
                fontSize: '12px',
                color: '#5B616E',
                fontWeight: 500,
              }}
            >
              <span>• INEC IReV Cross-Check Standard</span>
              <span>• Form EC8A Photographic Verification</span>
              <span>• Dual-Key Arithmetic Balancing</span>
              <span>• YIAGA Africa WTV Standards</span>
              <span>• Open Civic Data Protocol</span>
            </div>
          </div>
        </section>

        {/* ============================================================
            4. SECTION 2: ELECTIONS CATALOG (COINBASE 24PX CARDS)
            Replaces general/osun/ogun with Oyo Governorship,
            Senate elections, and Oyo State legislative elections.
            Clean overview cards linking to individual election details pages.
           ============================================================ */}
        <section
          id="elections"
          style={{
            padding: 'clamp(64px, 8vw, 96px) 24px',
            backgroundColor: '#FFFFFF',
            borderBottom: '1px solid #ECE6DC',
          }}
        >
          <div style={{ maxWidth: 1240, margin: '0 auto' }}>
            {/* Split Section Header */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'flex-end',
                justifyContent: 'space-between',
                gap: 24,
                marginBottom: 48,
              }}
            >
              <div style={{ maxWidth: 640 }}>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                    color: '#C99A27',
                    display: 'block',
                    marginBottom: 8,
                  }}
                >
                  Operational Record
                </span>
                <h2
                  style={{
                    fontSize: 'clamp(2rem, 3.4vw, 2.8rem)',
                    fontWeight: 400,
                    letterSpacing: '-0.025em',
                    color: '#0A0B0D',
                    margin: 0,
                    lineHeight: 1.15,
                  }}
                >
                  Built around Oyo State elections.
                </h2>
              </div>

              <p
                style={{
                  fontSize: '15px',
                  lineHeight: 1.6,
                  color: '#5B616E',
                  margin: 0,
                  maxWidth: 480,
                }}
              >
                Choose an election to inspect state-level results and collation velocity.
                Granular polling-unit Form EC8A ledgers and ward audit trails live on the dedicated details page.
              </p>
            </div>

            {/* 4 Election Catalog Cards Grid (Coinbase 24px Rounded Cards) */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: 24,
              }}
            >
              {/* Card 1: 2027 Oyo State Governorship Election (Featured) */}
              <Link
                href="/results?election=elec-oyo-gov-2027"
                style={{
                  textDecoration: 'none',
                  color: 'inherit',
                  backgroundColor: '#FAF8F2',
                  border: '1.5px solid #2A1C16',
                  borderRadius: '24px',
                  padding: '32px 28px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  position: 'relative',
                  transition: 'transform 150ms ease, box-shadow 150ms ease',
                  boxShadow: '0 4px 12px rgba(42, 28, 22, 0.06)',
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 20,
                    }}
                  >
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        letterSpacing: '0.04em',
                        padding: '4px 12px',
                        borderRadius: '9999px',
                        backgroundColor: '#2A1C16',
                        color: '#FAF8F2',
                      }}
                    >
                      Statewide · Chief Executive
                    </span>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        fontSize: '11px',
                        fontWeight: 650,
                        color: '#05B169',
                      }}
                    >
                      <span
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: '50%',
                          backgroundColor: '#05B169',
                        }}
                      />
                      Live Collation
                    </span>
                  </div>

                  <span
                    style={{
                      fontSize: '12px',
                      fontFamily: "'JetBrains Mono', monospace",
                      fontWeight: 600,
                      color: '#C99A27',
                      display: 'block',
                      marginBottom: 4,
                    }}
                  >
                    2027
                  </span>

                  <h3
                    style={{
                      fontSize: '22px',
                      fontWeight: 500,
                      color: '#0A0B0D',
                      margin: '0 0 10px 0',
                      letterSpacing: '-0.015em',
                    }}
                  >
                    Governorship Election
                  </h3>

                  <p
                    style={{
                      fontSize: '14px',
                      lineHeight: 1.55,
                      color: '#5B616E',
                      margin: '0 0 24px 0',
                    }}
                  >
                    Executive office of the Governor of Oyo State across all 33 Local Government Areas and 351 Wards.
                    APM candidate ADEKANMBI ABIMBOLA leads in 24 LGAs with 52.4% plurality.
                  </p>
                </div>

                <div>
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: 12,
                      padding: '12px 14px',
                      backgroundColor: '#FFFFFF',
                      borderRadius: '14px',
                      border: '1px solid #ECE6DC',
                      fontSize: '12px',
                      color: '#5B616E',
                      marginBottom: 20,
                    }}
                  >
                    <span>
                      <strong style={{ fontFamily: "'JetBrains Mono', monospace", color: '#0A0B0D' }}>
                        4,783
                      </strong>{' '}
                      polling units
                    </span>
                    <span>•</span>
                    <span>
                      <strong style={{ fontFamily: "'JetBrains Mono', monospace", color: '#0A0B0D' }}>
                        351
                      </strong>{' '}
                      wards
                    </span>
                    <span>•</span>
                    <span>
                      <strong style={{ fontFamily: "'JetBrains Mono', monospace", color: '#0A0B0D' }}>
                        33
                      </strong>{' '}
                      LGAs
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: '14px',
                      fontWeight: 600,
                      color: '#2A1C16',
                    }}
                  >
                    <span>Inspect Governorship results</span>
                    <span>↗</span>
                  </div>
                </div>
              </Link>

              {/* Card 2: 2027 Oyo Senatorial District Elections */}
              <Link
                href="/results?election=elec-oyo-sen-south-2027"
                style={{
                  textDecoration: 'none',
                  color: 'inherit',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #DED8CE',
                  borderRadius: '24px',
                  padding: '32px 28px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  transition: 'transform 150ms ease, box-shadow 150ms ease',
                  boxShadow: '0 2px 8px rgba(42, 28, 22, 0.04)',
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 20,
                    }}
                  >
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        letterSpacing: '0.04em',
                        padding: '4px 12px',
                        borderRadius: '9999px',
                        backgroundColor: '#F4F0E8',
                        color: '#2A1C16',
                      }}
                    >
                      National Assembly · Senate
                    </span>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        color: '#7C828A',
                      }}
                    >
                      Results Validating
                    </span>
                  </div>

                  <span
                    style={{
                      fontSize: '12px',
                      fontFamily: "'JetBrains Mono', monospace",
                      fontWeight: 600,
                      color: '#7C828A',
                      display: 'block',
                      marginBottom: 4,
                    }}
                  >
                    2027
                  </span>

                  <h3
                    style={{
                      fontSize: '22px',
                      fontWeight: 500,
                      color: '#0A0B0D',
                      margin: '0 0 10px 0',
                      letterSpacing: '-0.015em',
                    }}
                  >
                    Senate Elections
                  </h3>

                  <p
                    style={{
                      fontSize: '14px',
                      lineHeight: 1.55,
                      color: '#5B616E',
                      margin: '0 0 24px 0',
                    }}
                  >
                    Three senatorial district contests covering Oyo South (9 LGAs),
                    Oyo Central (11 LGAs), and Oyo North (13 LGAs) with candidate standings and Form EC8A audits.
                  </p>
                </div>

                <div>
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: 12,
                      padding: '12px 14px',
                      backgroundColor: '#FAF8F2',
                      borderRadius: '14px',
                      border: '1px solid #ECE6DC',
                      fontSize: '12px',
                      color: '#5B616E',
                      marginBottom: 20,
                    }}
                  >
                    <span>
                      <strong style={{ fontFamily: "'JetBrains Mono', monospace", color: '#0A0B0D' }}>
                        3
                      </strong>{' '}
                      Districts
                    </span>
                    <span>•</span>
                    <span>
                      <strong style={{ fontFamily: "'JetBrains Mono', monospace", color: '#0A0B0D' }}>
                        33
                      </strong>{' '}
                      LGAs
                    </span>
                    <span>•</span>
                    <span>
                      <strong style={{ fontFamily: "'JetBrains Mono', monospace", color: '#0A0B0D' }}>
                        4,783
                      </strong>{' '}
                      PUs
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: '14px',
                      fontWeight: 600,
                      color: '#2A1C16',
                    }}
                  >
                    <span>Inspect Senate results</span>
                    <span>↗</span>
                  </div>
                </div>
              </Link>

              {/* Card 3: 2027 Federal House of Representatives Elections */}
              <Link
                href="/results?election=elec-oyo-rep-ibadan-north"
                style={{
                  textDecoration: 'none',
                  color: 'inherit',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #DED8CE',
                  borderRadius: '24px',
                  padding: '32px 28px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  transition: 'transform 150ms ease, box-shadow 150ms ease',
                  boxShadow: '0 2px 8px rgba(42, 28, 22, 0.04)',
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 20,
                    }}
                  >
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        letterSpacing: '0.04em',
                        padding: '4px 12px',
                        borderRadius: '9999px',
                        backgroundColor: '#F4F0E8',
                        color: '#2A1C16',
                      }}
                    >
                      National Assembly · House of Reps
                    </span>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        color: '#7C828A',
                      }}
                    >
                      Pre-Election Archive
                    </span>
                  </div>

                  <span
                    style={{
                      fontSize: '12px',
                      fontFamily: "'JetBrains Mono', monospace",
                      fontWeight: 600,
                      color: '#7C828A',
                      display: 'block',
                      marginBottom: 4,
                    }}
                  >
                    2027
                  </span>

                  <h3
                    style={{
                      fontSize: '22px',
                      fontWeight: 500,
                      color: '#0A0B0D',
                      margin: '0 0 10px 0',
                      letterSpacing: '-0.015em',
                    }}
                  >
                    House of Representatives
                  </h3>

                  <p
                    style={{
                      fontSize: '14px',
                      lineHeight: 1.55,
                      color: '#5B616E',
                      margin: '0 0 24px 0',
                    }}
                  >
                    14 Federal Constituencies across Oyo State including Ibadan North, Oluyole,
                    Egbeda/Ona Ara, Ogbomoso North/South/Oriire, and Ibarapa Federal seats.
                  </p>
                </div>

                <div>
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: 12,
                      padding: '12px 14px',
                      backgroundColor: '#FAF8F2',
                      borderRadius: '14px',
                      border: '1px solid #ECE6DC',
                      fontSize: '12px',
                      color: '#5B616E',
                      marginBottom: 20,
                    }}
                  >
                    <span>
                      <strong style={{ fontFamily: "'JetBrains Mono', monospace", color: '#0A0B0D' }}>
                        14
                      </strong>{' '}
                      Federal Seats
                    </span>
                    <span>•</span>
                    <span>
                      <strong style={{ fontFamily: "'JetBrains Mono', monospace", color: '#0A0B0D' }}>
                        33
                      </strong>{' '}
                      LGAs
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: '14px',
                      fontWeight: 600,
                      color: '#2A1C16',
                    }}
                  >
                    <span>Inspect House Reps results</span>
                    <span>↗</span>
                  </div>
                </div>
              </Link>

              {/* Card 4: 2027 Oyo State House of Assembly Elections */}
              <Link
                href="/results?election=elec-oyo-assembly-ib-north-1"
                style={{
                  textDecoration: 'none',
                  color: 'inherit',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #DED8CE',
                  borderRadius: '24px',
                  padding: '32px 28px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  transition: 'transform 150ms ease, box-shadow 150ms ease',
                  boxShadow: '0 2px 8px rgba(42, 28, 22, 0.04)',
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 20,
                    }}
                  >
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        letterSpacing: '0.04em',
                        padding: '4px 12px',
                        borderRadius: '9999px',
                        backgroundColor: '#F4F0E8',
                        color: '#2A1C16',
                      }}
                    >
                      State Legislature · House of Assembly
                    </span>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        color: '#7C828A',
                      }}
                    >
                      Scheduled
                    </span>
                  </div>

                  <span
                    style={{
                      fontSize: '12px',
                      fontFamily: "'JetBrains Mono', monospace",
                      fontWeight: 600,
                      color: '#7C828A',
                      display: 'block',
                      marginBottom: 4,
                    }}
                  >
                    2027
                  </span>

                  <h3
                    style={{
                      fontSize: '22px',
                      fontWeight: 500,
                      color: '#0A0B0D',
                      margin: '0 0 10px 0',
                      letterSpacing: '-0.015em',
                    }}
                  >
                    State House of Assembly
                  </h3>

                  <p
                    style={{
                      fontSize: '14px',
                      lineHeight: 1.55,
                      color: '#5B616E',
                      margin: '0 0 24px 0',
                    }}
                  >
                    32 state constituencies electing honorable members to the Agodi Parliament,
                    tracking candidate profiles and constituency returns across all local governments.
                  </p>
                </div>

                <div>
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: 12,
                      padding: '12px 14px',
                      backgroundColor: '#FAF8F2',
                      borderRadius: '14px',
                      border: '1px solid #ECE6DC',
                      fontSize: '12px',
                      color: '#5B616E',
                      marginBottom: 20,
                    }}
                  >
                    <span>
                      <strong style={{ fontFamily: "'JetBrains Mono', monospace", color: '#0A0B0D' }}>
                        32
                      </strong>{' '}
                      State Seats
                    </span>
                    <span>•</span>
                    <span>
                      <strong style={{ fontFamily: "'JetBrains Mono', monospace", color: '#0A0B0D' }}>
                        351
                      </strong>{' '}
                      Wards
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: '14px',
                      fontWeight: 600,
                      color: '#2A1C16',
                    }}
                  >
                    <span>Inspect State Assembly</span>
                    <span>↗</span>
                  </div>
                </div>
              </Link>
            </div>
          </div>
        </section>

        {/* ============================================================
            5. GEOGRAPHIC FOOTPRINT SPOTLIGHT (OYO STATE 33 LGAS MAP)
            Showcases the interactive SVG Map without cumbersome drilldowns.
            Clicking an LGA inspects it; button clearly points to details page.
           ============================================================ */}
        <section
          className="public-map-section"
          style={{
            padding: 'clamp(64px, 8vw, 96px) 24px',
            backgroundColor: '#FAF8F2',
            borderBottom: '1px solid #ECE6DC',
          }}
        >
          <div style={{ maxWidth: 1240, margin: '0 auto' }}>
            {/* Section Head */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'flex-end',
                justifyContent: 'space-between',
                gap: 20,
                marginBottom: 36,
              }}
            >
              <div>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                    color: '#C99A27',
                    display: 'block',
                    marginBottom: 6,
                  }}
                >
                  Geographic Observation Network
                </span>
                <h2
                  style={{
                    fontSize: 'clamp(2rem, 3.2vw, 2.6rem)',
                    fontWeight: 400,
                    letterSpacing: '-0.025em',
                    color: '#0A0B0D',
                    margin: '0 0 6px 0',
                  }}
                >
                  33 LGAs across 5 Geopolitical Zones.
                </h2>
                <p style={{ fontSize: '15px', color: '#5B616E', margin: 0, maxWidth: 600 }}>
                  Click any Local Government Area on the territorial map to inspect candidate votes and turnout.
                  To drill down into wards and polling-unit Form EC8A uploads, jump to the Election Details Page.
                </p>
              </div>

              <Link
                href="/coverage"
                style={{
                  height: 44,
                  padding: '0 20px',
                  borderRadius: '9999px',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #DED8CE',
                  color: '#2A1C16',
                  fontSize: '13px',
                  fontWeight: 600,
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  boxShadow: '0 1px 3px rgba(42, 28, 22, 0.04)',
                }}
              >
                <span>33 LGAs Full Coverage Matrix</span>
                <span>↗</span>
              </Link>
            </div>

            {/* Interactive SVG Oyo Map Card (Unconstrained on Mobile per User instructions) */}
            <div
              className="public-map-card"
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '24px',
                border: '1px solid #DED8CE',
                padding: '24px',
                boxShadow: '0 4px 16px rgba(42, 28, 22, 0.05)',
              }}
            >
              <OyoStateMap
                selectedLgaId={selectedMapLgaId}
                onSelectLga={(lgaId) => setSelectedMapLgaId(lgaId)}
              />

              {/* Explicit Direction to Election Details Page */}
              <div
                style={{
                  marginTop: 20,
                  padding: '16px 20px',
                  borderRadius: '16px',
                  backgroundColor: '#FAF8F2',
                  border: '1px solid #ECE6DC',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 16,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      backgroundColor: '#2A1C16',
                      color: '#C99A27',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 700,
                      fontSize: '12px',
                    }}
                  >
                    ℹ
                  </span>
                  <span style={{ fontSize: '13px', color: '#5B616E' }}>
                    Need granular ward collation or signed Form EC8A photographic proofs for this LGA?
                  </span>
                </div>

                <Link
                  href="/results?election=elec-oyo-gov-2027"
                  style={{
                    height: 38,
                    padding: '0 18px',
                    borderRadius: '9999px',
                    backgroundColor: '#2A1C16',
                    color: '#FAF8F2',
                    fontSize: '13px',
                    fontWeight: 600,
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <span>Open Dedicated Election Details Page</span>
                  <span>↗</span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            6. PLATFORM CAPABILITIES SECTION
            (NEIS-inspired: Live Results, Forensic Math, Form EC8A Ledger,
             Civic Observers, Spread Analytics, Newsroom Feeds.
             EXCLUSIVELY PUBLIC: NO private situation room mentioned!)
           ============================================================ */}
        <section
          id="platform"
          style={{
            padding: 'clamp(64px, 8vw, 96px) 24px',
            backgroundColor: '#FFFFFF',
            borderBottom: '1px solid #ECE6DC',
          }}
        >
          <div style={{ maxWidth: 1240, margin: '0 auto' }}>
            {/* Split Section Header */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'flex-end',
                justifyContent: 'space-between',
                gap: 24,
                marginBottom: 48,
              }}
            >
              <div style={{ maxWidth: 640 }}>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                    color: '#C99A27',
                    display: 'block',
                    marginBottom: 8,
                  }}
                >
                  Civic Infrastructure
                </span>
                <h2
                  style={{
                    fontSize: 'clamp(2rem, 3.4vw, 2.8rem)',
                    fontWeight: 400,
                    letterSpacing: '-0.025em',
                    color: '#0A0B0D',
                    margin: 0,
                    lineHeight: 1.15,
                  }}
                >
                  One election platform. Built for verifiable truth.
                </h2>
              </div>

              <p
                style={{
                  fontSize: '15px',
                  lineHeight: 1.6,
                  color: '#5B616E',
                  margin: 0,
                  maxWidth: 480,
                }}
              >
                The public results layer stays completely open to everyone. Specialized verification
                engines ensure arithmetic balance, source provenance, and transparent civic auditing.
              </p>
            </div>

            {/* 6 Platform Features Grid (Coinbase 24px Cards with Mono Indexes) */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                gap: 24,
              }}
            >
              {/* Feature 01: Live Results & Collation */}
              <div
                style={{
                  backgroundColor: '#FAF8F2',
                  borderRadius: '24px',
                  padding: '32px 28px',
                  border: '1px solid #ECE6DC',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 16,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: "'JetBrains Mono', monospace",
                        fontSize: '12px',
                        fontWeight: 700,
                        color: '#C99A27',
                      }}
                    >
                      01
                    </span>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 650,
                        padding: '3px 10px',
                        borderRadius: '9999px',
                        backgroundColor: '#FFFFFF',
                        color: '#2A1C16',
                      }}
                    >
                      Public
                    </span>
                  </div>

                  <h3
                    style={{
                      fontSize: '19px',
                      fontWeight: 500,
                      color: '#0A0B0D',
                      margin: '0 0 10px 0',
                    }}
                  >
                    Live Results &amp; Collation Engine
                  </h3>

                  <p
                    style={{
                      fontSize: '14px',
                      lineHeight: 1.6,
                      color: '#5B616E',
                      margin: 0,
                    }}
                  >
                    Follow races from polling units through wards, LGAs, and state collation with
                    real-time coverage percentages and verified source status visible at every step.
                  </p>
                </div>

                <div style={{ marginTop: 24 }}>
                  <Link
                    href="/results"
                    style={{
                      fontSize: '13px',
                      fontWeight: 600,
                      color: '#2A1C16',
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <span>Explore live results</span>
                    <span>↗</span>
                  </Link>
                </div>
              </div>

              {/* Feature 02: Forensic Math Sentinel */}
              <div
                style={{
                  backgroundColor: '#FAF8F2',
                  borderRadius: '24px',
                  padding: '32px 28px',
                  border: '1px solid #ECE6DC',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 16,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: "'JetBrains Mono', monospace",
                        fontSize: '12px',
                        fontWeight: 700,
                        color: '#C99A27',
                      }}
                    >
                      02
                    </span>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 650,
                        padding: '3px 10px',
                        borderRadius: '9999px',
                        backgroundColor: '#FFFFFF',
                        color: '#05B169',
                      }}
                    >
                      Integrity
                    </span>
                  </div>

                  <h3
                    style={{
                      fontSize: '19px',
                      fontWeight: 500,
                      color: '#0A0B0D',
                      margin: '0 0 10px 0',
                    }}
                  >
                    Result Math Verification
                  </h3>

                  <p
                    style={{
                      fontSize: '14px',
                      lineHeight: 1.6,
                      color: '#5B616E',
                      margin: 0,
                    }}
                  >
                    Automated mathematical balancing: Total Votes Cast must equal Valid plus Rejected ballots
                    and never exceed accredited voters. Over-voting and mathematical anomalies are flagged immediately.
                  </p>
                </div>

                <div style={{ marginTop: 24 }}>
                  <Link
                    href="/methodology#arithmetic"
                    style={{
                      fontSize: '13px',
                      fontWeight: 600,
                      color: '#2A1C16',
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <span>View audit math rules</span>
                    <span>↗</span>
                  </Link>
                </div>
              </div>

              {/* Feature 03: Form EC8A Evidence Ledger */}
              <div
                style={{
                  backgroundColor: '#FAF8F2',
                  borderRadius: '24px',
                  padding: '32px 28px',
                  border: '1px solid #ECE6DC',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 16,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: "'JetBrains Mono', monospace",
                        fontSize: '12px',
                        fontWeight: 700,
                        color: '#C99A27',
                      }}
                    >
                      03
                    </span>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 650,
                        padding: '3px 10px',
                        borderRadius: '9999px',
                        backgroundColor: '#FFFFFF',
                        color: '#2A1C16',
                      }}
                    >
                      Provenance
                    </span>
                  </div>

                  <h3
                    style={{
                      fontSize: '19px',
                      fontWeight: 500,
                      color: '#0A0B0D',
                      margin: '0 0 10px 0',
                    }}
                  >
                    Form EC8A Evidence Ledger
                  </h3>

                  <p
                    style={{
                      fontSize: '14px',
                      lineHeight: 1.6,
                      color: '#5B616E',
                      margin: 0,
                    }}
                  >
                    Every verified polling unit result is linked directly to an uploaded, cryptographically
                    hashed photograph of the co-signed Form EC8A result sheet taken at the polling station.
                  </p>
                </div>

                <div style={{ marginTop: 24 }}>
                  <Link
                    href="/results"
                    style={{
                      fontSize: '13px',
                      fontWeight: 600,
                      color: '#2A1C16',
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <span>Inspect sample EC8A sheets</span>
                    <span>↗</span>
                  </Link>
                </div>
              </div>

              {/* Feature 04: Civic Observer Network */}
              <div
                style={{
                  backgroundColor: '#FAF8F2',
                  borderRadius: '24px',
                  padding: '32px 28px',
                  border: '1px solid #ECE6DC',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 16,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: "'JetBrains Mono', monospace",
                        fontSize: '12px',
                        fontWeight: 700,
                        color: '#C99A27',
                      }}
                    >
                      04
                    </span>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 650,
                        padding: '3px 10px',
                        borderRadius: '9999px',
                        backgroundColor: '#FFFFFF',
                        color: '#2A1C16',
                      }}
                    >
                      Field
                    </span>
                  </div>

                  <h3
                    style={{
                      fontSize: '19px',
                      fontWeight: 500,
                      color: '#0A0B0D',
                      margin: '0 0 10px 0',
                    }}
                  >
                    Civic Observer Network
                  </h3>

                  <p
                    style={{
                      fontSize: '14px',
                      lineHeight: 1.6,
                      color: '#5B616E',
                      margin: 0,
                    }}
                  >
                    Independent field reports from accredited monitors across all 4,783 polling stations,
                    logging voter accreditation rates, voting materials arrival, and peaceful conduct.
                  </p>
                </div>

                <div style={{ marginTop: 24 }}>
                  <Link
                    href="/about"
                    style={{
                      fontSize: '13px',
                      fontWeight: 600,
                      color: '#2A1C16',
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <span>About the observer mission</span>
                    <span>↗</span>
                  </Link>
                </div>
              </div>

              {/* Feature 05: Geopolitical Spread Analytics */}
              <div
                style={{
                  backgroundColor: '#FAF8F2',
                  borderRadius: '24px',
                  padding: '32px 28px',
                  border: '1px solid #ECE6DC',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 16,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: "'JetBrains Mono', monospace",
                        fontSize: '12px',
                        fontWeight: 700,
                        color: '#C99A27',
                      }}
                    >
                      05
                    </span>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 650,
                        padding: '3px 10px',
                        borderRadius: '9999px',
                        backgroundColor: '#FFFFFF',
                        color: '#2A1C16',
                      }}
                    >
                      Analytics
                    </span>
                  </div>

                  <h3
                    style={{
                      fontSize: '19px',
                      fontWeight: 500,
                      color: '#0A0B0D',
                      margin: '0 0 10px 0',
                    }}
                  >
                    Geopolitical Spread &amp; Plurality
                  </h3>

                  <p
                    style={{
                      fontSize: '14px',
                      lineHeight: 1.6,
                      color: '#5B616E',
                      margin: 0,
                    }}
                  >
                    Track statutory plurality and territorial distribution thresholds across Oyo State’s
                    5 distinct zones: Ibadan Metropolis, Ibarapa, Oyo, Ogbomoso, and Oke-Ogun.
                  </p>
                </div>

                <div style={{ marginTop: 24 }}>
                  <Link
                    href="/coverage"
                    style={{
                      fontSize: '13px',
                      fontWeight: 600,
                      color: '#2A1C16',
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <span>Explore 5-zone breakdown</span>
                    <span>↗</span>
                  </Link>
                </div>
              </div>

              {/* Feature 06: Newsroom & Open Civic Data */}
              <div
                style={{
                  backgroundColor: '#FAF8F2',
                  borderRadius: '24px',
                  padding: '32px 28px',
                  border: '1px solid #ECE6DC',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 16,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: "'JetBrains Mono', monospace",
                        fontSize: '12px',
                        fontWeight: 700,
                        color: '#C99A27',
                      }}
                    >
                      06
                    </span>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 650,
                        padding: '3px 10px',
                        borderRadius: '9999px',
                        backgroundColor: '#FFFFFF',
                        color: '#2A1C16',
                      }}
                    >
                      Open Data
                    </span>
                  </div>

                  <h3
                    style={{
                      fontSize: '19px',
                      fontWeight: 500,
                      color: '#0A0B0D',
                      margin: '0 0 10px 0',
                    }}
                  >
                    Newsroom &amp; Civic Data Syndication
                  </h3>

                  <p
                    style={{
                      fontSize: '14px',
                      lineHeight: 1.6,
                      color: '#5B616E',
                      margin: 0,
                    }}
                  >
                    Structured feeds and embeddable live tables for journalists, researchers, and legal teams
                    needing reconciled tallies and immutable audit trails without guesswork.
                  </p>
                </div>

                <div style={{ marginTop: 24 }}>
                  <Link
                    href="/methodology"
                    style={{
                      fontSize: '13px',
                      fontWeight: 600,
                      color: '#2A1C16',
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <span>Data syndication specs</span>
                    <span>↗</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            7. VERIFICATION SECTION ("Every total has a path back to PU")
            5-Stage Horizontal Progression Rail (NEIS Style)
           ============================================================ */}
        <section
          id="verification"
          style={{
            padding: 'clamp(64px, 8vw, 96px) 24px',
            backgroundColor: '#FAF8F2',
            borderBottom: '1px solid #ECE6DC',
          }}
        >
          <div style={{ maxWidth: 1240, margin: '0 auto' }}>
            {/* Centered Section Head */}
            <div style={{ textAlign: 'center', maxWidth: 720, margin: '0 auto 48px' }}>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  color: '#C99A27',
                  display: 'block',
                  marginBottom: 8,
                }}
              >
                Verification Ladder
              </span>
              <h2
                style={{
                  fontSize: 'clamp(2rem, 3.4vw, 2.8rem)',
                  fontWeight: 400,
                  letterSpacing: '-0.025em',
                  color: '#0A0B0D',
                  margin: '0 0 14px 0',
                }}
              >
                Every total has a path back to the polling unit.
              </h2>
              <p style={{ fontSize: '15px', lineHeight: 1.6, color: '#5B616E', margin: 0 }}>
                Oyo Election Monitor separates what has been reported, what has been checked,
                and what has been officially declared by statutory returning officers.
              </p>
            </div>

            {/* 5-Step Verification Rail */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: 16,
                marginBottom: 36,
              }}
            >
              {/* Step 1 */}
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '20px',
                  padding: '24px 20px',
                  border: '1px solid #DED8CE',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div
                    style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: '12px',
                      fontWeight: 700,
                      color: '#C99A27',
                      marginBottom: 12,
                    }}
                  >
                    01
                  </div>
                  <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#0A0B0D', margin: '0 0 6px 0' }}>
                    Polling Unit
                  </h3>
                  <p style={{ fontSize: '13px', lineHeight: 1.5, color: '#5B616E', margin: 0 }}>
                    Form EC8A result signed by party agents and scanned at the unit.
                  </p>
                </div>
                <div
                  style={{
                    marginTop: 16,
                    paddingTop: 12,
                    borderTop: '1px solid #ECE6DC',
                    fontSize: '11px',
                    fontFamily: "'JetBrains Mono', monospace",
                    color: '#7C828A',
                  }}
                >
                  4,783 PUs
                </div>
              </div>

              {/* Step 2 */}
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '20px',
                  padding: '24px 20px',
                  border: '1px solid #DED8CE',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div
                    style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: '12px',
                      fontWeight: 700,
                      color: '#C99A27',
                      marginBottom: 12,
                    }}
                  >
                    02
                  </div>
                  <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#0A0B0D', margin: '0 0 6px 0' }}>
                    Ward Collation
                  </h3>
                  <p style={{ fontSize: '13px', lineHeight: 1.5, color: '#5B616E', margin: 0 }}>
                    Polling unit totals reconciled into Form EC8B ward returns.
                  </p>
                </div>
                <div
                  style={{
                    marginTop: 16,
                    paddingTop: 12,
                    borderTop: '1px solid #ECE6DC',
                    fontSize: '11px',
                    fontFamily: "'JetBrains Mono', monospace",
                    color: '#7C828A',
                  }}
                >
                  351 Wards
                </div>
              </div>

              {/* Step 3 */}
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '20px',
                  padding: '24px 20px',
                  border: '1px solid #DED8CE',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div
                    style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: '12px',
                      fontWeight: 700,
                      color: '#C99A27',
                      marginBottom: 12,
                    }}
                  >
                    03
                  </div>
                  <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#0A0B0D', margin: '0 0 6px 0' }}>
                    LGA Collation
                  </h3>
                  <p style={{ fontSize: '13px', lineHeight: 1.5, color: '#5B616E', margin: 0 }}>
                    Ward totals cross-checked against Form EC8C LGA collation summaries.
                  </p>
                </div>
                <div
                  style={{
                    marginTop: 16,
                    paddingTop: 12,
                    borderTop: '1px solid #ECE6DC',
                    fontSize: '11px',
                    fontFamily: "'JetBrains Mono', monospace",
                    color: '#7C828A',
                  }}
                >
                  33 LGAs
                </div>
              </div>

              {/* Step 4 */}
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '20px',
                  padding: '24px 20px',
                  border: '1px solid #DED8CE',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div
                    style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: '12px',
                      fontWeight: 700,
                      color: '#C99A27',
                      marginBottom: 12,
                    }}
                  >
                    04
                  </div>
                  <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#0A0B0D', margin: '0 0 6px 0' }}>
                    State Collation
                  </h3>
                  <p style={{ fontSize: '13px', lineHeight: 1.5, color: '#5B616E', margin: 0 }}>
                    Certified Form EC8D compiled at the State Collation Centre in Ibadan.
                  </p>
                </div>
                <div
                  style={{
                    marginTop: 16,
                    paddingTop: 12,
                    borderTop: '1px solid #ECE6DC',
                    fontSize: '11px',
                    fontFamily: "'JetBrains Mono', monospace",
                    color: '#7C828A',
                  }}
                >
                  Ibadan HQ
                </div>
              </div>

              {/* Step 5 */}
              <div
                style={{
                  backgroundColor: '#2A1C16',
                  color: '#FAF8F2',
                  borderRadius: '20px',
                  padding: '24px 20px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div
                    style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: '12px',
                      fontWeight: 700,
                      color: '#C99A27',
                      marginBottom: 12,
                    }}
                  >
                    05
                  </div>
                  <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#FAF8F2', margin: '0 0 6px 0' }}>
                    Declaration
                  </h3>
                  <p style={{ fontSize: '13px', lineHeight: 1.5, color: '#B8AFA6', margin: 0 }}>
                    Official statutory declaration by INEC Returning Officer remains distinct.
                  </p>
                </div>
                <div
                  style={{
                    marginTop: 16,
                    paddingTop: 12,
                    borderTop: '1px solid rgba(255, 255, 255, 0.1)',
                    fontSize: '11px',
                    color: '#C99A27',
                    fontWeight: 600,
                  }}
                >
                  Statutory Record
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: 16,
              }}
            >
              <Link
                href="/methodology"
                style={{
                  height: 48,
                  padding: '0 24px',
                  borderRadius: '9999px',
                  backgroundColor: '#2A1C16',
                  color: '#FAF8F2',
                  fontSize: '14px',
                  fontWeight: 600,
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <span>Read Verification Methodology</span>
                <span>↗</span>
              </Link>
            </div>
          </div>
        </section>

        {/* ============================================================
            8. AUDIENCES SECTION ("Different decisions. Same evidence.")
           ============================================================ */}
        <section
          style={{
            padding: 'clamp(64px, 8vw, 96px) 24px',
            backgroundColor: '#FFFFFF',
            borderBottom: '1px solid #ECE6DC',
          }}
        >
          <div style={{ maxWidth: 1240, margin: '0 auto' }}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'flex-end',
                justifyContent: 'space-between',
                gap: 24,
                marginBottom: 48,
              }}
            >
              <div style={{ maxWidth: 640 }}>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                    color: '#C99A27',
                    display: 'block',
                    marginBottom: 8,
                  }}
                >
                  Built for the People of Oyo State
                </span>
                <h2
                  style={{
                    fontSize: 'clamp(2rem, 3.4vw, 2.8rem)',
                    fontWeight: 400,
                    letterSpacing: '-0.025em',
                    color: '#0A0B0D',
                    margin: 0,
                  }}
                >
                  Different decisions. Same evidence.
                </h2>
              </div>
              <p
                style={{
                  fontSize: '15px',
                  lineHeight: 1.6,
                  color: '#5B616E',
                  margin: 0,
                  maxWidth: 480,
                }}
              >
                Whether you are a voter in Ibadan North or an observer in Saki West,
                the same unvarnished evidence ledger is accessible to everyone.
              </p>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: 24,
              }}
            >
              <article
                style={{
                  padding: '32px 26px',
                  borderRadius: '24px',
                  backgroundColor: '#FAF8F2',
                  border: '1px solid #ECE6DC',
                }}
              >
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#C99A27', textTransform: 'uppercase' }}>
                  Citizens
                </span>
                <h3 style={{ fontSize: '20px', fontWeight: 500, color: '#0A0B0D', margin: '8px 0 10px 0' }}>
                  Follow the result.
                </h3>
                <p style={{ fontSize: '14px', lineHeight: 1.6, color: '#5B616E', margin: '0 0 20px 0' }}>
                  Find your constituency, inspect your polling-unit Form EC8A returns, and verify that your vote counts in daylight.
                </p>
                <Link href="/results" style={{ fontSize: '13px', fontWeight: 600, color: '#2A1C16', textDecoration: 'none' }}>
                  View live elections ↗
                </Link>
              </article>

              <article
                style={{
                  padding: '32px 26px',
                  borderRadius: '24px',
                  backgroundColor: '#FAF8F2',
                  border: '1px solid #ECE6DC',
                }}
              >
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#C99A27', textTransform: 'uppercase' }}>
                  Civic Observers
                </span>
                <h3 style={{ fontSize: '20px', fontWeight: 500, color: '#0A0B0D', margin: '8px 0 10px 0' }}>
                  Audit field returns.
                </h3>
                <p style={{ fontSize: '14px', lineHeight: 1.6, color: '#5B616E', margin: '0 0 20px 0' }}>
                  Review coverage velocity, source documentation, and arithmetic reconciliation across all 33 Local Government Areas.
                </p>
                <Link href="/coverage" style={{ fontSize: '13px', fontWeight: 600, color: '#2A1C16', textDecoration: 'none' }}>
                  Inspect LGA matrix ↗
                </Link>
              </article>

              <article
                style={{
                  padding: '32px 26px',
                  borderRadius: '24px',
                  backgroundColor: '#FAF8F2',
                  border: '1px solid #ECE6DC',
                }}
              >
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#C99A27', textTransform: 'uppercase' }}>
                  Newsrooms
                </span>
                <h3 style={{ fontSize: '20px', fontWeight: 500, color: '#0A0B0D', margin: '8px 0 10px 0' }}>
                  Report from data.
                </h3>
                <p style={{ fontSize: '14px', lineHeight: 1.6, color: '#5B616E', margin: '0 0 20px 0' }}>
                  Access structured race data, ward summaries, and certified Form EC8A documentation for television, radio, and digital broadcasts.
                </p>
                <Link href="/methodology" style={{ fontSize: '13px', fontWeight: 600, color: '#2A1C16', textDecoration: 'none' }}>
                  Review methodology ↗
                </Link>
              </article>

              <article
                style={{
                  padding: '32px 26px',
                  borderRadius: '24px',
                  backgroundColor: '#FAF8F2',
                  border: '1px solid #ECE6DC',
                }}
              >
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#C99A27', textTransform: 'uppercase' }}>
                  Researchers
                </span>
                <h3 style={{ fontSize: '20px', fontWeight: 500, color: '#0A0B0D', margin: '8px 0 10px 0' }}>
                  Inspect evidence.
                </h3>
                <p style={{ fontSize: '14px', lineHeight: 1.6, color: '#5B616E', margin: '0 0 20px 0' }}>
                  Analyze historical collation trails, voter turnout spreads, and verified vote discrepancies with permanent timestamped records.
                </p>
                <Link href="/about" style={{ fontSize: '13px', fontWeight: 600, color: '#2A1C16', textDecoration: 'none' }}>
                  Explore transparency ↗
                </Link>
              </article>
            </div>
          </div>
        </section>

        {/* ============================================================
            9. FAQ SECTION (COMMON QUESTIONS)
           ============================================================ */}
        <section
          style={{
            padding: 'clamp(64px, 8vw, 96px) 24px',
            backgroundColor: '#FAF8F2',
            borderBottom: '1px solid #ECE6DC',
          }}
        >
          <div style={{ maxWidth: 960, margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: 48 }}>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  color: '#C99A27',
                  display: 'block',
                  marginBottom: 8,
                }}
              >
                Common Questions
              </span>
              <h2
                style={{
                  fontSize: 'clamp(2rem, 3.4vw, 2.8rem)',
                  fontWeight: 400,
                  letterSpacing: '-0.025em',
                  color: '#0A0B0D',
                  margin: 0,
                }}
              >
                What this platform is — and what it is not.
              </h2>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {faqItems.map((item, index) => {
                const isOpen = activeFaq === index;
                return (
                  <div
                    key={item.q}
                    style={{
                      borderRadius: '20px',
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #DED8CE',
                      overflow: 'hidden',
                      transition: 'border-color 150ms ease',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveFaq(isOpen ? null : index)}
                      style={{
                        width: '100%',
                        padding: '22px 24px',
                        background: 'none',
                        border: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        cursor: 'pointer',
                        textAlign: 'left',
                        color: '#0A0B0D',
                      }}
                    >
                      <span style={{ fontSize: '16px', fontWeight: 500, letterSpacing: '-0.01em' }}>
                        {item.q}
                      </span>
                      <span
                        style={{
                          transform: isOpen ? 'rotate(180deg)' : 'none',
                          transition: 'transform 200ms ease',
                          color: '#7C828A',
                          fontSize: '14px',
                        }}
                      >
                        ▼
                      </span>
                    </button>
                    {isOpen && (
                      <div
                        style={{
                          padding: '0 24px 22px',
                          fontSize: '14px',
                          lineHeight: 1.65,
                          color: '#5B616E',
                          borderTop: '1px solid #FAF8F2',
                        }}
                      >
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ============================================================
            10. PRE-FOOTER INSTITUTIONAL CTA BAND (COINBASE DARK BAND)
            Display weight 400, deep chocolate background, pill CTAs
           ============================================================ */}
        <section
          style={{
            padding: 'clamp(72px, 9vw, 112px) 24px',
            backgroundColor: '#2A1C16',
            color: '#FAF8F2',
            textAlign: 'center',
          }}
        >
          <div style={{ maxWidth: 760, margin: '0 auto' }}>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: '#C99A27',
                display: 'block',
                marginBottom: 16,
              }}
            >
              Oyo State Election Monitoring &amp; Verification Platform
            </span>

            <h2
              style={{
                fontSize: 'clamp(2.2rem, 4.4vw, 3.4rem)',
                fontWeight: 400,
                letterSpacing: '-0.03em',
                color: '#FAF8F2',
                margin: '0 0 16px 0',
                lineHeight: 1.12,
              }}
            >
              See the election.{' '}
              <span style={{ color: '#C99A27' }}>Inspect the evidence.</span>
            </h2>

            <p
              style={{
                fontSize: '16px',
                lineHeight: 1.6,
                color: '#B8AFA6',
                margin: '0 auto 36px',
                maxWidth: 580,
              }}
            >
              Public results remain completely open and freely accessible. Independent verification
              and parallel audit records across all 33 Local Government Areas of Oyo State.
            </p>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                alignItems: 'center',
                gap: 14,
              }}
            >
              <Link
                href="/results"
                style={{
                  height: 52,
                  padding: '0 32px',
                  borderRadius: '9999px',
                  backgroundColor: '#C99A27',
                  color: '#2A1C16',
                  fontSize: '15px',
                  fontWeight: 700,
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  boxShadow: '0 4px 14px rgba(201, 154, 39, 0.3)',
                  transition: 'all 150ms ease',
                }}
              >
                <span>Explore Live Elections</span>
                <span>↗</span>
              </Link>

              <Link
                href="/methodology"
                style={{
                  height: 52,
                  padding: '0 26px',
                  borderRadius: '9999px',
                  backgroundColor: 'transparent',
                  color: '#FAF8F2',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  fontSize: '15px',
                  fontWeight: 600,
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  transition: 'all 150ms ease',
                }}
              >
                <span>Review Methodology</span>
                <span>→</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* 11. INSTITUTIONAL FOOTER */}
      <PublicFooter />
    </div>
  );
}
