'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from '@/contexts/ThemeContext';
import {
  IconSun,
  IconMoon,
  IconLock,
  IconArrowRight,
} from '@/components/common/Icons';

export function PublicHeader() {
  const { theme, toggleTheme } = useTheme();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 12);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const isResultsPage = pathname === '/results';

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 90,
        backgroundColor: 'var(--bg-surface, #FFFFFF)',
        borderBottom: '1px solid var(--border-default, #DED8CE)',
        backdropFilter: 'saturate(160%) blur(16px)',
        WebkitBackdropFilter: 'saturate(160%) blur(16px)',
        transition: 'background-color 200ms ease, box-shadow 200ms ease',
        boxShadow: scrolled
          ? '0 4px 18px -4px rgba(42, 28, 22, 0.08)'
          : 'none',
      }}
    >
      {/* Top micro-bar for jurisdiction clarity */}
      <div
        style={{
          borderBottom: '1px solid var(--border-subtle, #ECE6DC)',
          backgroundColor: 'var(--bg-surface-raised, #F4F0E8)',
          fontSize: '11px',
          fontWeight: 600,
          color: 'var(--text-secondary, #5A534D)',
          padding: '4px 20px',
        }}
      >
        <div
          style={{
            maxWidth: 1320,
            margin: '0 auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span
              style={{
                display: 'inline-block',
                width: 7,
                height: 7,
                borderRadius: '50%',
                backgroundColor: 'var(--color-status-verified, #1F6B38)',
              }}
            />
            <span>Oyo State Civil Society Election Observation Mission • State Code 30</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <span style={{ color: 'var(--text-muted, #8C8278)' }}>
              Non-Partisan Public Verification &bull; Oyo State 2027
            </span>
          </div>
        </div>
      </div>

      {/* Main Bar: Desktop has left identity & right actions; Mobile has left mark, centered title, and balanced right action */}
      <div
        style={{
          maxWidth: 1320,
          margin: '0 auto',
          padding: '10px 16px',
        }}
      >
        {/* DESKTOP LAYOUT (>= 769px) */}
        <div
          className="hide-mobile"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
          }}
        >
          {/* Brand identity */}
          <Link
            href="/"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              textDecoration: 'none',
              color: 'inherit',
            }}
            aria-label="Oyo State Election Monitor Homepage"
          >
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 'var(--radius-sm, 10px)',
                backgroundColor: 'var(--color-deep-chocolate, #2A1C16)',
                color: 'var(--color-mustard, #C99A27)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '15px',
                letterSpacing: '-0.02em',
                flexShrink: 0,
                boxShadow: '0 2px 8px rgba(42, 28, 22, 0.2)',
              }}
            >
              OY
            </div>
            <div>
              <div
                style={{
                  fontSize: '15.5px',
                  fontWeight: 800,
                  lineHeight: 1.2,
                  color: 'var(--text-primary, #24211F)',
                  letterSpacing: '-0.015em',
                }}
              >
                Oyo Election Monitor
              </div>
              <div
                style={{
                  fontSize: '11px',
                  fontWeight: 500,
                  color: 'var(--text-secondary, #5A534D)',
                  lineHeight: 1.2,
                  marginTop: 2,
                }}
              >
                Independent Results &amp; Verification Ledger
              </div>
            </div>
          </Link>

          {/* Action cluster: Theme, Results CTA, Portal Login */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {/* Theme switcher */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              style={{
                width: 38,
                height: 38,
                borderRadius: '9999px',
                border: '1px solid #DED8CE',
                backgroundColor: '#FFFFFF',
                color: '#5B616E',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'all 150ms ease',
              }}
            >
              {theme === 'light' ? <IconMoon size={15} /> : <IconSun size={15} />}
            </button>

            {!isResultsPage && (
              <Link
                href="/results"
                style={{
                  height: 38,
                  padding: '0 16px',
                  borderRadius: '9999px',
                  backgroundColor: 'var(--bg-surface-raised, #F4F0E8)',
                  color: 'var(--text-primary, #24211F)',
                  border: '1px solid var(--border-default, #DED8CE)',
                  fontSize: '12.5px',
                  fontWeight: 650,
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <span
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: '50%',
                    backgroundColor: '#05B169',
                    boxShadow: '0 0 0 2px rgba(5, 177, 105, 0.25)',
                  }}
                />
                <span>Live Results</span>
              </Link>
            )}

            <Link
              href="/portal"
              style={{
                height: 38,
                padding: '0 18px',
                borderRadius: '9999px',
                backgroundColor: '#2A1C16',
                color: '#FAF8F2',
                fontSize: '12.5px',
                fontWeight: 650,
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                boxShadow: '0 2px 8px rgba(42, 28, 22, 0.16)',
              }}
            >
              <IconLock size={13} style={{ color: 'var(--color-mustard, #C99A27)' }} />
              <span>Staff Portal</span>
            </Link>
          </div>
        </div>

        {/* MOBILE LAYOUT (< 769px): Product title clearly centered, balanced side items, no sprawling menus */}
        <div
          className="hide-desktop"
          style={{
            display: 'grid',
            gridTemplateColumns: '38px 1fr 38px',
            alignItems: 'center',
            width: '100%',
          }}
        >
          {/* Left: Brand mark */}
          <Link
            href="/"
            style={{
              width: 38,
              height: 38,
              borderRadius: 'var(--radius-sm, 10px)',
              backgroundColor: 'var(--color-deep-chocolate, #2A1C16)',
              color: 'var(--color-mustard, #C99A27)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: '14px',
              textDecoration: 'none',
              boxShadow: '0 2px 6px rgba(42, 28, 22, 0.18)',
            }}
            aria-label="Home"
          >
            OY
          </Link>

          {/* Center: Prominent, Centered Product Title */}
          <div
            style={{
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 8px',
              minWidth: 0,
            }}
          >
            <span
              style={{
                fontSize: '15px',
                fontWeight: 800,
                color: 'var(--text-primary, #24211F)',
                letterSpacing: '-0.02em',
                lineHeight: 1.2,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                maxWidth: '100%',
              }}
            >
              Oyo Election Monitor
            </span>
            <span
              style={{
                fontSize: '10.5px',
                fontWeight: 600,
                color: 'var(--text-secondary, #5A534D)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                marginTop: 2,
              }}
            >
              <span
                style={{
                  width: 5,
                  height: 5,
                  borderRadius: '50%',
                  backgroundColor: '#05B169',
                }}
              />
              <span>Public Verification Ledger</span>
            </span>
          </div>

          {/* Right: Balanced Theme Toggle / Portal Access */}
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Link
              href="/portal"
              aria-label="Operations Portal Login"
              title="Staff Portal Login"
              style={{
                width: 38,
                height: 38,
                borderRadius: '9999px',
                backgroundColor: 'var(--bg-surface-raised, #F4F0E8)',
                border: '1px solid var(--border-default, #DED8CE)',
                color: 'var(--color-deep-chocolate, #2A1C16)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                textDecoration: 'none',
              }}
            >
              <IconLock size={14} style={{ color: 'var(--color-mustard, #C99A27)' }} />
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
