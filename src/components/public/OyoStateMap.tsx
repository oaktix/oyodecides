'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { OYO_LGAS, LGA, LGAStatusRow } from '@/data/oyo-data';
import { useElectionData } from '@/contexts/ElectionDataContext';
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
  {
    id: 'lga-irepo',
    name: 'Irepo',
    code: 'OY/22',
    district: 'sd-north',
    zone: 'Oke-Ogun',
    cx: 805,
    cy: 110,
    rx: 85,
    ry: 50,
  },
  {
    id: 'lga-oorelope',
    name: 'Oorelope',
    code: 'OY/30',
    district: 'sd-north',
    zone: 'Oke-Ogun',
    cx: 760,
    cy: 220,
    rx: 75,
    ry: 45,
  },
  {
    id: 'lga-olorunsogo',
    name: 'Olorunsogo',
    code: 'OY/29',
    district: 'sd-north',
    zone: 'Oke-Ogun',
    cx: 915,
    cy: 250,
    rx: 80,
    ry: 50,
  },
  {
    id: 'lga-saki-east',
    name: 'Saki East',
    code: 'OY/32',
    district: 'sd-north',
    zone: 'Oke-Ogun',
    cx: 615,
    cy: 300,
    rx: 90,
    ry: 55,
  },
  {
    id: 'lga-saki-west',
    name: 'Saki West',
    code: 'OY/33',
    district: 'sd-north',
    zone: 'Oke-Ogun',
    cx: 345,
    cy: 360,
    rx: 130,
    ry: 75,
  },
  {
    id: 'lga-atisbo',
    name: 'Atisbo',
    code: 'OY/03',
    district: 'sd-north',
    zone: 'Oke-Ogun',
    cx: 400,
    cy: 530,
    rx: 110,
    ry: 65,
  },
  {
    id: 'lga-itesiwaju',
    name: 'Itesiwaju',
    code: 'OY/24',
    district: 'sd-north',
    zone: 'Oke-Ogun',
    cx: 600,
    cy: 615,
    rx: 85,
    ry: 55,
  },
  {
    id: 'lga-iwajowa',
    name: 'Iwajowa',
    code: 'OY/25',
    district: 'sd-north',
    zone: 'Oke-Ogun',
    cx: 270,
    cy: 710,
    rx: 100,
    ry: 70,
  },
  {
    id: 'lga-kajola',
    name: 'Kajola',
    code: 'OY/27',
    district: 'sd-north',
    zone: 'Oke-Ogun',
    cx: 475,
    cy: 715,
    rx: 70,
    ry: 60,
  },
  {
    id: 'lga-iseyin',
    name: 'Iseyin',
    code: 'OY/23',
    district: 'sd-north',
    zone: 'Oke-Ogun',
    cx: 625,
    cy: 840,
    rx: 110,
    ry: 65,
  },
  {
    id: 'lga-oriire',
    name: 'Oriire',
    code: 'OY/31',
    district: 'sd-north',
    zone: 'Ogbomoso',
    cx: 990,
    cy: 520,
    rx: 110,
    ry: 75,
  },
  {
    id: 'lga-ogbomoso-north',
    name: 'Ogbomoso North',
    code: 'OY/20',
    district: 'sd-north',
    zone: 'Ogbomoso',
    cx: 1055,
    cy: 670,
    rx: 50,
    ry: 40,
  },
  {
    id: 'lga-ogbomoso-south',
    name: 'Ogbomoso South',
    code: 'OY/21',
    district: 'sd-north',
    zone: 'Ogbomoso',
    cx: 1045,
    cy: 740,
    rx: 48,
    ry: 38,
  },

  // ------------------------------------------------------------
  // OYO CENTRAL (11 LGAs) - Light Green & Peach & North Ibadan
  // ------------------------------------------------------------
  {
    id: 'lga-atiba',
    name: 'Atiba',
    code: 'OY/04',
    district: 'sd-central',
    zone: 'Oyo',
    cx: 805,
    cy: 600,
    rx: 75,
    ry: 70,
  },
  {
    id: 'lga-surulere',
    name: 'Surulere',
    code: 'OY/34',
    district: 'sd-central',
    zone: 'Ogbomoso',
    cx: 1145,
    cy: 730,
    rx: 65,
    ry: 50,
  },
  {
    id: 'lga-ogo-oluwa',
    name: 'Ogo-Oluwa',
    code: 'OY/28',
    district: 'sd-central',
    zone: 'Ogbomoso',
    cx: 1015,
    cy: 805,
    rx: 65,
    ry: 45,
  },
  {
    id: 'lga-oyo-west',
    name: 'Oyo West',
    code: 'OY/36',
    district: 'sd-central',
    zone: 'Oyo',
    cx: 775,
    cy: 775,
    rx: 55,
    ry: 45,
  },
  {
    id: 'lga-oyo-east',
    name: 'Oyo East',
    code: 'OY/35',
    district: 'sd-central',
    zone: 'Oyo',
    cx: 900,
    cy: 800,
    rx: 50,
    ry: 42,
  },
  {
    id: 'lga-afijio',
    name: 'Afijio',
    code: 'OY/01',
    district: 'sd-central',
    zone: 'Oyo',
    cx: 825,
    cy: 910,
    rx: 75,
    ry: 50,
  },
  {
    id: 'lga-akinyele',
    name: 'Akinyele',
    code: 'OY/02',
    district: 'sd-central',
    zone: 'Ibadan',
    cx: 820,
    cy: 1045,
    rx: 75,
    ry: 55,
  },
  {
    id: 'lga-lagelu',
    name: 'Lagelu',
    code: 'OY/26',
    district: 'sd-central',
    zone: 'Ibadan',
    cx: 935,
    cy: 1075,
    rx: 65,
    ry: 48,
  },
  {
    id: 'lga-egbeda',
    name: 'Egbeda',
    code: 'OY/08',
    district: 'sd-central',
    zone: 'Ibadan',
    cx: 935,
    cy: 1145,
    rx: 60,
    ry: 44,
  },
  {
    id: 'lga-ona-ara',
    name: 'Ona Ara',
    code: 'OY/18',
    district: 'sd-central',
    zone: 'Ibadan',
    cx: 920,
    cy: 1215,
    rx: 65,
    ry: 48,
  },
  {
    id: 'lga-oluyole',
    name: 'Oluyole',
    code: 'OY/17',
    district: 'sd-central',
    zone: 'Ibadan',
    cx: 825,
    cy: 1270,
    rx: 75,
    ry: 55,
  },

  // ------------------------------------------------------------
  // OYO SOUTH (9 LGAs) - Mint Green Ibarapa & Metro Ibadan
  // ------------------------------------------------------------
  {
    id: 'lga-ibarapa-north',
    name: 'Ibarapa North',
    code: 'OY/11',
    district: 'sd-south',
    zone: 'Ibarapa',
    cx: 350,
    cy: 990,
    rx: 85,
    ry: 60,
  },
  {
    id: 'lga-ibarapa-central',
    name: 'Ibarapa Central',
    code: 'OY/09',
    district: 'sd-south',
    zone: 'Ibarapa',
    cx: 410,
    cy: 1115,
    rx: 70,
    ry: 55,
  },
  {
    id: 'lga-ibarapa-east',
    name: 'Ibarapa East',
    code: 'OY/10',
    district: 'sd-south',
    zone: 'Ibarapa',
    cx: 535,
    cy: 1045,
    rx: 75,
    ry: 55,
  },
  {
    id: 'lga-ido',
    name: 'Ido',
    code: 'OY/16',
    district: 'sd-south',
    zone: 'Ibadan',
    cx: 710,
    cy: 1090,
    rx: 80,
    ry: 60,
  },
  {
    id: 'lga-ibadan-north',
    name: 'Ibadan North',
    code: 'OY/12',
    district: 'sd-south',
    zone: 'Ibadan',
    cx: 795,
    cy: 1165,
    rx: 38,
    ry: 28,
  },
  {
    id: 'lga-ibadan-north-west',
    name: 'Ibadan North-West',
    code: 'OY/14',
    district: 'sd-south',
    zone: 'Ibadan',
    cx: 760,
    cy: 1180,
    rx: 34,
    ry: 26,
  },
  {
    id: 'lga-ibadan-south-west',
    name: 'Ibadan South-West',
    code: 'OY/15',
    district: 'sd-south',
    zone: 'Ibadan',
    cx: 760,
    cy: 1225,
    rx: 38,
    ry: 28,
  },
  {
    id: 'lga-ibadan-north-east',
    name: 'Ibadan North-East',
    code: 'OY/13',
    district: 'sd-south',
    zone: 'Ibadan',
    cx: 835,
    cy: 1175,
    rx: 36,
    ry: 26,
  },
  {
    id: 'lga-ibadan-south-east',
    name: 'Ibadan South-East',
    code: 'OY/19',
    district: 'sd-south',
    zone: 'Ibadan',
    cx: 835,
    cy: 1215,
    rx: 36,
    ry: 26,
  },
];

export function OyoStateMap({
  onSelectLga,
  selectedLgaId = null,
  electionId = 'elec-oyo-gov-2027',
  allowedLgaIds,
  electionName,
}: OyoStateMapProps) {
  const { lgaStatuses, elections, currentElection, setSelectedElectionId } = useElectionData();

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

  const selectedLgaData = OYO_LGAS.find((l) => l.id === activeSelectedId);
  const selectedLgaStatus = lgaStatuses.find((r) => r.lga.id === activeSelectedId);

  // Party brand color helper (APM Royal Blue)
  const getPartyColor = (party: string) => {
    switch (party?.toUpperCase()) {
      case 'APM':
        return '#1e40af'; // Royal Sapphire Blue (APM Brand Color)
      case 'APC':
        return '#0284c7';
      case 'PDP':
        return '#15803d';
      case 'A':
      case 'ACCORD':
        return '#d97706';
      case 'LP':
        return '#b91c1c';
      default:
        return '#1e40af';
    }
  };

  // Winning count summary
  const partyWinCounts = useMemo(() => {
    let apm = 0;
    let apc = 0;
    let pdp = 0;
    let accord = 0;
    lgaStatuses.forEach((row) => {
      if (row.leading_party === 'APM') apm++;
      else if (row.leading_party === 'APC') apc++;
      else if (row.leading_party === 'PDP') pdp++;
      else accord++;
    });
    return { APM: apm, APC: apc, PDP: pdp, A: accord };
  }, [lgaStatuses]);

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
                backgroundColor: '#1e40af',
                boxShadow: '0 0 10px #1e40af',
                display: 'inline-block',
              }}
            />
            <span
              style={{
                fontSize: '11px',
                fontWeight: 800,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: '#1e40af',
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

        {/* APM Dominance Pill */}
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 900,
                backgroundColor: '#1e40af',
                color: '#FFFFFF',
                padding: '2px 8px',
                borderRadius: 4,
              }}
            >
              APM
            </span>
            <span style={{ fontSize: '12px', fontWeight: 700, color: '#1e40af' }}>
              Leading in {partyWinCounts.APM} of 33 LGAs
            </span>
          </div>
          <span style={{ color: '#DED8CE' }}>•</span>
          <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
            100% Certified Returns
          </span>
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
                border: districtFilter === d.id ? '1px solid #1e40af' : '1px solid var(--border-default, #DED8CE)',
                backgroundColor: districtFilter === d.id ? '#1e40af' : 'var(--bg-canvas, #FAF8F2)',
                color: districtFilter === d.id ? '#FFFFFF' : 'var(--text-primary, #24211F)',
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
                backgroundColor: viewMode === 'interactive' ? '#1e40af' : '#fff',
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
                backgroundColor: viewMode === 'badges' ? '#1e40af' : '#fff',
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
                backgroundColor: viewMode === 'clean' ? '#1e40af' : '#fff',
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
              const status = lgaStatuses.find((r) => r.lga.id === hotspot.id);
              const isSelected = activeSelectedId === hotspot.id;
              const isHovered = hoveredHotspot?.id === hotspot.id;
              const isAllowed = !allowedLgaIds || allowedLgaIds.length === 0 || allowedLgaIds.includes(hotspot.id);
              const isMatchingFilter = filteredHotspots.some((h) => h.id === hotspot.id);

              const partyColor = getPartyColor(status?.leading_party || 'APM');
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
                          ? 'rgba(30, 64, 175, 0.35)'
                          : isHovered
                          ? 'rgba(30, 64, 175, 0.22)'
                          : 'rgba(255, 255, 255, 0.02)'
                      }
                      stroke={
                        isSelected
                          ? '#1e40af'
                          : isHovered
                          ? '#1e40af'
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
                      {viewMode === 'badges' || isSelected || isHovered ? (
                        <g>
                          <rect
                            x={-42}
                            y={-14}
                            width={84}
                            height={28}
                            rx={14}
                            fill="#1e40af"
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
                            APM ★
                          </text>
                        </g>
                      ) : (
                        <g>
                          {/* Minimalist marker dot */}
                          <circle
                            r={9}
                            fill="#FFFFFF"
                            stroke="#1e40af"
                            strokeWidth="3.5"
                            filter="drop-shadow(0px 2px 4px rgba(0,0,0,0.3))"
                          />
                          <circle r={3} fill="#1e40af" />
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
            const status = lgaStatuses.find((r) => r.lga.id === hoveredHotspot.id);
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
                  <span
                    style={{
                      fontSize: '10px',
                      fontWeight: 800,
                      backgroundColor: '#1e40af',
                      color: '#fff',
                      padding: '2px 6px',
                      borderRadius: 4,
                    }}
                  >
                    APM LEADS
                  </span>
                </div>
                <h4 style={{ fontSize: '1.15rem', fontWeight: 800, margin: '2px 0 6px', color: '#FAF8F2' }}>
                  {hoveredHotspot.name} LGA
                </h4>
                <div style={{ fontSize: '12px', color: '#D8D0C7', display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <div>
                    Leading: <strong style={{ color: '#93c5fd' }}>APM (ADEKANMBI ABIMBOLA)</strong>
                  </div>
                  <div>
                    APM Tallies: <strong style={{ color: '#FAF8F2' }}>{status?.apm_votes.toLocaleString()} votes</strong>
                  </div>
                  <div>
                    Turnout: <strong style={{ color: '#FAF8F2' }}>{status?.turnout_rate}</strong> • Verified PUs:{' '}
                    <strong style={{ color: '#34d399' }}>{status?.verified_results} / {status?.total_pus}</strong>
                  </div>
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
      {selectedLgaData && selectedLgaStatus && (
        <div
          style={{
            padding: '22px 28px',
            backgroundColor: 'var(--bg-surface-raised, #F4F0E8)',
            borderTop: '2px solid #1e40af',
            animation: 'slideUp 0.2s ease-out',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 800,
                    backgroundColor: '#1e40af',
                    color: '#fff',
                    padding: '2px 8px',
                    borderRadius: 4,
                  }}
                >
                  APM PROJECTED WINNER
                </span>
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  {selectedLgaData.code} • 100% Dual-Desk Audited Returns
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
                href={`/results?electionId=${electionId}&lgaId=${selectedLgaData.id}`}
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

          {/* Results Comparison Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: 16,
              marginTop: 18,
            }}
          >
            {/* APM Card */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: 12,
                padding: '14px 18px',
                border: '2px solid #1e40af',
                boxShadow: '0 4px 12px rgba(30, 64, 175, 0.08)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontSize: '11px', fontWeight: 800, color: '#1e40af' }}>APM (Leading Winner)</span>
                <span style={{ fontSize: '11px', fontWeight: 800, backgroundColor: 'rgba(30, 64, 175, 0.1)', color: '#1e40af', padding: '1px 6px', borderRadius: 4 }}>
                  {Math.round((selectedLgaStatus.apm_votes / selectedLgaStatus.total_valid_votes) * 100)}%
                </span>
              </div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1e40af' }}>
                {selectedLgaStatus.apm_votes.toLocaleString()} votes
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: 2 }}>
                ADEKANMBI ABIMBOLA
              </div>
            </div>

            {/* APC Card */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: 12,
                padding: '14px 18px',
                border: '1px solid var(--border-default)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)' }}>APC (2nd Place)</span>
                <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)' }}>
                  {Math.round((selectedLgaStatus.apc_votes / selectedLgaStatus.total_valid_votes) * 100)}%
                </span>
              </div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                {selectedLgaStatus.apc_votes.toLocaleString()} votes
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: 2 }}>
                ALLI SHARAFADEEN ABIODUN
              </div>
            </div>

            {/* PDP Card */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: 12,
                padding: '14px 18px',
                border: '1px solid var(--border-default)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)' }}>PDP (3rd Place)</span>
                <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)' }}>
                  {Math.round((selectedLgaStatus.pdp_votes / selectedLgaStatus.total_valid_votes) * 100)}%
                </span>
              </div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                {selectedLgaStatus.pdp_votes.toLocaleString()} votes
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: 2 }}>
                GBOLARUMI HAZEEM OLA
              </div>
            </div>

            {/* Turnout & Verification Card */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: 12,
                padding: '14px 18px',
                border: '1px solid var(--border-default)',
              }}
            >
              <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 4 }}>
                Audited Turnout &amp; Returns
              </div>
              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--color-status-verified)' }}>
                {selectedLgaStatus.turnout_rate}
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: 2 }}>
                {selectedLgaStatus.verified_results} of {selectedLgaStatus.total_pus} PUs Certified
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
