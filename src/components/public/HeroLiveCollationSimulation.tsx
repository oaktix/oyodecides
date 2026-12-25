'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { SpotlightCard } from '@/components/common/ReactBits';
import { getActiveElectionId } from '@/lib/results/active-election';

interface SimulatedParty {
  id: string;
  code: string;
  name: string;
  badge: string;
  badgeBg: string;
  badgeColor: string;
  avatarBg: string;
  baseVotes: number;
  initialShare: number;
}

const INITIAL_PARTIES: SimulatedParty[] = [
  {
    id: 'sim-a',
    code: 'Party A',
    name: 'Progressive Alliance (Party A)',
    badge: 'PARTY A',
    badgeBg: '#1E40AF',
    badgeColor: '#FFFFFF',
    avatarBg: '#1E40AF',
    baseVotes: 412580,
    initialShare: 46.8,
  },
  {
    id: 'sim-b',
    code: 'Party B',
    name: 'Democratic Coalition (Party B)',
    badge: 'PARTY B',
    badgeBg: '#0284C7',
    badgeColor: '#FFFFFF',
    avatarBg: '#0284C7',
    baseVotes: 268420,
    initialShare: 30.4,
  },
  {
    id: 'sim-c',
    code: 'Party C',
    name: 'National Movement (Party C)',
    badge: 'PARTY C',
    badgeBg: '#15803D',
    badgeColor: '#FFFFFF',
    avatarBg: '#15803D',
    baseVotes: 145200,
    initialShare: 16.5,
  },
  {
    id: 'sim-d',
    code: 'Party D',
    name: 'Peoples Congress (Party D)',
    badge: 'PARTY D',
    badgeBg: '#D97706',
    badgeColor: '#FFFFFF',
    avatarBg: '#D97706',
    baseVotes: 55400,
    initialShare: 6.3,
  },
];

export function HeroLiveCollationSimulation() {
  const activeElectionId = getActiveElectionId();
  const [pusProcessed, setPusProcessed] = useState<number>(3842);
  const [pulseActive, setPulseActive] = useState<boolean>(false);
  const [lastFeedTime, setLastFeedTime] = useState<string>('Live Inflow');
  const [parties, setParties] = useState<SimulatedParty[]>(INITIAL_PARTIES);

  // Animated simulated ingestion tick (neutral demonstration without real party/candidate names)
  useEffect(() => {
    const timer = setInterval(() => {
      setPulseActive(true);
      setTimeout(() => setPulseActive(false), 800);

      setPusProcessed((prev) => {
        const next = prev >= 5980 ? 3840 : prev + Math.floor(Math.random() * 8) + 3;
        return next;
      });

      setParties((prev) => {
        const delta = Math.floor(Math.random() * 45) + 15;
        const targetIndex = Math.floor(Math.random() * prev.length);
        const updated = prev.map((p, idx) => {
          if (idx === targetIndex) {
            return { ...p, baseVotes: p.baseVotes + delta };
          }
          return p;
        });
        const total = updated.reduce((s, p) => s + p.baseVotes, 0);
        return updated.map((p) => ({
          ...p,
          initialShare: total > 0 ? Number(((p.baseVotes / total) * 100).toFixed(1)) : p.initialShare,
        }));
      });

      const d = new Date();
      setLastFeedTime(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')} WAT`);
    }, 3800);

    return () => clearInterval(timer);
  }, []);

  const totalPUs = 6390;
  const coveragePercent = ((pusProcessed / totalPUs) * 100).toFixed(1);

  return (
    <div style={{ position: 'relative' }}>
      <SpotlightCard
        spotlightColor="rgba(201, 154, 39, 0.14)"
        spotlightRadius={450}
        borderRadius="24px"
        borderColor="#DED8CE"
        style={{
          boxShadow: '0 20px 48px -12px rgba(42, 28, 22, 0.16)',
          overflow: 'hidden',
        }}
      >
        {/* Top Control Bar with Pulsing Live Ingestion Status */}
        <div
          style={{
            padding: '12px 20px',
            backgroundColor: '#2A1C16',
            color: '#FAF8F2',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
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
              Collation Architecture Preview
            </span>
          </div>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              backgroundColor: 'rgba(5, 177, 105, 0.15)',
              border: '1px solid rgba(5, 177, 105, 0.35)',
              padding: '3px 10px',
              borderRadius: '9999px',
              fontSize: '11px',
              fontWeight: 700,
              color: '#05B169',
              letterSpacing: '0.04em',
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                backgroundColor: '#05B169',
                display: 'inline-block',
                transform: pulseActive ? 'scale(1.4)' : 'scale(1)',
                transition: 'transform 0.3s ease',
              }}
            />
            <span>SIMULATION INGESTION</span>
          </div>
        </div>

        {/* Head: Neutral Election Scope Header */}
        <div
          style={{
            padding: '18px 24px',
            borderBottom: '1px solid #ECE6DC',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 16,
            backgroundColor: '#FFFFFF',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <span
                style={{
                  fontSize: '10.5px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  color: '#C99A27',
                  backgroundColor: 'rgba(201, 154, 39, 0.1)',
                  padding: '2px 8px',
                  borderRadius: '4px',
                }}
              >
                Simulated Collation View
              </span>
              <span style={{ fontSize: '11px', color: '#7C828A' }}>• Non-Partisan Demo</span>
            </div>
            <h2
              style={{
                fontSize: '20px',
                fontWeight: 600,
                margin: '0 0 3px 0',
                color: '#0A0B0D',
                letterSpacing: '-0.02em',
              }}
            >
              Real-Time Collation Stream
            </h2>
            <p style={{ fontSize: '12.5px', color: '#5B616E', margin: 0 }}>
              33 LGAs · 351 Wards · 6,289 Polling Units
            </p>
          </div>

          {/* Dynamic Progress Badge */}
          <div
            style={{
              textAlign: 'center',
              padding: '8px 14px',
              borderRadius: '14px',
              backgroundColor: '#F4F0E8',
              border: '1px solid #DED8CE',
            }}
          >
            <div
              style={{
                fontSize: '18px',
                fontWeight: 700,
                fontFamily: "'JetBrains Mono', monospace",
                color: '#05B169',
              }}
            >
              {coveragePercent}%
            </div>
            <div style={{ fontSize: '9.5px', color: '#7C828A', textTransform: 'uppercase', fontWeight: 600 }}>
              Audit Progress
            </div>
          </div>
        </div>

        {/* Metric Strip */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 1,
            backgroundColor: '#ECE6DC',
            borderBottom: '1px solid #ECE6DC',
          }}
        >
          <div style={{ padding: '10px 14px', backgroundColor: '#FFFFFF' }}>
            <span style={{ fontSize: '10px', color: '#7C828A', display: 'block' }}>
              PUs Ingested
            </span>
            <strong
              style={{
                fontSize: '12.5px',
                fontFamily: "'JetBrains Mono', monospace",
                fontWeight: 600,
                color: '#0A0B0D',
              }}
            >
              {pusProcessed.toLocaleString()} / 6,289
            </strong>
          </div>

          <div style={{ padding: '10px 14px', backgroundColor: '#FFFFFF' }}>
            <span style={{ fontSize: '10px', color: '#7C828A', display: 'block' }}>
              Math Invariant
            </span>
            <strong
              style={{
                fontSize: '11.5px',
                fontWeight: 600,
                color: '#05B169',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              ✓ Balanced Tally
            </strong>
          </div>

          <div style={{ padding: '10px 14px', backgroundColor: '#FFFFFF' }}>
            <span style={{ fontSize: '10px', color: '#7C828A', display: 'block' }}>
              Stream Telemetry
            </span>
            <strong
              style={{
                fontSize: '12px',
                fontFamily: "'JetBrains Mono', monospace",
                fontWeight: 600,
                color: '#0A0B0D',
              }}
            >
              {lastFeedTime}
            </strong>
          </div>
        </div>

        {/* Neutral Candidate / Party Simulation Table */}
        <div style={{ padding: '14px 18px', backgroundColor: '#FFFFFF' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1.4fr 0.6fr 1fr 1fr',
              gap: 8,
              fontSize: '10.5px',
              fontWeight: 600,
              color: '#7C828A',
              paddingBottom: 6,
              borderBottom: '1px solid #ECE6DC',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
            }}
          >
            <span>Simulated Entity</span>
            <span>Badge</span>
            <span style={{ textAlign: 'right' }}>Votes</span>
            <span style={{ textAlign: 'right' }}>Share</span>
          </div>

          {parties.map((party, index) => {
            const isLeading = index === 0;
            return (
              <div
                key={party.id}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1.4fr 0.6fr 1fr 1fr',
                  gap: 8,
                  alignItems: 'center',
                  padding: '9px 0',
                  borderBottom: index < parties.length - 1 ? '1px solid #ECE6DC' : 'none',
                  backgroundColor: isLeading ? 'rgba(30, 64, 175, 0.02)' : 'transparent',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: '50%',
                      backgroundColor: party.avatarBg,
                      color: '#FFFFFF',
                      fontSize: '10px',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {party.badge.slice(-1)}
                  </span>
                  <div>
                    <strong style={{ fontSize: '12px', color: isLeading ? '#1E40AF' : '#0A0B0D', display: 'block' }}>
                      {party.name}
                    </strong>
                    <small style={{ fontSize: '9.5px', color: '#7C828A' }}>
                      {isLeading ? 'Simulated Plurality' : 'Simulated Contender'}
                    </small>
                  </div>
                </div>

                <div>
                  <span
                    style={{
                      fontSize: '9.5px',
                      fontWeight: 700,
                      backgroundColor: party.badgeBg,
                      color: party.badgeColor,
                      padding: '2px 7px',
                      borderRadius: '9999px',
                      letterSpacing: '0.02em',
                    }}
                  >
                    {party.badge}
                  </span>
                </div>

                <div
                  style={{
                    textAlign: 'right',
                    fontFamily: "'JetBrains Mono', monospace",
                    fontWeight: isLeading ? 700 : 500,
                    fontSize: '12.5px',
                    color: isLeading ? '#0A0B0D' : '#5B616E',
                  }}
                >
                  {party.baseVotes.toLocaleString()}
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div
                    style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontWeight: isLeading ? 700 : 500,
                      fontSize: '12.5px',
                      color: isLeading ? '#1E40AF' : '#5B616E',
                    }}
                  >
                    {party.initialShare}%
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
                        width: `${party.initialShare}%`,
                        height: '100%',
                        backgroundColor: party.badgeBg,
                        transition: 'width 0.4s ease',
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Console Neutral Footer & Disclaimer */}
        <div
          style={{
            padding: '12px 18px',
            backgroundColor: '#F4F0E8',
            borderTop: '1px solid #ECE6DC',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '11.5px',
          }}
        >
          <span style={{ color: '#5B616E', fontWeight: 500 }}>
            🔒 Form EC8A Audit Engine Ready
          </span>
          <Link
            href={`/results?electionId=${activeElectionId}`}
            style={{
              color: '#2A1C16',
              fontWeight: 700,
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <span>Inspect Live Official Results</span>
            <span>↗</span>
          </Link>
        </div>
      </SpotlightCard>

      {/* Floating Signal Badges */}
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
        <span style={{ color: '#7C828A' }}>Simulation:</span>
        <strong style={{ fontFamily: "'JetBrains Mono', monospace", color: '#05B169' }}>
          {coveragePercent}%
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
        <span style={{ color: '#7C828A' }}>Authentic Scope:</span>
        <strong style={{ fontFamily: "'JetBrains Mono', monospace", color: '#2A1C16' }}>
          6,289 PUs
        </strong>
      </div>
    </div>
  );
}
