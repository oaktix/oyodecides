'use client';

import React, { useState, useMemo } from 'react';
import { Result, UserRole } from '@/types';
import { OYO_LGAS, OYO_WARDS, OYO_POLLING_UNITS, MOCK_PARTIES } from '@/data/oyo-data';
import { AUTHORITATIVE_PARTIES, contestingParties } from '@/data/authoritative-candidates';
import { normalizeElectionId } from '@/lib/results/active-election';
import { useElectionData } from '@/contexts/ElectionDataContext';
import { broadcastLiveEvent } from '@/lib/sync/live-sync';
import { CameraUpload } from '@/components/common/CameraUpload';
import { EmptyState } from '@/components/common/EmptyState';
import {
  IconSearch,
  IconAlertTriangle,
  IconFileText,
  IconChevronRight,
  IconShield,
  IconClock,
  IconX,
} from '@/components/common/Icons';

// One entry per party acronym, so a party is never added twice under different IDs
const PARTY_CHOICES = AUTHORITATIVE_PARTIES.filter(
  (p, i, all) => all.findIndex((q) => q.abbreviation === p.abbreviation) === i,
);

/** Acronym for a party ID as stored on a result (e.g. "party-apm" -> "APM") */
function acronymForPartyId(partyId: string): string {
  const known = PARTY_CHOICES.find((p) => p.id === partyId) ?? MOCK_PARTIES.find((p) => p.id === partyId);
  return known?.abbreviation ?? partyId.replace(/^party-/i, '').toUpperCase();
}

function lgaNameForId(lgaId?: string | null): string {
  if (!lgaId || lgaId === 'all') return 'All LGAs';
  return OYO_LGAS.find((l) => l.id === lgaId)?.name || 'Unknown LGA';
}

function wardNameForId(wardId?: string | null): string {
  if (!wardId) return 'Unassigned';
  return OYO_WARDS.find((w) => w.id === wardId)?.name || 'Unknown Ward';
}

function pollingUnitForId(puId?: string | null, pollingUnits: { id: string; name: string; code: string | null; delimitation_code: string | null; lga_id?: string | null }[] = []) {
  if (!puId) return null;
  return pollingUnits.find((p) => p.id === puId) || null;
}

function hasMathMismatch(r: Result): boolean {
  if (r.verification_level === 'PUBLISHED' || r.status === 'PUBLISHED') return false;
  if (r.has_mathematical_discrepancy) return true;
  const accredited = r.accredited_voters || 0;
  const totalCast = r.total_votes_cast || 0;
  const valid = r.valid_votes || 0;
  const invalid = r.invalid_votes || 0;
  // Fewer votes than accredited is normal (voters can leave without voting); more is not
  return accredited <= 0 || totalCast > accredited || valid + invalid !== totalCast;
}

interface ReviewerCorrectionsViewProps {
  currentRole?: UserRole;
  assignedLgaId?: string;
  assignedLgaName?: string;
}

export function ReviewerCorrectionsView({
  assignedLgaId,
  assignedLgaName,
}: ReviewerCorrectionsViewProps = {}) {
  const { results, pollingUnits, addResult } = useElectionData();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedResult, setSelectedResult] = useState<Result | null>(null);
  const [correctionModalOpen, setCorrectionModalOpen] = useState(false);
  const [formValues, setFormValues] = useState<{
    accredited_voters: number;
    valid_votes: number;
    invalid_votes: number;
    total_votes_cast: number;
    party_votes: Record<string, number>;
    reviewer_notes: string;
    ec8aUrl: string | null;
  } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [addPartyId, setAddPartyId] = useState('');

  const resolvedLgaName = assignedLgaName || lgaNameForId(assignedLgaId);

  // Results needing correction: CLARIFICATION_REQUIRED, escalated, or stale pending results
  const correctionCandidates = useMemo(() => {
    return results.filter((r) => {
      const resolvedLgaId = resolveResultLgaId(r);
      if (assignedLgaId && assignedLgaId !== 'all' && resolvedLgaId !== assignedLgaId) return false;
      // Include results awaiting agent response or requiring correction
      return (
        r.status === 'CLARIFICATION_REQUIRED' ||
        r.status === 'SUBMITTED' ||
        r.clarification_escalated_at ||
        hasMathMismatch(r)
      );
    });
  }, [results, assignedLgaId]);

  const filteredResults = useMemo(() => {
    if (!searchTerm.trim()) return correctionCandidates;
    const q = searchTerm.toLowerCase().trim();
    return correctionCandidates.filter((r) => {
      const puName = r.polling_unit?.name?.toLowerCase() || '';
      const puCode = (r.polling_unit?.delimitation_code || r.polling_unit?.code || '').toLowerCase();
      return puName.includes(q) || puCode.includes(q);
    });
  }, [correctionCandidates, searchTerm]);

  // Helper to resolve LGA id for a result
  function resolveResultLgaId(r: Result): string | undefined {
    if (r.polling_unit?.lga_id) return r.polling_unit.lga_id;
    const puCode = (r.polling_unit?.delimitation_code || r.polling_unit?.code || '').replace(/[\s_]/g, '-').toLowerCase();
    const matched = OYO_POLLING_UNITS.find(
      (p) =>
        p.id === r.polling_unit_id ||
        (puCode && (p.delimitation_code?.toLowerCase().replace(/[\s_]/g, '-') === puCode || p.code?.toLowerCase().replace(/[\s_]/g, '-') === puCode)),
    );
    return matched?.lga_id;
  }

  const openCorrection = (result: Result) => {
    setSelectedResult(result);
    const entries = result.entries || [];
    const partyVotes: Record<string, number> = {};
    entries.forEach((e) => {
      partyVotes[e.party_id] = e.votes;
    });
    setFormValues({
      accredited_voters: result.accredited_voters || 0,
      valid_votes: result.valid_votes || 0,
      invalid_votes: result.invalid_votes || 0,
      total_votes_cast: result.total_votes_cast || 0,
      party_votes: partyVotes,
      reviewer_notes: result.reviewer_notes || '',
      ec8aUrl: result.result_sheet_url || null,
    });
    setCorrectionModalOpen(true);
  };

  const handleSaveCorrection = async () => {
    if (!selectedResult || !formValues) return;
    setIsSaving(true);

    try {
      const nextRevisionNumber = (selectedResult.revision_number || 1) + 1;

      const correctedResult: Result = {
        ...selectedResult,
        id: `res-corr-${Date.now()}-${selectedResult.polling_unit_id}`,
        idempotency_key: `idem-corr-${Date.now()}`,
        accredited_voters: formValues.accredited_voters,
        valid_votes: formValues.valid_votes,
        invalid_votes: formValues.invalid_votes,
        total_votes_cast: formValues.total_votes_cast,
        result_sheet_url: formValues.ec8aUrl || selectedResult.result_sheet_url || null,
        reviewer_notes: formValues.reviewer_notes || null,
        reviewed_by: 'Review Desk (Correction)',
        reviewed_at: new Date().toISOString(),
        verification_level: 'AGENT_REPORTED',
        status: 'SUBMITTED',
        has_mathematical_discrepancy: hasMathMismatch({
          ...selectedResult,
          accredited_voters: formValues.accredited_voters,
          valid_votes: formValues.valid_votes,
          invalid_votes: formValues.invalid_votes,
          total_votes_cast: formValues.total_votes_cast,
        }),
        discrepancy_explanation: null,
        revision_number: nextRevisionNumber,
        is_latest_revision: true,
        previous_revision_id: selectedResult.id,
        updated_at: new Date().toISOString(),
      } as unknown as Result;

      const error = await addResult({
        ...correctedResult,
        entries: Object.entries(formValues.party_votes).map(([party_id, votes]) => ({
          id: `${correctedResult.id}-${party_id}`,
          result_id: correctedResult.id,
          party_id,
          candidate_id: '',
          votes,
          created_at: correctedResult.updated_at,
        })),
      });
      if (error) {
        window.alert(`The correction was not saved: ${error}`);
        setIsSaving(false);
        return;
      }

      broadcastLiveEvent('RESULT_CORRECTED', {
        resultId: correctedResult.id,
        originalResultId: selectedResult.id,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });

      setCorrectionModalOpen(false);
      setSelectedResult(null);
      setFormValues(null);
      setIsSaving(false);

    } catch (err) {
      console.error('Correction save error:', err);
      setIsSaving(false);
    }
  };

  if (filteredResults.length === 0) {
    return (
      <EmptyState
        title="No Results Requiring Correction"
        description={`There are currently no polling unit results needing correction for ${resolvedLgaName}. Results awaiting agent clarification, escalated results, or results with math discrepancies will appear here.`}
      />
    );
  }

  return (
    <div style={{ maxWidth: 1440, margin: '0 auto', width: '100%', padding: '0 0 var(--space-12) 0' }}>
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4" style={{ marginBottom: 'var(--space-6)' }}>
        <div>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 12px',
              borderRadius: 9999,
              backgroundColor: 'rgba(220, 38, 38, 0.1)',
              border: '1px solid rgba(220, 38, 38, 0.2)',
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: '#B45309',
              marginBottom: 10,
            }}
          >
            <IconShield size={13} />
            Result Corrections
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
            Correct Results &mdash; {resolvedLgaName}
          </h1>
          <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-secondary)', maxWidth: 740, lineHeight: 1.5 }}>
            Correct polling unit results that require agent response, were escalated, or contain math
            discrepancies. Edit figures, re-upload Form EC8A, and return the return to pending audit.
          </p>
        </div>

        <div className="flex items-center gap-2" style={{ alignSelf: 'center' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              height: 38,
              padding: '0 16px',
              borderRadius: 9999,
              backgroundColor: '#FFFFFF',
              border: '1px solid #ECE6DC',
              color: 'var(--text-primary, #24211F)',
              fontSize: '12.5px',
              fontWeight: 600,
              boxShadow: 'var(--shadow-purity-card)',
            }}
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                backgroundColor: '#DC2626',
                boxShadow: '0 0 0 3px rgba(220, 38, 38, 0.2)',
              }}
            />
            <span>Review Desk &rarr; Corrections</span>
          </div>
        </div>
      </div>

      {/* Stat Strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 16,
          marginBottom: 'var(--space-6)',
        }}
      >
        <div className="purity-stat-card">
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
              Needs Correction
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#B45309', marginTop: 4, letterSpacing: '-0.02em' }}>
              {filteredResults.length}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
              Awaiting reviewer action
            </div>
          </div>
          <div className="purity-icon-box" style={{ backgroundColor: 'rgba(180, 83, 9, 0.1)', color: '#B45309' }}>
            <IconAlertTriangle size={20} />
          </div>
        </div>
        <div className="purity-stat-card">
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
              Escalated
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#DC2626', marginTop: 4, letterSpacing: '-0.02em' }}>
              {filteredResults.filter((r) => r.clarification_escalated_at).length}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
              No agent response within 10 mins
            </div>
          </div>
          <div className="purity-icon-box" style={{ backgroundColor: 'rgba(220, 38, 38, 0.1)', color: '#DC2626' }}>
            <IconClock size={20} />
          </div>
        </div>
        <div className="purity-stat-card">
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
              Math Discrepancies
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#DC2626', marginTop: 4, letterSpacing: '-0.02em' }}>
              {filteredResults.filter((r) => hasMathMismatch(r)).length}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
              Arithmetic imbalance flagged
            </div>
          </div>
          <div className="purity-icon-box" style={{ backgroundColor: 'rgba(220, 38, 38, 0.1)', color: '#DC2626' }}>
            <IconFileText size={20} />
          </div>
        </div>
      </div>

      {/* Search bar */}
      <div
        style={{
          position: 'relative',
          flex: 1,
          minWidth: 260,
          marginBottom: 'var(--space-6)',
        }}
      >
        <IconSearch
          size={16}
          style={{
            position: 'absolute',
            left: 14,
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--text-muted)',
          }}
        />
        <input
          type="text"
          placeholder="Search polling unit name or code..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{
            width: '100%',
            height: 40,
            paddingLeft: 40,
            paddingRight: 16,
            borderRadius: 'var(--radius-purity-pill, 15px)',
            border: '1px solid #ECE6DC',
            backgroundColor: '#FFFFFF',
            fontSize: '13px',
            outline: 'none',
            boxShadow: 'var(--shadow-purity-card)',
          }}
        />
      </div>

      {/* Corrections Table */}
      <div
        style={{
          borderRadius: 'var(--radius-purity-card, 20px)',
          border: '1px solid #ECE6DC',
          boxShadow: 'var(--shadow-purity-card)',
          overflow: 'hidden',
          backgroundColor: '#FFFFFF',
        }}
      >
        <table className="table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ backgroundColor: '#FAF8F2', borderBottom: '1px solid #ECE6DC' }}>
              <th style={{ padding: '10px 14px', textAlign: 'left', fontWeight: 700, color: 'var(--text-muted)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Polling Unit
              </th>
              <th style={{ padding: '10px 14px', textAlign: 'left', fontWeight: 700, color: 'var(--text-muted)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Agent
              </th>
              <th style={{ padding: '10px 14px', textAlign: 'center', fontWeight: 700, color: 'var(--text-muted)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Reason
              </th>
              <th style={{ padding: '10px 14px', textAlign: 'center', fontWeight: 700, color: 'var(--text-muted)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Figures
              </th>
              <th style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 700, color: 'var(--text-muted)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredResults.map((r) => {
              const pu = pollingUnitForId(r.polling_unit_id, pollingUnits || []);
              const ward = wardNameForId(r.polling_unit?.ward_id);
              const reason =
                r.clarification_escalated_at
                  ? 'Escalated: no agent response'
                  : r.status === 'CLARIFICATION_REQUIRED'
                    ? 'Clarification requested'
                    : hasMathMismatch(r)
                      ? 'Math discrepancy'
                      : 'Pending review';
              const isEscalated = Boolean(r.clarification_escalated_at);
              return (
                <tr key={r.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                  <td style={{ padding: '12px 14px', verticalAlign: 'middle' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: '50%',
                          background: 'rgba(220, 38, 38, 0.08)',
                          border: '1px solid #FECACA',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 800,
                          color: '#DC2626',
                          fontSize: '12px',
                        }}
                      >
                        PU
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '13.5px' }}>
                          {pu?.name || 'Polling Unit'}
                        </div>
                        <div className="font-mono text-muted" style={{ fontSize: '11px' }}>
                          {pu?.delimitation_code || pu?.code || '—'} &bull; {ward}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: '12px 14px', verticalAlign: 'middle' }}>
                    <div style={{ fontSize: '12.5px', color: 'var(--text-primary)', fontWeight: 600 }}>
                      {r.agent?.full_name || 'Field Agent'}
                    </div>
                    <div className="font-mono text-muted" style={{ fontSize: '11px' }}>
                      {r.agent_phone || '—'}
                    </div>
                  </td>
                  <td style={{ padding: '12px 14px', verticalAlign: 'middle', textAlign: 'center' }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        padding: '3px 10px',
                        borderRadius: 9999,
                        background: isEscalated ? '#FEF2F2' : '#FEF3C7',
                        border: `1px solid ${isEscalated ? '#FECACA' : '#FCD34D'}`,
                        color: isEscalated ? '#991B1B' : '#92400E',
                        fontSize: '10.5px',
                        fontWeight: 700,
                      }}
                    >
                      {isEscalated ? <IconClock size={10} style={{ marginRight: 2 }} /> : <IconAlertTriangle size={10} style={{ marginRight: 2 }} />}
                      {reason}
                    </span>
                  </td>
                  <td style={{ padding: '12px 14px', verticalAlign: 'middle', textAlign: 'center' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2, alignItems: 'center' }}>
                      <span className="font-mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        Accredited: {r.accredited_voters || '—'}
                      </span>
                      <span className="font-mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        Valid: {r.valid_votes || '—'} &bull; Invalid: {r.invalid_votes || '—'}
                      </span>
                      <span className="font-mono" style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700 }}>
                        Total: {r.total_votes_cast || '—'}
                      </span>
                    </div>
                  </td>
                  <td style={{ padding: '12px 14px', verticalAlign: 'middle', textAlign: 'right' }}>
                    <button
                      type="button"
                      onClick={() => openCorrection(r)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '6px 14px',
                        borderRadius: 9999,
                        backgroundColor: '#FEF2F2',
                        border: '1px solid #FECACA',
                        color: '#DC2626',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      <IconChevronRight size={12} />
                      <span>Correct</span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Correction Modal */}
      {correctionModalOpen && selectedResult && formValues && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10030,
            backgroundColor: 'rgba(0,0,0,0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={() => setCorrectionModalOpen(false)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 24,
              maxWidth: 720,
              width: '100%',
              maxHeight: '92vh',
              overflowY: 'auto',
              boxShadow: '0 24px 60px rgba(0,0,0,0.25)',
              padding: '24px clamp(16px, 4vw, 28px)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20 }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: '#B45309', marginBottom: 6 }}>
                  Correct Polling Unit Result
                </div>
                <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
                  {selectedResult.polling_unit?.name || 'PU Result'}
                </h2>
                <div className="font-mono text-muted" style={{ fontSize: 12, marginTop: 2 }}>
                  {selectedResult.polling_unit?.delimitation_code || selectedResult.polling_unit?.code}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCorrectionModalOpen(false)}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 9999,
                  border: '1px solid #ECE6DC',
                  backgroundColor: '#FAF8F2',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <IconX size={16} />
              </button>
            </div>

            {/* Original figures reference */}
            <div style={{ backgroundColor: '#F8FAFC', borderRadius: 12, border: '1px solid #ECE6DC', padding: 14, marginBottom: 20 }}>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 10 }}>
                Original Submitted Figures
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
                <div>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Accredited</div>
                  <div className="font-mono" style={{ fontSize: 14, fontWeight: 700 }}>{selectedResult.accredited_voters || '—'}</div>
                </div>
                <div>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Valid</div>
                  <div className="font-mono" style={{ fontSize: 14, fontWeight: 700 }}>{selectedResult.valid_votes || '—'}</div>
                </div>
                <div>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Invalid</div>
                  <div className="font-mono" style={{ fontSize: 14, fontWeight: 700 }}>{selectedResult.invalid_votes || '—'}</div>
                </div>
                <div>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Total Cast</div>
                  <div className="font-mono" style={{ fontSize: 14, fontWeight: 700 }}>{selectedResult.total_votes_cast || '—'}</div>
                </div>
              </div>
            </div>

            {/* Correction Form */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 10 }}>
                Corrected Figures
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14 }}>
                <div>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>Accredited Voters (BVAS)</div>
                  <input
                    type="number"
                    value={formValues.accredited_voters}
                    onChange={(e) => setFormValues({ ...formValues, accredited_voters: Number(e.target.value) || 0 })}
                    style={{
                      width: '100%',
                      height: 40,
                      padding: '0 12px',
                      borderRadius: 12,
                      border: '1px solid #ECE6DC',
                      fontSize: 13,
                      outline: 'none',
                    }}
                  />
                </div>
                <div>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>Valid Votes</div>
                  <input
                    type="number"
                    value={formValues.valid_votes}
                    onChange={(e) => setFormValues({ ...formValues, valid_votes: Number(e.target.value) || 0 })}
                    style={{
                      width: '100%',
                      height: 40,
                      padding: '0 12px',
                      borderRadius: 12,
                      border: '1px solid #ECE6DC',
                      fontSize: 13,
                      outline: 'none',
                    }}
                  />
                </div>
                <div>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>Invalid Votes</div>
                  <input
                    type="number"
                    value={formValues.invalid_votes}
                    onChange={(e) => setFormValues({ ...formValues, invalid_votes: Number(e.target.value) || 0 })}
                    style={{
                      width: '100%',
                      height: 40,
                      padding: '0 12px',
                      borderRadius: 12,
                      border: '1px solid #ECE6DC',
                      fontSize: 13,
                      outline: 'none',
                    }}
                  />
                </div>
                <div>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>Total Votes Cast</div>
                  <input
                    type="number"
                    value={formValues.total_votes_cast}
                    onChange={(e) => setFormValues({ ...formValues, total_votes_cast: Number(e.target.value) || 0 })}
                    style={{
                      width: '100%',
                      height: 40,
                      padding: '0 12px',
                      borderRadius: 12,
                      border: '1px solid #ECE6DC',
                      fontSize: 13,
                      outline: 'none',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Party votes */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 10 }}>
                Party Vote Breakdown
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
                {Object.entries(formValues.party_votes).map(([partyId, votes]) => {
                  const party = MOCK_PARTIES.find((p) => p.id === partyId || p.abbreviation.toLowerCase() === partyId.toLowerCase());
                  const acronym = acronymForPartyId(partyId);
                  return (
                    <div key={partyId} style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#FAF8F2', padding: '10px 12px', borderRadius: 10, border: '1px solid #ECE6DC' }}>
                      <span
                        style={{
                          padding: '2px 6px',
                          borderRadius: 4,
                          backgroundColor: party?.colour || '#1e40af',
                          color: '#FFFFFF',
                          fontSize: 10,
                          fontWeight: 700,
                        }}
                      >
                        {party?.abbreviation || acronym}
                      </span>
                      <input
                        type="number"
                        min={0}
                        value={votes}
                        onChange={(e) =>
                          setFormValues({
                            ...formValues,
                            party_votes: { ...formValues.party_votes, [partyId]: Number(e.target.value) || 0 },
                          })
                        }
                        style={{
                          flex: 1,
                          height: 36,
                          padding: '0 10px',
                          borderRadius: 8,
                          border: '1px solid #ECE6DC',
                          fontSize: 13,
                          outline: 'none',
                        }}
                      />
                    </div>
                  );
                })}
              </div>

              {/* Add a party whose count was never submitted */}
              {(() => {
                const present = new Set(Object.keys(formValues.party_votes).map(acronymForPartyId));
                const missing = PARTY_CHOICES.filter(
                  (p) =>
                    !present.has(p.abbreviation) &&
                    contestingParties(normalizeElectionId(selectedResult.election_id)).includes(p.abbreviation),
                );
                if (missing.length === 0) return null;
                return (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
                    <select
                      value={addPartyId}
                      onChange={(e) => setAddPartyId(e.target.value)}
                      style={{ height: 36, padding: '0 10px', borderRadius: 8, border: '1px solid #ECE6DC', fontSize: 13, background: '#FFFFFF' }}
                    >
                      <option value="">Add a missing party...</option>
                      {missing.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.abbreviation} - {p.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!addPartyId}
                      onClick={() => {
                        if (!addPartyId) return;
                        setFormValues({
                          ...formValues,
                          party_votes: { ...formValues.party_votes, [addPartyId]: 0 },
                        });
                        setAddPartyId('');
                      }}
                      style={{
                        height: 36,
                        padding: '0 14px',
                        borderRadius: 9999,
                        border: 'none',
                        backgroundColor: 'var(--color-primary, #2A1C16)',
                        color: '#FAF8F2',
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: addPartyId ? 'pointer' : 'not-allowed',
                        opacity: addPartyId ? 1 : 0.5,
                      }}
                    >
                      Add party
                    </button>
                  </div>
                );
              })()}
            </div>

            {/* EC8A Upload */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 10 }}>
                Form EC8A Photographic Evidence (Re-upload)
              </div>
              <CameraUpload
                onUploadComplete={(url) => {
                  setFormValues({ ...formValues, ec8aUrl: url });
                }}
                initialImageUrl={formValues.ec8aUrl || selectedResult.result_sheet_url || null}
                label="Capture Corrected Form EC8A"
                helperText="Re-capture the corrected Form EC8A sheet live. This becomes the authoritative evidence for this revision."
                folder="oyo_corrections"
                required
                buttonText="Take Corrected EC8A Photo"
              />
            </div>

            {/* Reviewer notes */}
            <div style={{ marginBottom: 24 }}>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 8 }}>
                Reviewer Correction Notes
              </div>
              <textarea
                rows={3}
                placeholder="Explain why this result is being corrected..."
                value={formValues.reviewer_notes}
                onChange={(e) => setFormValues({ ...formValues, reviewer_notes: e.target.value })}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: 12,
                  border: '1px solid #ECE6DC',
                  fontSize: 13,
                  outline: 'none',
                  resize: 'vertical',
                }}
              />
            </div>

            {/* Footer actions */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                onClick={() => setCorrectionModalOpen(false)}
                style={{
                  height: 42,
                  padding: '0 20px',
                  borderRadius: 9999,
                  backgroundColor: '#FAF8F2',
                  border: '1px solid #ECE6DC',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveCorrection}
                disabled={isSaving}
                style={{
                  height: 42,
                  padding: '0 24px',
                  borderRadius: 9999,
                  backgroundColor: '#DC2626',
                  border: 'none',
                  color: '#FFFFFF',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: isSaving ? 'not-allowed' : 'pointer',
                  opacity: isSaving ? 0.7 : 1,
                }}
              >
                {isSaving ? 'Saving Correction...' : 'Save Correction'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
