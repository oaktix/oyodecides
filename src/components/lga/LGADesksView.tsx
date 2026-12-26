'use client';

import React, { useState, useMemo } from 'react';
import { DEFAULT_LGA, OYO_LGAS, OYO_SENATORIAL_DISTRICTS, LGAStatusRow } from '@/data/oyo-data';
import { useElectionData } from '@/contexts/ElectionDataContext';
import { calculateLgaVotes } from '@/lib/results/pu-vote-calculator';
import { IconMapPin, IconSearch, IconX, IconCheck, IconEye, IconShield, IconLock, IconChevronDown, IconChevronUp } from '@/components/common/Icons';
import { UserRole } from '@/types';
import { GOVERNORSHIP_ELECTION_ID, getElectionForLga, resultBelongsToElection } from '@/lib/results/active-election';

interface LGADesksViewProps {
  currentRole?: UserRole;
  assignedLgaId?: string;
}

export function LGADesksView({
  currentRole = 'OWNER',
  assignedLgaId = 'lga-ibadan-north',
}: LGADesksViewProps) {
  const { results, pollingUnits, candidatesMap } = useElectionData();
  const isAllLgas = assignedLgaId === 'all' || assignedLgaId === 'STATEWIDE' || !assignedLgaId;
  const isScopedRole = (currentRole === 'SUPERVISOR' || currentRole === 'REVIEWER') && !isAllLgas;
  const assignedLga = OYO_LGAS.find((l) => l.id === assignedLgaId) || DEFAULT_LGA;

  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [searchLga, setSearchLga] = useState<string>('');
  const [selectedLgaDetail, setSelectedLgaDetail] = useState<LGAStatusRow | null>(null);
  const [expandedLgaId, setExpandedLgaId] = useState<string | null>(null);

  // Compute live LGA status rows from live reactive polling units and results
  const liveLgaRows = useMemo<LGAStatusRow[]>(() => {
    return OYO_LGAS.map((lga) => {
      // Each desk follows the election its LGA is currently voting in
      const electionId = getElectionForLga(lga.id)?.electionId ?? GOVERNORSHIP_ELECTION_ID;
      const lgaPUs = pollingUnits.filter((p) => p.lga_id === lga.id);
      const puIds = new Set(lgaPUs.map((p) => p.id).concat(lgaPUs.map((p) => p.code || '')));
      const lgaResults = results.filter(
        (r) => (puIds.has(r.polling_unit_id) || puIds.has((r.polling_unit as any)?.id || '')) &&
               resultBelongsToElection(r, electionId) &&
               (r.status !== 'REJECTED')
      );

      const reportingCount = new Set(lgaResults.map((r) => r.polling_unit_id)).size;
      const verifiedCount = lgaResults.filter(
        (r) => r.verification_level === 'PUBLISHED' ||
               r.verification_level === 'ORGANISATION_REVIEWED' ||
               r.status === 'APPROVED' ||
               r.status === 'SYSTEM_VERIFIED'
      ).length;

      const votes = calculateLgaVotes(lga, electionId, lgaPUs, candidatesMap[electionId], results);

      let deskStatus: 'OPTIMAL' | 'ATTENTION' | 'CRITICAL' = 'OPTIMAL';
      if (lgaResults.some((r) => r.has_mathematical_discrepancy || r.status === 'CLARIFICATION_REQUIRED')) {
        deskStatus = 'ATTENTION';
      }

      const getVotesForParty = (acronym: string) => {
        const item = votes.candidateTotals?.find((c) => c.partyAcronym.toUpperCase() === acronym.toUpperCase());
        return item ? item.votes : 0;
      };

      return {
        lga,
        total_pus: lgaPUs.length || 0,
        covered_pus: reportingCount,
        active_agents: reportingCount,
        checked_in: reportingCount,
        incidents_count: 0,
        emergencies_count: 0,
        results_received: lgaResults.length,
        verified_results: verifiedCount,
        turnout_rate: votes.turnoutPercentage > 0 ? `${votes.turnoutPercentage}%` : '0.0%',
        status: deskStatus,
        leading_party: (votes.validVotes > 0 && votes.leadingCandidate ? votes.leadingCandidate.partyAcronym : 'AWAITING') as any,
        leading_candidate: (votes.validVotes > 0 && votes.leadingCandidate) ? votes.leadingCandidate.candidateName : 'Awaiting returns',
        apm_votes: getVotesForParty('APM'),
        apc_votes: getVotesForParty('APC'),
        pdp_votes: getVotesForParty('PDP'),
        accord_votes: getVotesForParty('ACCORD') || getVotesForParty('A'),
        lp_votes: getVotesForParty('LP'),
        total_valid_votes: votes.validVotes,
        rejected_votes: votes.invalidVotes,
        registered_voters: votes.registeredVoters,
        accredited_voters: votes.accreditedVoters,
        collation_status: reportingCount > 0 ? `${reportingCount} Returns Received` : 'AWAITING RETURNS',
      };
    });
  }, [pollingUnits, results, candidatesMap]);

  // If supervisor/reviewer with specific LGA, strictly filter to assigned LGA only.
  // If supervisor assigned to 'all', they can supervise all 33 LGAs.
  const baseRows = isScopedRole
    ? liveLgaRows.filter((row) => row.lga.id === assignedLga.id)
    : liveLgaRows;

  const filteredLgas = baseRows.filter((row) => {
    if (isScopedRole) return true;
    const matchesDistrict = selectedDistrict === 'all' || row.lga.senatorial_district_id === selectedDistrict;
    const matchesSearch =
      row.lga.name.toLowerCase().includes(searchLga.toLowerCase()) ||
      (row.lga.code && row.lga.code.toLowerCase().includes(searchLga.toLowerCase()));
    return matchesDistrict && matchesSearch;
  });

  return (
    <div style={{ maxWidth: 1400, margin: '0 auto', width: '100%', padding: 'var(--space-8) var(--space-8)' }}>
      {/* ALL LGAS SUPERVISOR NOTICE */}
      {isAllLgas && (currentRole === 'SUPERVISOR' || currentRole === 'REVIEWER') && (
        <div
          style={{
            marginBottom: 'var(--space-6)',
            padding: '14px 20px',
            borderRadius: '16px',
            backgroundColor: 'rgba(201, 154, 39, 0.1)',
            border: '1px solid rgba(201, 154, 39, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div className="flex items-center gap-3">
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                backgroundColor: 'rgba(201, 154, 39, 0.2)',
                color: 'var(--color-mustard, #C99A27)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <IconShield size={18} />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '13.5px', color: 'var(--text-primary)' }}>
                Statewide Supervisory Jurisdiction: All 33 Local Governments Authorized
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                Full operational oversight active across Oyo South, Oyo Central, and Oyo North. You can inspect and supervise collation desks for any LGA.
              </div>
            </div>
          </div>
          <span
            className="badge badge-mustard"
            style={{ fontSize: '12px', padding: '4px 12px', fontWeight: 700 }}
          >
            STATEWIDE SUPERVISOR ACTIVE
          </span>
        </div>
      )}

      {/* SCOPED ROLE JURISDICTION NOTICE */}
      {isScopedRole && (
        <div
          style={{
            marginBottom: 'var(--space-6)',
            padding: '14px 20px',
            borderRadius: '16px',
            backgroundColor: 'rgba(5, 177, 105, 0.08)',
            border: '1px solid rgba(5, 177, 105, 0.25)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div className="flex items-center gap-3">
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                backgroundColor: 'rgba(5, 177, 105, 0.15)',
                color: 'var(--color-status-verified, #059669)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <IconLock size={18} />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '13.5px', color: 'var(--text-primary)' }}>
                Assigned Local Government Desk: {assignedLga.name} ({assignedLga.code})
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                Scoped Operational Access Active. You are exclusively authorized to monitor and audit {assignedLga.name}. Other 32 LGAs are sequestered.
              </div>
            </div>
          </div>
          <span
            className="badge badge-verified"
            style={{ fontSize: '12px', padding: '4px 12px', fontWeight: 700 }}
          >
            LGA ISOLATION ENFORCED
          </span>
        </div>
      )}

      {/* 1. EDITORIAL HEADER */}
      <div className="flex items-start justify-between flex-wrap gap-4" style={{ marginBottom: 'var(--space-6)' }}>
        <div>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '4px 12px',
              borderRadius: 9999,
              backgroundColor: 'rgba(201, 154, 39, 0.1)',
              border: '1px solid rgba(201, 154, 39, 0.25)',
              fontSize: '12px',
              fontWeight: 600,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: 'var(--color-mustard, #C99A27)',
              marginBottom: 10,
            }}
          >
            {isScopedRole ? `Sector Desk • ${assignedLga.name}` : 'Decentralized Operations Matrix'}
          </div>
          <h1
            style={{
              fontSize: 'clamp(1.75rem, 2.5vw, 2.25rem)',
              fontWeight: 400,
              letterSpacing: '-0.025em',
              color: 'var(--text-primary, #24211F)',
              margin: '0 0 8px 0',
              lineHeight: 1.2,
            }}
          >
            {isScopedRole ? `${assignedLga.name} Operations Desk` : '33 Local Government Desks'}
          </h1>
          <p
            style={{
              fontSize: '14.5px',
              color: 'var(--text-secondary, #5A534D)',
              maxWidth: 720,
              margin: 0,
              lineHeight: 1.5,
            }}
          >
            {isScopedRole
              ? `Operational status, polling unit return coverage, and supervisory roster strictly for ${assignedLga.name}.`
              : 'Comprehensive operational status, polling unit coverage, and supervisory roster across Oyo Central, Oyo South, and Oyo North.'}
          </p>
        </div>

        <div className="flex items-center gap-2" style={{ alignSelf: 'center' }}>
          <span
            className="font-mono"
            style={{
              height: '32px',
              padding: '0 12px',
              fontSize: '11.5px',
              fontWeight: 600,
              borderRadius: 9999,
              display: 'inline-flex',
              alignItems: 'center',
              backgroundColor: '#FAF8F2',
              color: 'var(--text-primary)',
              border: '1px solid #ECE6DC',
            }}
          >
            {filteredLgas.length} / {isScopedRole ? '1 Assigned LGA' : '33 LGAs Displayed'}
          </span>
        </div>
      </div>

      {/* 2. FILTER & SEARCH TOOLBAR */}
      {!isScopedRole ? (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            padding: '10px 16px',
            background: '#FFFFFF',
            border: '1px solid #ECE6DC',
            borderRadius: 'var(--radius-xl, 24px)',
            boxShadow: '0 1px 3px rgba(42, 28, 22, 0.03)',
            marginBottom: 'var(--space-6)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setSelectedDistrict('all')}
              style={{
                padding: '6px 14px',
                borderRadius: 9999,
                fontSize: '12.5px',
                fontWeight: selectedDistrict === 'all' ? 600 : 500,
                border: '1px solid',
                borderColor: selectedDistrict === 'all' ? 'var(--color-primary)' : '#ECE6DC',
                backgroundColor: selectedDistrict === 'all' ? 'var(--color-primary, #2A1C16)' : '#FAF8F2',
                color: selectedDistrict === 'all' ? '#FAF8F2' : 'var(--text-secondary)',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              All 33 LGAs
            </button>
            {OYO_SENATORIAL_DISTRICTS.map((sd) => {
              const isSel = selectedDistrict === sd.id;
              return (
                <button
                  key={sd.id}
                  type="button"
                  onClick={() => setSelectedDistrict(sd.id)}
                  style={{
                    padding: '6px 14px',
                    borderRadius: 9999,
                    fontSize: '12.5px',
                    fontWeight: isSel ? 600 : 500,
                    border: '1px solid',
                    borderColor: isSel ? 'var(--color-primary)' : '#ECE6DC',
                    backgroundColor: isSel ? 'var(--color-primary, #2A1C16)' : '#FAF8F2',
                    color: isSel ? '#FAF8F2' : 'var(--text-secondary)',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {sd.name}
                </button>
              );
            })}
          </div>

          <div style={{ position: 'relative', width: 260 }}>
            <input
              type="text"
              placeholder="Search LGA name or code..."
              style={{
                height: 40,
                fontSize: '12.5px',
                paddingLeft: 36,
                paddingRight: 14,
                borderRadius: 'var(--radius-purity-pill, 15px)',
                border: '1px solid #ECE6DC',
                backgroundColor: '#FFFFFF',
                boxShadow: 'var(--shadow-purity-card, 0px 3.5px 5.5px rgba(42, 28, 22, 0.02))',
                width: '100%',
                outline: 'none',
              }}
              value={searchLga}
              onChange={(e) => setSearchLga(e.target.value)}
            />
            <IconSearch size={15} style={{ position: 'absolute', left: 13, top: 13, color: 'var(--text-muted)' }} />
          </div>
        </div>
      ) : (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 20px',
            backgroundColor: '#FFFFFF',
            border: '1px solid #ECE6DC',
            borderRadius: 'var(--radius-purity-pill, 15px)',
            boxShadow: 'var(--shadow-purity-card)',
            marginBottom: 'var(--space-6)',
          }}
        >
          <div className="flex items-center gap-2">
            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)' }}>Jurisdiction:</span>
            <span className="badge badge-neutral" style={{ fontSize: '12px', fontWeight: 800 }}>
              {assignedLga.name} ({assignedLga.code})
            </span>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              &bull; Senatorial District: Oyo South (OY-S)
            </span>
          </div>
          <span style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            Status: Live Telemetry Authorized
          </span>
        </div>
      )}

      {/* 3. PURITY DATA TABLE / MOBILE ACCORDION */}
      <div className="table-desktop-view">
        <div
          className="table-container"
          style={{
            borderRadius: 'var(--radius-purity-card, 20px)',
            border: '1px solid #ECE6DC',
            boxShadow: 'var(--shadow-purity-card, 0px 3.5px 5.5px rgba(42, 28, 22, 0.02), 0px 20px 27px 0px rgba(42, 28, 22, 0.04))',
            overflow: 'hidden',
            backgroundColor: '#FFFFFF',
          }}
        >
          <table className="table">
            <thead>
              <tr>
                <th>LGA Name &amp; Code</th>
                <th>Senatorial District</th>
                <th style={{ textAlign: 'right' }}>PU Coverage</th>
                <th style={{ textAlign: 'right' }}>Active Field Agents</th>
                <th style={{ textAlign: 'right' }}>Verified Results</th>
                <th style={{ textAlign: 'right' }}>Turnout Est.</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredLgas.map((row) => {
                const district = OYO_SENATORIAL_DISTRICTS.find(d => d.id === row.lga.senatorial_district_id);
                const coveragePct = Math.round((row.covered_pus / row.total_pus) * 100);

                return (
                  <tr
                    key={row.lga.id}
                    onClick={() => setSelectedLgaDetail(row)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{row.lga.name}</div>
                      <div className="font-mono text-muted" style={{ fontSize: '12px' }}>{row.lga.code}</div>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>
                      {district?.name.replace('Oyo ', '') || 'Oyo'}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div className="font-mono" style={{ fontWeight: 600 }}>{coveragePct}%</div>
                      <div className="font-mono text-muted" style={{ fontSize: '12px' }}>{row.covered_pus}/{row.total_pus}</div>
                    </td>
                    <td style={{ textAlign: 'right' }} className="font-mono font-bold">
                      {row.active_agents}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div className="font-mono">{row.verified_results} PUs</div>
                      <div className="font-mono text-muted" style={{ fontSize: '12px' }}>of {row.results_received} received</div>
                    </td>
                    <td style={{ textAlign: 'right' }} className="font-mono">
                      {row.turnout_rate}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          row.status === 'CRITICAL'
                            ? 'badge-critical'
                            : row.status === 'ATTENTION'
                            ? 'badge-review'
                            : 'badge-verified'
                        }`}
                        style={{ borderRadius: 9999 }}
                      >
                        {row.status === 'CRITICAL' ? '● SOS Alert' : (row.status === 'ATTENTION' ? '● Review' : '● Operational')}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '4px 12px',
                          borderRadius: 9999,
                          backgroundColor: '#FAF8F2',
                          border: '1px solid #ECE6DC',
                          fontSize: '12px',
                          fontWeight: 600,
                          color: 'var(--color-primary, #2A1C16)',
                        }}
                      >
                        Inspect LGA →
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Touch-Friendly Accordion Cards for LGAs (No Horizontal Scrolling) */}
      <div className="table-mobile-accordion">
        {filteredLgas.map((row) => {
          const district = OYO_SENATORIAL_DISTRICTS.find(d => d.id === row.lga.senatorial_district_id);
          const coveragePct = Math.round((row.covered_pus / row.total_pus) * 100);
          const isExpanded = expandedLgaId === row.lga.id;

          return (
            <div
              key={row.lga.id}
              className={`accordion-row-card ${isExpanded ? 'is-expanded' : ''}`}
              onClick={() => setExpandedLgaId(isExpanded ? null : row.lga.id)}
            >
              <div className="accordion-card-header">
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
                      {row.lga.name}
                    </span>
                    <span className="font-mono text-muted" style={{ fontSize: '12px' }}>
                      {row.lga.code}
                    </span>
                  </div>
                  <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: 2 }}>
                    {district?.name || 'Oyo State'} • {coveragePct}% PU Coverage
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                  <span
                    className={`badge ${
                      row.status === 'CRITICAL'
                        ? 'badge-critical'
                        : row.status === 'ATTENTION'
                        ? 'badge-review'
                        : 'badge-verified'
                    }`}
                    style={{ borderRadius: 9999, fontSize: '12px' }}
                  >
                    {row.status === 'CRITICAL' ? '● SOS' : (row.status === 'ATTENTION' ? '● Review' : '● Operational')}
                  </span>
                  <div style={{ color: 'var(--text-muted)' }}>
                    {isExpanded ? <IconChevronUp size={18} /> : <IconChevronDown size={18} />}
                  </div>
                </div>
              </div>

              {/* Progress bar */}
              <div style={{ width: '100%', height: 4, backgroundColor: '#ECE6DC', borderRadius: 2, marginTop: 10, overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${Math.min(coveragePct, 100)}%`,
                    height: '100%',
                    backgroundColor: row.status === 'CRITICAL' ? 'var(--color-status-critical)' : 'var(--color-status-verified)',
                    borderRadius: 2,
                  }}
                />
              </div>

              {isExpanded && (
                <div className="accordion-card-details" onClick={(e) => e.stopPropagation()}>
                  <div className="accordion-detail-grid">
                    <div className="accordion-detail-item">
                      <span className="accordion-detail-label">PU Coverage</span>
                      <span className="accordion-detail-value">{row.covered_pus} of {row.total_pus} ({coveragePct}%)</span>
                    </div>
                    <div className="accordion-detail-item">
                      <span className="accordion-detail-label">Active Field Monitors</span>
                      <span className="accordion-detail-value font-mono">{row.active_agents} Agents Deployed</span>
                    </div>
                    <div className="accordion-detail-item">
                      <span className="accordion-detail-label">Verified Results</span>
                      <span className="accordion-detail-value font-mono">{row.verified_results} / {row.results_received} Received</span>
                    </div>
                    <div className="accordion-detail-item">
                      <span className="accordion-detail-label">Est. Turnout</span>
                      <span className="accordion-detail-value font-mono">{row.turnout_rate}</span>
                    </div>
                  </div>

                  <div style={{ marginTop: 8, paddingTop: 10, borderTop: '1px solid #ECE6DC', display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      onClick={() => setSelectedLgaDetail(row)}
                      className="btn btn-primary btn-sm"
                      style={{ borderRadius: 9999, fontSize: '12px' }}
                    >
                      <IconEye size={14} />
                      <span>Open Full LGA Desk Drawer</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 4. LGA DETAIL MODAL */}
      {selectedLgaDetail && (
        <>
          <div className="drawer-overlay" onClick={() => setSelectedLgaDetail(null)} />
          <div
            className="card animate-fade-in"
            style={{
              position: 'fixed',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: '100%',
              maxWidth: 580,
              zIndex: 250,
              borderRadius: 'var(--radius-xl, 24px)',
              border: '1px solid #ECE6DC',
              boxShadow: '0 8px 32px -8px rgba(42, 28, 22, 0.15)',
              padding: 0,
              overflow: 'hidden',
              backgroundColor: '#FFFFFF',
            }}
          >
            <div className="card-header flex items-center justify-between" style={{ padding: '20px 24px', borderBottom: '1px solid #ECE6DC' }}>
              <div>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    padding: '3px 10px',
                    borderRadius: 9999,
                    backgroundColor: 'rgba(201, 154, 39, 0.1)',
                    border: '1px solid rgba(201, 154, 39, 0.25)',
                    fontSize: '12px',
                    fontWeight: 600,
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                    color: 'var(--color-mustard, #C99A27)',
                    marginBottom: 6,
                  }}
                >
                  LGA Operational Profile
                </div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 500, letterSpacing: '-0.025em', color: 'var(--text-primary)', margin: 0 }}>
                  {selectedLgaDetail.lga.name} Local Government
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLgaDetail(null)}
                aria-label="Back to 33 LGAs Table"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  height: 36,
                  padding: '0 14px',
                  borderRadius: 9999,
                  border: '1px solid #ECE6DC',
                  background: '#FAF8F2',
                  color: 'var(--text-primary)',
                  fontWeight: 600,
                  fontSize: '12.5px',
                  cursor: 'pointer',
                }}
              >
                <span>&larr;</span>
                <span>Back</span>
              </button>
            </div>

            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div style={{ padding: '14px 16px', background: '#FAF8F2', border: '1px solid #ECE6DC', borderRadius: '16px' }}>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Total Polling Units</div>
                  <div className="font-mono" style={{ fontSize: '20px', fontWeight: 600, marginTop: 4, color: 'var(--text-primary)' }}>{selectedLgaDetail.total_pus}</div>
                </div>
                <div style={{ padding: '14px 16px', background: '#FAF8F2', border: '1px solid #ECE6DC', borderRadius: '16px' }}>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Active Agents On-Field</div>
                  <div className="font-mono" style={{ fontSize: '20px', fontWeight: 600, color: 'var(--color-status-verified)', marginTop: 4 }}>{selectedLgaDetail.active_agents}</div>
                </div>
                <div style={{ padding: '14px 16px', background: '#FAF8F2', border: '1px solid #ECE6DC', borderRadius: '16px' }}>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Form EC8A Received</div>
                  <div className="font-mono" style={{ fontSize: '20px', fontWeight: 600, marginTop: 4, color: 'var(--text-primary)' }}>{selectedLgaDetail.results_received}</div>
                </div>
                <div style={{ padding: '14px 16px', background: '#FAF8F2', border: '1px solid #ECE6DC', borderRadius: '16px' }}>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Estimated Turnout</div>
                  <div className="font-mono" style={{ fontSize: '20px', fontWeight: 600, marginTop: 4, color: 'var(--text-primary)' }}>{selectedLgaDetail.turnout_rate}</div>
                </div>
              </div>

              <div style={{ borderTop: '1px solid #ECE6DC', paddingTop: 16, display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setSelectedLgaDetail(null)}
                  style={{
                    height: 38,
                    padding: '0 20px',
                    borderRadius: 9999,
                    fontSize: '13px',
                    fontWeight: 500,
                    border: '1px solid #ECE6DC',
                    backgroundColor: '#FAF8F2',
                    color: 'var(--text-primary)',
                    cursor: 'pointer',
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
