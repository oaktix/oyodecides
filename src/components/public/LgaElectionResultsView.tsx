'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PublicHeader } from '@/components/public/PublicHeader';
import { PublicFooter } from '@/components/public/PublicFooter';
import { VerificationBadge } from '@/components/public/VerificationBadge';
import { TrainingBanner } from '@/components/common/TrainingBanner';
import { PollingUnitInspectionModal } from '@/components/public/PollingUnitInspectionModal';
import { DownloadResults } from '@/components/public/DownloadResults';
import { CountdownTimer } from '@/components/common/CountdownTimer';
import { IconArrowLeft, IconChevronRight, IconSearch } from '@/components/common/Icons';
import { OYO_LGAS, OYO_POLLING_UNITS, OYO_WARDS, PUBLIC_ELECTIONS } from '@/data/oyo-data';
import { LGA_PARTY_STANDINGS } from '@/data/authoritative-candidates';
import { useElectionData } from '@/contexts/ElectionDataContext';
import { getElectionResultsHref, resultBelongsToElection } from '@/lib/results/active-election';
import {
  CandidateVoteShare,
  calculateLgaVotes,
  calculatePuVotes,
  calculateWardVotes,
  getPuResultForInspection,
} from '@/lib/results/pu-vote-calculator';
import { PollingUnit, Result } from '@/types';

const CARD: React.CSSProperties = {
  backgroundColor: 'var(--bg-surface, #FFFFFF)',
  border: '1px solid var(--border-subtle, #ECE6DC)',
  borderRadius: 'var(--radius-xl, 24px)',
  overflow: 'hidden',
};
const MONO: React.CSSProperties = { fontFamily: 'var(--font-mono, monospace)' };
const TH: React.CSSProperties = {
  padding: '12px 16px',
  textAlign: 'left',
  fontSize: '11px',
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
  color: 'var(--text-muted, #8C8278)',
  whiteSpace: 'nowrap',
};
const TD: React.CSSProperties = { padding: '14px 16px' };
const RIGHT: React.CSSProperties = { textAlign: 'right' };
const ROW: React.CSSProperties = { borderTop: '1px solid var(--border-subtle, #ECE6DC)' };
const BUTTON: React.CSSProperties = {
  padding: '7px 16px',
  borderRadius: 'var(--radius-pill, 9999px)',
  border: '1px solid var(--border-default, #DED8CE)',
  backgroundColor: 'var(--bg-surface-raised, #F4F0E8)',
  color: 'var(--color-deep-chocolate, #2A1C16)',
  fontSize: '12px',
  fontWeight: 600,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
};

function isVerified(r: Result): boolean {
  return (
    r.verification_level === 'PUBLISHED' ||
    r.verification_level === 'ORGANISATION_REVIEWED' ||
    r.status === 'APPROVED' ||
    r.status === 'SYSTEM_VERIFIED'
  );
}

function isFlagged(r: Result): boolean {
  return r.status === 'CLARIFICATION_REQUIRED' || Boolean(r.has_mathematical_discrepancy);
}

function statusOf(results: Result[]): string {
  if (results.length === 0) return 'NO_REPORT_RECEIVED';
  if (results.some(isFlagged)) return 'DISCREPANCY_DETECTED';
  return results.every(isVerified) ? 'ORGANISATION_VERIFIED' : 'UNDER_REVIEW';
}

function PartyVotes({ parties }: { parties: CandidateVoteShare[] }) {
  const withVotes = parties.filter((p) => p.votes > 0);
  if (withVotes.length === 0) {
    return <span style={{ fontSize: '12px', color: 'var(--text-muted, #8C8278)' }}>Awaiting returns</span>;
  }
  return (
    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
      {withVotes.map((p) => (
        <span
          key={p.partyAcronym}
          style={{
            ...MONO,
            fontSize: '11px',
            fontWeight: 650,
            padding: '2px 7px',
            borderRadius: 4,
            backgroundColor: `${p.partyColour}15`,
            color: p.partyColour,
          }}
        >
          {p.partyAcronym}: {p.votes.toLocaleString()}
        </span>
      ))}
    </div>
  );
}

export function LgaElectionResultsView({ electionId, lgaId }: { electionId: string; lgaId: string }) {
  const router = useRouter();
  const { elections, results: allResults } = useElectionData();
  const [selectedWardId, setSelectedWardId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [inspectedResult, setInspectedResult] = useState<Result | null>(null);

  const election =
    elections.find((e) => e.id === electionId) || PUBLIC_ELECTIONS.find((e) => e.id === electionId)!;
  const lga = OYO_LGAS.find((l) => l.id === lgaId)!;
  const lgaWards = useMemo(() => OYO_WARDS.filter((w) => w.lga_id === lgaId), [lgaId]);
  const lgaPus = useMemo(() => OYO_POLLING_UNITS.filter((p) => p.lga_id === lgaId), [lgaId]);

  // Latest non-rejected return per polling unit, for this election only
  const { results, resultByPu } = useMemo(() => {
    const puIdByKey = new Map<string, string>();
    lgaPus.forEach((p) => {
      puIdByKey.set(p.id, p.id);
      if (p.code) puIdByKey.set(p.code, p.id);
    });
    const byPu = new Map<string, Result>();
    allResults.forEach((r) => {
      const puId = puIdByKey.get(r.polling_unit_id);
      if (!puId || r.status === 'REJECTED' || !resultBelongsToElection(r, electionId)) return;
      if (!byPu.has(puId)) byPu.set(puId, r);
    });
    return { results: Array.from(byPu.values()), resultByPu: byPu };
  }, [allResults, electionId, lgaPus]);

  const lgaVotes = useMemo(
    () => calculateLgaVotes(lga, electionId, lgaPus, LGA_PARTY_STANDINGS, results),
    [lga, electionId, lgaPus, results]
  );
  const wardRows = useMemo(
    () =>
      lgaWards.map((ward) => {
        const pus = lgaPus.filter((p) => p.ward_id === ward.id);
        const wardResults = pus.flatMap((p) => resultByPu.get(p.id) ?? []);
        return {
          ward,
          wardResults,
          votes: calculateWardVotes(ward, electionId, pus, LGA_PARTY_STANDINGS, results),
        };
      }),
    [lgaWards, lgaPus, resultByPu, electionId, results]
  );

  const selectedWard = lgaWards.find((w) => w.id === selectedWardId) || null;
  const query = searchQuery.toLowerCase().trim();
  const matches = (...values: Array<string | null | undefined>) =>
    !query || values.some((v) => v?.toLowerCase().includes(query));
  const visibleWards = wardRows.filter(({ ward }) => matches(ward.name, ward.code));
  const visiblePus = selectedWard
    ? lgaPus.filter((p) => p.ward_id === selectedWard.id && matches(p.name, p.code, p.delimitation_code))
    : [];

  const coverage = lgaPus.length > 0 ? (results.length / lgaPus.length) * 100 : 0;
  const tiles = [
    { label: 'Polling Units', value: lgaPus.length.toLocaleString(), note: `${lgaWards.length} wards` },
    { label: 'PUs Reporting', value: results.length.toLocaleString(), note: `${coverage.toFixed(1)}% coverage` },
    { label: 'Verified Returns', value: results.filter(isVerified).length.toLocaleString(), note: 'Passed review' },
    { label: 'Flagged Returns', value: results.filter(isFlagged).length.toLocaleString(), note: 'Awaiting clarification' },
    { label: 'Valid Votes', value: lgaVotes.validVotes.toLocaleString(), note: `${lgaVotes.invalidVotes.toLocaleString()} rejected` },
  ];

  const openWard = (wardId: string | null) => {
    setSelectedWardId(wardId);
    setSearchQuery('');
  };
  const inspect = (pu: PollingUnit) =>
    setInspectedResult(getPuResultForInspection(pu, election, LGA_PARTY_STANDINGS, results));

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--bg-canvas, #FAF8F2)',
        color: 'var(--text-primary, #24211F)',
        fontFamily: 'var(--font-sans, system-ui, sans-serif)',
      }}
    >
      <PublicHeader />
      <TrainingBanner electionId={electionId} />

      <main style={{ flex: 1, padding: 'clamp(20px, 3vw, 40px) 20px 60px' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 24 }}>
          {/* Header and election switcher */}
          <section style={{ ...CARD, padding: 28 }}>
            <nav
              aria-label="Breadcrumb"
              style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '12px', marginBottom: 16, color: 'var(--text-secondary, #5A534D)' }}
            >
              <Link href="/" style={{ color: 'inherit', textDecoration: 'none' }}>Home</Link>
              <IconChevronRight size={12} />
              <span>LGA Elections</span>
              <IconChevronRight size={12} />
              <strong style={{ color: 'var(--color-deep-chocolate, #2A1C16)' }}>{lga.name}</strong>
            </nav>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 20 }}>
              <div>
                <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--color-mustard, #C99A27)', marginBottom: 8 }}>
                  Local Government Election
                </div>
                <h1 style={{ fontSize: 'clamp(1.75rem, 2.6vw, 2.4rem)', fontWeight: 400, letterSpacing: '-0.025em', lineHeight: 1.15, margin: 0 }}>
                  {election.name}
                </h1>
                <p style={{ fontSize: '13.5px', color: 'var(--text-secondary, #5A534D)', margin: '8px 0 0' }}>
                  {election.date} • {lgaWards.length} wards • {lgaPus.length.toLocaleString()} polling units • Results by party
                </p>
              </div>

              <div style={{ minWidth: 260, maxWidth: '100%' }}>
                <label
                  htmlFor="election-select"
                  style={{ display: 'block', fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted, #8C8278)', marginBottom: 6 }}
                >
                  Switch Election
                </label>
                <select
                  id="election-select"
                  value={electionId}
                  onChange={(e) => router.push(getElectionResultsHref(e.target.value))}
                  style={{ ...BUTTON, width: '100%', height: 44, fontSize: '13px', fontWeight: 500 }}
                >
                  {elections.map((e) => (
                    <option key={e.id} value={e.id}>{e.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {election.isoDate && (
            <CountdownTimer targetDate={election.isoDate} title={`Countdown to ${election.name}`} compact />
          )}

          <DownloadResults electionId={electionId} />

          {/* Coverage */}
          <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 16 }}>
            {tiles.map((t) => (
              <div key={t.label} style={{ ...CARD, padding: '20px 22px' }}>
                <div style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: 'var(--text-muted, #8C8278)' }}>{t.label}</div>
                <div style={{ ...MONO, fontSize: '26px', fontWeight: 600, marginTop: 6 }}>{t.value}</div>
                <div style={{ fontSize: '11.5px', color: 'var(--text-secondary, #5A534D)', marginTop: 4 }}>{t.note}</div>
              </div>
            ))}
          </section>

          {/* Party standings */}
          <section style={CARD}>
            <div style={{ padding: '22px 28px', backgroundColor: 'var(--bg-surface-raised, #F4F0E8)' }}>
              <h2 style={{ fontSize: '19px', fontWeight: 500, margin: 0 }}>Party Standings</h2>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary, #5A534D)', margin: '4px 0 0' }}>
                {results.length === 0
                  ? 'No returns received yet. Party totals will appear as polling units report.'
                  : `Totals from ${results.length.toLocaleString()} of ${lgaPus.length.toLocaleString()} polling units, including returns still under review. This is not an official declaration.`}
              </p>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr>
                    <th style={TH}>Party</th>
                    <th style={{ ...TH, ...RIGHT }}>Votes</th>
                    <th style={{ ...TH, ...RIGHT }}>Share</th>
                    <th style={{ ...TH, width: '30%' }} aria-label="Vote share bar" />
                  </tr>
                </thead>
                <tbody>
                  {lgaVotes.candidateTotals.map((p) => (
                    <tr key={p.partyAcronym} style={ROW}>
                      <td style={TD}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <span
                            style={{
                              ...MONO,
                              minWidth: 52,
                              padding: '4px 8px',
                              borderRadius: 6,
                              textAlign: 'center',
                              fontSize: '11.5px',
                              fontWeight: 700,
                              color: '#FFFFFF',
                              backgroundColor: p.partyColour,
                            }}
                          >
                            {p.partyAcronym}
                          </span>
                          <span style={{ fontWeight: 600 }}>{p.partyName}</span>
                        </div>
                      </td>
                      <td style={{ ...TD, ...RIGHT, ...MONO, fontWeight: 700 }}>{p.votes.toLocaleString()}</td>
                      <td style={{ ...TD, ...RIGHT, ...MONO }}>{p.sharePercentage.toFixed(1)}%</td>
                      <td style={TD}>
                        <div style={{ height: 6, minWidth: 80, borderRadius: 3, overflow: 'hidden', backgroundColor: 'var(--border-subtle, #ECE6DC)' }}>
                          <div style={{ width: `${Math.min(100, p.sharePercentage)}%`, height: '100%', backgroundColor: p.partyColour }} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Ward and polling unit drill-down */}
          <section style={CARD}>
            <div
              style={{
                padding: '22px 28px',
                backgroundColor: 'var(--bg-surface-raised, #F4F0E8)',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16,
              }}
            >
              <div>
                {selectedWard && (
                  <button type="button" onClick={() => openWard(null)} style={{ ...BUTTON, display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
                    <IconArrowLeft size={13} /> All {lga.name} wards
                  </button>
                )}
                <h2 style={{ fontSize: '19px', fontWeight: 500, margin: 0 }}>
                  {selectedWard ? `Polling Units in ${selectedWard.name}` : `Wards in ${lga.name}`}
                </h2>
              </div>
              <div style={{ position: 'relative' }}>
                <IconSearch size={14} style={{ position: 'absolute', left: 14, top: 13, color: 'var(--text-muted, #8C8278)' }} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={selectedWard ? 'Search PU name or code...' : 'Search ward...'}
                  aria-label={selectedWard ? 'Search polling units' : 'Search wards'}
                  style={{ ...BUTTON, height: 40, width: 240, paddingLeft: 38, fontWeight: 400, cursor: 'text', backgroundColor: 'var(--bg-surface, #FFFFFF)' }}
                />
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr>
                    <th style={TH}>{selectedWard ? 'Polling Unit' : 'Ward'}</th>
                    <th style={{ ...TH, ...RIGHT }}>{selectedWard ? 'Accredited' : 'PUs Reporting'}</th>
                    <th style={{ ...TH, ...RIGHT }}>Valid Votes</th>
                    <th style={TH}>Votes by Party</th>
                    <th style={TH}>Status</th>
                    <th style={{ ...TH, ...RIGHT }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedWard
                    ? visiblePus.map((pu) => {
                        const votes = calculatePuVotes(pu, electionId, LGA_PARTY_STANDINGS, results);
                        const result = resultByPu.get(pu.id);
                        return (
                          <tr key={pu.id} style={ROW}>
                            <td style={TD}>
                              <div style={{ fontWeight: 650 }}>{pu.name}</div>
                              <div style={{ ...MONO, fontSize: '11px', color: 'var(--text-muted, #8C8278)' }}>{pu.code}</div>
                            </td>
                            <td style={{ ...TD, ...RIGHT, ...MONO }}>{votes.accreditedVoters.toLocaleString()}</td>
                            <td style={{ ...TD, ...RIGHT, ...MONO, fontWeight: 700 }}>{votes.validVotes.toLocaleString()}</td>
                            <td style={TD}><PartyVotes parties={votes.candidateVotes} /></td>
                            <td style={TD}><VerificationBadge status={statusOf(result ? [result] : [])} size="sm" /></td>
                            <td style={{ ...TD, ...RIGHT }}>
                              <button type="button" onClick={() => inspect(pu)} style={BUTTON}>Inspect Form EC8A</button>
                            </td>
                          </tr>
                        );
                      })
                    : visibleWards.map(({ ward, wardResults, votes }) => (
                        <tr key={ward.id} style={ROW}>
                          <td style={TD}>
                            <div style={{ fontWeight: 650 }}>{ward.name}</div>
                            <div style={{ ...MONO, fontSize: '11px', color: 'var(--text-muted, #8C8278)' }}>{ward.code}</div>
                          </td>
                          <td style={{ ...TD, ...RIGHT, ...MONO }}>{wardResults.length} / {votes.totalPUs}</td>
                          <td style={{ ...TD, ...RIGHT, ...MONO, fontWeight: 700 }}>{votes.validVotes.toLocaleString()}</td>
                          <td style={TD}><PartyVotes parties={votes.topParties} /></td>
                          <td style={TD}><VerificationBadge status={statusOf(wardResults)} size="sm" /></td>
                          <td style={{ ...TD, ...RIGHT }}>
                            <button type="button" onClick={() => openWard(ward.id)} style={BUTTON}>View Polling Units</button>
                          </td>
                        </tr>
                      ))}
                  {(selectedWard ? visiblePus : visibleWards).length === 0 && (
                    <tr style={ROW}>
                      <td colSpan={6} style={{ padding: 32, textAlign: 'center', color: 'var(--text-secondary, #5A534D)' }}>
                        Nothing matches your search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>

      <PublicFooter />

      {inspectedResult && (
        <PollingUnitInspectionModal result={inspectedResult} onClose={() => setInspectedResult(null)} />
      )}
    </div>
  );
}
