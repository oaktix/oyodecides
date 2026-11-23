'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { ElectionType } from '@/types';
import { PUBLIC_ELECTIONS, PublicElectionEvent } from '@/data/oyo-data';
import { useElectionData } from '@/contexts/ElectionDataContext';
import { VerificationBadge } from './VerificationBadge';
import {
  IconSearch,
  IconChevronRight,
} from '@/components/common/Icons';
import { CountdownTimer } from '@/components/common/CountdownTimer';

interface ElectionDiscoverySelectorProps {
  onSelectElection?: (election: PublicElectionEvent) => void;
  defaultType?: ElectionType;
  showExploreButton?: boolean;
}

export function ElectionDiscoverySelector({
  onSelectElection,
  defaultType = 'GOVERNORSHIP',
  showExploreButton = true,
}: ElectionDiscoverySelectorProps) {
  const { elections, results, pollingUnits } = useElectionData();
  const [selectedType, setSelectedType] = useState<ElectionType>(defaultType);
  const [searchQuery, setSearchQuery] = useState('');

  // Active Oyo State Election Types with Declared Candidates
  const electionTypes: Array<{
    type: ElectionType;
    label: string;
    sublabel: string;
    count: number;
    hasActive: boolean;
  }> = [
    {
      type: 'GOVERNORSHIP',
      label: 'Governorship',
      sublabel: 'Statewide Executive Office',
      count: elections.filter(e => e.type === 'GOVERNORSHIP').length || 1,
      hasActive: true,
    },
    {
      type: 'SENATORIAL',
      label: 'Senatorial',
      sublabel: '3 Senatorial Districts',
      count: elections.filter(e => e.type === 'SENATORIAL').length || 3,
      hasActive: true,
    },
    {
      type: 'FEDERAL_HOUSE_OF_REPRESENTATIVES',
      label: 'House of Reps',
      sublabel: '14 Federal Constituencies',
      count: elections.filter(e => e.type === 'FEDERAL_HOUSE_OF_REPRESENTATIVES').length || 14,
      hasActive: true,
    },
    {
      type: 'LOCAL_GOVERNMENT_CHAIRMANSHIP',
      label: 'LG Chairmanship',
      sublabel: '33 Local Government Councils',
      count: elections.filter(e => e.type === 'LOCAL_GOVERNMENT_CHAIRMANSHIP').length || 1,
      hasActive: false,
    },
    {
      type: 'STATE_HOUSE_OF_ASSEMBLY',
      label: 'State Assembly',
      sublabel: '32 State Constituencies',
      count: elections.filter(e => e.type === 'STATE_HOUSE_OF_ASSEMBLY').length || 1,
      hasActive: false,
    },
  ];

  const filteredElections = useMemo(() => {
    return (elections && elections.length > 0 ? elections : PUBLIC_ELECTIONS).filter((e) => {
      const matchesType = e.type === selectedType;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        e.name.toLowerCase().includes(q) ||
        e.scope.toLowerCase().includes(q) ||
        (e.constituencyCode && e.constituencyCode.toLowerCase().includes(q));

      return matchesType && matchesSearch;
    });
  }, [elections, selectedType, searchQuery]);

  // Compute pure live metrics per election from submitted results
  const getElectionLiveMetrics = (election: PublicElectionEvent) => {
    const totalEligible = election.totalEligiblePUs || 6289;
    const electionResults = results.filter(
      (r) => (!r.election_id || r.election_id === election.id || (election.type === 'GOVERNORSHIP' && (!r.election_id || r.election_id.includes('gov')))) &&
             (r.status !== 'REJECTED')
    );

    const pusReporting = new Set(electionResults.map((r) => r.polling_unit_id)).size;
    const coveragePercentage = totalEligible > 0 ? Number(((pusReporting / totalEligible) * 100).toFixed(1)) : 0;
    const verifiedResults = electionResults.filter(
      (r) => r.verification_level === 'PUBLISHED' ||
             r.verification_level === 'ORGANISATION_REVIEWED' ||
             r.status === 'APPROVED' ||
             r.status === 'SYSTEM_VERIFIED'
    ).length;
    const openDiscrepancies = electionResults.filter(
      (r) => r.status === 'CLARIFICATION_REQUIRED' || Boolean(r.has_mathematical_discrepancy)
    ).length;

    return {
      totalEligible,
      pusReporting,
      coveragePercentage,
      verifiedResults,
      openDiscrepancies,
    };
  };

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-surface, #FFFFFF)',
        border: '1px solid var(--border-default, #DED8CE)',
        borderRadius: 'var(--radius-md, 16px)',
        overflow: 'hidden',
        boxShadow: 'var(--shadow-card, 0 8px 24px -12px rgba(42, 28, 22, 0.12))',
      }}
    >
      {/* Header bar of the selector */}
      <div
        style={{
          padding: '24px 24px 20px',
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
          <div
            style={{
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: 'var(--color-mustard, #C99A27)',
              marginBottom: 4,
            }}
          >
            Step 1: Select Election Category
          </div>
          <h2
            style={{
              fontSize: '20px',
              fontWeight: 750,
              color: 'var(--text-primary, #24211F)',
              margin: 0,
              letterSpacing: '-0.02em',
            }}
          >
            Explore Elections in Oyo State
          </h2>
          <p
            style={{
              fontSize: '13px',
              color: 'var(--text-secondary, #5A534D)',
              margin: '4px 0 0 0',
            }}
          >
            Discover published returns and field observation coverage organized by constitutional election type.
          </p>
        </div>

        {/* Search input */}
        <div style={{ position: 'relative', minWidth: 260 }}>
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
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search election or constituency..."
            aria-label="Search election or constituency"
            style={{
              width: '100%',
              height: 40,
              paddingLeft: 38,
              paddingRight: 12,
              borderRadius: 'var(--radius-sm, 10px)',
              border: '1px solid var(--border-default, #DED8CE)',
              backgroundColor: 'var(--bg-surface, #FFFFFF)',
              color: 'var(--text-primary, #24211F)',
              fontSize: '13px',
              outline: 'none',
              fontFamily: 'inherit',
            }}
          />
        </div>
      </div>

      {/* Election Type Tabs (Horizontal Scrollable on Mobile) */}
      <div
        style={{
          display: 'flex',
          overflowX: 'auto',
          borderBottom: '1px solid var(--border-default, #DED8CE)',
          backgroundColor: 'var(--bg-surface, #FFFFFF)',
          padding: '8px 16px',
          gap: 8,
        }}
        role="tablist"
        aria-label="Election types"
      >
        {electionTypes.map((tab) => {
          const isSelected = selectedType === tab.type;
          return (
            <button
              key={tab.type}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => {
                setSelectedType(tab.type);
                setSearchQuery('');
              }}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                padding: '10px 16px',
                borderRadius: 'var(--radius-sm, 10px)',
                border: isSelected
                  ? '1.5px solid var(--color-deep-chocolate, #2A1C16)'
                  : '1px solid var(--border-subtle, #ECE6DC)',
                backgroundColor: isSelected
                  ? 'var(--bg-surface-raised, #F4F0E8)'
                  : 'transparent',
                cursor: 'pointer',
                minWidth: 160,
                textAlign: 'left',
                transition: 'all 150ms ease',
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: 8 }}>
                <span
                  style={{
                    fontSize: '14px',
                    fontWeight: isSelected ? 750 : 600,
                    color: isSelected
                      ? 'var(--color-deep-chocolate, #2A1C16)'
                      : 'var(--text-primary, #24211F)',
                  }}
                >
                  {tab.label}
                </span>
                {tab.hasActive ? (
                  <span
                    style={{
                      width: 7,
                      height: 7,
                      borderRadius: '50%',
                      backgroundColor: 'var(--color-status-verified, #1F6B38)',
                    }}
                    title="Active Election"
                  />
                ) : (
                  <span
                    style={{
                      fontSize: '10px',
                      fontWeight: 700,
                      color: 'var(--text-muted, #8C8278)',
                      backgroundColor: 'var(--border-subtle, #ECE6DC)',
                      padding: '1px 5px',
                      borderRadius: 4,
                    }}
                  >
                    Scheduled
                  </span>
                )}
              </div>
              <span
                style={{
                  fontSize: '11px',
                  color: 'var(--text-secondary, #5A534D)',
                  marginTop: 2,
                }}
              >
                {tab.sublabel}
              </span>
            </button>
          );
        })}
      </div>

      {/* Election Events Grid */}
      <div style={{ padding: '24px' }}>
        {filteredElections.length === 0 ? (
          <div
            style={{
              padding: '48px 24px',
              textAlign: 'center',
              backgroundColor: 'var(--bg-surface-raised, #F4F0E8)',
              borderRadius: 'var(--radius-sm, 10px)',
              border: '1px dashed var(--border-default, #DED8CE)',
            }}
          >
            <div style={{ fontSize: '15px', fontWeight: 650, color: 'var(--text-primary, #24211F)' }}>
              No election events match your query
            </div>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary, #5A534D)', marginTop: 4 }}>
              Try selecting another election category above or clearing your search term.
            </p>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: 16,
            }}
          >
            {filteredElections.map((election) => {
              const live = getElectionLiveMetrics(election);
              const hasReturns = live.pusReporting > 0;

              return (
                <div
                  key={election.id}
                  style={{
                    border: '1px solid var(--border-default, #DED8CE)',
                    borderRadius: 'var(--radius-sm, 10px)',
                    padding: '18px 20px',
                    backgroundColor: 'var(--bg-surface, #FFFFFF)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 16,
                    transition: 'border-color 150ms ease, box-shadow 150ms ease',
                  }}
                  className="hover:border-stone-400 hover:shadow-sm"
                >
                  <div>
                    {/* Scope & Status Badges */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: 8,
                        marginBottom: 10,
                      }}
                    >
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          letterSpacing: '0.04em',
                          color: 'var(--color-mustard, #C99A27)',
                          backgroundColor: 'var(--bg-surface-raised, #F4F0E8)',
                          padding: '2px 8px',
                          borderRadius: 4,
                          border: '1px solid var(--border-subtle, #ECE6DC)',
                        }}
                      >
                        {election.scope}
                      </span>

                      {hasReturns ? (
                        <VerificationBadge status="ORGANISATION_VERIFIED" size="sm" />
                      ) : (
                        <VerificationBadge status="NO_REPORT_RECEIVED" size="sm" />
                      )}
                    </div>

                    {/* Election Title */}
                    <h3
                      style={{
                        fontSize: '16px',
                        fontWeight: 750,
                        color: 'var(--text-primary, #24211F)',
                        margin: '0 0 6px 0',
                        lineHeight: 1.3,
                      }}
                    >
                      {election.name}
                    </h3>

                    <p
                      style={{
                        fontSize: '12px',
                        color: 'var(--text-secondary, #5A534D)',
                        lineHeight: 1.5,
                        margin: '0 0 14px 0',
                      }}
                    >
                      {election.description}
                    </p>

                    {/* Metrics snapshot or Countdown */}
                    {election.isoDate && !election.isLive ? (
                      <div style={{ marginTop: 10, padding: '10px 14px', borderRadius: 8, backgroundColor: 'var(--bg-surface-raised, #F4F0E8)', border: '1px solid var(--border-subtle, #ECE6DC)' }}>
                        <div style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--color-mustard, #C99A27)', textTransform: 'uppercase', marginBottom: 4 }}>
                          Upcoming Scheduled Election
                        </div>
                        <CountdownTimer targetDate={election.isoDate} compact={true} />
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary, #5A534D)', marginTop: 6 }}>
                          Scheduled: {election.date}
                        </div>
                      </div>
                    ) : (
                      <div
                        style={{
                          backgroundColor: 'var(--bg-surface-raised, #F4F0E8)',
                          borderRadius: 8,
                          padding: '10px 14px',
                          display: 'grid',
                          gridTemplateColumns: '1fr 1fr',
                          gap: 12,
                          border: '1px solid var(--border-subtle, #ECE6DC)',
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted, #8C8278)', fontWeight: 550 }}>
                            Reporting Coverage
                          </div>
                          <div
                            style={{
                              fontSize: '16px',
                              fontWeight: 800,
                              color: 'var(--text-primary, #24211F)',
                              fontFamily: 'var(--font-mono, monospace)',
                              marginTop: 2,
                            }}
                          >
                            {live.coveragePercentage}%
                          </div>
                          <div style={{ fontSize: '10px', color: 'var(--text-secondary, #5A534D)' }}>
                            {live.pusReporting.toLocaleString()} / {live.totalEligible.toLocaleString()} PUs
                          </div>
                        </div>

                        <div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted, #8C8278)', fontWeight: 550 }}>
                            Verified Results
                          </div>
                          <div
                            style={{
                              fontSize: '16px',
                              fontWeight: 800,
                              color: 'var(--color-status-verified, #1F6B38)',
                              fontFamily: 'var(--font-mono, monospace)',
                              marginTop: 2,
                            }}
                          >
                            {live.verifiedResults.toLocaleString()}
                          </div>
                          <div style={{ fontSize: '10px', color: 'var(--text-secondary, #5A534D)' }}>
                            {live.openDiscrepancies > 0 ? `${live.openDiscrepancies} flagged` : 'No flags'}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Footer action */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingTop: 12,
                      borderTop: '1px solid var(--border-subtle, #ECE6DC)',
                      gap: 12,
                    }}
                  >
                    <span style={{ fontSize: '11px', color: 'var(--text-muted, #8C8278)' }}>
                      Date: {election.date}
                    </span>

                    {showExploreButton && (
                      <Link
                        href={`/results?electionId=${election.id}`}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          fontSize: '12px',
                          fontWeight: 700,
                          color: 'var(--color-deep-chocolate, #2A1C16)',
                          textDecoration: 'none',
                        }}
                      >
                        <span>Inspect Race</span>
                        <IconChevronRight size={13} />
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
