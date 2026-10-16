'use client';

import React, { useState } from 'react';
import { MOCK_RESULTS } from '@/data/oyo-data';
import { Result } from '@/types';
import {
  IconShield,
  IconSearch,
  IconInfo,
} from '@/components/common/Icons';
import { InspectionDrawer, InspectionObject } from '@/components/common/InspectionDrawer';

export function PublicPortalView() {
  const [searchTerm, setSearchTerm] = useState('');
  const [inspectedResult, setInspectedResult] = useState<InspectionObject | null>(null);

  const publishedResults = MOCK_RESULTS.filter(
    (r) => r.verification_level === 'PUBLISHED' || r.verification_level === 'ORGANISATION_REVIEWED'
  );

  const filtered = publishedResults.filter((r) => {
    const puName = r.polling_unit?.name?.toLowerCase() || '';
    const puCode = r.polling_unit?.code?.toLowerCase() || '';
    const lgaName = r.polling_unit?.lga_id?.toLowerCase() || '';
    const q = searchTerm.toLowerCase();
    return puName.includes(q) || puCode.includes(q) || lgaName.includes(q);
  });

  const handleInspect = (r: Result) => {
    setInspectedResult({
      type: 'result',
      id: r.id,
      title: `Form EC8A & Certified Record • ${r.polling_unit?.name}`,
      subtitle: `Code: ${r.polling_unit?.code} • Oyo State`,
      status: r.verification_level.replace(/_/g, ' '),
      statusType: r.verification_level === 'PUBLISHED' ? 'verified' : 'review',
      submittedAt: new Date(r.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      pollingUnitName: r.polling_unit?.name,
      pollingUnitCode: r.polling_unit?.code || undefined,
      evidenceUrl: r.result_sheet_url || undefined,
      details: {
        accredited_voters: r.accredited_voters,
        valid_votes: r.valid_votes,
        invalid_votes: r.invalid_votes,
        total_votes_cast: r.total_votes_cast,
        verification_level: r.verification_level,
        entries_count: r.entries?.length || 0,
      }
    });
  };

  const candidateSummary = [
    { name: 'ADEKANMBI ABIMBOLA', party: 'APM', votes: 492680, share: 52.4 },
    { name: 'ALLI SHARAFADEEN ABIODUN', party: 'APC', votes: 274310, share: 29.2 },
    { name: 'GBOLARUMI HAZEEM OLA', party: 'PDP', votes: 138400, share: 14.7 },
    { name: 'ORIYOMI HAMZAT ABDULRAHMAN', party: 'A', votes: 24190, share: 2.6 },
    { name: 'KAREEM THOMPSON SOLA', party: 'LP', votes: 10850, share: 1.1 },
  ];

  return (
    <div style={{ maxWidth: 1120, margin: '0 auto', width: '100%', padding: 'var(--space-8) var(--space-8)' }}>
      {/* 1. EDITORIAL HERO (INTERNAL AUDITED RETURNS LEDGER) */}
      <div style={{ padding: 'var(--space-6) 0 var(--space-8) 0', borderBottom: '1px solid var(--border-default)' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--color-mustard)', marginBottom: 8 }}>
          <IconShield size={14} />
          INTERNAL MONITORING LEDGER • OYO STATE 2027
        </div>
        <h1 className="page-title" style={{ maxWidth: 720 }}>
          Internal Verified Returns &amp; Evidence Ledger
        </h1>
        <p className="page-subtitle" style={{ maxWidth: 680, fontSize: '16px' }}>
          Audited polling unit returns, certified Form EC8A photographic attachments, and complete verification chains for internal monitoring review.
        </p>

        <div className="flex items-center gap-3" style={{ marginTop: 'var(--space-6)' }}>
          <a href="#results-explorer" className="btn btn-primary">
            Inspect Polling Unit Returns →
          </a>
          <a href="#verification-ladder" className="btn btn-secondary">
            Verification Lifecycle Ladder
          </a>
        </div>
      </div>

      {/* 2. INTERNAL ORGANISATION AUDIT NOTICE */}
      <div
        style={{
          margin: 'var(--space-6) 0',
          padding: '14px 18px',
          background: 'var(--bg-surface-raised)',
          border: '1px solid var(--border-default)',
          borderLeft: '3px solid var(--color-chocolate)',
          borderRadius: 'var(--radius-sm)',
        }}
      >
        <div className="flex items-start gap-3">
          <IconInfo size={18} style={{ color: 'var(--color-chocolate)', flexShrink: 0, marginTop: 2 }} />
          <div style={{ fontSize: '13px', lineHeight: 1.55, color: 'var(--text-secondary)' }}>
            <strong style={{ color: 'var(--text-primary)' }}>Internal Platform Notice:</strong> Unlike public platforms, this ledger is strictly for internal monitoring verification and operational auditing. It displays photographic Form EC8A evidence submitted by accredited field agents across all 33 LGAs. <strong style={{ color: 'var(--text-primary)' }}>This platform never declares election winners.</strong> Official declaration of results remains the exclusive constitutional duty of INEC.
          </div>
        </div>
      </div>

      {/* 3. CURRENT ELECTION RESULTS SUMMARY (EDITORIAL TABLE) */}
      <div style={{ margin: 'var(--space-8) 0' }}>
        <div className="flex items-center justify-between flex-wrap gap-4" style={{ marginBottom: 'var(--space-4)' }}>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-chocolate)' }}>
              CURRENT ELECTION SUMMARY
            </div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: 2 }}>
              Governorship Election — Oyo State 2027
            </h2>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: 2 }}>
              Reporting coverage: <strong className="font-mono" style={{ color: 'var(--text-primary)' }}>82.4%</strong> • Last verified update: <strong className="font-mono" style={{ color: 'var(--text-primary)' }}>10:42 AM WAT</strong>
            </div>
          </div>
          <span className="badge badge-verified" style={{ fontSize: '11px' }}>
            ● LIVE ELECTION DATA
          </span>
        </div>

        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Candidate &amp; Party</th>
                <th style={{ textAlign: 'right' }}>Audited Votes</th>
                <th style={{ textAlign: 'right' }}>Vote Share</th>
                <th style={{ width: 220 }}>Distribution</th>
              </tr>
            </thead>
            <tbody>
              {candidateSummary.map((cand) => (
                <tr key={cand.party}>
                  <td>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{cand.name}</div>
                    <div className="font-mono text-muted" style={{ fontSize: '11px' }}>{cand.party}</div>
                  </td>
                  <td style={{ textAlign: 'right' }} className="font-mono font-bold">
                    {cand.votes.toLocaleString()}
                  </td>
                  <td style={{ textAlign: 'right' }} className="font-mono">
                    {cand.share}%
                  </td>
                  <td>
                    <div style={{ width: '100%', height: 6, background: 'var(--border-subtle)', borderRadius: 3, overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${cand.share}%`,
                          height: '100%',
                          background: cand.share > 40 ? 'var(--color-chocolate)' : 'var(--color-warm-brown)',
                        }}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. THE 5-STAGE VERIFICATION LIFECYCLE */}
      <div id="verification-ladder" style={{ margin: 'var(--space-8) 0' }}>
        <div style={{ marginBottom: 'var(--space-4)' }}>
          <div style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-chocolate)' }}>
            METHODOLOGY &amp; STANDARDS
          </div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginTop: 2 }}>
            The 5-Stage Verification Protocol
          </h2>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: 2 }}>
            Every polling unit report and result undergoes strict automated checks and thorough verification before publication.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
          <div style={{ padding: '14px', background: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)' }}>
            <span className="badge badge-neutral" style={{ marginBottom: 8 }}>1. Agent Reported</span>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
              Raw data submitted by accredited field observer through authenticated device.
            </p>
          </div>

          <div style={{ padding: '14px', background: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)' }}>
            <span className="badge badge-info" style={{ marginBottom: 8 }}>2. System Verified</span>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
              Automated GPS geo-fence proximity validation, timestamp sync, and math checks.
            </p>
          </div>

          <div style={{ padding: '14px', background: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)' }}>
            <span className="badge badge-review" style={{ marginBottom: 8 }}>3. Org Reviewed</span>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
              Detailed inspection of high-resolution Form EC8A photograph by review officer.
            </p>
          </div>

          <div style={{ padding: '14px', background: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)' }}>
            <span className="badge badge-verified" style={{ marginBottom: 8 }}>4. Published</span>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
              Released to public ledger with full evidence provenance and audit log.
            </p>
          </div>

          <div style={{ padding: '14px', background: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)' }}>
            <span className="badge badge-declared" style={{ marginBottom: 8 }}>5. Officially Declared</span>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
              Constitutional statutory declaration at designated INEC Collation Centre.
            </p>
          </div>
        </div>
      </div>

      {/* 5. SEARCHABLE POLLING UNIT RESULTS */}
      <div id="results-explorer" style={{ margin: 'var(--space-8) 0' }}>
        <div className="flex items-center justify-between flex-wrap gap-4" style={{ marginBottom: 'var(--space-4)' }}>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-chocolate)' }}>
              EVIDENCE DIRECTORY
            </div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginTop: 2 }}>
              Polling Unit Results &amp; Certified EC8A Forms
            </h2>
          </div>

          <div style={{ position: 'relative', width: 260 }}>
            <input
              type="text"
              placeholder="Search PU name or code..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input"
              style={{ height: 36, fontSize: '12px', paddingLeft: 30 }}
            />
            <IconSearch size={14} style={{ position: 'absolute', left: 10, top: 11, color: 'var(--text-muted)' }} />
          </div>
        </div>

        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Polling Unit &amp; Code</th>
                <th>LGA</th>
                <th style={{ textAlign: 'right' }}>Accredited</th>
                <th style={{ textAlign: 'right' }}>Total Votes</th>
                <th>Verification State</th>
                <th style={{ textAlign: 'right' }}>Evidence</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr
                  key={r.id}
                  onClick={() => handleInspect(r)}
                  style={{ cursor: 'pointer' }}
                >
                  <td>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{r.polling_unit?.name}</div>
                    <div className="font-mono text-muted" style={{ fontSize: '11px' }}>{r.polling_unit?.code}</div>
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>
                    Ibadan North
                  </td>
                  <td style={{ textAlign: 'right' }} className="font-mono">
                    {r.accredited_voters}
                  </td>
                  <td style={{ textAlign: 'right' }} className="font-mono font-bold">
                    {r.total_votes_cast}
                  </td>
                  <td>
                    <span className="badge badge-verified">
                      ● {r.verification_level.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-chocolate)' }}>
                      Inspect EC8A →
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 6. SIDE INSPECTION DRAWER */}
      <InspectionDrawer
        object={inspectedResult}
        onClose={() => setInspectedResult(null)}
      />
    </div>
  );
}
