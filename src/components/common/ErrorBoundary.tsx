'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { IconAlertTriangle, IconRefresh, IconArrowUpRight } from '@/components/common/Icons';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
  fallbackMessage?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  showDetails: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
    showDetails: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      error,
      errorInfo: null,
      showDetails: false,
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an unhandled error:', error, errorInfo);
    this.setState({ errorInfo });
  }

  private handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      showDetails: false,
    });
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div
          className="card animate-fade-in"
          style={{
            margin: '24px auto',
            maxWidth: 680,
            padding: '32px 24px',
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-lg, 16px)',
            boxShadow: '0 8px 30px rgba(42, 28, 22, 0.08)',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              backgroundColor: 'rgba(201, 154, 39, 0.15)',
              color: 'var(--color-mustard, #C99A27)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
            }}
          >
            <IconAlertTriangle size={28} />
          </div>

          <span
            className="font-mono"
            style={{
              fontSize: '11px',
              fontWeight: 700,
              padding: '3px 10px',
              borderRadius: 9999,
              backgroundColor: 'rgba(201, 154, 39, 0.1)',
              color: 'var(--color-mustard)',
            }}
          >
            SYSTEM RESILIENCE SHIELD
          </span>

          <h2
            style={{
              fontSize: '1.35rem',
              fontWeight: 800,
              color: 'var(--text-primary)',
              marginTop: 10,
              marginBottom: 8,
              letterSpacing: '-0.02em',
            }}
          >
            {this.props.fallbackTitle || 'Temporary View Interruption'}
          </h2>

          <p
            style={{
              fontSize: '13.5px',
              color: 'var(--text-secondary)',
              maxWidth: 480,
              margin: '0 auto 20px',
              lineHeight: 1.5,
            }}
          >
            {this.props.fallbackMessage ||
              'A temporary component rendering hiccup occurred. Your session data and queued submissions remain safe in local offline storage.'}
          </p>

          <div className="flex items-center justify-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={this.handleReset}
              className="btn btn-primary"
              style={{ minHeight: 42, padding: '0 20px', fontWeight: 700 }}
            >
              <IconRefresh size={15} />
              <span>Retry Rendering</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined') window.location.href = '/';
              }}
              className="btn btn-secondary"
              style={{ minHeight: 42, padding: '0 20px' }}
            >
              <span>Return to Home</span>
            </button>
          </div>

          {/* Optional Diagnostic Disclosure */}
          <div style={{ marginTop: 24, borderTop: '1px solid var(--border-subtle)', paddingTop: 14 }}>
            <button
              type="button"
              onClick={() => this.setState((prev) => ({ showDetails: !prev.showDetails }))}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                fontSize: '11.5px',
                cursor: 'pointer',
                textDecoration: 'underline',
              }}
            >
              {this.state.showDetails ? 'Hide Diagnostic Technical Info' : 'Show Diagnostic Technical Info'}
            </button>

            {this.state.showDetails && this.state.error && (
              <pre
                className="font-mono text-left"
                style={{
                  marginTop: 12,
                  padding: 12,
                  background: 'var(--bg-canvas)',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-default)',
                  fontSize: '11px',
                  color: 'var(--color-status-critical)',
                  overflowX: 'auto',
                  maxHeight: 200,
                  whiteSpace: 'pre-wrap',
                }}
              >
                {this.state.error.toString()}
                {this.state.errorInfo?.componentStack}
              </pre>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
