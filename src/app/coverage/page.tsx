'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { PublicHeader } from '@/components/public/PublicHeader';
import { PublicFooter } from '@/components/public/PublicFooter';
import { OyoStateMap } from '@/components/public/OyoStateMap';
import {
  OYO_LGAS,
  OYO_SENATORIAL_DISTRICTS,
} from '@/data/oyo-data';
import { useElectionData } from '@/contexts/ElectionDataContext';
import { calculateLgaVotes } from '@/lib/results/pu-vote-calculator';
import { isApprovedResult } from '@/lib/results/status';
import { getCurrentScope, getElectionId, resultBelongsToElection } from '@/lib/results/active-election';
import {
  IconSearch,
  IconArrowRight,
} from '@/components/common/Icons';

export default function CoveragePage() {
  const { results: allResults, pollingUnits, candidatesMap, modes } = useElectionData();
  const results = useMemo(() => allResults.filter(isApprovedResult), [allResults]);
  const electionId = getElectionId(getCurrentScope(modes));
  const candidates = candidatesMap[electionId];
  const [districtFilter, setDistrictFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedMapLgaId, setSelectedMapLgaId] = useState<string | null>(null);

  // Compute live LGA coverage rows directly from authoritative PUs & submitted results
  const liveLgaRows = useMemo(() => {
    const activePus = pollingUnits && pollingUnits.length > 0 ? pollingUnits : [];

    return OYO_LGAS.map((lga) => {
      const lgaPUs = activePus.filter((p) => p.lga_id === lga.id);
      const puIds = new Set(lgaPUs.map((p) => p.id).concat(lgaPUs.map((p) => p.code || '')));
      const lgaResults = results.filter(
        (r) => (puIds.has(r.polling_unit_id) || puIds.has((r.polling_unit as any)?.id || '')) &&
               resultBelongsToElection(r, electionId)
      );

      const reportingCount = new Set(lgaResults.map((r) => r.polling_unit_id)).size;
      const verifiedCount = lgaResults.filter(
        (r) => r.verification_level === 'PUBLISHED' ||
               r.verification_level === 'ORGANISATION_REVIEWED' ||
               r.status === 'APPROVED' ||
               r.status === 'SYSTEM_VERIFIED'
      ).length;

      const votes = calculateLgaVotes(lga, electionId, lgaPUs, candidates, results);

      return {
        lga,
        total_pus: lgaPUs.length,
        covered_pus: reportingCount,
        verified_results: verifiedCount,
        coverage_pct: lgaPUs.length > 0 ? Number(((reportingCount / lgaPUs.length) * 100).toFixed(1)) : 0,
      };
    });
  }, [pollingUnits, results, candidates, electionId]);

  const filteredRows = useMemo(() => {
    return liveLgaRows.filter((row) => {
      const matchesDistrict =
        districtFilter === 'all' || row.lga.senatorial_district_id === districtFilter;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        row.lga.name.toLowerCase().includes(q) ||
        (row.lga.code && row.lga.code.toLowerCase().includes(q));

      return matchesDistrict && matchesSearch;
    });
  }, [liveLgaRows, districtFilter, searchQuery]);

  const totalPUs = liveLgaRows.reduce((acc, r) => acc + r.total_pus, 0) || 6390;
  const coveredPUs = liveLgaRows.reduce((acc, r) => acc + r.covered_pus, 0);
  const overallCoverage = totalPUs > 0 ? ((coveredPUs / totalPUs) * 100).toFixed(1) : '0.0';
  const totalVerifiedReturns = liveLgaRows.reduce((acc, r) => acc + r.verified_results, 0);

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
              Independent observation deployment across Oyo State&apos;s 33 Local Government Areas and 351 Wards.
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
                Active Reporting Coverage
              </div>
              <div style={{ fontSize: '26px', fontWeight: 600, fontFamily: 'var(--font-mono, monospace)', color: '#FAF8F2', marginTop: 6, letterSpacing: '-0.02em' }}>
                {overallCoverage}%
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--color-mustard, #C99A27)', fontWeight: 600, marginTop: 4 }}>
                {coveredPUs.toLocaleString()} of {totalPUs.toLocaleString()} units reporting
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
                Verified Returns
              </div>
              <div style={{ fontSize: '26px', fontWeight: 600, fontFamily: 'var(--font-mono, monospace)', color: 'var(--color-status-verified, #1F6B38)', marginTop: 6, letterSpacing: '-0.02em' }}>
                {totalVerifiedReturns.toLocaleString()}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary, #5A534D)', marginTop: 4 }}>
                Dual-review certified EC8As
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
                Electoral Footprint
              </div>
              <div style={{ fontSize: '26px', fontWeight: 600, fontFamily: 'var(--font-mono, monospace)', color: 'var(--text-primary, #24211F)', marginTop: 6, letterSpacing: '-0.02em' }}>
                33 LGAs
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary, #5A534D)', marginTop: 4 }}>
                351 Wards Active
              </div>
            </div>
          </div>

          {/* Interactive Geographic Map */}
          <div style={{ marginBottom: 36 }}>
            <OyoStateMap
              electionId={electionId}
              selectedLgaId={selectedMapLgaId}
              onSelectLga={(id) => setSelectedMapLgaId(id)}
            />
          </div>

          {/* Table Container */}
          <div
            style={{
              backgroundColor: 'var(--bg-surface, #FFFFFF)',
              border: '1px solid var(--border-subtle, #ECE6DC)',
              borderRadius: 'var(--radius-xl, 24px)',
              overflow: 'hidden',
              boxShadow: '0 1px 3px rgba(42, 28, 22, 0.03), 0 6px 16px -8px rgba(42, 28, 22, 0.05)',
            }}
          >
            {/* Table Filters Toolbar */}
            <div
              style={{
                padding: '20px 28px',
                borderBottom: '1px solid var(--border-subtle, #ECE6DC)',
                backgroundColor: 'var(--bg-surface-raised, #F4F0E8)',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16,
              }}
            >
              {/* District Filter Pills */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary, #5A534D)', marginRight: 4 }}>
                  District:
                </span>
                {[
                  { id: 'all', label: 'All 33 LGAs' },
                  { id: 'sd-south', label: 'Oyo South' },
                  { id: 'sd-central', label: 'Oyo Central' },
                  { id: 'sd-north', label: 'Oyo North' },
                ].map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDistrictFilter(d.id)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: 'var(--radius-pill, 9999px)',
                      border: districtFilter === d.id ? '1px solid var(--color-deep-chocolate, #2A1C16)' : '1px solid var(--border-default, #DED8CE)',
                      backgroundColor: districtFilter === d.id ? 'var(--color-deep-chocolate, #2A1C16)' : 'var(--bg-surface, #FFFFFF)',
                      color: districtFilter === d.id ? '#FAF8F2' : 'var(--text-secondary, #5A534D)',
                      fontSize: '12px',
                      fontWeight: 550,
                      cursor: 'pointer',
                      transition: 'all 140ms ease',
                    }}
                  >
                    {d.label}
                  </button>
                ))}
              </div>

              {/* Search Bar */}
              <div style={{ position: 'relative', width: 260 }}>
                <IconSearch
                  size={15}
                  style={{
                    position: 'absolute',
                    left: 14,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-muted, #8C8278)',
                  }}
                />
                <input
                  type="text"
                  placeholder="Search by LGA name or code..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    width: '100%',
                    height: 38,
                    padding: '0 14px 0 38px',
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

            {/* Desktop Table View */}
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
                    <th style={{ padding: '12px 20px', textAlign: 'left' }}>LGA Name &amp; Code</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left' }}>Senatorial District</th>
                    <th style={{ padding: '12px 16px', textAlign: 'right' }}>Total Units</th>
                    <th style={{ padding: '12px 16px', textAlign: 'right' }}>Units Reporting</th>
                    <th style={{ padding: '12px 16px', textAlign: 'right' }}>Verified Results</th>
                    <th style={{ padding: '12px 16px', textAlign: 'right' }}>Coverage %</th>
                    <th style={{ padding: '12px 20px', textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.map((row, idx) => {
                    const districtName =
                      OYO_SENATORIAL_DISTRICTS.find((d) => d.id === row.lga.senatorial_district_id)?.name || 'Oyo';

                    return (
                      <tr
                        key={row.lga.id}
                        style={{
                          borderBottom: '1px solid var(--border-subtle, #ECE6DC)',
                          backgroundColor: idx % 2 === 0 ? 'var(--bg-surface, #FFFFFF)' : 'var(--bg-surface-raised, #F4F0E8)',
                        }}
                      >
                        <td style={{ padding: '14px 20px' }}>
                          <div style={{ fontWeight: 700, color: 'var(--text-primary, #24211F)' }}>
                            {row.lga.name}
                          </div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted, #8C8278)', fontFamily: 'var(--font-mono, monospace)' }}>
                            {row.lga.code}
                          </div>
                        </td>

                        <td style={{ padding: '14px 16px', color: 'var(--text-secondary, #5A534D)' }}>
                          {districtName}
                        </td>

                        <td style={{ padding: '14px 16px', textAlign: 'right', fontFamily: 'var(--font-mono, monospace)', color: 'var(--text-primary, #24211F)' }}>
                          {row.total_pus}
                        </td>

                        <td style={{ padding: '14px 16px', textAlign: 'right', fontFamily: 'var(--font-mono, monospace)', fontWeight: 650, color: 'var(--text-primary, #24211F)' }}>
                          {row.covered_pus}
                        </td>

                        <td style={{ padding: '14px 16px', textAlign: 'right', fontFamily: 'var(--font-mono, monospace)', fontWeight: 700, color: 'var(--color-status-verified, #1F6B38)' }}>
                          {row.verified_results}
                        </td>

                        <td style={{ padding: '14px 16px', textAlign: 'right', fontFamily: 'var(--font-mono, monospace)', fontWeight: 700, color: 'var(--color-mustard, #C99A27)' }}>
                          {row.coverage_pct}%
                        </td>

                        <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                          <Link
                            href={`/results?lgaId=${row.lga.id}`}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              padding: '6px 16px',
                              borderRadius: 'var(--radius-pill, 9999px)',
                              border: '1px solid var(--border-default, #DED8CE)',
                              backgroundColor: 'var(--bg-surface, #FFFFFF)',
                              color: 'var(--color-deep-chocolate, #2A1C16)',
                              fontSize: '11.5px',
                              fontWeight: 600,
                              textDecoration: 'none',
                              transition: 'all 140ms ease',
                            }}
                          >
                            <span>Inspect LGA</span>
                            <IconArrowRight size={12} />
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
