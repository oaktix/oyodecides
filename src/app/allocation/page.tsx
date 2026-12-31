'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { IconCheckCircle, IconMapPin, IconRefresh, IconShield } from '@/components/common/Icons';

interface LgaAllocation {
  id: string;
  name: string;
  lga: string;
  allocatedAt: string;
}

// OYO DECIDES brand palette harmonized for Apple-HIG wheel segments
const SLICE_PALETTE = [
  { bg: '#2A1C16', text: '#FAF8F2' }, // Deep Espresso
  { bg: '#C99A27', text: '#1D1D1F' }, // Warm Mustard Gold
  { bg: '#15803D', text: '#FFFFFF' }, // Civic Green
  { bg: '#5C4033', text: '#FAF8F2' }, // Warm Cocoa
  { bg: '#E5B842', text: '#1D1D1F' }, // Light Gold
  { bg: '#3B2820', text: '#FAF8F2' }, // Roast Brown
  { bg: '#1E6F50', text: '#FFFFFF' }, // Emerald
];

function polarToCartesian(cx: number, cy: number, r: number, angleDegFromTop: number) {
  const rad = ((angleDegFromTop - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSector(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

export default function LgaAllocationRoulettePage() {
  const [name, setName] = useState('');
  const [remaining, setRemaining] = useState<string[]>([]);
  const [allocations, setAllocations] = useState<LgaAllocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSpinning, setIsSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [resultModal, setResultModal] = useState<LgaAllocation | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isResetting, setIsResetting] = useState(false);

  const fetchState = useCallback(async () => {
    try {
      const res = await fetch(`/api/allocation?_t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setRemaining(Array.isArray(data.remaining) ? data.remaining : []);
        setAllocations(Array.isArray(data.allocations) ? data.allocations : []);
      }
    } catch {
      // Silent retry on next poll
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchState();
    const timer = setInterval(() => {
      if (!isSpinning) fetchState();
    }, 5000);
    return () => clearInterval(timer);
  }, [fetchState, isSpinning]);

  const handleSpin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSpinning || remaining.length === 0) return;

    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setErrorMsg('Please enter your full name before spinning the wheel.');
      return;
    }

    setErrorMsg(null);
    setResultModal(null);

    // Snapshot wheel items currently displayed so animation lands on the exact slice
    const wheelSnapshot = [...remaining];

    try {
      const res = await fetch('/api/allocation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmed }),
      });
      const json = await res.json();

      if (!res.ok) {
        setErrorMsg(json?.error || 'Could not allocate an LGA. Please try again.');
        fetchState();
        return;
      }

      const picked: LgaAllocation = json.allocation;
      const sliceIndex = wheelSnapshot.indexOf(picked.lga);
      const count = wheelSnapshot.length || 1;
      const sliceAngle = 360 / count;
      const targetCenter = sliceIndex >= 0 ? sliceIndex * sliceAngle + sliceAngle / 2 : 0;
      const desiredMod = (360 - targetCenter) % 360;
      const currentMod = ((rotation % 360) + 360) % 360;
      const delta = (desiredMod - currentMod + 360) % 360;
      const nextRotation = rotation + 6 * 360 + delta;

      setIsSpinning(true);
      setRotation(nextRotation);

      setTimeout(() => {
        setIsSpinning(false);
        setResultModal(picked);
        setRemaining(Array.isArray(json.remaining) ? json.remaining : []);
        setAllocations(Array.isArray(json.allocations) ? json.allocations : []);
        setName('');
      }, 4600);
    } catch {
      setErrorMsg('Network error. Please check your connection and try again.');
    }
  };

  const handleReset = async () => {
    if (!window.confirm(`Reset all ${totalCount} LGA allocations and restore every LGA to the wheel?`)) return;
    setIsResetting(true);
    try {
      const res = await fetch('/api/allocation', { method: 'DELETE' });
      if (res.ok) {
        const data = await res.json();
        setRemaining(data.remaining || []);
        setAllocations(data.allocations || []);
        setResultModal(null);
        setErrorMsg(null);
        setRotation(0);
      } else {
        setErrorMsg(
          res.status === 401 || res.status === 403
            ? 'Only a signed-in Super Admin can reset the allocations.'
            : 'The allocations could not be reset. Please try again.',
        );
      }
    } catch {
      setErrorMsg('Network error. Please check your connection and try again.');
    } finally {
      setIsResetting(false);
    }
  };

  const totalCount = allocations.length + remaining.length;
  const assignedCount = allocations.length;
  const wheelCount = remaining.length;

  return (
    <div
      style={{
        minHeight: '100dvh',
        backgroundColor: '#F5F5F7',
        color: '#1D1D1F',
        fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, sans-serif',
        padding: '24px 16px 64px',
      }}
    >
      <div style={{ maxWidth: 1040, margin: '0 auto' }}>
        {/* Top Navigation Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            marginBottom: 24,
          }}
        >
          <Link
            href="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '13.5px',
              fontWeight: 600,
              color: '#2A1C16',
              textDecoration: 'none',
              padding: '8px 16px',
              borderRadius: 9999,
              backgroundColor: '#FFFFFF',
              border: '1px solid rgba(0,0,0,0.08)',
              boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
            }}
          >
            <span>&larr; OYO DECIDES Home</span>
          </Link>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '7px 14px',
              borderRadius: 9999,
              backgroundColor: '#FAF8F2',
              border: '1px solid #ECE6DC',
              fontSize: '12.5px',
              fontWeight: 700,
              color: '#2A1C16',
            }}
          >
            <IconMapPin size={14} style={{ color: '#C99A27' }} />
            <span>
              {wheelCount} of {totalCount} LGAs Remaining
            </span>
          </div>
        </div>

        {/* Centered Hero Title */}
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 48,
              height: 48,
              borderRadius: 14,
              background: 'linear-gradient(145deg, #2A1C16 0%, #1D1D1F 100%)',
              color: '#FAF8F2',
              fontWeight: 700,
              fontSize: '16px',
              marginBottom: 12,
              boxShadow: '0 8px 20px rgba(42, 28, 22, 0.16)',
            }}
          >
            OY
          </div>
          <h1
            style={{
              fontSize: 'clamp(1.6rem, 3.5vw, 2.2rem)',
              fontWeight: 700,
              letterSpacing: '-0.03em',
              margin: '0 0 8px 0',
              color: '#1D1D1F',
            }}
          >
            LGA Deployment Roulette
          </h1>
          <p style={{ fontSize: '15px', color: '#6E6E73', margin: 0, maxWidth: 540, marginInline: 'auto' }}>
            Enter your full name and spin the wheel to receive your assigned Oyo State Local Government Area. Once drawn, an LGA is removed from the wheel.
          </p>
        </div>

        {/* Main 2-Column Responsive Layout */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: 24,
            alignItems: 'start',
          }}
        >
          {/* LEFT CARD: WHEEL + NAME FORM */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 24,
              border: '1px solid rgba(0, 0, 0, 0.06)',
              boxShadow: '0 18px 45px rgba(0, 0, 0, 0.06)',
              padding: '28px 24px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 24,
            }}
          >
            {/* Wheel Container */}
            <div style={{ position: 'relative', width: '100%', maxWidth: 360, aspectRatio: '1 / 1' }}>
              {/* Top Pointer Triangle */}
              <div
                style={{
                  position: 'absolute',
                  top: -10,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  zIndex: 10,
                  width: 0,
                  height: 0,
                  borderLeft: '14px solid transparent',
                  borderRight: '14px solid transparent',
                  borderTop: '26px solid #C99A27',
                  filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.25))',
                }}
              />

              {loading ? (
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    borderRadius: '50%',
                    backgroundColor: '#FAF8F2',
                    border: '2px dashed #ECE6DC',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#6E6E73',
                    fontSize: '14px',
                    fontWeight: 600,
                  }}
                >
                  Loading wheel...
                </div>
              ) : wheelCount === 0 ? (
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    borderRadius: '50%',
                    backgroundColor: '#FAF8F2',
                    border: '4px solid #15803D',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    padding: 24,
                    gap: 8,
                  }}
                >
                  <IconCheckCircle size={40} style={{ color: '#15803D' }} />
                  <div style={{ fontSize: '18px', fontWeight: 700, color: '#1D1D1F' }}>
                    All {totalCount} LGAs Allocated
                  </div>
                  <div style={{ fontSize: '13px', color: '#6E6E73' }}>
                    Every Local Government on this wheel has been assigned.
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    borderRadius: '50%',
                    boxShadow: '0 12px 32px rgba(42, 28, 22, 0.18)',
                    border: '6px solid #2A1C16',
                    overflow: 'hidden',
                    backgroundColor: '#2A1C16',
                  }}
                >
                  <svg
                    viewBox="0 0 400 400"
                    style={{
                      width: '100%',
                      height: '100%',
                      display: 'block',
                      transform: `rotate(${rotation}deg)`,
                      transition: isSpinning
                        ? 'transform 4.5s cubic-bezier(0.15, 0.85, 0.2, 1)'
                        : 'none',
                    }}
                  >
                    {wheelCount === 1 ? (
                      <g>
                        <circle cx="200" cy="200" r="200" fill={SLICE_PALETTE[0].bg} />
                        <text
                          x="200"
                          y="110"
                          fill={SLICE_PALETTE[0].text}
                          fontSize="18"
                          fontWeight="700"
                          textAnchor="middle"
                        >
                          {remaining[0]}
                        </text>
                      </g>
                    ) : (
                      remaining.map((lga, idx) => {
                        const sliceAngle = 360 / wheelCount;
                        const startAngle = idx * sliceAngle;
                        const endAngle = startAngle + sliceAngle;
                        const midAngle = startAngle + sliceAngle / 2;
                        const palette = SLICE_PALETTE[idx % SLICE_PALETTE.length];
                        const labelPos = polarToCartesian(200, 200, 128, midAngle);
                        return (
                          <g key={lga}>
                            <path
                              d={describeSector(200, 200, 200, startAngle, endAngle)}
                              fill={palette.bg}
                              stroke="#FAF8F2"
                              strokeWidth="1.5"
                            />
                            <text
                              x={labelPos.x}
                              y={labelPos.y}
                              fill={palette.text}
                              fontSize={wheelCount > 10 ? '10.5' : '12.5'}
                              fontWeight="700"
                              textAnchor="middle"
                              dominantBaseline="middle"
                              transform={`rotate(${midAngle - 90}, ${labelPos.x}, ${labelPos.y})`}
                            >
                              {lga}
                            </text>
                          </g>
                        );
                      })
                    )}
                    {/* Center Hub */}
                    <circle cx="200" cy="200" r="28" fill="#FAF8F2" stroke="#2A1C16" strokeWidth="4" />
                    <text
                      x="200"
                      y="201"
                      fill="#2A1C16"
                      fontSize="12"
                      fontWeight="800"
                      textAnchor="middle"
                      dominantBaseline="middle"
                    >
                      OYO
                    </text>
                  </svg>
                </div>
              )}
            </div>

            {/* Celebratory Result Banner */}
            {resultModal && (
              <div
                style={{
                  width: '100%',
                  padding: '18px 20px',
                  borderRadius: 16,
                  backgroundColor: '#F0FDF4',
                  border: '1.5px solid #16A34A',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', color: '#15803D', letterSpacing: '0.06em' }}>
                  Allocation Confirmed
                </div>
                <div style={{ fontSize: '18px', fontWeight: 700, color: '#1D1D1F', marginTop: 4 }}>
                  {resultModal.name} → <span style={{ color: '#15803D' }}>{resultModal.lga}</span>
                </div>
                <div style={{ fontSize: '12.5px', color: '#166534', marginTop: 4 }}>
                  {resultModal.lga} has been removed from the wheel.
                </div>
              </div>
            )}

            {errorMsg && (
              <div
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  borderRadius: 12,
                  backgroundColor: '#FEF2F2',
                  border: '1px solid #FECACA',
                  color: '#B91C1C',
                  fontSize: '13px',
                  fontWeight: 600,
                  textAlign: 'center',
                }}
              >
                {errorMsg}
              </div>
            )}

            {/* Name Input + Spin Form */}
            <form onSubmit={handleSpin} style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label
                  htmlFor="allocator-name"
                  style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: '#1D1D1F', marginBottom: 6 }}
                >
                  Your Full Name (Required to Spin)
                </label>
                <input
                  id="allocator-name"
                  type="text"
                  required
                  disabled={isSpinning || wheelCount === 0}
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  style={{
                    width: '100%',
                    height: 48,
                    padding: '0 14px',
                    fontSize: '15px',
                    color: '#1D1D1F',
                    backgroundColor: '#F5F5F7',
                    border: '1px solid rgba(0, 0, 0, 0.08)',
                    borderRadius: 12,
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <button
                type="submit"
                disabled={isSpinning || wheelCount === 0 || name.trim().length < 2}
                style={{
                  height: 50,
                  width: '100%',
                  borderRadius: 14,
                  border: 'none',
                  backgroundColor: isSpinning || wheelCount === 0 || name.trim().length < 2 ? '#D1D5DB' : '#2A1C16',
                  color: isSpinning || wheelCount === 0 || name.trim().length < 2 ? '#6B7280' : '#FAF8F2',
                  fontSize: '15.5px',
                  fontWeight: 700,
                  cursor: isSpinning || wheelCount === 0 || name.trim().length < 2 ? 'not-allowed' : 'pointer',
                  boxShadow: isSpinning || wheelCount === 0 || name.trim().length < 2 ? 'none' : '0 6px 18px rgba(42, 28, 22, 0.22)',
                  transition: 'all 0.15s ease',
                }}
              >
                {isSpinning
                  ? 'Spinning the Wheel...'
                  : wheelCount === 0
                  ? `All ${totalCount} LGAs Assigned`
                  : 'Spin the Wheel'}
              </button>
            </form>
          </div>

          {/* RIGHT CARD: REMAINING LGAS & LIVE ALLOCATION ROSTER */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Remaining LGAs Pills */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: 24,
                border: '1px solid rgba(0, 0, 0, 0.06)',
                boxShadow: '0 12px 32px rgba(0, 0, 0, 0.05)',
                padding: '22px 20px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#1D1D1F' }}>
                  Available on Wheel ({wheelCount})
                </h2>
                <span style={{ fontSize: '12px', fontWeight: 600, color: '#6E6E73' }}>
                  {assignedCount} Assigned
                </span>
              </div>
              {wheelCount === 0 ? (
                <div style={{ fontSize: '13.5px', color: '#15803D', fontWeight: 600 }}>
                  All {totalCount} LGAs have been drawn.
                </div>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {remaining.map((lga) => (
                    <span
                      key={lga}
                      style={{
                        padding: '6px 12px',
                        borderRadius: 9999,
                        backgroundColor: '#FAF8F2',
                        border: '1px solid #ECE6DC',
                        fontSize: '12.5px',
                        fontWeight: 600,
                        color: '#2A1C16',
                      }}
                    >
                      {lga}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Live Assigned Roster */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: 24,
                border: '1px solid rgba(0, 0, 0, 0.06)',
                boxShadow: '0 12px 32px rgba(0, 0, 0, 0.05)',
                padding: '22px 20px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <IconShield size={16} style={{ color: '#C99A27' }} />
                  <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#1D1D1F' }}>
                    Assigned Roster ({assignedCount}/{totalCount})
                  </h2>
                </div>
                {assignedCount > 0 && (
                  <button
                    type="button"
                    disabled={isResetting || isSpinning}
                    onClick={handleReset}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '6px 12px',
                      borderRadius: 9999,
                      border: '1px solid #FECACA',
                      backgroundColor: '#FEF2F2',
                      color: '#B91C1C',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <IconRefresh size={12} />
                    <span>Reset Draw</span>
                  </button>
                )}
              </div>

              {allocations.length === 0 ? (
                <div style={{ padding: '20px 0', textAlign: 'center', color: '#6E6E73', fontSize: '13.5px' }}>
                  No allocations yet. Enter your name and spin the wheel to start!
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 380, overflowY: 'auto' }}>
                  {allocations.map((item, idx) => (
                    <div
                      key={item.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        padding: '10px 14px',
                        borderRadius: 12,
                        backgroundColor: '#FAF8F2',
                        border: '1px solid #ECE6DC',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '14px', fontWeight: 700, color: '#1D1D1F' }}>
                          {allocations.length - idx}. {item.name}
                        </div>
                        <div style={{ fontSize: '11.5px', color: '#6E6E73' }}>
                          {new Date(item.allocatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                      <span
                        style={{
                          padding: '5px 12px',
                          borderRadius: 9999,
                          backgroundColor: '#2A1C16',
                          color: '#FAF8F2',
                          fontSize: '12px',
                          fontWeight: 700,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {item.lga}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
