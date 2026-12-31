'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { OYO_LGAS, LGA } from '@/data/oyo-data';
import { useElectionData } from '@/contexts/ElectionDataContext';
import { isApprovedResult } from '@/lib/results/status';
import { getCurrentScope, getElectionId, resultBelongsToElection } from '@/lib/results/active-election';
import { calculateLgaVotes, getPartyColour } from '@/lib/results/pu-vote-calculator';
import {
  IconMapPin,
  IconSearch,
  IconCheckCircle,
  IconEye,
  IconX,
  IconAlertTriangle,
  IconFileText,
  IconBarChart2,
  IconLayers,
  IconArrowRight,
} from '@/components/common/Icons';

interface OyoStateMapProps {
  onSelectLga?: (lgaId: string | null) => void;
  selectedLgaId?: string | null;
  electionId?: string;
  allowedLgaIds?: string[];
  electionName?: string;
}

// Authentic Geometric Hotspots mapped to Oyo State LG Map PNG (1551 x 1396)
export interface LgaMapHotspot {
  id: string;
  name: string;
  code: string;
  district: 'sd-north' | 'sd-central' | 'sd-south';
  zone: 'Oke-Ogun' | 'Ogbomoso' | 'Oyo' | 'Ibarapa' | 'Ibadan';
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  labelOffsetY?: number;
}

export const OYO_MAP_HOTSPOTS: LgaMapHotspot[] = [
  // ------------------------------------------------------------
  // OYO NORTH / OKE-OGUN (13 LGAs) - Purple & Peach zones
  // ------------------------------------------------------------
  { id: 'lga-irepo', name: 'Irepo', code: '30/15', district: 'sd-north', zone: 'Oke-Ogun', cx: 805, cy: 110, rx: 85, ry: 50 },
  { id: 'lga-oorelope', name: 'Oorelope', code: '30/27', district: 'sd-north', zone: 'Oke-Ogun', cx: 760, cy: 220, rx: 75, ry: 45 },
  { id: 'lga-olorunsogo', name: 'Olorunsogo', code: '30/24', district: 'sd-north', zone: 'Oke-Ogun', cx: 915, cy: 250, rx: 80, ry: 50 },
  { id: 'lga-saki-east', name: 'Saki East', code: '30/31', district: 'sd-north', zone: 'Oke-Ogun', cx: 615, cy: 300, rx: 90, ry: 55 },
  { id: 'lga-saki-west', name: 'Saki West', code: '30/32', district: 'sd-north', zone: 'Oke-Ogun', cx: 345, cy: 360, rx: 130, ry: 75 },
  { id: 'lga-atisbo', name: 'Atisbo', code: '30/04', district: 'sd-north', zone: 'Oke-Ogun', cx: 400, cy: 530, rx: 110, ry: 65 },
  { id: 'lga-itesiwaju', name: 'Itesiwaju', code: '30/17', district: 'sd-north', zone: 'Oke-Ogun', cx: 600, cy: 615, rx: 85, ry: 55 },
  { id: 'lga-iwajowa', name: 'Iwajowa', code: '30/18', district: 'sd-north', zone: 'Oke-Ogun', cx: 320, cy: 750, rx: 120, ry: 70 },
  { id: 'lga-kajola', name: 'Kajola', code: '30/19', district: 'sd-north', zone: 'Oke-Ogun', cx: 585, cy: 750, rx: 80, ry: 50 },
  { id: 'lga-iseyin', name: 'Iseyin', code: '30/16', district: 'sd-north', zone: 'Oke-Ogun', cx: 660, cy: 875, rx: 110, ry: 65 },
  { id: 'lga-ogbomoso-north', name: 'Ogbomoso North', code: '30/21', district: 'sd-north', zone: 'Ogbomoso', cx: 1250, cy: 520, rx: 55, ry: 35 },
  { id: 'lga-ogbomoso-south', name: 'Ogbomoso South', code: '30/22', district: 'sd-north', zone: 'Ogbomoso', cx: 1290, cy: 590, rx: 55, ry: 35 },
  { id: 'lga-oriire', name: 'Oriire', code: '30/28', district: 'sd-north', zone: 'Ogbomoso', cx: 1060, cy: 560, rx: 120, ry: 75 },

  // ------------------------------------------------------------
  // OYO CENTRAL (11 LGAs) - Light Green & Yellow zones
  // ------------------------------------------------------------
  { id: 'lga-surulere', name: 'Surulere', code: '30/33', district: 'sd-central', zone: 'Ogbomoso', cx: 1390, cy: 650, rx: 90, ry: 55 },
  { id: 'lga-ogo-oluwa', name: 'Ogo Oluwa', code: '30/23', district: 'sd-central', zone: 'Ogbomoso', cx: 1190, cy: 710, rx: 80, ry: 50 },
  { id: 'lga-atiba', name: 'Atiba', code: '30/03', district: 'sd-central', zone: 'Oyo', cx: 960, cy: 790, rx: 95, ry: 60 },
  { id: 'lga-oyo-east', name: 'Oyo East', code: '30/29', district: 'sd-central', zone: 'Oyo', cx: 1040, cy: 850, rx: 50, ry: 35 },
  { id: 'lga-oyo-west', name: 'Oyo West', code: '30/30', district: 'sd-central', zone: 'Oyo', cx: 895, cy: 855, rx: 55, ry: 38 },
  { id: 'lga-afijio', name: 'Afijio', code: '30/01', district: 'sd-central', zone: 'Oyo', cx: 940, cy: 950, rx: 75, ry: 45 },
  { id: 'lga-akinyele', name: 'Akinyele', code: '30/02', district: 'sd-central', zone: 'Ibadan', cx: 900, cy: 1070, rx: 70, ry: 45 },
  { id: 'lga-lagelu', name: 'Lagelu', code: '30/20', district: 'sd-central', zone: 'Ibadan', cx: 1080, cy: 1060, rx: 75, ry: 50 },
  { id: 'lga-egbeda', name: 'Egbeda', code: '30/05', district: 'sd-central', zone: 'Ibadan', cx: 1060, cy: 1175, rx: 65, ry: 40 },
  { id: 'lga-ona-ara', name: 'Ona Ara', code: '30/26', district: 'sd-central', zone: 'Ibadan', cx: 1100, cy: 1260, rx: 85, ry: 55 },
  { id: 'lga-oluyole', name: 'Oluyole', code: '30/25', district: 'sd-central', zone: 'Ibadan', cx: 860, cy: 1300, rx: 90, ry: 55 },

  // ------------------------------------------------------------
  // OYO SOUTH / IBARAPA & IBADAN METRO (9 LGAs)
  // ------------------------------------------------------------
  { id: 'lga-ibarapa-north', name: 'Ibarapa North', code: '30/13', district: 'sd-south', zone: 'Ibarapa', cx: 485, cy: 960, rx: 85, ry: 55 },
  { id: 'lga-ibarapa-central', name: 'Ibarapa Central', code: '30/11', district: 'sd-south', zone: 'Ibarapa', cx: 560, cy: 1060, rx: 70, ry: 45 },
  { id: 'lga-ibarapa-east', name: 'Ibarapa East', code: '30/12', district: 'sd-south', zone: 'Ibarapa', cx: 685, cy: 1100, rx: 80, ry: 50 },
  { id: 'lga-ido', name: 'Ido', code: '30/14', district: 'sd-south', zone: 'Ibadan', cx: 775, cy: 1130, rx: 75, ry: 48 },
  { id: 'lga-ibadan-north', name: 'Ibadan North', code: '30/06', district: 'sd-south', zone: 'Ibadan', cx: 905, cy: 1150, rx: 38, ry: 26 },
  { id: 'lga-ibadan-nw', name: 'Ibadan North West', code: '30/08', district: 'sd-south', zone: 'Ibadan', cx: 855, cy: 1170, rx: 34, ry: 24 },
  { id: 'lga-ibadan-ne', name: 'Ibadan North East', code: '30/07', district: 'sd-south', zone: 'Ibadan', cx: 960, cy: 1180, rx: 36, ry: 26 },
  { id: 'lga-ibadan-se', name: 'Ibadan South East', code: '30/09', district: 'sd-south', zone: 'Ibadan', cx: 915, cy: 1220, rx: 38, ry: 26 },
  { id: 'lga-ibadan-sw', name: 'Ibadan South West', code: '30/10', district: 'sd-south', zone: 'Ibadan', cx: 835, cy: 1215, rx: 36, ry: 26 },
];

export function OyoStateMap({
  onSelectLga,
  selectedLgaId = null,
  electionId: chosenElectionId,
  allowedLgaIds,
  electionName,
}: OyoStateMapProps) {
  const { candidatesMap, currentElection, results: allResults, pollingUnits, modes } = useElectionData();
  const electionId = chosenElectionId ?? getElectionId(getCurrentScope(modes));
  const results = useMemo(() => allResults.filter(isApprovedResult), [allResults]);
  const electionCandidates = candidatesMap[electionId];

  const [activeSelectedId, setActiveSelectedId] = useState<string | null>(selectedLgaId || null);
  const [hoveredHotspot, setHoveredHotspot] = useState<LgaMapHotspot | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null);
  const [districtFilter, setDistrictFilter] = useState<'all' | 'sd-north' | 'sd-central' | 'sd-south'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'interactive' | 'badges' | 'clean'>('interactive');

  const handleLgaClick = (lgaId: string) => {
    const next = activeSelectedId === lgaId ? null : lgaId;
    setActiveSelectedId(next);
    if (onSelectLga) onSelectLga(next);
  };

  // Derive dynamic LGA vote and audit breakdowns from pure live submitted results
  const lgaVoteBreakdowns = useMemo(() => {
    const map = new Map<string, ReturnType<typeof calculateLgaVotes> & {
      reportingPUs: number;
      verifiedReturns: number;
      flaggedCount: number;
    }>();

    const activePus = pollingUnits && pollingUnits.length > 0 ? pollingUnits : [];

    OYO_LGAS.forEach((lga) => {
      const lgaPUs = activePus.filter((p) => p.lga_id === lga.id);
      const votes = calculateLgaVotes(lga, electionId, lgaPUs, electionCandidates, results);

      const puIds = new Set(lgaPUs.map((p) => p.id).concat(lgaPUs.map((p) => p.code || '')));
      const lgaResults = results.filter(
        (r) => (puIds.has(r.polling_unit_id) || puIds.has((r.polling_unit as any)?.id || '')) &&
               resultBelongsToElection(r, electionId)
      );

      const reportingPUs = new Set(lgaResults.map((r) => r.polling_unit_id)).size;
      const verifiedReturns = lgaResults.filter(
        (r) => r.verification_level === 'PUBLISHED' ||
               r.verification_level === 'ORGANISATION_REVIEWED' ||
               r.status === 'APPROVED' ||
               r.status === 'SYSTEM_VERIFIED'
      ).length;
      const flaggedCount = lgaResults.filter(
        (r) => r.status === 'CLARIFICATION_REQUIRED' || Boolean(r.has_mathematical_discrepancy)
      ).length;

      map.set(lga.id, {
        ...votes,
        reportingPUs,
        verifiedReturns,
        flaggedCount,
      });
    });

    return map;
  }, [electionId, electionCandidates, results, pollingUnits]);

  const selectedLgaData = OYO_LGAS.find((l) => l.id === activeSelectedId);
  const selectedLgaVote = activeSelectedId ? lgaVoteBreakdowns.get(activeSelectedId) : null;

  // Real live summary of leading parties across LGAs with submitted returns
  const partyWinCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    let totalReportingLGAs = 0;

    lgaVoteBreakdowns.forEach((breakdown) => {
      if (breakdown.validVotes > 0 && breakdown.leadingCandidate) {
        totalReportingLGAs++;
        const party = breakdown.leadingCandidate.partyAcronym;
        counts[party] = (counts[party] || 0) + 1;
      }
    });

    return { counts, totalReportingLGAs };
  }, [lgaVoteBreakdowns]);

  // Filter hotspots based on search and district
  const filteredHotspots = useMemo(() => {
    return OYO_MAP_HOTSPOTS.filter((h) => {
      const matchDistrict = districtFilter === 'all' || h.district === districtFilter;
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        h.name.toLowerCase().includes(q) ||
        h.code.toLowerCase().includes(q) ||
        h.zone.toLowerCase().includes(q);
      return matchDistrict && matchSearch;
    });
  }, [districtFilter, searchQuery]);

  return (
    <div
      className="oyo-state-map-root"
      style={{
        backgroundColor: 'var(--bg-surface, #FFFFFF)',
        border: '1px solid var(--border-default, #DED8CE)',
        borderRadius: 'var(--radius-lg, 20px)',
        boxShadow: 'var(--shadow-console, 0 30px 60px -30px rgba(42, 28, 22, 0.2))',
        overflow: 'hidden',
      }}
    >
      {/* 1. TOP HEADER & TELEMETRY STRIP */}
      <div
        style={{
          padding: '18px 24px',
          borderBottom: '1px solid var(--border-default, #DED8CE)',
          backgroundColor: 'var(--bg-surface-raised, #F4F0E8)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
        }}
      >
        <div>
          <div className="flex items-center gap-2">
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                backgroundColor: partyWinCounts.totalReportingLGAs > 0 ? '#10B981' : '#C99A27',
                boxShadow: `0 0 10px ${partyWinCounts.totalReportingLGAs > 0 ? '#10B981' : '#C99A27'}`,
                display: 'inline-block',
              }}
            />
            <span
              style={{
                fontSize: '11px',
                fontWeight: 800,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: 'var(--color-deep-chocolate, #2A1C16)',
              }}
            >
              AUTHENTIC OYO STATE GEOGRAPHIC LEDGER
            </span>
          </div>
          <h2
            style={{
              fontSize: '1.25rem',
              fontWeight: 800,
              color: 'var(--text-primary, #24211F)',
              marginTop: 4,
              letterSpacing: '-0.02em',
            }}
          >
            33 Local Government Areas • Verified Spatial Collation
          </h2>
        </div>

        {/* Live Collation Tally Pill */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            backgroundColor: '#FFFFFF',
            padding: '8px 16px',
            borderRadius: '9999px',
            border: '1px solid #DED8CE',
            boxShadow: '0 2px 6px rgba(0,0,0,0.04)',
          }}
        >
          {partyWinCounts.totalReportingLGAs > 0 ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {Object.entries(partyWinCounts.counts).map(([party, lgaCount]) => (
                <div key={party} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span
                    style={{
                      fontSize: '10.5px',
                      fontWeight: 800,
                      backgroundColor: getPartyColour(party),
                      color: '#FFFFFF',
                      padding: '2px 7px',
                      borderRadius: 4,
                    }}
                  >
                    {party}
                  </span>
                  <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#2A1C16' }}>
                    {lgaCount} {lgaCount === 1 ? 'LGA' : 'LGAs'}
                  </span>
                </div>
              ))}
              <span style={{ color: '#DED8CE' }}>•</span>
              <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                {partyWinCounts.totalReportingLGAs} of 33 LGAs Reporting
              </span>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  backgroundColor: '#F4F0E8',
                  color: '#7C828A',
                  padding: '2px 8px',
                  borderRadius: 4,
                }}
              >
                AWAITING RETURNS
              </span>
              <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                33 LGAs • 0 Returns Ingested
              </span>
            </div>
          )}
        </div>
      </div>

      {/* SCOPED MAP ACTIVE BANNER */}
      {allowedLgaIds && allowedLgaIds.length > 0 && allowedLgaIds.length < 33 && (
        <div
          style={{
            padding: '10px 24px',
            backgroundColor: 'rgba(30, 64, 175, 0.08)',
            borderBottom: '1px solid rgba(30, 64, 175, 0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 8,
            fontSize: '12.5px',
            color: '#1e40af',
            fontWeight: 700,
          }}
        >
          <div className="flex items-center gap-2">
            <IconMapPin size={15} />
            <span>
              Constituency-Scoped View: Highlighting {allowedLgaIds.length} Local Government(s) covered by {electionName || currentElection?.name || 'this election'}.
            </span>
          </div>
          <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>
            Non-covered LGAs are dimmed
          </span>
        </div>
      )}

      {/* 2. FILTER & CONTROLS TOOLBAR */}
      <div
        className="oyo-state-map-toolbar"
        style={{
          padding: '14px 24px',
          borderBottom: '1px solid var(--border-subtle, #ECE6DC)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          backgroundColor: '#FFFFFF',
        }}
      >
        {/* District Filter Pills */}
        <div className="oyo-state-map-district-pills" style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', marginRight: 4 }}>
            District:
          </span>
          {[
            { id: 'all', label: 'All 33 LGAs' },
            { id: 'sd-south', label: 'Oyo South (9)' },
            { id: 'sd-central', label: 'Oyo Central (11)' },
            { id: 'sd-north', label: 'Oyo North (13)' },
          ].map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setDistrictFilter(d.id as any)}
              style={{
                padding: '6px 14px',
                borderRadius: '9999px',
                fontSize: '12px',
                fontWeight: districtFilter === d.id ? 800 : 500,
                border: districtFilter === d.id ? '1px solid #2A1C16' : '1px solid var(--border-default, #DED8CE)',
                backgroundColor: districtFilter === d.id ? '#2A1C16' : 'var(--bg-canvas, #FAF8F2)',
                color: districtFilter === d.id ? '#FAF8F2' : 'var(--text-primary, #24211F)',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              {d.label}
            </button>
          ))}
        </div>

        {/* Search & View Mode */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', width: 220 }}>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search any LGA..."
              style={{
                width: '100%',
                padding: '6px 12px 6px 32px',
                fontSize: '12px',
                borderRadius: 8,
                border: '1px solid var(--border-default, #DED8CE)',
                backgroundColor: 'var(--bg-canvas, #FAF8F2)',
                outline: 'none',
              }}
            />
            <IconSearch
              size={14}
              style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#888' }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{
                  position: 'absolute',
                  right: 8,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#888',
                }}
              >
                <IconX size={12} />
              </button>
            )}
          </div>

          {/* View Mode Toggle */}
          <div style={{ display: 'flex', borderRadius: 8, border: '1px solid var(--border-default)', overflow: 'hidden' }}>
            <button
              type="button"
              onClick={() => setViewMode('interactive')}
              style={{
                padding: '6px 10px',
                fontSize: '11px',
                fontWeight: 700,
                backgroundColor: viewMode === 'interactive' ? '#2A1C16' : '#fff',
                color: viewMode === 'interactive' ? '#fff' : 'var(--text-secondary)',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              Interactive Hotspots
            </button>
            <button
              type="button"
              onClick={() => setViewMode('badges')}
              style={{
                padding: '6px 10px',
                fontSize: '11px',
                fontWeight: 700,
                backgroundColor: viewMode === 'badges' ? '#2A1C16' : '#fff',
                color: viewMode === 'badges' ? '#fff' : 'var(--text-secondary)',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              Party Badges
            </button>
            <button
              type="button"
              onClick={() => setViewMode('clean')}
              style={{
                padding: '6px 10px',
                fontSize: '11px',
                fontWeight: 700,
                backgroundColor: viewMode === 'clean' ? '#2A1C16' : '#fff',
                color: viewMode === 'clean' ? '#fff' : 'var(--text-secondary)',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              Clean Map
            </button>
          </div>
        </div>
      </div>

      {/* 3. INTERACTIVE MAP CANVAS CONTAINER */}
      <div
        className="oyo-state-map-canvas-wrap"
        style={{
          position: 'relative',
          width: '100%',
          backgroundColor: '#FAF8F2',
          overflow: 'hidden',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          padding: '16px',
        }}
      >
        <div
          className="oyo-state-map-canvas"
          style={{
            position: 'relative',
            width: '100%',
            maxWidth: 1050,
            aspectRatio: '1551 / 1396',
            boxShadow: '0 8px 32px rgba(42, 28, 22, 0.08)',
            borderRadius: 16,
            overflow: 'hidden',
            border: '1px solid #DED8CE',
            backgroundColor: '#FFFFFF',
          }}
        >
          {/* Base Authentic Oyo State LG Map Image */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/oyo-state-lg-map.png"
            alt="Oyo State Local Government Authentic Map"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              display: 'block',
              userSelect: 'none',
            }}
          />

          {/* Interactive SVG Overlay */}
          <svg
            viewBox="0 0 1551 1396"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
            }}
          >
            <defs>
              <filter id="lgaGlow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur in="SourceGraphic" stdDeviation="8" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {OYO_MAP_HOTSPOTS.map((hotspot) => {
              const breakdown = lgaVoteBreakdowns.get(hotspot.id);
              const isSelected = activeSelectedId === hotspot.id;
              const isHovered = hoveredHotspot?.id === hotspot.id;
              const isAllowed = !allowedLgaIds || allowedLgaIds.length === 0 || allowedLgaIds.includes(hotspot.id);
              const isMatchingFilter = filteredHotspots.some((h) => h.id === hotspot.id);

              const hasReturns = (breakdown?.validVotes ?? 0) > 0;
              const leadParty = hasReturns && breakdown?.leadingCandidate ? breakdown.leadingCandidate.partyAcronym : null;
              const partyColor = leadParty ? getPartyColour(leadParty) : '#7C828A';
              const opacity = isAllowed ? (isMatchingFilter ? 1 : 0.35) : 0.12;

              return (
                <g
                  key={hotspot.id}
                  style={{
                    cursor: isAllowed ? 'pointer' : 'not-allowed',
                    pointerEvents: 'all',
                    transition: 'all 0.2s ease',
                    opacity,
                  }}
                  onClick={() => {
                    if (isAllowed) handleLgaClick(hotspot.id);
                  }}
                  onMouseEnter={(e) => {
                    if (!isAllowed) return;
                    setHoveredHotspot(hotspot);
                    const rect = e.currentTarget.getBoundingClientRect();
                    setTooltipPos({ x: rect.left + rect.width / 2, y: rect.top });
                  }}
                  onMouseLeave={() => {
                    setHoveredHotspot(null);
                    setTooltipPos(null);
                  }}
                >
                  {/* Subtle Interactive Hotspot Region */}
                  {viewMode !== 'clean' && (
                    <ellipse
                      cx={hotspot.cx}
                      cy={hotspot.cy}
                      rx={hotspot.rx}
                      ry={hotspot.ry}
                      fill={
                        isSelected
                          ? `${partyColor}40`
                          : isHovered
                          ? `${partyColor}25`
                          : 'rgba(255, 255, 255, 0.02)'
                      }
                      stroke={
                        isSelected
                          ? partyColor
                          : isHovered
                          ? partyColor
                          : 'transparent'
                      }
                      strokeWidth={isSelected ? 4 : isHovered ? 2.5 : 0}
                      strokeDasharray={isHovered && !isSelected ? '6,4' : undefined}
                      filter={isSelected ? 'url(#lgaGlow)' : undefined}
                    />
                  )}

                  {/* Pulsing Center Beacon / Winner Badge */}
                  {isAllowed && viewMode !== 'clean' && (
                    <g transform={`translate(${hotspot.cx}, ${hotspot.cy})`}>
                      {/* Pulse Ring for Selected / Hovered */}
                      {(isSelected || isHovered) && (
                        <circle
                          r={28}
                          fill="none"
                          stroke={partyColor}
                          strokeWidth="2.5"
                          opacity="0.8"
                          className="animate-ping"
                        />
                      )}

                      {/* Pill Badge */}
                      {hasReturns && (viewMode === 'badges' || isSelected || isHovered) ? (
                        <g>
                          <rect
                            x={-38}
                            y={-14}
                            width={76}
                            height={28}
                            rx={14}
                            fill={partyColor}
                            stroke="#FFFFFF"
                            strokeWidth="2"
                            filter="drop-shadow(0px 3px 6px rgba(0,0,0,0.35))"
                          />
                          <text
                            x={0}
                            y={4}
                            textAnchor="middle"
                            fill="#FFFFFF"
                            fontSize="11.5"
                            fontWeight="800"
                            fontFamily="var(--font-sans, sans-serif)"
                          >
                            {leadParty} ★
                          </text>
                        </g>
                      ) : (
                        <g>
                          {/* Minimalist marker dot */}
                          <circle
                            r={9}
                            fill="#FFFFFF"
                            stroke={hasReturns ? partyColor : '#7C828A'}
                            strokeWidth="3.5"
                            filter="drop-shadow(0px 2px 4px rgba(0,0,0,0.3))"
                          />
                          <circle r={3} fill={hasReturns ? partyColor : '#7C828A'} />
                        </g>
                      )}
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Floating Tooltip On Hover */}
        {hoveredHotspot && (
          (() => {
            const breakdown = lgaVoteBreakdowns.get(hoveredHotspot.id);
            const hasReturns = (breakdown?.validVotes ?? 0) > 0;
            const lead = breakdown?.leadingCandidate;

            return (
              <div
                style={{
                  position: 'absolute',
                  top: 24,
                  right: 24,
                  zIndex: 20,
                  backgroundColor: 'var(--color-deep-chocolate, #2A1C16)',
                  color: '#FAF8F2',
                  padding: '16px 20px',
                  borderRadius: 14,
                  boxShadow: '0 12px 30px rgba(0,0,0,0.35)',
                  minWidth: 260,
                  border: '1px solid rgba(255,255,255,0.15)',
                  pointerEvents: 'none',
                  animation: 'fadeIn 0.15s ease-out',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#E2C675', textTransform: 'uppercase' }}>
                    {hoveredHotspot.zone} Zone • {hoveredHotspot.code}
                  </span>
                  {hasReturns && lead ? (
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: 800,
                        backgroundColor: lead.partyColour,
                        color: '#fff',
                        padding: '2px 6px',
                        borderRadius: 4,
                      }}
                    >
                      {lead.partyAcronym} LEADS
                    </span>
                  ) : (
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: 700,
                        backgroundColor: 'rgba(255,255,255,0.15)',
                        color: '#FAF8F2',
                        padding: '2px 6px',
                        borderRadius: 4,
                      }}
                    >
                      AWAITING
                    </span>
                  )}
                </div>
                <h4 style={{ fontSize: '1.15rem', fontWeight: 800, margin: '2px 0 6px', color: '#FAF8F2' }}>
                  {hoveredHotspot.name} LGA
                </h4>
                <div style={{ fontSize: '12px', color: '#D8D0C7', display: 'flex', flexDirection: 'column', gap: 3 }}>
                  {hasReturns && lead ? (
                    <>
                      <div>
                        Leading: <strong style={{ color: '#93c5fd' }}>{lead.candidateName} ({lead.partyAcronym})</strong>
                      </div>
                      <div>
                        Valid Votes: <strong style={{ color: '#FAF8F2' }}>{breakdown.validVotes.toLocaleString()} votes</strong>
                      </div>
                      <div>
                        Reporting PUs: <strong style={{ color: '#34d399' }}>{breakdown.reportingPUs} / {breakdown.totalPUs}</strong>
                      </div>
                    </>
                  ) : (
                    <div>
                      Scope: <strong style={{ color: '#FAF8F2' }}>{breakdown?.totalPUs || 0} Registered Polling Units</strong>
                      <div style={{ marginTop: 2, color: '#A89F95' }}>Awaiting first verified field returns</div>
                    </div>
                  )}
                </div>
                <div style={{ fontSize: '10.5px', color: '#A89F95', marginTop: 8, borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 6 }}>
                  Click to inspect full ward results and EC8A sheets
                </div>
              </div>
            );
          })()
        )}
      </div>

      {/* 4. SELECTED LGA DETAIL DRAWER / INSPECTION PANEL */}
      {selectedLgaData && selectedLgaVote && (
        <div
          style={{
            padding: '22px 28px',
            backgroundColor: 'var(--bg-surface-raised, #F4F0E8)',
            borderTop: `2px solid ${selectedLgaVote.validVotes > 0 && selectedLgaVote.leadingCandidate ? selectedLgaVote.leadingCandidate.partyColour : '#2A1C16'}`,
            animation: 'slideUp 0.2s ease-out',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {selectedLgaVote.validVotes > 0 && selectedLgaVote.leadingCandidate ? (
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 800,
                      backgroundColor: selectedLgaVote.leadingCandidate.partyColour,
                      color: '#fff',
                      padding: '2px 8px',
                      borderRadius: 4,
                    }}
                  >
                    {selectedLgaVote.leadingCandidate.partyAcronym} LEADING TALLY
                  </span>
                ) : (
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      backgroundColor: '#ECE6DC',
                      color: '#7C828A',
                      padding: '2px 8px',
                      borderRadius: 4,
                    }}
                  >
                    AWAITING FIELD RETURNS
                  </span>
                )}
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  {selectedLgaData.code} • {selectedLgaVote.totalPUs} Polling Units Mapped
                </span>
              </div>
              <h3
                style={{
                  fontSize: '1.4rem',
                  fontWeight: 800,
                  color: 'var(--text-primary)',
                  marginTop: 4,
                  letterSpacing: '-0.02em',
                }}
              >
                {selectedLgaData.name} Local Government Area
              </h3>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Link
                href={`/results?lgaId=${selectedLgaData.id}`}
                className="btn btn-primary"
                style={{
                  height: 40,
                  padding: '0 20px',
                  fontSize: '13px',
                  fontWeight: 800,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <span>Drill Down Wards &amp; Polling Units</span>
                <IconArrowRight size={14} />
              </Link>
              <button
                type="button"
                onClick={() => handleLgaClick(selectedLgaData.id)}
                className="btn btn-secondary"
                style={{ height: 40, padding: '0 14px' }}
              >
                Close
              </button>
            </div>
          </div>

          {/* Dynamic Results Comparison Grid based on Pure Submitted Results */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: 16,
              marginTop: 18,
            }}
          >
            {selectedLgaVote.validVotes > 0 ? (
              selectedLgaVote.topParties.map((partyVote) => (
                <div
                  key={partyVote.partyAcronym}
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: 12,
                    padding: '14px 18px',
                    border: `1px solid ${partyVote.votes > 0 ? partyVote.partyColour : 'var(--border-default)'}`,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: '11px', fontWeight: 800, color: partyVote.partyColour }}>
                      {partyVote.partyAcronym} ({partyVote.candidateName.split(' ')[0]})
                    </span>
                    <span style={{ fontSize: '11px', fontWeight: 800, backgroundColor: `${partyVote.partyColour}15`, color: partyVote.partyColour, padding: '1px 6px', borderRadius: 4 }}>
                      {partyVote.sharePercentage}%
                    </span>
                  </div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                    {partyVote.votes.toLocaleString()} votes
                  </div>
                  <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: 2 }}>
                    {partyVote.candidateName}
                  </div>
                </div>
              ))
            ) : (
              <div
                style={{
                  gridColumn: '1 / -1',
                  backgroundColor: '#FFFFFF',
                  borderRadius: 12,
                  padding: '18px 24px',
                  border: '1px solid var(--border-default)',
                  textAlign: 'center',
                  color: 'var(--text-secondary)',
                }}
              >
                <div style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text-primary)' }}>
                  No returns submitted yet for {selectedLgaData.name} LGA
                </div>
                <div style={{ fontSize: '12px', marginTop: 4 }}>
                  As field agents upload Form EC8A results from polling units in this LGA, candidate standings will populate automatically in real time without refreshing.
                </div>
              </div>
            )}

            {/* Accreditation & Verification Card */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: 12,
                padding: '14px 18px',
                border: '1px solid var(--border-default)',
              }}
            >
              <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 4 }}>
                Accredited Voters (BVAS) &amp; Returns
              </div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: selectedLgaVote.validVotes > 0 ? 'var(--color-status-verified)' : '#7C828A' }}>
                {selectedLgaVote.accreditedVoters.toLocaleString()}
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: 2 }}>
                {selectedLgaVote.verifiedReturns} of {selectedLgaVote.totalPUs} PUs Certified ({selectedLgaVote.reportingPUs} reporting)
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
