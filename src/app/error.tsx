'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Election Platform Runtime Error:', error);
  }, [error]);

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
          border: '1px solid var(--color-status-critical-border, #F5C6C7)',
          boxShadow: '0 20px 40px -10px rgba(158, 42, 43, 0.1)',
        }}
      >
        <div
          style={{
            width: 60,
            height: 60,
            borderRadius: '50%',
            backgroundColor: 'var(--color-status-critical-bg, #FDF2F2)',
            color: 'var(--color-status-critical, #9E2A2B)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 18px',
            fontSize: '24px',
            fontWeight: 800,
          }}
        >
          ⚠️
        </div>

        <span
          className="badge badge-critical font-mono"
          style={{ fontSize: '11px', letterSpacing: '0.06em', textTransform: 'uppercase' }}
        >
          Operational Runtime Exception
        </span>

        <h1
          style={{
            fontSize: 'clamp(1.35rem, 3vw, 1.7rem)',
            fontWeight: 800,
            color: 'var(--text-primary, #141110)',
            margin: '12px 0 8px',
            letterSpacing: '-0.02em',
          }}
        >
          Application Error Encountered
        </h1>

        <p
          style={{
            fontSize: '13.5px',
            color: 'var(--text-secondary, #3D352E)',
            lineHeight: 1.6,
            marginBottom: 20,
          }}
        >
          An unexpected interruption occurred while processing this election module. Offline IndexedDB storage remains safe and unsynced data is protected.
        </p>

        {error?.digest && (
          <div
            className="font-mono text-muted"
            style={{
              fontSize: '11px',
              padding: '8px 12px',
              background: 'var(--bg-canvas, #FAF8F2)',
              borderRadius: 8,
              border: '1px solid var(--border-subtle, #ECE6DC)',
              marginBottom: 24,
              wordBreak: 'break-all',
            }}
          >
            Digest: {error.digest}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button
            type="button"
            onClick={() => reset()}
            className="btn btn-primary"
            style={{
              height: 44,
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: '13.5px',
              borderRadius: 10,
              cursor: 'pointer',
            }}
          >
            ⟳ Attempt Recovery &amp; Re-render
          </button>

          <Link
            href="/"
            className="btn btn-secondary"
            style={{
              height: 42,
              justifyContent: 'center',
              fontWeight: 600,
              fontSize: '13px',
              textDecoration: 'none',
              borderRadius: 10,
            }}
          >
            &larr; Return to Safe Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
