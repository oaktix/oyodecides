'use client';

import React, { useState, useEffect } from 'react';
import { IconClock } from '@/components/common/Icons';

interface CountdownTimerProps {
  targetDate: string; // ISO date string or formatted date
  title?: string;
  compact?: boolean;
  onFinished?: () => void;
}

export function CountdownTimer({
  targetDate,
  title = 'Countdown to Polls Opening',
  compact = false,
  onFinished,
}: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    isPast: boolean;
  }>({ days: 0, hours: 0, minutes: 0, seconds: 0, isPast: false });

  useEffect(() => {
    const calculateTime = () => {
      const target = new Date(targetDate).getTime();
      const now = Date.now();
      const diff = target - now;

      if (isNaN(target) || diff <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true });
        if (onFinished && diff <= 0) onFinished();
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTimeLeft({ days, hours, minutes, seconds, isPast: false });
    };

    calculateTime();
    const interval = setInterval(calculateTime, 1000);
    return () => clearInterval(interval);
  }, [targetDate, onFinished]);

  if (timeLeft.isPast) {
    return (
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '6px 12px',
          borderRadius: 9999,
          background: 'rgba(31, 107, 56, 0.1)',
          border: '1px solid rgba(31, 107, 56, 0.25)',
          color: 'var(--color-status-verified, #1F6B38)',
          fontSize: '12px',
          fontWeight: 700,
        }}
      >
        <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'currentColor' }} />
        <span>Election Commenced &bull; Live Collation</span>
      </div>
    );
  }

  if (compact) {
    return (
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          padding: '4px 10px',
          borderRadius: 8,
          background: 'rgba(201, 154, 39, 0.12)',
          border: '1px solid rgba(201, 154, 39, 0.3)',
          color: 'var(--text-primary)',
          fontSize: '11.5px',
          fontFamily: 'monospace',
          fontWeight: 700,
        }}
      >
        <IconClock size={12} style={{ color: 'var(--color-mustard)' }} />
        <span>
          {timeLeft.days}d {String(timeLeft.hours).padStart(2, '0')}h {String(timeLeft.minutes).padStart(2, '0')}m {String(timeLeft.seconds).padStart(2, '0')}s
        </span>
      </div>
    );
  }

  return (
    <div
      style={{
        background: 'linear-gradient(145deg, #1F130E 0%, #301F18 100%)',
        border: '1px solid rgba(201, 154, 39, 0.35)',
        borderRadius: 'var(--radius-md, 16px)',
        padding: '16px 20px',
        color: '#FAF8F2',
        boxShadow: '0 8px 24px rgba(31, 19, 14, 0.2)',
        margin: '12px 0',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 8,
          marginBottom: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: 'var(--color-mustard, #C99A27)',
              boxShadow: '0 0 8px #C99A27',
              animation: 'pulse 2s infinite',
            }}
          />
          <span
            style={{
              fontSize: '11px',
              fontWeight: 800,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: 'var(--color-mustard, #C99A27)',
            }}
          >
            {title}
          </span>
        </div>
        <span
          style={{
            fontSize: '11px',
            color: 'rgba(250, 248, 242, 0.75)',
            fontWeight: 500,
          }}
        >
          Scheduled Date: {new Date(targetDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
        </span>
      </div>

      {/* Countdown Digits Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 10,
          textAlign: 'center',
        }}
      >
        {[
          { label: 'Days', value: timeLeft.days },
          { label: 'Hours', value: String(timeLeft.hours).padStart(2, '0') },
          { label: 'Minutes', value: String(timeLeft.minutes).padStart(2, '0') },
          { label: 'Seconds', value: String(timeLeft.seconds).padStart(2, '0') },
        ].map((unit, idx) => (
          <div
            key={idx}
            style={{
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              borderRadius: 'var(--radius-sm, 10px)',
              padding: '10px 4px',
            }}
          >
            <div
              style={{
                fontSize: 'clamp(1.25rem, 3vw, 1.75rem)',
                fontWeight: 800,
                lineHeight: 1,
                fontFamily: 'monospace',
                color: '#FAF8F2',
                marginBottom: 4,
              }}
            >
              {unit.value}
            </div>
            <div
              style={{
                fontSize: '10px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: 'var(--color-mustard, #C99A27)',
              }}
            >
              {unit.label}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
