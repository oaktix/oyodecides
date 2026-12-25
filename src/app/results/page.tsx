'use client';

import React, { useState, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { PublicHeader } from '@/components/public/PublicHeader';
import { PublicFooter } from '@/components/public/PublicFooter';
import { VerificationBadge } from '@/components/public/VerificationBadge';
import { PollingUnitInspectionModal } from '@/components/public/PollingUnitInspectionModal';
import { CandidateStandingsTable } from '@/components/public/CandidateStandingsTable';
import { PublicDeclarationBanner } from '@/components/public/PublicDeclarationBanner';
import { OyoStateMap } from '@/components/public/OyoStateMap';
import { CountdownTimer } from '@/components/common/CountdownTimer';
import {
  PUBLIC_ELECTIONS,
  OYO_LGAS,
  OYO_WARDS,
  OYO_POLLING_UNITS,
  OYO_SENATORIAL_DISTRICTS,
  OYO_FEDERAL_CONSTITUENCIES,
  ELECTION_CANDIDATES_MAP,
  GUBERNATORIAL_CANDIDATES,
  getCandidatesForElectionType,
  getLgasForSenatorialDistrict,
  getLgasForFederalConstituency,
  getWardsForLga,
  getPollingUnitsForWard,
  getPollingUnitsForLga,
} from '@/data/oyo-data';
import { Result, PollingUnit } from '@/types';
import { useElectionData } from '@/contexts/ElectionDataContext';
import { getActiveElectionId } from '@/lib/results/active-election';
import {
  calculatePuVotes,
  calculateWardVotes,
  calculateLgaVotes,
  getPuResultForInspection,
} from '@/lib/results/pu-vote-calculator';
import { computeDeclarationStatus } from '@/lib/results/declaration-engine';
import {
  IconSearch,
  IconChevronRight,
  IconArrowLeft,
} from '@/components/common/Icons';

function ResultsExplorerContent() {
  const searchParams = useSearchParams();
  const qElection = searchParams.get('electionId');
  const [internalElectionId, setInternalElectionId] = useState<string>(PUBLIC_ELECTIONS[0]?.id || getActiveElectionId());
  const selectedElectionId = qElection || internalElectionId;

  const { elections, candidatesMap, lgaStatuses, siteContent, wards, pollingUnits, results, declareElectionWinner, revokeElectionDeclaration, toggleAllPUsReturned } = useElectionData();

  // Geographic drill-down state
  const [selectedLgaId, setSelectedLgaId] = useState<string | null>(null);
  const [selectedWardId, setSelectedWardId] = useState<string | null>(null);
  const [inspectedResult, setInspectedResult] = useState<Result | null>(null);

  const setSelectedElectionId = (id: string) => {
    setInternalElectionId(id);
    setSelectedLgaId(null);
    setSelectedWardId(null);
  };

  const currentElection =
    elections.find((e) => e.id === selectedElectionId) || elections[0] || PUBLIC_ELECTIONS[0];

  // Countdown to current election date
  const electionTargetDate = currentElection.isoDate || currentElection.date;

  // Determine if the viewer is an admin (role-based via storage fallback)
  const isAdmin = useMemo(() => {
    if (typeof window === 'undefined') return false;
    try {
      const stored = localStorage.getItem('oyo_session_role');
      if (stored && ['OWNER', 'ADMIN', 'REVIEWER', 'SUPERVISOR'].includes(stored)) return true;
    } catch { /* noop */ }
    return false;
  }, []);

  // Complete reactive pool of all 6,289 Polling Units (from Supabase or local authoritative hierarchy)
  const allCurrentPus = useMemo(() => {
    return pollingUnits && pollingUnits.length > 0 ? pollingUnits : OYO_POLLING_UNITS;
  }, [pollingUnits]);

  // Complete reactive pool of all 351 Wards (from Supabase or local authoritative hierarchy)
  const allCurrentWards = useMemo(() => {
    return wards && wards.length > 0 ? wards : OYO_WARDS;
  }, [wards]);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [verificationFilter, setVerificationFilter] = useState<string>('all');
  const [districtFilter, setDistrictFilter] = useState<string>('all');

  // Derived current LGA and Ward objects
  const currentLga = OYO_LGAS.find((l) => l.id === selectedLgaId) || null;
  const currentWard = allCurrentWards.find((w) => w.id === selectedWardId) || null;

  // Geographic scopes applicable to current election across all 18 elections
  const eligibleLgas = useMemo(() => {
    if (currentElection.type === 'SENATORIAL' || currentElection.id.includes('sen')) {
      if (currentElection.id.includes('south')) return getLgasForSenatorialDistrict('sd-south');
      if (currentElection.id.includes('central')) return getLgasForSenatorialDistrict('sd-central');
      if (currentElection.id.includes('north')) return getLgasForSenatorialDistrict('sd-north');
    }
    if (currentElection.type === 'FEDERAL_HOUSE_OF_REPRESENTATIVES' || currentElection.id.includes('rep')) {
      const code = currentElection.constituencyCode;
      const fc = OYO_FEDERAL_CONSTITUENCIES.find(
        (f) =>
          f.code === code ||
          currentElection.id.includes(f.id.replace('fc-', '')) ||
          (f.code === 'FC/OY/10' && currentElection.id.includes('ogo-oluwa-surulere'))
      );
      if (fc) return getLgasForFederalConstituency(fc.id);
    }
    if (
      currentElection.type === 'LOCAL_GOVERNMENT_CHAIRMANSHIP' &&
      currentElection.constituencyCode &&
      currentElection.constituencyCode !== 'LG/30/CHAIR'
    ) {
      const lga = OYO_LGAS.find((l) => l.code === currentElection.constituencyCode);
      if (lga) return [lga];
    }
    // Statewide default (all 33 LGAs)
    if (districtFilter !== 'all') {
      return OYO_LGAS.filter((l) => l.senatorial_district_id === districtFilter);
    }
    return OYO_LGAS;
  }, [currentElection, districtFilter]);

  // Dynamic calculation of verified votes per candidate directly from live submitted results
  const activeElectionCandidates = useMemo(() => {
    const baseCandidates = (
      candidatesMap[currentElection.id] ??
      ELECTION_CANDIDATES_MAP[currentElection.id] ??
      getCandidatesForElectionType(currentElection.type, { electionId: currentElection.id })
    ).map(c => ({ ...c }));

    // Find all results matching current election scope
    const electionResults = results.filter(
      (r) => (!r.election_id || r.election_id === currentElection.id || currentElection.id.includes('gov')) &&
             (r.status !== 'REJECTED')
    );

    // If there are real submitted results in the live store, aggregate dynamically
    if (electionResults.length > 0) {
      const tallyByCandidate: Record<string, number> = {};
      const tallyByParty: Record<string, number> = {};
      baseCandidates.forEach((c) => {
        tallyByCandidate[c.id] = 0;
        tallyByParty[c.partyAcronym.toUpperCase()] = 0;
      });

      electionResults.forEach((r) => {
        if (Array.isArray(r.entries)) {
          r.entries.forEach((e) => {
            const votes = Number(e.votes) || 0;
            const partyCode = (e.party?.abbreviation || e.party_id || '').toUpperCase().replace('PARTY-', '');
            if (e.candidate_id && tallyByCandidate[e.candidate_id] !== undefined) {
              tallyByCandidate[e.candidate_id] += votes;
            } else if (partyCode && tallyByParty[partyCode] !== undefined) {
              tallyByParty[partyCode] += votes;
            }
          });
        }
      });

      const totalValid = baseCandidates.reduce((sum, c) => {
        const cVotes = (tallyByCandidate[c.id] || 0) + (tallyByParty[c.partyAcronym.toUpperCase()] || 0);
        return sum + cVotes;
      }, 0);

      return baseCandidates.map((c) => {
        const candVotes = (tallyByCandidate[c.id] || 0) + (tallyByParty[c.partyAcronym.toUpperCase()] || 0);
        return {
          ...c,
          verifiedVotes: candVotes,
          percentageShare: totalValid > 0 ? Number(((candVotes / totalValid) * 100).toFixed(1)) : 0,
          evidenceSheetsCount: electionResults.length,
          lastUpdated: 'Live Audit Reconciled',
        };
      });
    }

    // Baseline when 0 returns have been submitted: explicitly 0 votes and 0% share
    return baseCandidates.map((c) => ({
      ...c,
      verifiedVotes: 0,
      percentageShare: 0,
      lgasLeadingCount: 0,
      evidenceSheetsCount: 0,
      lastUpdated: 'Awaiting returns',
    }));
  }, [candidatesMap, currentElection.id, currentElection.type, results]);

  // Dynamic Live Metrics (Eligible PUs, PUs Reporting, Coverage %, Verified Returns)
  const liveElectionMetrics = useMemo(() => {
    // Determine eligible PUs for current election scope
    let eligiblePus = allCurrentPus;
    if (
      currentElection.type === 'LOCAL_GOVERNMENT_CHAIRMANSHIP' ||
      currentElection.type === 'LOCAL_GOVERNMENT' ||
      currentElection.type === 'SENATORIAL' ||
      currentElection.type === 'FEDERAL_HOUSE_OF_REPRESENTATIVES'
    ) {
      const lgaIds = new Set(eligibleLgas.map((l) => l.id));
      eligiblePus = allCurrentPus.filter((p) => lgaIds.has(p.lga_id));
    }
    const totalEligible = eligiblePus.length > 0 ? eligiblePus.length : (currentElection.totalEligiblePUs || 6390);

    const eligiblePuIds = new Set(eligiblePus.map(p => p.id).concat(eligiblePus.map(p => p.code || '')));
    const reportingResults = results.filter(
      r => (eligiblePuIds.has(r.polling_unit_id) || eligiblePuIds.size === 0) &&
           (!r.election_id || r.election_id === currentElection.id || currentElection.id.includes('gov')) &&
           (r.status !== 'REJECTED')
    );

    const distinctReportingPuIds = new Set(reportingResults.map(r => r.polling_unit_id));
    const pusReporting = distinctReportingPuIds.size;
    const coveragePercentage = totalEligible > 0 ? Number(((pusReporting / totalEligible) * 100).toFixed(1)) : 0;
    const verifiedReturns = reportingResults.filter(
      r => r.verification_level === 'PUBLISHED' ||
           r.verification_level === 'ORGANISATION_REVIEWED' ||
           r.status === 'APPROVED' ||
           r.status === 'SYSTEM_VERIFIED'
    ).length;
    const underReview = reportingResults.filter(
      r => r.status === 'UNDER_REVIEW' ||
           r.status === 'SUBMITTED' ||
           r.status === 'QUEUED' ||
           r.verification_level === 'AGENT_REPORTED'
    ).length;
    const openDiscrepancies = reportingResults.filter(
      r => r.status === 'CLARIFICATION_REQUIRED' ||
           r.status === 'REJECTED' ||
           Boolean(r.has_mathematical_discrepancy)
    ).length;

    return {
      totalEligible,
      pusReporting,
      coveragePercentage,
      verifiedReturns,
      underReview,
      openDiscrepancies,
    };
  }, [allCurrentPus, eligibleLgas, currentElection, results]);

  // Declaration status computed dynamically from active live election & candidates
  const declarationAnalysis = useMemo(() => {
    if (!activeElectionCandidates || activeElectionCandidates.length === 0) return null;
    const totalValidVotes = activeElectionCandidates.reduce((sum, c) => sum + c.verifiedVotes, 0);
    const dynamicElection = {
      ...currentElection,
      totalEligiblePUs: liveElectionMetrics.totalEligible,
      pusReporting: liveElectionMetrics.pusReporting,
      coveragePercentage: liveElectionMetrics.coveragePercentage,
    };
    return computeDeclarationStatus(dynamicElection, activeElectionCandidates, totalValidVotes, Boolean(currentElection.isDeclared));
  }, [currentElection, activeElectionCandidates, liveElectionMetrics]);

  // Filtered LGA status rows purely derived from real submitted results & authoritative PUs
  const filteredLgaRows = useMemo(() => {
    return eligibleLgas.map((lga) => {
      const lgaPUs = allCurrentPus.filter((p) => p.lga_id === lga.id);
      const lgaVotes = calculateLgaVotes(lga, currentElection.id, lgaPUs, activeElectionCandidates, results);
      const lgaPuIds = new Set(lgaPUs.map((p) => p.id).concat(lgaPUs.map((p) => p.code || '')));
      const lgaResults = results.filter(
        (r) => (lgaPuIds.has(r.polling_unit_id) || lgaPuIds.has((r.polling_unit as any)?.id || '')) &&
               (!r.election_id || r.election_id === currentElection.id || currentElection.id.includes('gov')) &&
               (r.status !== 'REJECTED')
      );
      const reportingPUsCount = new Set(lgaResults.map((r) => r.polling_unit_id)).size;
      const verifiedCount = lgaResults.filter(
        (r) => r.verification_level === 'PUBLISHED' ||
               r.verification_level === 'ORGANISATION_REVIEWED' ||
               r.status === 'APPROVED' ||
               r.status === 'SYSTEM_VERIFIED'
      ).length;
      const incidentsCount = lgaResults.filter(
        (r) => r.status === 'CLARIFICATION_REQUIRED' || Boolean(r.has_mathematical_discrepancy)
      ).length;

      return {
        lga,
        total_pus: lgaPUs.length,
        covered_pus: reportingPUsCount,
        active_agents: reportingPUsCount,
        checked_in: reportingPUsCount,
        incidents_count: incidentsCount,
        emergencies_count: 0,
        results_received: reportingPUsCount,
        verified_results: verifiedCount,
        turnout_rate: lgaVotes.turnoutPercentage > 0 ? `${lgaVotes.turnoutPercentage}%` : '0.0%',
        status: incidentsCount > 0 ? ('ATTENTION' as const) : ('OPTIMAL' as const),
        lgaVotes,
      };
    }).filter((row) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        row.lga.name.toLowerCase().includes(q) ||
        (row.lga.code && row.lga.code.toLowerCase().includes(q));

      const matchesStatus =
        verificationFilter === 'all' ||
        (verificationFilter === 'verified' && row.verified_results > 0) ||
        (verificationFilter === 'discrepancy' && row.incidents_count > 0);

      return matchesSearch && matchesStatus;
    });
  }, [eligibleLgas, allCurrentPus, currentElection.id, activeElectionCandidates, searchQuery, verificationFilter, results]);

  // Wards for selected LGA (All 351 wards from Supabase / Local)
  const availableWards = useMemo(() => {
    if (!selectedLgaId) return [];
    return allCurrentWards.filter((w) => w.lga_id === selectedLgaId);
  }, [allCurrentWards, selectedLgaId]);

  // Polling units for selected Ward or LGA (All 6,289 units)
  const availablePUs = useMemo(() => {
    let pus: PollingUnit[] = [];
    if (selectedWardId) {
      pus = allCurrentPus.filter((pu) => pu.ward_id === selectedWardId);
    } else if (selectedLgaId) {
      pus = allCurrentPus.filter((pu) => pu.lga_id === selectedLgaId);
    } else {
      pus = allCurrentPus;
    }

    const q = searchQuery.toLowerCase().trim();
    if (q) {
      pus = pus.filter(
        (pu) =>
          pu.name.toLowerCase().includes(q) ||
          pu.code?.toLowerCase().includes(q) ||
          pu.delimitation_code?.toLowerCase().includes(q)
      );
    }
    return pus;
  }, [allCurrentPus, selectedLgaId, selectedWardId, searchQuery]);

  // Polling unit inspection click: builds verified Form EC8A Result container for active election
  const handleInspectPu = (pu: PollingUnit) => {
    const inspected = getPuResultForInspection(pu, currentElection, activeElectionCandidates, results);
    setInspectedResult(inspected);
  };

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

      {electionTargetDate && (
        <div style={{ padding: '0 clamp(20px, 3vw, 40px) 20px 60px', marginBottom: 16 }}>
          <CountdownTimer
            targetDate={electionTargetDate}
            title={`Countdown to ${currentElection.name}`}
            compact
          />
        </div>
      )}

      <main style={{ flex: 1, padding: 'clamp(20px, 3vw, 40px) 20px 60px' }}>
        <div style={{ maxWidth: 1320, margin: '0 auto' }}>
          {/* A. ELECTION HEADER & BREADCRUMBS */}
          <div
            style={{
              marginBottom: 24,
              backgroundColor: 'var(--bg-surface, #FFFFFF)',
              border: '1px solid var(--border-subtle, #ECE6DC)',
              borderRadius: 'var(--radius-xl, 24px)',
              padding: '28px 28px 24px',
              boxShadow: '0 1px 3px rgba(42, 28, 22, 0.03), 0 6px 16px -8px rgba(42, 28, 22, 0.05)',
            }}
          >
            {/* Breadcrumb Navigation */}
            <nav
              style={{
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 8,
                fontSize: '12px',
                color: 'var(--text-secondary, #5A534D)',
                marginBottom: 16,
              }}
              aria-label="Breadcrumb"
            >
              <Link href="/" style={{ color: 'var(--text-secondary, #5A534D)', textDecoration: 'none' }}>
                Home
              </Link>
              <IconChevronRight size={12} />
              <button
                type="button"
                onClick={() => {
                  setSelectedLgaId(null);
                  setSelectedWardId(null);
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  fontSize: '12px',
                  fontWeight: selectedLgaId ? 400 : 600,
                  color: selectedLgaId ? 'var(--text-secondary, #5A534D)' : 'var(--color-deep-chocolate, #2A1C16)',
                  cursor: 'pointer',
                }}
              >
                Oyo State ({currentElection.scope})
              </button>

              {currentLga && (
                <>
                  <IconChevronRight size={12} />
                  <button
                    type="button"
                    onClick={() => setSelectedWardId(null)}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      fontSize: '12px',
                      fontWeight: selectedWardId ? 400 : 600,
                      color: selectedWardId ? 'var(--text-secondary, #5A534D)' : 'var(--color-deep-chocolate, #2A1C16)',
                      cursor: 'pointer',
                    }}
                  >
                    {currentLga.name} LGA
                  </button>
                </>
              )}

              {currentWard && (
                <>
                  <IconChevronRight size={12} />
                  <span style={{ fontWeight: 600, color: 'var(--color-deep-chocolate, #2A1C16)' }}>
                    {currentWard.name}
                  </span>
                </>
              )}
            </nav>

            {/* Top row: Title + Election Selector Dropdown */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16,
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      backgroundColor: 'var(--color-deep-chocolate, #2A1C16)',
                      color: 'var(--color-mustard, #C99A27)',
                      padding: '3px 10px',
                      borderRadius: 'var(--radius-pill, 9999px)',
                      fontFamily: 'var(--font-mono, monospace)',
                      letterSpacing: '0.02em',
                    }}
                  >
                    {currentElection.constituencyCode || 'OYO/STATE'}
                  </span>
                  <VerificationBadge status={currentElection.isLive ? 'ORGANISATION_VERIFIED' : 'NO_REPORT_RECEIVED'} size="sm" />
                  <span style={{ fontSize: '12px', color: 'var(--text-muted, #8C8278)' }}>
                    Updated {currentElection.lastUpdated}
                  </span>
                </div>

                <h1
                  style={{
                    fontSize: 'clamp(1.75rem, 2.6vw, 2.4rem)',
                    fontWeight: 400,
                    color: 'var(--text-primary, #24211F)',
                    margin: 0,
                    letterSpacing: '-0.025em',
                    lineHeight: 1.15,
                  }}
                >
                  {currentElection.name}
                </h1>
                <p style={{ fontSize: '13.5px', color: 'var(--text-secondary, #5A534D)', margin: '6px 0 0 0', lineHeight: 1.5 }}>
                  {currentElection.description} • Election Date: {currentElection.date}
                </p>
              </div>

              {/* Election Switcher Select */}
              <div style={{ minWidth: 260 }}>
                <label
                  htmlFor="election-select"
                  style={{
                    display: 'block',
                    fontSize: '11px',
                    fontWeight: 600,
                    color: 'var(--text-muted, #8C8278)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    marginBottom: 6,
                  }}
                >
                  Switch Election Race
                </label>
                <select
                  id="election-select"
                  value={selectedElectionId}
                  onChange={(e) => {
                    setSelectedElectionId(e.target.value);
                    setSelectedLgaId(null);
                    setSelectedWardId(null);
                  }}
                  style={{
                    width: '100%',
                    height: 44,
                    padding: '0 16px',
                    borderRadius: 'var(--radius-pill, 9999px)',
                    border: '1px solid var(--border-default, #DED8CE)',
                    backgroundColor: 'var(--bg-surface-raised, #F4F0E8)',
                    color: 'var(--text-primary, #24211F)',
                    fontSize: '13px',
                    fontWeight: 500,
                    outline: 'none',
                    cursor: 'pointer',
                  }}
                >
                  {(elections && elections.length > 0 ? elections : PUBLIC_ELECTIONS).map((elec) => (
                    <option key={elec.id} value={elec.id}>
                      {elec.name} ({elec.scope})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* UPCOMING ELECTION COUNTDOWN NOTIFICATION */}
          {currentElection.isoDate && !currentElection.isLive && (
            <div style={{ marginBottom: 24 }}>
              <CountdownTimer
                targetDate={currentElection.isoDate}
                title={`Countdown to Polls Opening • ${currentElection.name}`}
              />
            </div>
          )}

          {/* B. RESULTS SUMMARY METRICS TILES */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: 16,
              marginBottom: 28,
            }}
          >
            {/* Tile 1: Eligible PUs */}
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
              <div
                style={{
                  fontSize: '26px',
                  fontWeight: 600,
                  fontFamily: 'var(--font-mono, monospace)',
                  color: 'var(--text-primary, #24211F)',
                  marginTop: 6,
                  letterSpacing: '-0.02em',
                }}
              >
                {liveElectionMetrics.totalEligible.toLocaleString()}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary, #5A534D)', marginTop: 4 }}>
                INEC registered scope
              </div>
            </div>

            {/* Tile 2: PUs Reporting & Coverage */}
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
                Reporting Units &amp; Coverage
              </div>
              <div
                style={{
                  fontSize: '26px',
                  fontWeight: 600,
                  fontFamily: 'var(--font-mono, monospace)',
                  color: '#FAF8F2',
                  marginTop: 6,
                  letterSpacing: '-0.02em',
                }}
              >
                {liveElectionMetrics.pusReporting.toLocaleString()}
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--color-mustard, #C99A27)', fontWeight: 600, marginTop: 4 }}>
                {liveElectionMetrics.coveragePercentage}% distinct PUs reporting
              </div>
            </div>

            {/* Tile 3: Organisation-Verified Returns */}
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
                Organisation-Verified Returns
              </div>
              <div
                style={{
                  fontSize: '26px',
                  fontWeight: 600,
                  fontFamily: 'var(--font-mono, monospace)',
                  color: 'var(--color-status-verified, #1F6B38)',
                  marginTop: 6,
                  letterSpacing: '-0.02em',
                }}
              >
                {liveElectionMetrics.verifiedReturns.toLocaleString()}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary, #5A534D)', marginTop: 4 }}>
                Form EC8A &amp; math passed
              </div>
            </div>

            {/* Tile 4: Under Review */}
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
                Reports Under Review
              </div>
              <div
                style={{
                  fontSize: '26px',
                  fontWeight: 600,
                  fontFamily: 'var(--font-mono, monospace)',
                  color: 'var(--color-status-review, #B45309)',
                  marginTop: 6,
                  letterSpacing: '-0.02em',
                }}
              >
                {liveElectionMetrics.underReview.toLocaleString()}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary, #5A534D)', marginTop: 4 }}>
                Verification queue
              </div>
            </div>

            {/* Tile 5: Open Discrepancies */}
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
                Open Discrepancies
              </div>
              <div
                style={{
                  fontSize: '26px',
                  fontWeight: 600,
                  fontFamily: 'var(--font-mono, monospace)',
                  color: currentElection.openDiscrepancies > 0 ? 'var(--color-status-critical, #9E2A2B)' : 'var(--text-primary, #24211F)',
                  marginTop: 6,
                  letterSpacing: '-0.02em',
                }}
              >
                {liveElectionMetrics.openDiscrepancies}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--color-status-critical, #9E2A2B)', fontWeight: 600, marginTop: 4 }}>
                Publicly flagged &amp; quarantined
              </div>
            </div>
          </div>

          {/* C. DECLARATION BANNER + CANDIDATE STANDINGS TABLE */}
          {/* Declaration Banner — appears above standings when live */}
          {declarationAnalysis && (
            <div style={{ marginBottom: 24 }}>
              <PublicDeclarationBanner
                analysis={declarationAnalysis}
                isAdmin={isAdmin}
                onAdminDeclareClick={() => {
                  if (declarationAnalysis?.isDeclared) {
                    revokeElectionDeclaration(currentElection.id);
                  } else {
                    declareElectionWinner(
                      currentElection.id,
                      declarationAnalysis?.leadingCandidate
                        ? `${declarationAnalysis.leadingCandidate.candidateName} (${declarationAnalysis.leadingCandidate.partyAcronym})`
                        : undefined
                    );
                  }
                }}
                onAdminToggleAllReturned={() => toggleAllPUsReturned(currentElection.id)}
              />
            </div>
          )}

          <div style={{ marginBottom: 32 }}>
            <CandidateStandingsTable
              candidates={activeElectionCandidates}
              electionName={currentElection.name}
              coveragePercentage={liveElectionMetrics.coveragePercentage}
              isIncomplete={!declarationAnalysis?.isAllReturned}
              declarationStatus={declarationAnalysis?.status}
              isAllReturned={declarationAnalysis?.isAllReturned ?? false}
              isDeclared={declarationAnalysis?.isDeclared ?? false}
            />
          </div>

          {/* C2. INTERACTIVE RESULTS CONSTITUENCY MAP */}
          <div style={{ marginBottom: 32 }}>
            <OyoStateMap
              allowedLgaIds={eligibleLgas.map((l) => l.id)}
              selectedLgaId={selectedLgaId}
              onSelectLga={(id) => {
                setSelectedLgaId(id);
                setSelectedWardId(null);
              }}
              electionId={currentElection.id}
              electionName={currentElection.name}
            />
          </div>

          {/* D. GEOGRAPHIC DRILL-DOWN & SEARCH BAR */}
          <div
            style={{
              backgroundColor: 'var(--bg-surface, #FFFFFF)',
              border: '1px solid var(--border-subtle, #ECE6DC)',
              borderRadius: 'var(--radius-xl, 24px)',
              overflow: 'hidden',
              boxShadow: '0 1px 3px rgba(42, 28, 22, 0.03), 0 6px 16px -8px rgba(42, 28, 22, 0.05)',
            }}
          >
            {/* Search and Filters Header */}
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
              <div>
                <h3
                  style={{
                    fontSize: '18px',
                    fontWeight: 500,
                    color: 'var(--text-primary, #24211F)',
                    margin: 0,
                    letterSpacing: '-0.02em',
                  }}
                >
                  {selectedWardId
                    ? `Polling Units in ${currentWard?.name}`
                    : selectedLgaId
                    ? `Wards in ${currentLga?.name} LGA`
                    : `Geographic Breakdown: ${currentElection.scope}`}
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary, #5A534D)', margin: '3px 0 0 0' }}>
                  Click any row to drill down into wards, polling units, and certified Form EC8A sheets.
                </p>
              </div>

              {/* Filter and Search Bar Cluster */}
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
                {/* Senatorial District Filter (if statewide) */}
                {currentElection.type === 'GOVERNORSHIP' && (
                  <select
                    value={districtFilter}
                    onChange={(e) => setDistrictFilter(e.target.value)}
                    style={{
                      height: 40,
                      padding: '0 16px',
                      borderRadius: 'var(--radius-pill, 9999px)',
                      border: '1px solid var(--border-default, #DED8CE)',
                      backgroundColor: 'var(--bg-surface, #FFFFFF)',
                      color: 'var(--text-primary, #24211F)',
                      fontSize: '12.5px',
                      fontWeight: 500,
                      outline: 'none',
                    }}
                  >
                    <option value="all">All 3 Senatorial Districts</option>
                    <option value="sd-south">Oyo South (9 LGAs)</option>
                    <option value="sd-central">Oyo Central (11 LGAs)</option>
                    <option value="sd-north">Oyo North (13 LGAs)</option>
                  </select>
                )}

                {/* Status Filter */}
                <select
                  value={verificationFilter}
                  onChange={(e) => setVerificationFilter(e.target.value)}
                  style={{
                    height: 40,
                    padding: '0 16px',
                    borderRadius: 'var(--radius-pill, 9999px)',
                    border: '1px solid var(--border-default, #DED8CE)',
                    backgroundColor: 'var(--bg-surface, #FFFFFF)',
                    color: 'var(--text-primary, #24211F)',
                    fontSize: '12.5px',
                    fontWeight: 500,
                    outline: 'none',
                  }}
                >
                  <option value="all">All Verification Statuses</option>
                  <option value="verified">Verified Returns Only</option>
                  <option value="discrepancy">Flagged Discrepancies</option>
                </select>

                {/* Search query input */}
                <div style={{ position: 'relative', minWidth: 240 }}>
                  <IconSearch
                    size={14}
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
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search LGA, Ward, or PU Code..."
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
            </div>

            {/* Back button if drilled into LGA or Ward */}
            {(selectedLgaId || selectedWardId) && (
              <div
                style={{
                  padding: '12px 28px',
                  backgroundColor: 'var(--bg-surface, #FFFFFF)',
                  borderBottom: '1px solid var(--border-subtle, #ECE6DC)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (selectedWardId) setSelectedWardId(null);
                    else setSelectedLgaId(null);
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '7px 16px',
                    borderRadius: 'var(--radius-pill, 9999px)',
                    border: '1px solid var(--border-default, #DED8CE)',
                    backgroundColor: 'var(--bg-surface-raised, #F4F0E8)',
                    color: 'var(--color-deep-chocolate, #2A1C16)',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <IconArrowLeft size={13} />
                  <span>
                    {selectedWardId
                      ? `Back to ${currentLga?.name} Wards`
                      : 'Back to All LGAs'}
                  </span>
                </button>

                <span style={{ fontSize: '12.5px', color: 'var(--text-muted, #8C8278)' }}>
                  Viewing: {currentWard ? currentWard.name : currentLga?.name}
                </span>
              </div>
            )}

            {/* LEVEL 1: LGAs Table View (When at top level) */}
            {!selectedLgaId && (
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
                      <th style={{ padding: '12px 16px', textAlign: 'right' }}>Eligible PUs</th>
                      <th style={{ padding: '12px 16px', textAlign: 'right' }}>Turnout</th>
                      <th style={{ padding: '12px 16px', textAlign: 'left' }}>Leading Candidate ({currentElection.scope})</th>
                      <th style={{ padding: '12px 16px', textAlign: 'right' }}>Verified Returns</th>
                      <th style={{ padding: '12px 16px', textAlign: 'center' }}>Discrepancies</th>
                      <th style={{ padding: '12px 20px', textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLgaRows.map((row, idx) => {
                      const districtName =
                        OYO_SENATORIAL_DISTRICTS.find((d) => d.id === row.lga.senatorial_district_id)?.name || 'Oyo';
                      const lead = row.lgaVotes.leadingCandidate;

                      return (
                        <tr
                          key={row.lga.id}
                          style={{
                            borderBottom: '1px solid var(--border-subtle, #ECE6DC)',
                            backgroundColor: idx % 2 === 0 ? 'var(--bg-surface, #FFFFFF)' : 'var(--bg-surface-raised, #F4F0E8)',
                            cursor: 'pointer',
                          }}
                          onClick={() => setSelectedLgaId(row.lga.id)}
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

                          <td style={{ padding: '14px 16px', textAlign: 'right', fontFamily: 'var(--font-mono, monospace)', fontWeight: 650, color: 'var(--color-mustard, #C99A27)' }}>
                            {row.turnout_rate}
                          </td>

                          <td style={{ padding: '14px 16px' }}>
                            {lead.votes > 0 ? (
                              <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                                <span
                                  style={{
                                    backgroundColor: lead.partyColour + '20',
                                    color: lead.partyColour,
                                    border: `1px solid ${lead.partyColour}40`,
                                    padding: '2px 8px',
                                    borderRadius: 'var(--radius-pill, 9999px)',
                                    fontWeight: 750,
                                    fontSize: '11px',
                                    fontFamily: 'var(--font-mono, monospace)',
                                  }}
                                >
                                  {lead.partyAcronym}
                                </span>
                                <span style={{ fontWeight: 600, color: 'var(--text-primary, #24211F)', fontSize: '12px' }}>
                                  {lead.candidateName}
                                </span>
                                <span
                                  style={{
                                    fontFamily: 'var(--font-mono, monospace)',
                                    fontWeight: 700,
                                    color: 'var(--color-status-verified, #1F6B38)',
                                    fontSize: '11.5px',
                                  }}
                                >
                                  {lead.votes.toLocaleString()} ({lead.sharePercentage}%)
                                </span>
                              </div>
                            ) : (
                              <span style={{ fontSize: '12px', color: 'var(--text-muted, #8C8278)' }}>
                                Awaiting PU returns
                              </span>
                            )}
                          </td>

                          <td style={{ padding: '14px 16px', textAlign: 'right', fontFamily: 'var(--font-mono, monospace)', fontWeight: 700, color: 'var(--color-status-verified, #1F6B38)' }}>
                            {row.verified_results}
                          </td>

                          <td style={{ padding: '14px 16px', textAlign: 'center' }}>
                            {row.incidents_count > 0 ? (
                              <span style={{ padding: '2px 8px', borderRadius: 4, backgroundColor: 'var(--color-status-critical-bg, #FDF2F2)', color: 'var(--color-status-critical, #9E2A2B)', fontWeight: 700, fontSize: '11px' }}>
                                {row.incidents_count} flagged
                              </span>
                            ) : (
                              <span style={{ color: 'var(--text-muted, #8C8278)', fontSize: '11px' }}>0</span>
                            )}
                          </td>

                          <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedLgaId(row.lga.id);
                              }}
                              style={{
                                padding: '6px 16px',
                                borderRadius: 'var(--radius-pill, 9999px)',
                                border: '1px solid var(--border-default, #DED8CE)',
                                backgroundColor: 'var(--bg-surface, #FFFFFF)',
                                color: 'var(--color-deep-chocolate, #2A1C16)',
                                fontSize: '11.5px',
                                fontWeight: 600,
                                cursor: 'pointer',
                                transition: 'all 160ms cubic-bezier(0.16, 1, 0.3, 1)',
                              }}
                            >
                              Inspect Wards &rarr;
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* LEVEL 2: Wards Table View (When an LGA is selected, but not a ward) */}
            {selectedLgaId && !selectedWardId && (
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
                      <th style={{ padding: '12px 20px', textAlign: 'left' }}>Ward Name &amp; Code</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Polling Units</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Registered / Turnout</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Valid Votes</th>
                      <th style={{ padding: '12px 16px', textAlign: 'left' }}>Leading Candidate ({currentElection.scope})</th>
                      <th style={{ padding: '12px 16px', textAlign: 'left' }}>Party Standings</th>
                      <th style={{ padding: '12px 14px', textAlign: 'center' }}>Status</th>
                      <th style={{ padding: '12px 20px', textAlign: 'right' }}>Inspect Units</th>
                    </tr>
                  </thead>
                  <tbody>
                    {availableWards.length === 0 ? (
                      <tr>
                        <td colSpan={8} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-secondary, #5A534D)' }}>
                          No ward records found for this LGA.
                        </td>
                      </tr>
                    ) : (
                      availableWards.map((w, idx) => {
                        const wardPUs = allCurrentPus.filter((pu) => pu.ward_id === w.id);
                        const wardVotes = calculateWardVotes(w, currentElection.id, wardPUs, activeElectionCandidates, results);
                        const wardPuIds = new Set(wardPUs.map((p) => p.id).concat(wardPUs.map((p) => p.code || '')));
                        const wardReturnedPUs = new Set(
                          results
                            .filter(
                              (r) =>
                                (wardPuIds.has(r.polling_unit_id) || wardPuIds.has((r.polling_unit as any)?.id || '')) &&
                                (!r.election_id || r.election_id === currentElection.id || (currentElection.id.includes('gov') && r.election_id.includes('gov'))) &&
                                r.status !== 'REJECTED'
                            )
                            .map((r) => r.polling_unit_id)
                        ).size;
                        const lead = wardVotes.leadingCandidate;

                        return (
                          <tr
                            key={w.id}
                            style={{
                              borderBottom: '1px solid var(--border-subtle, #ECE6DC)',
                              backgroundColor: idx % 2 === 0 ? 'var(--bg-surface, #FFFFFF)' : 'var(--bg-surface-raised, #F4F0E8)',
                              cursor: 'pointer',
                            }}
                            onClick={() => setSelectedWardId(w.id)}
                          >
                            <td style={{ padding: '14px 20px' }}>
                              <div style={{ fontWeight: 700, color: 'var(--text-primary, #24211F)' }}>
                                {w.name}
                              </div>
                              <div style={{ fontSize: '11px', color: 'var(--text-muted, #8C8278)', fontFamily: 'var(--font-mono, monospace)' }}>
                                Ward Code {w.code}
                              </div>
                            </td>

                            <td style={{ padding: '14px 14px', textAlign: 'right', fontFamily: 'var(--font-mono, monospace)', fontWeight: 650 }}>
                              {wardReturnedPUs} / {wardVotes.totalPUs} PUs
                            </td>

                            <td style={{ padding: '14px 14px', textAlign: 'right', fontFamily: 'var(--font-mono, monospace)', color: 'var(--text-primary, #24211F)' }}>
                              <div>{wardVotes.registeredVoters.toLocaleString()} reg</div>
                              <div style={{ fontSize: '11px', color: 'var(--color-mustard, #C99A27)', fontWeight: 700 }}>
                                {wardVotes.turnoutPercentage}% turnout
                              </div>
                            </td>

                            <td style={{ padding: '14px 14px', textAlign: 'right', fontFamily: 'var(--font-mono, monospace)', fontWeight: 700, color: 'var(--text-primary, #24211F)' }}>
                              {wardVotes.validVotes.toLocaleString()}
                            </td>

                            <td style={{ padding: '14px 16px' }}>
                              {lead.votes > 0 ? (
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                  <span
                                    style={{
                                      backgroundColor: lead.partyColour + '20',
                                      color: lead.partyColour,
                                      border: `1px solid ${lead.partyColour}40`,
                                      padding: '2px 8px',
                                      borderRadius: 'var(--radius-pill, 9999px)',
                                      fontWeight: 750,
                                      fontSize: '11px',
                                      fontFamily: 'var(--font-mono, monospace)',
                                    }}
                                  >
                                    {lead.partyAcronym}
                                  </span>
                                  <span style={{ fontWeight: 600, color: 'var(--text-primary, #24211F)', fontSize: '12px' }}>
                                    {lead.candidateName}
                                  </span>
                                  <span
                                    style={{
                                      fontFamily: 'var(--font-mono, monospace)',
                                      fontWeight: 700,
                                      color: 'var(--color-status-verified, #1F6B38)',
                                      fontSize: '11.5px',
                                    }}
                                  >
                                    {lead.votes.toLocaleString()} ({lead.sharePercentage}%)
                                  </span>
                                </div>
                              ) : (
                                <span style={{ fontSize: '12px', color: 'var(--text-muted, #8C8278)' }}>
                                  Awaiting PU returns
                                </span>
                              )}
                            </td>

                            <td style={{ padding: '14px 16px' }}>
                              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                                {wardVotes.topParties.map((tp) => (
                                  <span
                                    key={tp.partyAcronym}
                                    style={{
                                      fontSize: '10.5px',
                                      padding: '2px 6px',
                                      borderRadius: 4,
                                      backgroundColor: tp.partyColour + '15',
                                      color: tp.partyColour,
                                      fontWeight: 650,
                                      fontFamily: 'var(--font-mono, monospace)',
                                    }}
                                  >
                                    {tp.partyAcronym}: {tp.votes.toLocaleString()}
                                  </span>
                                ))}
                              </div>
                            </td>

                            <td style={{ padding: '14px 14px', textAlign: 'center' }}>
                              {(() => {
    const wardPuIds = new Set(wardPUs.map(p => p.id).concat(wardPUs.map(p => p.code || '')));
    const wardResults = results.filter(r => wardPuIds.has(r.polling_unit_id));
    if (wardResults.length === 0) return <VerificationBadge status="NO_REPORT_RECEIVED" size="sm" />;
    if (wardResults.some(r => r.status === 'CLARIFICATION_REQUIRED' || r.has_mathematical_discrepancy)) return <VerificationBadge status="DISCREPANCY_DETECTED" size="sm" />;
    if (wardResults.every(r => r.status === 'APPROVED' || r.verification_level === 'PUBLISHED')) return <VerificationBadge status="ORGANISATION_VERIFIED" size="sm" />;
    return <VerificationBadge status="UNDER_REVIEW" size="sm" />;
  })()}
                            </td>

                            <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedWardId(w.id);
                                }}
                                style={{
                                  padding: '6px 16px',
                                  borderRadius: 'var(--radius-pill, 9999px)',
                                  border: '1px solid var(--border-default, #DED8CE)',
                                  backgroundColor: 'var(--bg-surface, #FFFFFF)',
                                  color: 'var(--color-deep-chocolate, #2A1C16)',
                                  fontSize: '11.5px',
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                  transition: 'all 160ms cubic-bezier(0.16, 1, 0.3, 1)',
                                }}
                              >
                                View Polling Units &rarr;
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* LEVEL 3: Polling Units List & Inspection */}
            {selectedWardId && (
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
                      <th style={{ padding: '12px 20px', textAlign: 'left' }}>Polling Unit Code &amp; Location</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Registered</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Accredited / Turnout</th>
                      <th style={{ padding: '12px 14px', textAlign: 'right' }}>Valid Votes</th>
                      <th style={{ padding: '12px 16px', textAlign: 'left' }}>Winner ({currentElection.scope})</th>
                      <th style={{ padding: '12px 16px', textAlign: 'left' }}>Votes Recorded (By Party)</th>
                      <th style={{ padding: '12px 14px', textAlign: 'center' }}>Form EC8A Status</th>
                      <th style={{ padding: '12px 20px', textAlign: 'right' }}>Audit Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {availablePUs.length === 0 ? (
                      <tr>
                        <td colSpan={8} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-secondary, #5A534D)' }}>
                          No polling units found matching your search.
                        </td>
                      </tr>
                    ) : (
                      availablePUs.map((pu, idx) => {
                        const puVotes = calculatePuVotes(pu, currentElection.id, activeElectionCandidates, results);
                        const lead = puVotes.leadingCandidate;

                        return (
                          <tr
                            key={pu.id}
                            style={{
                              borderBottom: '1px solid var(--border-subtle, #ECE6DC)',
                              backgroundColor: idx % 2 === 0 ? 'var(--bg-surface, #FFFFFF)' : 'var(--bg-surface-raised, #F4F0E8)',
                            }}
                          >
                            <td style={{ padding: '14px 20px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span
                                  style={{
                                    fontFamily: 'var(--font-mono, monospace)',
                                    fontSize: '12px',
                                    fontWeight: 600,
                                    backgroundColor: 'var(--color-deep-chocolate, #2A1C16)',
                                    color: '#FAF8F2',
                                    padding: '2px 8px',
                                    borderRadius: 'var(--radius-pill, 9999px)',
                                  }}
                                >
                                  {pu.code}
                                </span>
                                <span style={{ fontWeight: 600, color: 'var(--text-primary, #24211F)' }}>
                                  {pu.name}
                                </span>
                              </div>
                              <div style={{ fontSize: '11px', color: 'var(--text-secondary, #5A534D)', marginTop: 2 }}>
                                {pu.address}
                              </div>
                            </td>

                            <td style={{ padding: '14px 14px', textAlign: 'right', fontFamily: 'var(--font-mono, monospace)' }}>
                              {puVotes.registeredVoters.toLocaleString()}
                            </td>

                            <td style={{ padding: '14px 14px', textAlign: 'right', fontFamily: 'var(--font-mono, monospace)', fontWeight: 600 }}>
                              <div>{puVotes.accreditedVoters.toLocaleString()}</div>
                              <div style={{ fontSize: '10.5px', color: 'var(--color-mustard, #C99A27)', fontWeight: 700 }}>
                                {puVotes.turnoutPercentage}%
                              </div>
                            </td>

                            <td style={{ padding: '14px 14px', textAlign: 'right', fontFamily: 'var(--font-mono, monospace)', fontWeight: 700, color: 'var(--color-status-verified, #1F6B38)' }}>
                              {puVotes.validVotes.toLocaleString()}
                            </td>

                            <td style={{ padding: '14px 16px' }}>
                              {lead.votes > 0 ? (
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <span
                                    style={{
                                      backgroundColor: lead.partyColour + '20',
                                      color: lead.partyColour,
                                      border: `1px solid ${lead.partyColour}40`,
                                      padding: '2px 8px',
                                      borderRadius: 'var(--radius-pill, 9999px)',
                                      fontWeight: 750,
                                      fontSize: '11px',
                                      fontFamily: 'var(--font-mono, monospace)',
                                    }}
                                  >
                                    {lead.partyAcronym}
                                  </span>
                                  <span style={{ fontWeight: 600, color: 'var(--text-primary, #24211F)', fontSize: '12px' }}>
                                    {lead.candidateName.split(' ')[0]}
                                  </span>
                                  <span
                                    style={{
                                      fontFamily: 'var(--font-mono, monospace)',
                                      fontWeight: 700,
                                      color: 'var(--color-status-verified, #1F6B38)',
                                      fontSize: '11.5px',
                                    }}
                                  >
                                    {lead.votes} ({lead.sharePercentage}%)
                                  </span>
                                </div>
                              ) : (
                                <span style={{ fontSize: '12px', color: 'var(--text-muted, #8C8278)' }}>
                                  Pending return
                                </span>
                              )}
                            </td>

                            <td style={{ padding: '14px 16px' }}>
                              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                                {puVotes.topParties.map((tp) => (
                                  <span
                                    key={tp.partyAcronym}
                                    style={{
                                      fontSize: '10.5px',
                                      padding: '2px 6px',
                                      borderRadius: 4,
                                      backgroundColor: tp.partyColour + '15',
                                      color: tp.partyColour,
                                      fontWeight: 650,
                                      fontFamily: 'var(--font-mono, monospace)',
                                    }}
                                  >
                                    {tp.partyAcronym}: {tp.votes} ({tp.sharePercentage}%)
                                  </span>
                                ))}
                              </div>
                            </td>

                            <td style={{ padding: '14px 14px', textAlign: 'center' }}>
                              {(() => {
                                const puResult = results.find(r => r.polling_unit_id === pu.id || r.polling_unit_id === pu.code);
                                if (!puResult) return <VerificationBadge status="NO_REPORT_RECEIVED" size="sm" />;
                                if (puResult.status === 'APPROVED' || puResult.verification_level === 'PUBLISHED') return <VerificationBadge status="ORGANISATION_VERIFIED" size="sm" />;
                                if (puResult.status === 'CLARIFICATION_REQUIRED' || puResult.has_mathematical_discrepancy) return <VerificationBadge status="DISCREPANCY_DETECTED" size="sm" />;
                                return <VerificationBadge status="UNDER_REVIEW" size="sm" />;
                              })()}
                            </td>

                            <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                              <button
                                type="button"
                                onClick={() => handleInspectPu(pu)}
                                style={{
                                  padding: '7px 18px',
                                  borderRadius: 'var(--radius-pill, 9999px)',
                                  backgroundColor: 'var(--color-deep-chocolate, #2A1C16)',
                                  color: '#FAF8F2',
                                  fontSize: '12px',
                                  fontWeight: 500,
                                  border: 'none',
                                  cursor: 'pointer',
                                  transition: 'all 160ms cubic-bezier(0.16, 1, 0.3, 1)',
                                }}
                              >
                                Inspect Form EC8A &rarr;
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>

      <PublicFooter />

      {/* Detail Inspection Modal for PU Return */}
      {inspectedResult && (
        <PollingUnitInspectionModal
          result={inspectedResult}
          onClose={() => setInspectedResult(null)}
        />
      )}
    </div>
  );
}

export default function ResultsExplorerPage() {
  return (
    <Suspense
      fallback={
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FAF8F2' }}>
          <div style={{ fontSize: '14px', fontWeight: 600, color: '#2A1C16' }}>Loading Results Explorer...</div>
        </div>
      }
    >
      <ResultsExplorerContent />
    </Suspense>
  );
}
