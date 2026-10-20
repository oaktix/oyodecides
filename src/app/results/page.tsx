'use client';

import React, { useState, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { PublicHeader } from '@/components/public/PublicHeader';
import { PublicFooter } from '@/components/public/PublicFooter';
import { VerificationBadge } from '@/components/public/VerificationBadge';
import { PollingUnitInspectionModal } from '@/components/public/PollingUnitInspectionModal';
import { CandidateStandingsTable } from '@/components/public/CandidateStandingsTable';
import { OyoStateMap } from '@/components/public/OyoStateMap';
import { CountdownTimer } from '@/components/common/CountdownTimer';
import {
  PUBLIC_ELECTIONS,
  OYO_LGAS,
  OYO_WARDS,
  OYO_POLLING_UNITS,
  OYO_SENATORIAL_DISTRICTS,
  OYO_FEDERAL_CONSTITUENCIES,
  MOCK_RESULTS,
  MOCK_LGA_STATUS_ROWS,
  ELECTION_CANDIDATES_MAP,
  GUBERNATORIAL_CANDIDATES,
  getLgasForSenatorialDistrict,
  getLgasForFederalConstituency,
  getWardsForLga,
  getPollingUnitsForWard,
  getPollingUnitsForLga,
} from '@/data/oyo-data';
import { Result, PollingUnit } from '@/types';
import { useElectionData } from '@/contexts/ElectionDataContext';
import {
  IconSearch,
  IconChevronRight,
  IconArrowLeft,
} from '@/components/common/Icons';

function ResultsExplorerContent() {
  const searchParams = useSearchParams();
  const qElection = searchParams.get('electionId');
  const [internalElectionId, setInternalElectionId] = useState<string>('elec-oyo-gov-2027');
  const selectedElectionId = qElection || internalElectionId;

  const { elections, candidatesMap, lgaStatuses, siteContent, wards, pollingUnits } = useElectionData();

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

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [verificationFilter, setVerificationFilter] = useState<string>('all');
  const [districtFilter, setDistrictFilter] = useState<string>('all');

  // Derived current LGA and Ward objects
  const currentLga = OYO_LGAS.find((l) => l.id === selectedLgaId) || null;
  const currentWard = (wards || OYO_WARDS).find((w) => w.id === selectedWardId) || null;

  // Geographic scopes applicable to current election
  const eligibleLgas = useMemo(() => {
    if (currentElection.type === 'SENATORIAL') {
      if (currentElection.id.includes('south')) return getLgasForSenatorialDistrict('sd-south');
      if (currentElection.id.includes('central')) return getLgasForSenatorialDistrict('sd-central');
      if (currentElection.id.includes('north')) return getLgasForSenatorialDistrict('sd-north');
    }
    if (currentElection.type === 'FEDERAL_HOUSE_OF_REPRESENTATIVES') {
      const code = currentElection.constituencyCode;
      const fc = OYO_FEDERAL_CONSTITUENCIES.find(
        (f) => f.code === code || currentElection.id.includes(f.id.replace('fc-', ''))
      );
      if (fc) return getLgasForFederalConstituency(fc.id);
    }
    if (currentElection.type === 'LOCAL_GOVERNMENT_CHAIRMANSHIP' && currentElection.constituencyCode && currentElection.constituencyCode !== 'LG/30/CHAIR') {
      const lga = OYO_LGAS.find((l) => l.code === currentElection.constituencyCode);
      if (lga) return [lga];
    }
    // Statewide default (all 33 LGAs)
    if (districtFilter !== 'all') {
      return OYO_LGAS.filter((l) => l.senatorial_district_id === districtFilter);
    }
    return OYO_LGAS;
  }, [currentElection, districtFilter]);

  // Filtered LGA status rows
  const filteredLgaRows = useMemo(() => {
    return eligibleLgas.map((lga) => {
      const row = MOCK_LGA_STATUS_ROWS.find((r) => r.lga.id === lga.id);
      return (
        row || {
          lga,
          total_pus: 140,
          covered_pus: 118,
          active_agents: 115,
          checked_in: 118,
          incidents_count: 0,
          emergencies_count: 0,
          results_received: 94,
          verified_results: 88,
          turnout_rate: '52.4%',
          status: 'OPTIMAL' as const,
        }
      );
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
  }, [eligibleLgas, searchQuery, verificationFilter]);

  // Wards for selected LGA (All 351 wards from Supabase)
  const availableWards = useMemo(() => {
    if (!selectedLgaId) return [];
    const pool = wards && wards.length > 0 ? wards : OYO_WARDS;
    return pool.filter((w) => w.lga_id === selectedLgaId);
  }, [wards, selectedLgaId]);

  // Polling units for selected Ward or LGA (All 4,783 units from Supabase)
  const availablePUs = useMemo(() => {
    const allPus = pollingUnits && pollingUnits.length > 0 ? pollingUnits : OYO_POLLING_UNITS;
    let pus: PollingUnit[] = [];
    if (selectedWardId) {
      pus = allPus.filter((pu) => pu.ward_id === selectedWardId);
    } else if (selectedLgaId) {
      pus = allPus.filter((pu) => pu.lga_id === selectedLgaId);
    } else {
      pus = allPus;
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
  }, [pollingUnits, selectedLgaId, selectedWardId, searchQuery]);

  // Polling unit inspection click
  const handleInspectPu = (pu: PollingUnit) => {
    // Find matching mock result or construct sample
    const existingResult = MOCK_RESULTS.find((r) => r.polling_unit_id === pu.id);
    if (existingResult) {
      setInspectedResult(existingResult);
    } else {
      // Create verified return container for this PU
      const demoResult: Result = {
        id: `res-demo-${pu.id}`,
        idempotency_key: `idem-${pu.id}`,
        agent_id: 'user-field-agent-1',
        election_id: currentElection.id,
        polling_unit_id: pu.id,
        assignment_id: `assign-${pu.id}`,
        accredited_voters: Math.floor((pu.registered_voters || 700) * 0.64),
        total_votes_cast: Math.floor((pu.registered_voters || 700) * 0.64),
        valid_votes: Math.floor((pu.registered_voters || 700) * 0.64) - 8,
        invalid_votes: 8,
        selfie_url: 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487655/oyo_election_monitor/field_agent_observer_female.jpg',
        selfie_cloudinary_id: null,
        result_sheet_url: 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487654/oyo_election_monitor/ec8a_result_sheet_certified.jpg',
        result_sheet_cloudinary_id: null,
        latitude: pu.latitude,
        longitude: pu.longitude,
        location_available: true,
        device_timestamp: '2026-10-07T16:30:00Z',
        server_received_at: '2026-10-07T16:30:09Z',
        status: 'PUBLISHED',
        verification_level: 'PUBLISHED',
        has_mathematical_discrepancy: false,
        discrepancy_explanation: null,
        is_consistent_with_other_agents: true,
        ai_analysis: {
          ocr_match: true,
          math_audit: 'PASS',
          stamp_detected: true,
        },
        reviewer_notes: 'Form EC8A sharp, legible, and verified by Situation Room Review Desk.',
        reviewed_by: 'user-reviewer-1',
        reviewed_at: '2026-10-07T16:45:00Z',
        published_at: '2026-10-07T16:50:00Z',
        published_by: 'user-situation-room-1',
        revision_number: 1,
        is_latest_revision: true,
        previous_revision_id: null,
        sync_status: 'SYNCED',
        created_at: '2026-10-07T16:30:00Z',
        updated_at: '2026-10-07T16:50:00Z',
        polling_unit: pu,
        entries: [
          {
            id: `re-${pu.id}-1`,
            result_id: `res-demo-${pu.id}`,
            candidate_id: 'cand-1',
            party_id: 'party-apc',
            votes: Math.floor(((pu.registered_voters || 700) * 0.64 - 8) * 0.43),
            created_at: '2026-10-07T16:30:00Z',
            candidate: {
              id: 'cand-1',
              election_id: currentElection.id,
              party_id: 'party-apc',
              full_name: 'ALLI SHARAFADEEN ABIODUN',
              position: 'Governor',
              photo_url: null,
              is_active: true,
              created_at: '2026-01-01',
            },
            party: {
              id: 'party-apc',
              name: 'All Progressives Congress',
              abbreviation: 'APC',
              logo_url: null,
              colour: '#21763c',
              is_active: true,
              created_at: '2026-01-01',
            },
          },
          {
            id: `re-${pu.id}-2`,
            result_id: `res-demo-${pu.id}`,
            candidate_id: 'cand-2',
            party_id: 'party-pdp',
            votes: Math.floor(((pu.registered_voters || 700) * 0.64 - 8) * 0.38),
            created_at: '2026-10-07T16:30:00Z',
            candidate: {
              id: 'cand-2',
              election_id: currentElection.id,
              party_id: 'party-pdp',
              full_name: 'GBOLARUMI HAZEEM OLA',
              position: 'Governor',
              photo_url: null,
              is_active: true,
              created_at: '2026-01-01',
            },
            party: {
              id: 'party-pdp',
              name: 'Peoples Democratic Party',
              abbreviation: 'PDP',
              logo_url: null,
              colour: '#1666aa',
              is_active: true,
              created_at: '2026-01-01',
            },
          },
          {
            id: `re-${pu.id}-3`,
            result_id: `res-demo-${pu.id}`,
            candidate_id: 'cand-3',
            party_id: 'party-a',
            votes: Math.floor(((pu.registered_voters || 700) * 0.64 - 8) * 0.13),
            created_at: '2026-10-07T16:30:00Z',
            candidate: {
              id: 'cand-3',
              election_id: currentElection.id,
              party_id: 'party-a',
              full_name: 'ORIYOMI HAMZAT ABDULRAHMAN',
              position: 'Governor',
              photo_url: null,
              is_active: true,
              created_at: '2026-01-01',
            },
            party: {
              id: 'party-a',
              name: 'Accord',
              abbreviation: 'A',
              logo_url: null,
              colour: '#e09f25',
              is_active: true,
              created_at: '2026-01-01',
            },
          },
          {
            id: `re-${pu.id}-4`,
            result_id: `res-demo-${pu.id}`,
            candidate_id: 'cand-4',
            party_id: 'party-lp',
            votes: Math.floor(((pu.registered_voters || 700) * 0.64 - 8) * 0.05),
            created_at: '2026-10-07T16:30:00Z',
            candidate: {
              id: 'cand-4',
              election_id: currentElection.id,
              party_id: 'party-lp',
              full_name: 'KAREEM THOMPSON SOLA',
              position: 'Governor',
              photo_url: null,
              is_active: true,
              created_at: '2026-01-01',
            },
            party: {
              id: 'party-lp',
              name: 'Labour Party',
              abbreviation: 'LP',
              logo_url: null,
              colour: '#b64e10',
              is_active: true,
              created_at: '2026-01-01',
            },
          },
        ],
      };
      setInspectedResult(demoResult);
    }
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
                {currentElection.totalEligiblePUs.toLocaleString()}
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
                {currentElection.pusReporting.toLocaleString()}
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--color-mustard, #C99A27)', fontWeight: 600, marginTop: 4 }}>
                {currentElection.coveragePercentage}% distinct PUs reporting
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
                {currentElection.organisationVerifiedResults.toLocaleString()}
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
                {currentElection.underReviewCount.toLocaleString()}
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
                {currentElection.openDiscrepancies}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--color-status-critical, #9E2A2B)', fontWeight: 600, marginTop: 4 }}>
                Publicly flagged &amp; quarantined
              </div>
            </div>
          </div>

          {/* C. CANDIDATE STANDINGS TABLE */}
          <div style={{ marginBottom: 32 }}>
            <CandidateStandingsTable
              candidates={candidatesMap[currentElection.id] ?? ELECTION_CANDIDATES_MAP[currentElection.id] ?? []}
              electionName={currentElection.name}
              coveragePercentage={currentElection.coveragePercentage}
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
                      <th style={{ padding: '12px 16px', textAlign: 'right' }}>PUs Reporting</th>
                      <th style={{ padding: '12px 16px', textAlign: 'right' }}>Coverage</th>
                      <th style={{ padding: '12px 16px', textAlign: 'right' }}>Verified Returns</th>
                      <th style={{ padding: '12px 16px', textAlign: 'center' }}>Discrepancies</th>
                      <th style={{ padding: '12px 20px', textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLgaRows.map((row, idx) => {
                      const cov = ((row.covered_pus / row.total_pus) * 100).toFixed(1);
                      const districtName =
                        OYO_SENATORIAL_DISTRICTS.find((d) => d.id === row.lga.senatorial_district_id)?.name || 'Oyo';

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

                          <td style={{ padding: '14px 16px', textAlign: 'right', fontFamily: 'var(--font-mono, monospace)', fontWeight: 650, color: 'var(--text-primary, #24211F)' }}>
                            {row.covered_pus}
                          </td>

                          <td style={{ padding: '14px 16px', textAlign: 'right', fontFamily: 'var(--font-mono, monospace)', fontWeight: 700, color: 'var(--color-mustard, #C99A27)' }}>
                            {cov}%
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
                      <th style={{ padding: '12px 16px', textAlign: 'left' }}>Local Government</th>
                      <th style={{ padding: '12px 16px', textAlign: 'right' }}>Polling Units</th>
                      <th style={{ padding: '12px 16px', textAlign: 'right' }}>Status</th>
                      <th style={{ padding: '12px 20px', textAlign: 'right' }}>Inspect Units</th>
                    </tr>
                  </thead>
                  <tbody>
                    {availableWards.length === 0 ? (
                      <tr>
                        <td colSpan={5} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-secondary, #5A534D)' }}>
                          No specific ward records found for this LGA in the demonstration sample.
                        </td>
                      </tr>
                    ) : (
                      availableWards.map((w, idx) => (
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

                          <td style={{ padding: '14px 16px', color: 'var(--text-secondary, #5A534D)' }}>
                            {currentLga?.name}
                          </td>

                          <td style={{ padding: '14px 16px', textAlign: 'right', fontFamily: 'var(--font-mono, monospace)', fontWeight: 650 }}>
                            {getPollingUnitsForWard(w.id).length || 10} Units
                          </td>

                          <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                            <VerificationBadge status="ORGANISATION_VERIFIED" size="sm" />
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
                      ))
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
                      <th style={{ padding: '12px 16px', textAlign: 'right' }}>Registered</th>
                      <th style={{ padding: '12px 16px', textAlign: 'right' }}>Accredited</th>
                      <th style={{ padding: '12px 16px', textAlign: 'right' }}>Valid Votes</th>
                      <th style={{ padding: '12px 16px', textAlign: 'center' }}>Form EC8A Status</th>
                      <th style={{ padding: '12px 20px', textAlign: 'right' }}>Audit Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {availablePUs.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: 'var(--text-secondary, #5A534D)' }}>
                          No polling units found matching your search.
                        </td>
                      </tr>
                    ) : (
                      availablePUs.map((pu, idx) => (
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

                          <td style={{ padding: '14px 16px', textAlign: 'right', fontFamily: 'var(--font-mono, monospace)' }}>
                            {(pu.registered_voters || 700).toLocaleString()}
                          </td>

                          <td style={{ padding: '14px 16px', textAlign: 'right', fontFamily: 'var(--font-mono, monospace)', fontWeight: 600 }}>
                            {Math.floor((pu.registered_voters || 700) * 0.64).toLocaleString()}
                          </td>

                          <td style={{ padding: '14px 16px', textAlign: 'right', fontFamily: 'var(--font-mono, monospace)', fontWeight: 600, color: 'var(--color-status-verified, #1F6B38)' }}>
                            {(Math.floor((pu.registered_voters || 700) * 0.64) - 8).toLocaleString()}
                          </td>

                          <td style={{ padding: '14px 16px', textAlign: 'center' }}>
                            <VerificationBadge status="ORGANISATION_VERIFIED" size="sm" />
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
                      ))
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
