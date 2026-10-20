import React from 'react';
import Link from 'next/link';

export const metadata = {
  title: '404 - Page Not Found | Oyo State Election Monitoring',
  description: 'The requested election monitoring page or resource could not be found.',
};

export default function NotFound() {
  return (
    <div
      style={{
        minHeight: '100dvh',
        background: 'var(--bg-canvas, #FAF8F2)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
      }}
    >
      <div
        className="card"
        style={{
          maxWidth: 520,
          width: '100%',
          padding: 'clamp(24px, 5vw, 40px)',
          textAlign: 'center',
          background: '#FFFFFF',
          borderRadius: 20,
          border: '1px solid var(--border-default, #D2C8BA)',
          boxShadow: '0 20px 40px -10px rgba(42, 28, 22, 0.08)',
        }}
      >
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: '50%',
            backgroundColor: 'rgba(201, 154, 39, 0.12)',
            color: 'var(--color-mustard, #C99A27)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 20px',
            fontSize: '26px',
            fontWeight: 800,
          }}
        >
          404
        </div>

        <span
          className="badge badge-mustard font-mono"
          style={{ fontSize: '11px', letterSpacing: '0.06em', textTransform: 'uppercase' }}
        >
          Navigation Resource Missing
        </span>

        <h1
          style={{
            fontSize: 'clamp(1.35rem, 3vw, 1.75rem)',
            fontWeight: 800,
            color: 'var(--text-primary, #141110)',
            margin: '12px 0 8px',
            letterSpacing: '-0.02em',
          }}
        >
          Page or Station Not Found
        </h1>

        <p
          style={{
            fontSize: '13.5px',
            color: 'var(--text-secondary, #3D352E)',
            lineHeight: 1.6,
            marginBottom: 28,
          }}
        >
          The requested election monitor URL, polling station record, or operations desk could not be located. It may have moved or requires verified security clearance.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Link
            href="/"
            className="btn btn-primary"
            style={{
              height: 44,
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: '13.5px',
              textDecoration: 'none',
              borderRadius: 10,
            }}
          >
            &larr; Return to Public Results Center
          </Link>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 4 }}>
            <Link
              href="/field-agent"
              className="btn btn-secondary"
              style={{
                height: 40,
                justifyContent: 'center',
                fontSize: '12.5px',
                fontWeight: 600,
                textDecoration: 'none',
                borderRadius: 10,
              }}
            >
              Field Agent App
            </Link>
            <Link
              href="/portal"
              className="btn btn-secondary"
              style={{
                height: 40,
                justifyContent: 'center',
                fontSize: '12.5px',
                fontWeight: 600,
                textDecoration: 'none',
                borderRadius: 10,
              }}
            >
              Operations Portal
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
