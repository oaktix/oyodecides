'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { PublicHeader } from '@/components/public/PublicHeader';
import { PublicFooter } from '@/components/public/PublicFooter';
import { OyoStateMap } from '@/components/public/OyoStateMap';
import {
  OYO_SENATORIAL_DISTRICTS,
  MOCK_LGA_STATUS_ROWS,
} from '@/data/oyo-data';
import {
  IconSearch,
  IconArrowRight,
} from '@/components/common/Icons';

export default function CoveragePage() {
  const [districtFilter, setDistrictFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedMapLgaId, setSelectedMapLgaId] = useState<string | null>(null);

  const filteredRows = MOCK_LGA_STATUS_ROWS.filter((row) => {
    const matchesDistrict =
      districtFilter === 'all' || row.lga.senatorial_district_id === districtFilter;
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      row.lga.name.toLowerCase().includes(q) ||
      (row.lga.code && row.lga.code.toLowerCase().includes(q));

    return matchesDistrict && matchesSearch;
  });

  const totalPUs = MOCK_LGA_STATUS_ROWS.reduce((acc, r) => acc + r.total_pus, 0);
  const coveredPUs = MOCK_LGA_STATUS_ROWS.reduce((acc, r) => acc + r.covered_pus, 0);
  const overallCoverage = ((coveredPUs / totalPUs) * 100).toFixed(1);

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
        <div style={{ maxWidth: 1320, margin: '0 auto' }}>
          {/* Header */}
          <div style={{ marginBottom: 36 }}>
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
              Geographic Scope &amp; Deployment
            </div>
            <h1
              style={{
                fontSize: 'clamp(2rem, 3.4vw, 3rem)',
                fontWeight: 400,
                color: 'var(--text-primary, #24211F)',
                margin: '0 0 14px 0',
                letterSpacing: '-0.025em',
                lineHeight: 1.15,
              }}
            >
              Oyo State 33-LGA Coverage Matrix
            </h1>
            <p
              style={{
                fontSize: '15.5px',
                lineHeight: 1.6,
                color: 'var(--text-secondary, #5A534D)',
                maxWidth: 780,
                margin: 0,
              }}
            >
              Independent observation deployment across Oyo State&apos;s 3 Senatorial Districts, 13 Federal Constituencies, and 33 Local Government Areas.
            </p>
          </div>

          {/* Metric Overview Row */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: 16,
              marginBottom: 36,
            }}
          >
            <div
              style={{
                padding: '20px 22px',
                borderRadius: 'var(--radius-xl, 24px)',
                backgroundColor: 'var(--bg-surface, #FFFFFF)',
                border: '1px solid var(--border-subtle, #ECE6DC)',
                boxShadow: '0 1px 3px rgba(42, 28, 22, 0.03), 0 6px 16px -8px rgba(42, 28, 22, 0.05)',
              }}
            >
              <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted, #8C8278)', letterSpacing: '0.02em', textTransform: 'uppercase' }}>
                Total Eligible Polling Units
              </div>
              <div style={{ fontSize: '26px', fontWeight: 600, fontFamily: 'var(--font-mono, monospace)', color: 'var(--text-primary, #24211F)', marginTop: 6, letterSpacing: '-0.02em' }}>
                {totalPUs.toLocaleString()}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary, #5A534D)', marginTop: 4 }}>
                All 33 LGAs in Oyo State
              </div>
            </div>

            <div
              style={{
                padding: '20px 22px',
                borderRadius: 'var(--radius-xl, 24px)',
                backgroundColor: 'var(--color-deep-chocolate, #2A1C16)',
                color: '#FAF8F2',
                border: '1px solid var(--color-deep-chocolate, #2A1C16)',
                boxShadow: '0 12px 32px -8px rgba(26, 17, 13, 0.45)',
              }}
            >
              <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-muted-mustard, #E2C675)', letterSpacing: '0.02em', textTransform: 'uppercase' }}>
                Overall Reporting Coverage
              </div>
              <div style={{ fontSize: '26px', fontWeight: 600, fontFamily: 'var(--font-mono, monospace)', color: '#FAF8F2', marginTop: 6, letterSpacing: '-0.02em' }}>
                {overallCoverage}%
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--color-mustard, #C99A27)', fontWeight: 600, marginTop: 4 }}>
                {coveredPUs.toLocaleString()} distinct reporting units
              </div>
            </div>

            <div
              style={{
                padding: '20px 22px',
                borderRadius: 'var(--radius-xl, 24px)',
                backgroundColor: 'var(--bg-surface, #FFFFFF)',
                border: '1px solid var(--border-subtle, #ECE6DC)',
                boxShadow: '0 1px 3px rgba(42, 28, 22, 0.03), 0 6px 16px -8px rgba(42, 28, 22, 0.05)',
              }}
            >
              <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted, #8C8278)', letterSpacing: '0.02em', textTransform: 'uppercase' }}>
                Senatorial Districts
              </div>
              <div style={{ fontSize: '26px', fontWeight: 600, fontFamily: 'var(--font-mono, monospace)', color: 'var(--text-primary, #24211F)', marginTop: 6, letterSpacing: '-0.02em' }}>
                3
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary, #5A534D)', marginTop: 4 }}>
                Oyo South, Central &amp; North
              </div>
            </div>

            <div
              style={{
                padding: '20px 22px',
                borderRadius: 'var(--radius-xl, 24px)',
                backgroundColor: 'var(--bg-surface, #FFFFFF)',
                border: '1px solid var(--border-subtle, #ECE6DC)',
                boxShadow: '0 1px 3px rgba(42, 28, 22, 0.03), 0 6px 16px -8px rgba(42, 28, 22, 0.05)',
              }}
            >
              <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted, #8C8278)', letterSpacing: '0.02em', textTransform: 'uppercase' }}>
                Federal Constituencies
              </div>
              <div style={{ fontSize: '26px', fontWeight: 600, fontFamily: 'var(--font-mono, monospace)', color: 'var(--text-primary, #24211F)', marginTop: 6, letterSpacing: '-0.02em' }}>
                13
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary, #5A534D)', marginTop: 4 }}>
                House of Representatives seats
              </div>
            </div>
          </div>

          {/* Interactive Oyo Map Component */}
          <div style={{ marginBottom: 40 }}>
            <OyoStateMap onSelectLga={setSelectedMapLgaId} selectedLgaId={selectedMapLgaId} />
          </div>

          {/* 33-LGA Rollup Table with Filters */}
          <div
            style={{
              backgroundColor: 'var(--bg-surface, #FFFFFF)',
              border: '1px solid var(--border-subtle, #ECE6DC)',
              borderRadius: 'var(--radius-xl, 24px)',
              overflow: 'hidden',
              boxShadow: '0 1px 3px rgba(42, 28, 22, 0.03), 0 6px 16px -8px rgba(42, 28, 22, 0.05)',
            }}
          >
            {/* Filter toolbar */}
            <div
              style={{
                padding: '22px 28px',
                borderBottom: '1px solid var(--border-subtle, #ECE6DC)',
                backgroundColor: 'var(--bg-surface-raised, #F4F0E8)',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16,
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setDistrictFilter('all')}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '9999px',
                    border: districtFilter === 'all'
                      ? '1.5px solid var(--color-deep-chocolate, #2A1C16)'
                      : '1px solid var(--border-default, #DED8CE)',
                    backgroundColor: districtFilter === 'all'
                      ? 'var(--color-deep-chocolate, #2A1C16)'
                      : 'var(--bg-surface, #FFFFFF)',
                    color: districtFilter === 'all' ? '#FAF8F2' : 'var(--text-secondary, #5A534D)',
                    fontSize: '12px',
                    fontWeight: 650,
                    cursor: 'pointer',
                  }}
                >
                  All 33 LGAs
                </button>
                <button
                  type="button"
                  onClick={() => setDistrictFilter('sd-south')}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '9999px',
                    border: districtFilter === 'sd-south'
                      ? '1.5px solid var(--color-deep-chocolate, #2A1C16)'
                      : '1px solid var(--border-default, #DED8CE)',
                    backgroundColor: districtFilter === 'sd-south'
                      ? 'var(--color-deep-chocolate, #2A1C16)'
                      : 'var(--bg-surface, #FFFFFF)',
                    color: districtFilter === 'sd-south' ? '#FAF8F2' : 'var(--text-secondary, #5A534D)',
                    fontSize: '12px',
                    fontWeight: 650,
                    cursor: 'pointer',
                  }}
                >
                  Oyo South (9 LGAs)
                </button>
                <button
                  type="button"
                  onClick={() => setDistrictFilter('sd-central')}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '9999px',
                    border: districtFilter === 'sd-central'
                      ? '1.5px solid var(--color-deep-chocolate, #2A1C16)'
                      : '1px solid var(--border-default, #DED8CE)',
                    backgroundColor: districtFilter === 'sd-central'
                      ? 'var(--color-deep-chocolate, #2A1C16)'
                      : 'var(--bg-surface, #FFFFFF)',
                    color: districtFilter === 'sd-central' ? '#FAF8F2' : 'var(--text-secondary, #5A534D)',
                    fontSize: '12px',
                    fontWeight: 650,
                    cursor: 'pointer',
                  }}
                >
                  Oyo Central (11 LGAs)
                </button>
                <button
                  type="button"
                  onClick={() => setDistrictFilter('sd-north')}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '9999px',
                    border: districtFilter === 'sd-north'
                      ? '1.5px solid var(--color-deep-chocolate, #2A1C16)'
                      : '1px solid var(--border-default, #DED8CE)',
                    backgroundColor: districtFilter === 'sd-north'
                      ? 'var(--color-deep-chocolate, #2A1C16)'
                      : 'var(--bg-surface, #FFFFFF)',
                    color: districtFilter === 'sd-north' ? '#FAF8F2' : 'var(--text-secondary, #5A534D)',
                    fontSize: '12px',
                    fontWeight: 650,
                    cursor: 'pointer',
                  }}
                >
                  Oyo North (13 LGAs)
                </button>
              </div>

              {/* Search input */}
              <div style={{ position: 'relative', minWidth: 240 }}>
                <IconSearch
                  size={14}
                  style={{
                    position: 'absolute',
                    left: 12,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-muted, #8C8278)',
                  }}
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by LGA name or code..."
                  style={{
                    width: '100%',
                    height: 40,
                    paddingLeft: 38,
                    paddingRight: 14,
                    borderRadius: 'var(--radius-pill, 9999px)',
                    border: '1px solid var(--border-default, #DED8CE)',
                    backgroundColor: 'var(--bg-surface, #FFFFFF)',
                    color: 'var(--text-primary, #24211F)',
                    fontSize: '12.5px',
                    outline: 'none',
                  }}
                />
              </div>
            </div>

            {/* Table */}
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr
                    style={{
                      borderBottom: '1px solid var(--border-default, #DED8CE)',
                      backgroundColor: 'var(--bg-surface, #FFFFFF)',
                      color: 'var(--text-muted, #8C8278)',
                      fontSize: '11px',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                    }}
                  >
                    <th style={{ padding: '12px 20px', textAlign: 'left' }}>LGA Name</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left' }}>Code</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left' }}>District</th>
                    <th style={{ padding: '12px 16px', textAlign: 'right' }}>Total Units</th>
                    <th style={{ padding: '12px 16px', textAlign: 'right' }}>Covered Units</th>
                    <th style={{ padding: '12px 16px', textAlign: 'right' }}>Coverage %</th>
                    <th style={{ padding: '12px 16px', textAlign: 'right' }}>Verified Returns</th>
                    <th style={{ padding: '12px 20px', textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.map((row, idx) => {
                    const cov = ((row.covered_pus / row.total_pus) * 100).toFixed(1);
                    const district = OYO_SENATORIAL_DISTRICTS.find((d) => d.id === row.lga.senatorial_district_id);

                    return (
                      <tr
                        key={row.lga.id}
                        style={{
                          borderBottom: '1px solid var(--border-subtle, #ECE6DC)',
                          backgroundColor: idx % 2 === 0 ? 'var(--bg-surface, #FFFFFF)' : 'var(--bg-surface-raised, #F4F0E8)',
                        }}
                      >
                        <td style={{ padding: '14px 20px', fontWeight: 600, color: 'var(--text-primary, #24211F)' }}>
                          {row.lga.name}
                        </td>
                        <td style={{ padding: '14px 16px', fontFamily: 'var(--font-mono, monospace)', color: 'var(--text-muted, #8C8278)' }}>
                          {row.lga.code}
                        </td>
                        <td style={{ padding: '14px 16px', color: 'var(--text-secondary, #5A534D)' }}>
                          {district?.name || 'Oyo'}
                        </td>
                        <td style={{ padding: '14px 16px', textAlign: 'right', fontFamily: 'var(--font-mono, monospace)' }}>
                          {row.total_pus}
                        </td>
                        <td style={{ padding: '14px 16px', textAlign: 'right', fontFamily: 'var(--font-mono, monospace)', fontWeight: 600 }}>
                          {row.covered_pus}
                        </td>
                        <td style={{ padding: '14px 16px', textAlign: 'right', fontFamily: 'var(--font-mono, monospace)', fontWeight: 600, color: 'var(--color-mustard, #C99A27)' }}>
                          {cov}%
                        </td>
                        <td style={{ padding: '14px 16px', textAlign: 'right', fontFamily: 'var(--font-mono, monospace)', fontWeight: 600, color: 'var(--color-status-verified, #1F6B38)' }}>
                          {row.verified_results}
                        </td>
                        <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                          <Link
                            href={`/results?lga=${row.lga.id}`}
                            style={{
                              padding: '6px 16px',
                              borderRadius: 'var(--radius-pill, 9999px)',
                              border: '1px solid var(--border-default, #DED8CE)',
                              backgroundColor: 'var(--bg-surface, #FFFFFF)',
                              color: 'var(--color-deep-chocolate, #2A1C16)',
                              fontSize: '11.5px',
                              fontWeight: 600,
                              textDecoration: 'none',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              transition: 'all 160ms cubic-bezier(0.16, 1, 0.3, 1)',
                            }}
                          >
                            <span>Inspect LGA</span>
                            <IconArrowRight size={11} />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
