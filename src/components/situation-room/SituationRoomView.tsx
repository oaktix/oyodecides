'use client';

import React, { useState, useEffect, useRef } from 'react';
import { LGA, Ward, PollingUnit, Result } from '@/types';
import {
  OYO_LGAS,
  OYO_WARDS,
  OYO_POLLING_UNITS,
  OYO_SENATORIAL_DISTRICTS,
  OYO_FEDERAL_CONSTITUENCIES,
} from '@/data/oyo-data';
import {
  calculateLgaVotes,
  calculateWardVotes,
  calculatePuVotes,
  LgaVoteBreakdown,
  WardVoteBreakdown,
  PuVoteBreakdown,
  CandidateVoteShare,
} from '@/lib/results/pu-vote-calculator';
import { GUBERNATORIAL_CANDIDATES, CandidateStanding, getCandidatesForElectionType } from '@/data/authoritative-candidates';
import { useElectionData } from '@/contexts/ElectionDataContext';
import { CandidateBarGraph } from '@/components/collation/CandidateBarGraph';
import { getActiveElectionId } from '@/lib/results/active-election';
import {
  IconBarChart2,
  IconCheckCircle,
  IconArrowUpRight,
  IconLayers,
  IconUsers,
  IconFileText,
  IconShield,
  IconSearch,
  IconClock,
} from '@/components/common/Icons';

export type CollationLevel = 'EC8D' | 'EC8C' | 'EC8B' | 'EC8A';
export type ElectionTypeKey =
  | 'GOVERNORSHIP'
  | 'SENATORIAL'
  | 'FEDERAL_HOUSE_OF_REPRESENTATIVES'
  | 'STATE_HOUSE_OF_ASSEMBLY';

interface SituationRoomViewProps {
  initialElectionType?: ElectionTypeKey;
  initialLevel?: CollationLevel;
}

export function SituationRoomView({
  initialElectionType = 'GOVERNORSHIP',
  initialLevel = 'EC8D',
}: SituationRoomViewProps) {
  const { results } = useElectionData();
  const containerRef = useRef<HTMLDivElement>(null);

  // 1. Live Lagos WAT Clock
  const [liveWatTime, setLiveWatTime] = useState<string>('');
  useEffect(() => {
    const updateTime = () => {
      try {
        const formatted = new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Africa/Lagos',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }).format(new Date());
        setLiveWatTime(`${formatted} WAT`);
      } catch {
        setLiveWatTime(`${new Date().toLocaleTimeString([], { hour12: false })} WAT`);
      }
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  // 2. Multi-Election State (Directly driven by sidebar election channels)
  const [selectedElectionType, setSelectedElectionType] = useState<ElectionTypeKey>(initialElectionType);
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>('sd-south');
  const [selectedConstituencyId, setSelectedConstituencyId] = useState<string>('fc-ibadan-north');

  // 3. Collation Hierarchy State (Lookalike at each tier)
  const [activeLevel, setActiveLevel] = useState<CollationLevel>(initialLevel);
  const [selectedLga, setSelectedLga] = useState<LGA>(OYO_LGAS[0]); // default Ibadan North
  const [selectedWard, setSelectedWard] = useState<Ward>(OYO_WARDS[0]);
  const [selectedPu, setSelectedPu] = useState<PollingUnit>(OYO_POLLING_UNITS[0]);

  // Synchronize state whenever prop initialElectionType or initialLevel changes
  useEffect(() => {
    setSelectedElectionType(initialElectionType);
    if (initialElectionType === 'STATE_HOUSE_OF_ASSEMBLY') {
      setActiveLevel('EC8C');
    } else {
      setActiveLevel(initialLevel || 'EC8D');
    }
  }, [initialElectionType, initialLevel]);

  // 4. TV Wall Fullscreen Presentation Mode
  const [isTvWallMode, setIsTvWallMode] = useState(false);

  const toggleTvWallMode = () => {
    if (!isTvWallMode) {
      if (containerRef.current?.requestFullscreen) {
        containerRef.current.requestFullscreen().catch(() => { });
      }
      setIsTvWallMode(true);
    } else {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => { });
      }
      setIsTvWallMode(false);
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsTvWallMode(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Auto smooth scroll to top when drilling down/up
  const scrollToTop = () => {
    if (containerRef.current) {
      containerRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Determine scoped election parameters
  let electionId = getActiveElectionId();
  let electionName = 'Oyo State Governorship Election 2027';
  let candidatePool: CandidateStanding[] = GUBERNATORIAL_CANDIDATES;
  let scopedLgas = OYO_LGAS;

  if (selectedElectionType === 'SENATORIAL') {
    const dist = OYO_SENATORIAL_DISTRICTS.find((d) => d.id === selectedDistrictId) || OYO_SENATORIAL_DISTRICTS[0];
    electionId = `elec-sen-${dist.id}`;
    electionName = `${dist.name} Senatorial Election`;
    candidatePool = getCandidatesForElectionType('SENATORIAL', { electionId, districtId: dist.id });
    scopedLgas = OYO_LGAS.filter((l) => l.senatorial_district_id === dist.id);
  } else if (selectedElectionType === 'FEDERAL_HOUSE_OF_REPRESENTATIVES') {
    const fc = OYO_FEDERAL_CONSTITUENCIES.find((c) => c.id === selectedConstituencyId) || OYO_FEDERAL_CONSTITUENCIES[0];
    electionId = `elec-rep-${fc.id}`;
    electionName = `${fc.name} House of Representatives Election`;
    candidatePool = getCandidatesForElectionType('FEDERAL_HOUSE_OF_REPRESENTATIVES', { electionId, constituencyId: fc.id });
    scopedLgas = OYO_LGAS.filter((l) => fc.lga_ids?.includes(l.id));
    if (scopedLgas.length === 0) scopedLgas = [OYO_LGAS[0]];
  } else if (selectedElectionType === 'STATE_HOUSE_OF_ASSEMBLY') {
    electionId = `elec-hoa-${selectedLga.id}`;
    electionName = `${selectedLga.name} State House of Assembly Election`;
    candidatePool = getCandidatesForElectionType('STATE_HOUSE_OF_ASSEMBLY', { electionId, lgaId: selectedLga.id, lgaName: selectedLga.name });
    scopedLgas = [selectedLga];
  }

  // Ensure selected LGA belongs to the active election scope
  useEffect(() => {
    if (scopedLgas.length > 0 && !scopedLgas.some((l) => l.id === selectedLga.id)) {
      setSelectedLga(scopedLgas[0]);
    }
  }, [scopedLgas, selectedLga.id]);

  // Pre-calculate LGA breakdowns for scoped LGAs
  const lgaBreakdowns: LgaVoteBreakdown[] = scopedLgas.map((lga) => {
    const lgaPUs = OYO_POLLING_UNITS.filter((pu) => pu.lga_id === lga.id);
    return calculateLgaVotes(lga, electionId, lgaPUs, candidatePool, results);
  });

  // Calculate Ward breakdowns for the active LGA
  const activeLgaWards = OYO_WARDS.filter((w) => w.lga_id === selectedLga.id);
  const wardBreakdowns: WardVoteBreakdown[] = activeLgaWards.map((w) => {
    const wPUs = OYO_POLLING_UNITS.filter((pu) => pu.ward_id === w.id);
    return calculateWardVotes(w, electionId, wPUs, candidatePool, results);
  });

  // Calculate PU breakdowns for the active Ward
  const activeWardPUs = OYO_POLLING_UNITS.filter((pu) => pu.ward_id === selectedWard.id);
  const puBreakdowns: PuVoteBreakdown[] = activeWardPUs.map((pu) => {
    return calculatePuVotes(pu, electionId, candidatePool, results);
  });

  // Active breakdown objects for drilling
  const activeLgaBreakdown =
    lgaBreakdowns.find((lb) => lb.lga.id === selectedLga.id) ||
    calculateLgaVotes(selectedLga, electionId, OYO_POLLING_UNITS.filter((pu) => pu.lga_id === selectedLga.id), candidatePool, results);

  const activeWardBreakdown =
    wardBreakdowns.find((wb) => wb.ward.id === selectedWard.id) ||
    calculateWardVotes(selectedWard, electionId, activeWardPUs, candidatePool, results);

  const activePuBreakdown =
    puBreakdowns.find((pb) => pb.pollingUnit.id === selectedPu.id) ||
    calculatePuVotes(selectedPu, electionId, candidatePool, results);

  // Helper: calculate reporting PUs count based on live submitted results
  const getLgaReportingPUs = (lgaId: string, totalPUs: number): number => {
    const lgaPuIds = new Set(OYO_POLLING_UNITS.filter((pu) => pu.lga_id === lgaId).map((p) => p.id));
    const realCount = results.filter((r) => lgaPuIds.has(r.polling_unit_id)).length;
    return Math.min(totalPUs, realCount);
  };

  const getWardReportingPUs = (wardId: string, totalPUs: number): number => {
    const wardPuIds = new Set(OYO_POLLING_UNITS.filter((pu) => pu.ward_id === wardId).map((p) => p.id));
    const realCount = results.filter((r) => wardPuIds.has(r.polling_unit_id)).length;
    return Math.min(totalPUs, realCount);
  };

  // Aggregated Statewide / District Totals (Level 1 - EC8D)
  let stateTotalRegistered = 0;
  let stateTotalAccredited = 0;
  let stateTotalVotesCast = 0;
  let stateTotalPUs = 0;
  let stateReturnedPUs = 0;
  const stateCandidateMap: Record<string, CandidateVoteShare> = {};

  lgaBreakdowns.forEach((lb) => {
    const lgaVotesCast = lb.validVotes + lb.invalidVotes;
    const lgaReporting = getLgaReportingPUs(lb.lga.id, lb.totalPUs);
    stateTotalRegistered += lb.registeredVoters;
    stateTotalAccredited += lb.accreditedVoters;
    stateTotalVotesCast += lgaVotesCast;
    stateTotalPUs += lb.totalPUs;
    stateReturnedPUs += lgaReporting;

    (lb.candidateTotals || lb.topParties).forEach((tp) => {
      if (!stateCandidateMap[tp.candidateId]) {
        stateCandidateMap[tp.candidateId] = {
          candidateId: tp.candidateId,
          candidateName: tp.candidateName,
          partyAcronym: tp.partyAcronym,
          partyName: tp.partyName,
          partyColour: tp.partyColour,
          votes: 0,
          sharePercentage: 0,
        };
      }
      stateCandidateMap[tp.candidateId].votes += tp.votes;
    });
  });

  const stateCandidateStandings: CandidateVoteShare[] = Object.values(stateCandidateMap)
    .map((ct) => ({
      ...ct,
      sharePercentage: stateTotalVotesCast > 0 ? Number(((ct.votes / stateTotalVotesCast) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.votes - a.votes);

  const stateLeader = stateCandidateStandings[0];
  const stateRunnerUp = stateCandidateStandings[1];
  const stateLeadMargin = stateLeader && stateRunnerUp ? stateLeader.votes - stateRunnerUp.votes : 0;
  const stateLeadMarginPct =
    stateLeader && stateTotalVotesCast > 0
      ? Number(((stateLeadMargin / stateTotalVotesCast) * 100).toFixed(1))
      : 0;

  // Drill Navigation Handlers
  const handleDrillDownToLga = (lga: LGA) => {
    setSelectedLga(lga);
    const wards = OYO_WARDS.filter((w) => w.lga_id === lga.id);
    if (wards.length > 0) setSelectedWard(wards[0]);
    setActiveLevel('EC8C');
    scrollToTop();
  };

  const handleDrillDownToWard = (ward: Ward) => {
    setSelectedWard(ward);
    const pus = OYO_POLLING_UNITS.filter((pu) => pu.ward_id === ward.id);
    if (pus.length > 0) setSelectedPu(pus[0]);
    setActiveLevel('EC8B');
    scrollToTop();
  };

  const handleDrillDownToPu = (pu: PollingUnit) => {
    setSelectedPu(pu);
    setActiveLevel('EC8A');
    scrollToTop();
  };

  return (
    <div
      ref={containerRef}
      style={{
        maxWidth: isTvWallMode ? '100vw' : 1440,
        margin: '0 auto',
        width: '100%',
        padding: isTvWallMode ? '24px 32px 48px' : '0 0 var(--space-12) 0',
        backgroundColor: isTvWallMode ? 'var(--bg-canvas, #F8F9FA)' : 'transparent',
        minHeight: isTvWallMode ? '100vh' : 'auto',
      }}
    >
      {/* ============================================================
          TOP LEVEL BAR: BRANDING + ELECTION SELECTOR + TV WALL TOGGLE
         ============================================================ */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 20,
          paddingBottom: 16,
          borderBottom: '1px solid #ECE6DC',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <span
              style={{
                display: 'inline-block',
                padding: '3px 10px',
                borderRadius: 9999,
                backgroundColor: 'rgba(201, 154, 39, 0.12)',
                color: '#B45309',
                fontSize: 10.5,
                fontWeight: 700,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
              }}
            >
              Situation Room Results Matrix
            </span>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                fontSize: 11,
                fontWeight: 700,
                color: '#15803D',
              }}
            >
              <span style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: '#15803D' }} />
              LIVE TELEMETRY
            </span>
          </div>

          <h1
            style={{
              margin: 0,
              fontSize: isTvWallMode ? '32px' : 'clamp(1.5rem, 2.2vw, 2rem)',
              fontWeight: 800,
              letterSpacing: '-0.025em',
              color: 'var(--color-primary, #2A1C16)',
            }}
          >
            {electionName}
          </h1>
        </div>

        {/* Right Tools: WAT Clock & TV Wall Fullscreen Button */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            className="font-mono"
            style={{
              padding: '6px 14px',
              borderRadius: 9999,
              backgroundColor: '#FFFFFF',
              border: '1px solid #ECE6DC',
              fontSize: 12.5,
              fontWeight: 700,
              color: 'var(--text-primary)',
              boxShadow: 'var(--shadow-purity-card)',
            }}
          >
            🕒 {liveWatTime || 'WAT Live'}
          </div>

          <button
            type="button"
            onClick={toggleTvWallMode}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              height: 36,
              padding: '0 16px',
              borderRadius: 9999,
              backgroundColor: isTvWallMode ? 'var(--color-mustard, #C99A27)' : 'var(--color-primary, #2A1C16)',
              color: isTvWallMode ? '#2A1C16' : '#FAF8F2',
              border: 'none',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(42, 28, 22, 0.15)',
              transition: 'all 0.15s ease',
            }}
          >
            <span>{isTvWallMode ? '✕ Exit TV Wall' : '📺 TV Wall Display'}</span>
          </button>
        </div>
      </div>

      {/* Sub-District Selectors for Senatorial, Federal Reps, and State Assembly */}
      {selectedElectionType === 'SENATORIAL' && (
        <div style={{ display: 'flex', gap: 8, marginBottom: 18, flexWrap: 'wrap' }}>
          {OYO_SENATORIAL_DISTRICTS.map((d) => {
            const isDistActive = selectedDistrictId === d.id;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  setSelectedDistrictId(d.id);
                  setActiveLevel('EC8D');
                  scrollToTop();
                }}
                style={{
                  padding: '6px 14px',
                  borderRadius: 9999,
                  border: isDistActive ? '1px solid #C99A27' : '1px solid #ECE6DC',
                  backgroundColor: isDistActive ? '#FAF8F2' : '#FFFFFF',
                  color: isDistActive ? '#B45309' : 'var(--text-secondary)',
                  fontWeight: isDistActive ? 750 : 500,
                  fontSize: 12,
                  cursor: 'pointer',
                }}
              >
                {d.name} District
              </button>
            );
          })}
        </div>
      )}

      {selectedElectionType === 'FEDERAL_HOUSE_OF_REPRESENTATIVES' && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>
            Select Federal Constituency:
          </span>
          <select
            value={selectedConstituencyId}
            onChange={(e) => {
              setSelectedConstituencyId(e.target.value);
              setActiveLevel('EC8D');
              scrollToTop();
            }}
            style={{
              height: 36,
              padding: '0 12px',
              borderRadius: 12,
              border: '1px solid #ECE6DC',
              backgroundColor: '#FFFFFF',
              fontSize: 12.5,
              fontWeight: 600,
              color: 'var(--text-primary)',
              outline: 'none',
              cursor: 'pointer',
              boxShadow: 'var(--shadow-purity-card)',
            }}
          >
            {OYO_FEDERAL_CONSTITUENCIES.map((fc) => (
              <option key={fc.id} value={fc.id}>
                {fc.name} ({fc.code})
              </option>
            ))}
          </select>
        </div>
      )}

      {selectedElectionType === 'STATE_HOUSE_OF_ASSEMBLY' && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>
            Select State Constituency / LGA:
          </span>
          <select
            value={selectedLga.id}
            onChange={(e) => {
              const found = OYO_LGAS.find((l) => l.id === e.target.value);
              if (found) {
                setSelectedLga(found);
                setActiveLevel('EC8C');
                scrollToTop();
              }
            }}
            style={{
              height: 36,
              padding: '0 12px',
              borderRadius: 12,
              border: '1px solid #ECE6DC',
              backgroundColor: '#FFFFFF',
              fontSize: 12.5,
              fontWeight: 600,
              color: 'var(--text-primary)',
              outline: 'none',
              cursor: 'pointer',
              boxShadow: 'var(--shadow-purity-card)',
            }}
          >
            {OYO_LGAS.map((lga) => (
              <option key={lga.id} value={lga.id}>
                {lga.name} State Constituency
              </option>
            ))}
          </select>
        </div>
      )}

      {/* ============================================================
          UNIFIED RECURSIVE LOOKALIKE TIERS (EC8D ➔ EC8C ➔ EC8B ➔ EC8A)
         ============================================================ */}

      {/* ------------------------------------------------------------
          LEVEL 1: FORM EC8D (STATEWIDE / DISTRICT COLLATON)
         ------------------------------------------------------------ */}
      {activeLevel === 'EC8D' && (
        <div className="animate-fade-in">
          {/* Breadcrumb Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 16,
              padding: '10px 16px',
              borderRadius: 14,
              backgroundColor: '#FFFFFF',
              border: '1px solid #ECE6DC',
              boxShadow: 'var(--shadow-purity-card)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span
                style={{
                  padding: '3px 8px',
                  borderRadius: 6,
                  backgroundColor: 'var(--color-primary, #2A1C16)',
                  color: 'var(--color-mustard, #C99A27)',
                  fontSize: 11,
                  fontWeight: 800,
                }}
              >
                FORM EC8D
              </span>
              <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                {electionName} • Statewide Collation Matrix
              </span>
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              Scope: <strong>{scopedLgas.length} Local Governments</strong>
            </div>
          </div>

          {/* At-a-Glance 2-Stat Metric Strip */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: 16,
              marginBottom: 20,
            }}
          >
            {/* Stat 1: Total Votes Cast */}
            <div className="purity-stat-card" style={{ padding: '20px 24px' }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
                  Total Votes Cast
                </div>
                <div
                  className="font-mono"
                  style={{
                    fontSize: isTvWallMode ? '38px' : '32px',
                    fontWeight: 800,
                    color: 'var(--color-primary, #2A1C16)',
                    marginTop: 6,
                    letterSpacing: '-0.03em',
                    lineHeight: 1,
                  }}
                >
                  {stateTotalVotesCast.toLocaleString()}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 8 }}>
                  Registered Voters: <strong>{stateTotalRegistered.toLocaleString()}</strong> • Turnout:{' '}
                  <strong>
                    {stateTotalRegistered > 0 ? ((stateTotalAccredited / stateTotalRegistered) * 100).toFixed(1) : '0.0'}%
                  </strong>
                </div>
              </div>
              <div
                className="purity-icon-box"
                style={{
                  backgroundColor: 'rgba(201, 154, 39, 0.15)',
                  color: 'var(--color-mustard, #C99A27)',
                  width: 48,
                  height: 48,
                  borderRadius: 14,
                }}
              >
                <IconBarChart2 size={24} />
              </div>
            </div>

            {/* Stat 2: Polling Units Returned */}
            <div className="purity-stat-card" style={{ padding: '20px 24px' }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
                  Polling Units Returned
                </div>
                <div
                  className="font-mono"
                  style={{
                    fontSize: isTvWallMode ? '38px' : '32px',
                    fontWeight: 800,
                    color: 'var(--color-primary, #2A1C16)',
                    marginTop: 6,
                    letterSpacing: '-0.03em',
                    lineHeight: 1,
                  }}
                >
                  {stateReturnedPUs.toLocaleString()} / {stateTotalPUs.toLocaleString()}
                </div>
                {/* Visual Progress Bar */}
                <div
                  style={{
                    height: 8,
                    borderRadius: 9999,
                    backgroundColor: '#ECE6DC',
                    overflow: 'hidden',
                    marginTop: 10,
                    width: '100%',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${stateTotalPUs > 0 ? (stateReturnedPUs / stateTotalPUs) * 100 : 0}%`,
                      backgroundColor: 'var(--color-mustard, #C99A27)',
                      borderRadius: 9999,
                      transition: 'width 0.4s ease',
                    }}
                  />
                </div>
                <div style={{ fontSize: 12, color: '#15803D', fontWeight: 700, marginTop: 6 }}>
                  {stateTotalPUs > 0 ? ((stateReturnedPUs / stateTotalPUs) * 100).toFixed(1) : '0'}% reporting{' '}
                  <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>
                    ({(stateTotalPUs - stateReturnedPUs).toLocaleString()} PUs pending)
                  </span>
                </div>
              </div>
              <div
                className="purity-icon-box"
                style={{
                  backgroundColor: 'rgba(21, 128, 61, 0.12)',
                  color: '#15803D',
                  width: 48,
                  height: 48,
                  borderRadius: 14,
                }}
              >
                <IconCheckCircle size={24} />
              </div>
            </div>
          </div>

          {/* Leading Parties Margin Differential Pill */}
          {stateLeader && stateTotalVotesCast > 0 ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 18px',
                borderRadius: 14,
                backgroundColor: '#FAF8F2',
                border: '1px solid #ECE6DC',
                marginBottom: 20,
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span
                  style={{
                    padding: '3px 8px',
                    borderRadius: 6,
                    backgroundColor: stateLeader.partyColour || '#1e40af',
                    color: '#FFFFFF',
                    fontSize: 12,
                    fontWeight: 800,
                  }}
                >
                  {stateLeader.partyAcronym} LEADS
                </span>
                <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)' }}>
                  {stateLeader.candidateName} leads {stateRunnerUp ? stateRunnerUp.partyAcronym : 'Runner-Up'} by{' '}
                  <strong style={{ color: '#15803D' }}>+{stateLeadMargin.toLocaleString()} votes</strong> ({stateLeadMarginPct}%)
                </span>
              </div>
              <div className="font-mono text-muted" style={{ fontSize: 12 }}>
                Live Standings across {scopedLgas.length} LGAs
              </div>
            </div>
          ) : (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 18px',
                borderRadius: 14,
                backgroundColor: '#FAF8F2',
                border: '1px solid #ECE6DC',
                marginBottom: 20,
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span
                  style={{
                    padding: '3px 8px',
                    borderRadius: 6,
                    backgroundColor: '#ECE6DC',
                    color: 'var(--text-secondary)',
                    fontSize: 11,
                    fontWeight: 800,
                  }}
                >
                  AWAITING LIVE RETURNS
                </span>
                <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  Field returns will populate dynamically in real time as Form EC8A results are submitted by polling unit agents
                </span>
              </div>
              <span className="font-mono text-muted" style={{ fontSize: 12 }}>
                0 / {stateTotalPUs.toLocaleString()} PUs Reported
              </span>
            </div>
          )}

          {/* Leading Parties Proportional Graph Chart */}
          <div style={{ marginBottom: 28 }}>
            <CandidateBarGraph
              title={`Leading Parties in ${electionName}`}
              candidates={stateCandidateStandings}
              totalVotes={stateTotalVotesCast}
              maxVisible={6}
            />
          </div>

          {/* Sub-Level Collation Portal: Form EC8C Local Government Areas */}
          <div
            className="purity-card"
            style={{
              padding: 24,
              borderRadius: 20,
              backgroundColor: '#FFFFFF',
              border: '1px solid #ECE6DC',
              boxShadow: 'var(--shadow-purity-card)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18, flexWrap: 'wrap', gap: 8 }}>
              <div>
                <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-mustard)' }}>
                  Collation Tier 3 Sub-Level Portal
                </span>
                <h3 style={{ margin: '2px 0 0 0', fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>
                  Local Government Collation Portal (Form EC8C)
                </h3>
              </div>
              <span className="font-mono text-muted" style={{ fontSize: 12 }}>
                {scopedLgas.length} Local Governments Reporting • Click LGA to Drill Down
              </span>
            </div>

            {/* Grid of LGA Cards */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: 14,
              }}
            >
              {lgaBreakdowns.map((lb) => {
                const lgaRepPUs = getLgaReportingPUs(lb.lga.id, lb.totalPUs);
                const puReportingPct = lb.totalPUs > 0 ? ((lgaRepPUs / lb.totalPUs) * 100).toFixed(0) : '0';
                const lgaLeader = lb.topParties[0];
                const lgaVotesCast = lb.validVotes + lb.invalidVotes;

                return (
                  <div
                    key={lb.lga.id}
                    onClick={() => handleDrillDownToLga(lb.lga)}
                    style={{
                      padding: '16px 18px',
                      borderRadius: 16,
                      backgroundColor: '#FAF8F2',
                      border: '1px solid #ECE6DC',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      boxShadow: '0 2px 5px rgba(42, 28, 22, 0.03)',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = 'var(--color-mustard, #C99A27)';
                      e.currentTarget.style.transform = 'translateY(-2px)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = '#ECE6DC';
                      e.currentTarget.style.transform = 'translateY(0)';
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                        <span style={{ fontWeight: 800, fontSize: 15, color: 'var(--text-primary)' }}>
                          {lb.lga.name}
                        </span>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: 9999,
                            backgroundColor: '#FFFFFF',
                            border: '1px solid #ECE6DC',
                            color: '#15803D',
                          }}
                        >
                          {puReportingPct}% PUs
                        </span>
                      </div>

                      {/* Mini PU progress bar */}
                      <div style={{ height: 5, borderRadius: 9999, backgroundColor: '#E5E0D8', overflow: 'hidden', marginBottom: 10 }}>
                        <div
                          style={{
                            height: '100%',
                            width: `${puReportingPct}%`,
                            backgroundColor: 'var(--color-mustard, #C99A27)',
                            borderRadius: 9999,
                          }}
                        />
                      </div>

                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                        <span>Votes Cast:</span>
                        <strong className="font-mono" style={{ color: 'var(--text-primary)' }}>
                          {lgaVotesCast.toLocaleString()}
                        </strong>
                      </div>

                      {lgaLeader && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                          <span
                            style={{
                              padding: '2px 6px',
                              borderRadius: 4,
                              backgroundColor: lgaLeader.partyColour || '#1e40af',
                              color: '#FFFFFF',
                              fontSize: 10,
                              fontWeight: 700,
                            }}
                          >
                            {lgaLeader.partyAcronym}
                          </span>
                          <span style={{ color: 'var(--text-secondary)' }}>
                            Leading: <strong>{lgaLeader.votes.toLocaleString()} votes</strong>
                          </span>
                        </div>
                      )}
                    </div>

                    <div
                      style={{
                        marginTop: 12,
                        paddingTop: 10,
                        borderTop: '1px solid rgba(42, 28, 22, 0.08)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        fontSize: 12,
                        fontWeight: 700,
                        color: 'var(--color-mustard, #C99A27)',
                      }}
                    >
                      <span>Drill Down into EC8C</span>
                      <IconArrowUpRight size={14} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------
          LEVEL 2: FORM EC8C (LOCAL GOVERNMENT AREA COLLATON)
         ------------------------------------------------------------ */}
      {activeLevel === 'EC8C' && (
        <div className="animate-fade-in">
          {/* Breadcrumb Header + Back Button */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 16,
              padding: '12px 18px',
              borderRadius: 14,
              backgroundColor: '#FFFFFF',
              border: '1px solid #ECE6DC',
              boxShadow: 'var(--shadow-purity-card)',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {selectedElectionType !== 'STATE_HOUSE_OF_ASSEMBLY' && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveLevel('EC8D');
                    scrollToTop();
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '6px 14px',
                    borderRadius: 9999,
                    backgroundColor: 'var(--color-primary, #2A1C16)',
                    color: '#FAF8F2',
                    border: 'none',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ← Back to Statewide EC8D
                </button>
              )}

              <span
                style={{
                  padding: '3px 8px',
                  borderRadius: 6,
                  backgroundColor: 'var(--color-mustard, #C99A27)',
                  color: '#2A1C16',
                  fontSize: 11,
                  fontWeight: 800,
                }}
              >
                FORM EC8C
              </span>

              <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>
                {electionName} ➔ <strong>{selectedLga.name} Local Government Area</strong>
              </span>
            </div>

            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              Contains <strong>{activeLgaWards.length} Wards</strong> • {activeLgaBreakdown.totalPUs} Polling Units
            </div>
          </div>

          {/* At-a-Glance 2-Stat Metric Strip (Lookalike!) */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: 16,
              marginBottom: 20,
            }}
          >
            {/* Stat 1: Votes Cast in LGA */}
            <div className="purity-stat-card" style={{ padding: '20px 24px' }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
                  Total Votes Cast in {selectedLga.name}
                </div>
                <div
                  className="font-mono"
                  style={{
                    fontSize: isTvWallMode ? '38px' : '32px',
                    fontWeight: 800,
                    color: 'var(--color-primary, #2A1C16)',
                    marginTop: 6,
                    letterSpacing: '-0.03em',
                    lineHeight: 1,
                  }}
                >
                  {((activeLgaBreakdown.validVotes + activeLgaBreakdown.invalidVotes) || 0).toLocaleString()}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 8 }}>
                  Registered Voters: <strong>{activeLgaBreakdown.registeredVoters.toLocaleString()}</strong> • Turnout:{' '}
                  <strong>{activeLgaBreakdown.turnoutPercentage}%</strong>
                </div>
              </div>
              <div
                className="purity-icon-box"
                style={{
                  backgroundColor: 'rgba(201, 154, 39, 0.15)',
                  color: 'var(--color-mustard, #C99A27)',
                  width: 48,
                  height: 48,
                  borderRadius: 14,
                }}
              >
                <IconBarChart2 size={24} />
              </div>
            </div>

            {/* Stat 2: LGA PUs Returned */}
            <div className="purity-stat-card" style={{ padding: '20px 24px' }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
                  LGA Polling Units Returned
                </div>
                <div
                  className="font-mono"
                  style={{
                    fontSize: isTvWallMode ? '38px' : '32px',
                    fontWeight: 800,
                    color: 'var(--color-primary, #2A1C16)',
                    marginTop: 6,
                    letterSpacing: '-0.03em',
                    lineHeight: 1,
                  }}
                >
                  {getLgaReportingPUs(selectedLga.id, activeLgaBreakdown.totalPUs)} / {activeLgaBreakdown.totalPUs} PUs
                </div>
                <div
                  style={{
                    height: 8,
                    borderRadius: 9999,
                    backgroundColor: '#ECE6DC',
                    overflow: 'hidden',
                    marginTop: 10,
                    width: '100%',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${activeLgaBreakdown.totalPUs > 0 ? (getLgaReportingPUs(selectedLga.id, activeLgaBreakdown.totalPUs) / activeLgaBreakdown.totalPUs) * 100 : 0}%`,
                      backgroundColor: 'var(--color-mustard, #C99A27)',
                      borderRadius: 9999,
                    }}
                  />
                </div>
                <div style={{ fontSize: 12, color: '#15803D', fontWeight: 700, marginTop: 6 }}>
                  {activeLgaBreakdown.totalPUs > 0 ? ((getLgaReportingPUs(selectedLga.id, activeLgaBreakdown.totalPUs) / activeLgaBreakdown.totalPUs) * 100).toFixed(1) : '0'}% reporting in {selectedLga.name}
                </div>
              </div>
              <div
                className="purity-icon-box"
                style={{
                  backgroundColor: 'rgba(21, 128, 61, 0.12)',
                  color: '#15803D',
                  width: 48,
                  height: 48,
                  borderRadius: 14,
                }}
              >
                <IconCheckCircle size={24} />
              </div>
            </div>
          </div>

          {/* Leading Parties Graph Chart in LGA (Lookalike!) */}
          <div style={{ marginBottom: 28 }}>
            <CandidateBarGraph
              title={`Leading Parties in ${selectedLga.name} LGA`}
              candidates={activeLgaBreakdown.candidateTotals || activeLgaBreakdown.topParties}
              totalVotes={activeLgaBreakdown.validVotes + activeLgaBreakdown.invalidVotes}
              maxVisible={6}
            />
          </div>

          {/* Sub-Level Collation Portal: Form EC8B Wards */}
          <div
            className="purity-card"
            style={{
              padding: 24,
              borderRadius: 20,
              backgroundColor: '#FFFFFF',
              border: '1px solid #ECE6DC',
              boxShadow: 'var(--shadow-purity-card)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18, flexWrap: 'wrap', gap: 8 }}>
              <div>
                <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-mustard)' }}>
                  Collation Tier 2 Sub-Level Portal
                </span>
                <h3 style={{ margin: '2px 0 0 0', fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>
                  Ward Collation Portal (Form EC8B — {selectedLga.name})
                </h3>
              </div>
              <span className="font-mono text-muted" style={{ fontSize: 12 }}>
                {activeLgaWards.length} Wards • Click Ward to Drill Down
              </span>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: 14,
              }}
            >
              {wardBreakdowns.map((wb) => {
                const reportingCount = getWardReportingPUs(wb.ward.id, wb.totalPUs);
                const puReportingPct = wb.totalPUs > 0 ? ((reportingCount / wb.totalPUs) * 100).toFixed(0) : '0';
                const wardLeader = wb.topParties[0];

                return (
                  <div
                    key={wb.ward.id}
                    onClick={() => handleDrillDownToWard(wb.ward)}
                    style={{
                      padding: '16px 18px',
                      borderRadius: 16,
                      backgroundColor: '#FAF8F2',
                      border: '1px solid #ECE6DC',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      boxShadow: '0 2px 5px rgba(42, 28, 22, 0.03)',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = 'var(--color-mustard, #C99A27)';
                      e.currentTarget.style.transform = 'translateY(-2px)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = '#ECE6DC';
                      e.currentTarget.style.transform = 'translateY(0)';
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                        <span style={{ fontWeight: 800, fontSize: 14.5, color: 'var(--text-primary)' }}>
                          {wb.ward.name}
                        </span>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: 9999,
                            backgroundColor: '#FFFFFF',
                            border: '1px solid #ECE6DC',
                            color: '#15803D',
                          }}
                        >
                          {puReportingPct}% PUs
                        </span>
                      </div>

                      <div style={{ height: 5, borderRadius: 9999, backgroundColor: '#E5E0D8', overflow: 'hidden', marginBottom: 10 }}>
                        <div
                          style={{
                            height: '100%',
                            width: `${puReportingPct}%`,
                            backgroundColor: 'var(--color-mustard, #C99A27)',
                            borderRadius: 9999,
                          }}
                        />
                      </div>

                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                        <span>Votes Cast:</span>
                        <strong className="font-mono" style={{ color: 'var(--text-primary)' }}>
                          {wb.totalVotesCast.toLocaleString()}
                        </strong>
                      </div>

                      {wardLeader && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                          <span
                            style={{
                              padding: '2px 6px',
                              borderRadius: 4,
                              backgroundColor: wardLeader.partyColour || '#1e40af',
                              color: '#FFFFFF',
                              fontSize: 10,
                              fontWeight: 700,
                            }}
                          >
                            {wardLeader.partyAcronym}
                          </span>
                          <span style={{ color: 'var(--text-secondary)' }}>
                            Leading: <strong>{wardLeader.votes.toLocaleString()} votes</strong>
                          </span>
                        </div>
                      )}
                    </div>

                    <div
                      style={{
                        marginTop: 12,
                        paddingTop: 10,
                        borderTop: '1px solid rgba(42, 28, 22, 0.08)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        fontSize: 12,
                        fontWeight: 700,
                        color: 'var(--color-mustard, #C99A27)',
                      }}
                    >
                      <span>Drill Down into EC8B</span>
                      <IconArrowUpRight size={14} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------
          LEVEL 3: FORM EC8B (WARD COLLATON LEVEL)
         ------------------------------------------------------------ */}
      {activeLevel === 'EC8B' && (
        <div className="animate-fade-in">
          {/* Breadcrumb Header + Back Button */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 16,
              padding: '12px 18px',
              borderRadius: 14,
              backgroundColor: '#FFFFFF',
              border: '1px solid #ECE6DC',
              boxShadow: 'var(--shadow-purity-card)',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                onClick={() => {
                  setActiveLevel('EC8C');
                  scrollToTop();
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '6px 14px',
                  borderRadius: 9999,
                  backgroundColor: 'var(--color-primary, #2A1C16)',
                  color: '#FAF8F2',
                  border: 'none',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                ← Back to {selectedLga.name} (EC8C)
              </button>

              <span
                style={{
                  padding: '3px 8px',
                  borderRadius: 6,
                  backgroundColor: 'var(--color-mustard, #C99A27)',
                  color: '#2A1C16',
                  fontSize: 11,
                  fontWeight: 800,
                }}
              >
                FORM EC8B
              </span>

              <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>
                {selectedLga.name} ➔ <strong>{selectedWard.name}</strong>
              </span>
            </div>

            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              Contains <strong>{activeWardPUs.length} Polling Units</strong>
            </div>
          </div>

          {/* At-a-Glance 2-Stat Metric Strip (Lookalike!) */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: 16,
              marginBottom: 20,
            }}
          >
            {/* Stat 1: Votes Cast in Ward */}
            <div className="purity-stat-card" style={{ padding: '20px 24px' }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
                  Total Votes Cast in {selectedWard.name}
                </div>
                <div
                  className="font-mono"
                  style={{
                    fontSize: isTvWallMode ? '38px' : '32px',
                    fontWeight: 800,
                    color: 'var(--color-primary, #2A1C16)',
                    marginTop: 6,
                    letterSpacing: '-0.03em',
                    lineHeight: 1,
                  }}
                >
                  {activeWardBreakdown.totalVotesCast.toLocaleString()}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 8 }}>
                  Registered: <strong>{activeWardBreakdown.registeredVoters.toLocaleString()}</strong> • Turnout:{' '}
                  <strong>{activeWardBreakdown.turnoutPercentage}%</strong>
                </div>
              </div>
              <div
                className="purity-icon-box"
                style={{
                  backgroundColor: 'rgba(201, 154, 39, 0.15)',
                  color: 'var(--color-mustard, #C99A27)',
                  width: 48,
                  height: 48,
                  borderRadius: 14,
                }}
              >
                <IconBarChart2 size={24} />
              </div>
            </div>

            {/* Stat 2: Ward PUs Returned */}
            <div className="purity-stat-card" style={{ padding: '20px 24px' }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
                  Ward Polling Units Returned
                </div>
                <div
                  className="font-mono"
                  style={{
                    fontSize: isTvWallMode ? '38px' : '32px',
                    fontWeight: 800,
                    color: 'var(--color-primary, #2A1C16)',
                    marginTop: 6,
                    letterSpacing: '-0.03em',
                    lineHeight: 1,
                  }}
                >
                  {getWardReportingPUs(selectedWard.id, activeWardBreakdown.totalPUs)} / {activeWardBreakdown.totalPUs} PUs
                </div>
                <div
                  style={{
                    height: 8,
                    borderRadius: 9999,
                    backgroundColor: '#ECE6DC',
                    overflow: 'hidden',
                    marginTop: 10,
                    width: '100%',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${activeWardBreakdown.totalPUs > 0 ? (getWardReportingPUs(selectedWard.id, activeWardBreakdown.totalPUs) / activeWardBreakdown.totalPUs) * 100 : 0}%`,
                      backgroundColor: 'var(--color-mustard, #C99A27)',
                      borderRadius: 9999,
                    }}
                  />
                </div>
                <div style={{ fontSize: 12, color: '#15803D', fontWeight: 700, marginTop: 6 }}>
                  {activeWardBreakdown.totalPUs > 0 ? ((getWardReportingPUs(selectedWard.id, activeWardBreakdown.totalPUs) / activeWardBreakdown.totalPUs) * 100).toFixed(1) : '0'}% reporting in {selectedWard.name}
                </div>
              </div>
              <div
                className="purity-icon-box"
                style={{
                  backgroundColor: 'rgba(21, 128, 61, 0.12)',
                  color: '#15803D',
                  width: 48,
                  height: 48,
                  borderRadius: 14,
                }}
              >
                <IconCheckCircle size={24} />
              </div>
            </div>
          </div>

          {/* Leading Parties Graph Chart in Ward (Lookalike!) */}
          <div style={{ marginBottom: 28 }}>
            <CandidateBarGraph
              title={`Leading Parties in ${selectedWard.name} (${selectedLga.name})`}
              candidates={activeWardBreakdown.candidateTotals || activeWardBreakdown.topParties}
              totalVotes={activeWardBreakdown.totalVotesCast}
              maxVisible={6}
            />
          </div>

          {/* Sub-Level Collation Portal: Form EC8A Polling Units List */}
          <div
            className="purity-card"
            style={{
              padding: 24,
              borderRadius: 20,
              backgroundColor: '#FFFFFF',
              border: '1px solid #ECE6DC',
              boxShadow: 'var(--shadow-purity-card)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18, flexWrap: 'wrap', gap: 8 }}>
              <div>
                <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-mustard)' }}>
                  Collation Tier 1 Sub-Level Portal
                </span>
                <h3 style={{ margin: '2px 0 0 0', fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>
                  Polling Units Returns Portal (Form EC8A — {selectedWard.name})
                </h3>
              </div>
              <span className="font-mono text-muted" style={{ fontSize: 12 }}>
                {activeWardPUs.length} Polling Units • Click PU to Inspect Return
              </span>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table className="table" style={{ width: '100%' }}>
                <thead>
                  <tr>
                    <th>Polling Unit &amp; Code</th>
                    <th style={{ textAlign: 'right' }}>BVAS Accredited</th>
                    <th style={{ textAlign: 'right' }}>Total Cast</th>
                    <th>Leading Party &amp; Candidate</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {puBreakdowns.map((pb) => {
                    const lead = pb.leadingCandidate;
                    return (
                      <tr
                        key={pb.pollingUnit.id}
                        onClick={() => handleDrillDownToPu(pb.pollingUnit)}
                        style={{ cursor: 'pointer' }}
                      >
                        <td>
                          <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                            {pb.pollingUnit.name}
                          </div>
                          <div className="font-mono text-muted" style={{ fontSize: 11 }}>
                            {pb.pollingUnit.delimitation_code || pb.pollingUnit.code}
                          </div>
                        </td>
                        <td style={{ textAlign: 'right' }} className="font-mono">
                          {pb.accreditedVoters.toLocaleString()}
                        </td>
                        <td style={{ textAlign: 'right' }} className="font-mono font-bold">
                          {pb.totalVotesCast.toLocaleString()}
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span
                              style={{
                                padding: '2px 6px',
                                borderRadius: 4,
                                backgroundColor: lead.partyColour || '#1e40af',
                                color: '#FFFFFF',
                                fontSize: 10,
                                fontWeight: 700,
                              }}
                            >
                              {lead.partyAcronym}
                            </span>
                            <span style={{ fontSize: 12.5, fontWeight: 600 }}>
                              {lead.votes.toLocaleString()} votes
                            </span>
                          </div>
                        </td>
                        <td>
                          <span
                            className="badge badge-verified"
                            style={{ borderRadius: 9999, fontSize: 11 }}
                          >
                            ✓ Certified
                          </span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <span
                            style={{
                              fontSize: 12,
                              fontWeight: 700,
                              color: 'var(--color-mustard, #C99A27)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                            }}
                          >
                            Inspect PU ➔
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------
          LEVEL 4: FORM EC8A (POLLING UNIT RESULT LEVEL - PURE RESULTS, NO IMAGES)
         ------------------------------------------------------------ */}
      {activeLevel === 'EC8A' && (
        <div className="animate-fade-in">
          {/* Breadcrumb Header + Back Button */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 16,
              padding: '12px 18px',
              borderRadius: 14,
              backgroundColor: '#FFFFFF',
              border: '1px solid #ECE6DC',
              boxShadow: 'var(--shadow-purity-card)',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                onClick={() => {
                  setActiveLevel('EC8B');
                  scrollToTop();
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '6px 14px',
                  borderRadius: 9999,
                  backgroundColor: 'var(--color-primary, #2A1C16)',
                  color: '#FAF8F2',
                  border: 'none',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                ← Back to {selectedWard.name} (EC8B)
              </button>

              <span
                style={{
                  padding: '3px 8px',
                  borderRadius: 6,
                  backgroundColor: 'var(--color-mustard, #C99A27)',
                  color: '#2A1C16',
                  fontSize: 11,
                  fontWeight: 800,
                }}
              >
                FORM EC8A
              </span>

              <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>
                {selectedLga.name} ➔ {selectedWard.name} ➔ <strong>{selectedPu.name}</strong>
              </span>
            </div>

            <div className="font-mono text-muted" style={{ fontSize: 12 }}>
              Code: <strong>{selectedPu.delimitation_code || selectedPu.code}</strong>
            </div>
          </div>

          {/* At-a-Glance 2-Stat Metric Strip (Lookalike!) */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: 16,
              marginBottom: 20,
            }}
          >
            {/* Stat 1: Total Votes Cast in PU */}
            <div className="purity-stat-card" style={{ padding: '20px 24px' }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
                  Total Votes Cast in this PU
                </div>
                <div
                  className="font-mono"
                  style={{
                    fontSize: isTvWallMode ? '38px' : '32px',
                    fontWeight: 800,
                    color: 'var(--color-primary, #2A1C16)',
                    marginTop: 6,
                    letterSpacing: '-0.03em',
                    lineHeight: 1,
                  }}
                >
                  {activePuBreakdown.totalVotesCast.toLocaleString()}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 8 }}>
                  Accredited (BVAS): <strong>{activePuBreakdown.accreditedVoters}</strong> • Registered:{' '}
                  <strong>{activePuBreakdown.registeredVoters}</strong> • Turnout:{' '}
                  <strong>{activePuBreakdown.turnoutPercentage}%</strong>
                </div>
              </div>
              <div
                className="purity-icon-box"
                style={{
                  backgroundColor: 'rgba(201, 154, 39, 0.15)',
                  color: 'var(--color-mustard, #C99A27)',
                  width: 48,
                  height: 48,
                  borderRadius: 14,
                }}
              >
                <IconBarChart2 size={24} />
              </div>
            </div>

            {/* Stat 2: Official Statutory Status */}
            <div className="purity-stat-card" style={{ padding: '20px 24px' }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
                  Statutory Collation Status
                </div>
                <div
                  style={{
                    fontSize: isTvWallMode ? '28px' : '24px',
                    fontWeight: 800,
                    color: '#15803D',
                    marginTop: 6,
                    letterSpacing: '-0.02em',
                    lineHeight: 1.2,
                  }}
                >
                  ✓ Certified Return
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 8 }}>
                  Presiding Officer Authenticated • Fully Ingested into Ward Form EC8B
                </div>
              </div>
              <div
                className="purity-icon-box"
                style={{
                  backgroundColor: 'rgba(21, 128, 61, 0.12)',
                  color: '#15803D',
                  width: 48,
                  height: 48,
                  borderRadius: 14,
                }}
              >
                <IconCheckCircle size={24} />
              </div>
            </div>
          </div>

          {/* Leading Parties Graph Chart in PU (Lookalike!) */}
          <div style={{ marginBottom: 28 }}>
            <CandidateBarGraph
              title={`Party Results in ${selectedPu.name}`}
              candidates={activePuBreakdown.candidateVotes}
              totalVotes={activePuBreakdown.totalVotesCast}
              maxVisible={8}
            />
          </div>

          {/* Pure Results Table: Candidate Breakdown (NO EC8A images as requested) */}
          <div
            className="purity-card"
            style={{
              padding: 24,
              borderRadius: 20,
              backgroundColor: '#FFFFFF',
              border: '1px solid #ECE6DC',
              boxShadow: 'var(--shadow-purity-card)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
              <div>
                <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-mustard)' }}>
                  Official Form EC8A Candidate Ledger
                </span>
                <h3 style={{ margin: '2px 0 0 0', fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>
                  Certified Vote Breakdown
                </h3>
              </div>
              <span className="font-mono" style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-primary)' }}>
                {activePuBreakdown.validVotes.toLocaleString()} Valid Votes Cast
              </span>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table className="table" style={{ width: '100%' }}>
                <thead>
                  <tr>
                    <th>Party</th>
                    <th>Candidate Full Name</th>
                    <th style={{ textAlign: 'right' }}>Official Votes</th>
                    <th style={{ textAlign: 'right' }}>Vote Share</th>
                  </tr>
                </thead>
                <tbody>
                  {activePuBreakdown.candidateVotes.map((cand, idx) => (
                    <tr key={cand.candidateId}>
                      <td>
                        <span
                          style={{
                            padding: '3px 8px',
                            borderRadius: 6,
                            backgroundColor: cand.partyColour || '#1e40af',
                            color: '#FFFFFF',
                            fontSize: 11,
                            fontWeight: 800,
                          }}
                        >
                          {cand.partyAcronym}
                        </span>
                      </td>
                      <td style={{ fontWeight: idx === 0 ? 800 : 500, color: 'var(--text-primary)' }}>
                        {cand.candidateName}
                        {idx === 0 && (
                          <span
                            style={{
                              marginLeft: 8,
                              fontSize: 10,
                              fontWeight: 700,
                              padding: '2px 6px',
                              borderRadius: 4,
                              backgroundColor: '#DCFCE7',
                              color: '#15803D',
                            }}
                          >
                            HIGHEST VOTES
                          </span>
                        )}
                      </td>
                      <td style={{ textAlign: 'right' }} className="font-mono font-bold">
                        {cand.votes.toLocaleString()}
                      </td>
                      <td style={{ textAlign: 'right' }} className="font-mono">
                        {cand.sharePercentage}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
