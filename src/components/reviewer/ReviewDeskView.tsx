'use client';

import React, { useState, useId } from 'react';
import { createPortal } from 'react-dom';
import { Result, UserRole } from '@/types';
import { DEFAULT_LGA, OYO_LGAS, OYO_WARDS, OYO_POLLING_UNITS } from '@/data/oyo-data';
import { useElectionData } from '@/contexts/ElectionDataContext';
import { contestingParties } from '@/data/authoritative-candidates';
import { ELECTION_SCOPES, getCurrentScope, getElectionId, getElectionTitle, normalizeElectionId } from '@/lib/results/active-election';
import { SupabaseDataService } from '@/lib/supabase/data-service';
import { broadcastLiveEvent } from '@/lib/sync/live-sync';
import {
  IconEye,
  IconCheck,
  IconAlertTriangle,
  IconFileText,
  IconSearch,
  IconClock,
  IconChevronDown,
  IconChevronUp,
  IconRefresh,
  IconCheckCircle,
  IconArrowUpRight,
  IconX,
  IconShield,
  IconLock,
  IconMessageSquare,
  IconCamera,
} from '@/components/common/Icons';
import { EmptyState } from '@/components/common/EmptyState';
import { EvidencePanel } from './EvidencePanel';
import { InputterReviews } from './InputterReviews';

const COMMON_REJECTION_REASONS = [
  'Form EC8A photograph is blurry or illegible',
  'Total votes cast exceeds BVAS accredited voters count (Over-voting)',
  'Candidate tally arithmetic does not sum to valid votes',
  'Physical Form EC8A sheet lacks required INEC stamp or signature',
  'Mismatched polling unit delimitation code on physical sheet',
];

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

export function ReviewDeskView({
  assignedLgaId,
  currentRole,
}: {
  assignedLgaId?: string;
  currentRole?: UserRole;
} = {}) {
  const { results, updateResult, addResult, parties, candidatesMap, modes, refreshResults } = useElectionData();
  const fileInputId = useId();
  // A reviewer covering 'all' LGAs is not limited to one
  const isLgaLockedReviewer = currentRole === 'REVIEWER' && Boolean(assignedLgaId) && assignedLgaId !== 'all';
  const assignedLgaName = assignedLgaId ? OYO_LGAS.find((l) => l.id === assignedLgaId)?.name : undefined;

  // Lookup helpers for party/candidate names on result entries (joined fields are
  // not always populated on stored results, so resolve from context data)
  const findParty = (partyId?: string | null) => {
    if (!partyId) return undefined;
    return (
      parties.find((p) => p.id === partyId) ||
      parties.find((p) => p.abbreviation?.toLowerCase() === partyId.toLowerCase().replace('party-', ''))
    );
  };
  const findCandidate = (electionId: string | null | undefined, candidateId?: string | null, partyAbbreviation?: string | null) => {
    const electionCandidates = candidatesMap[normalizeElectionId(electionId)] || [];
    if (candidateId) {
      const byId = electionCandidates.find((c) => c.id === candidateId);
      if (byId) return byId;
    }
    if (partyAbbreviation) {
      // Each party has exactly one candidate in an election; match by acronym
      return electionCandidates.find((c) => c.partyAcronym?.toLowerCase() === partyAbbreviation.toLowerCase());
    }
    return undefined;
  };

  // Tab State
  const [activeTab, setActiveTab] = useState<'ALL' | 'PENDING' | 'CLARIFICATION' | 'DISCREPANCY' | 'REJECTED' | 'CERTIFIED' | 'NO_FORM'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLgaFilter, setSelectedLgaFilter] = useState('ALL');
  const [expandedResultId, setExpandedResultId] = useState<string | null>(null);

  // Modal / Drawer state for Form EC8A inspection
  const [viewImageResult, setViewImageResult] = useState<Result | null>(null);
  const [imageZoom, setImageZoom] = useState(1);
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  // Detailed Dual-Audit Drawer state
  const [inspectedResult, setInspectedResult] = useState<Result | null>(null);

  // Rejection / Clarification modal state
  const [rejectionModalResult, setRejectionModalResult] = useState<Result | null>(null);
  const [rejectionReason, setRejectionReason] = useState(COMMON_REJECTION_REASONS[0]);
  const [rejectionNotes, setRejectionNotes] = useState('');

  // Toast notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Manual Result Entry modal state (for results reported manually, with optional/deferred Form EC8A)
  const [isManualEntryOpen, setIsManualEntryOpen] = useState(false);
  const [manualLgaId, setManualLgaId] = useState<string>(isLgaLockedReviewer ? assignedLgaId! : DEFAULT_LGA.id);
  const [manualWardId, setManualWardId] = useState<string>(() => {
    const firstWard = OYO_WARDS.find((w) => w.lga_id === (isLgaLockedReviewer ? assignedLgaId : DEFAULT_LGA.id));
    return firstWard?.id || OYO_WARDS[0].id;
  });
  const [manualPuId, setManualPuId] = useState<string>(() => {
    const firstWard = OYO_WARDS.find((w) => w.lga_id === (isLgaLockedReviewer ? assignedLgaId : DEFAULT_LGA.id));
    const firstPu = OYO_POLLING_UNITS.find((p) => p.ward_id === firstWard?.id);
    return firstPu?.id || OYO_POLLING_UNITS[0].id;
  });
  const [manualBvas, setManualBvas] = useState<string>('');
  const [manualRejected, setManualRejected] = useState<string>('0');
  const [manualPartyVotes, setManualPartyVotes] = useState<Record<string, string>>({});
  const [manualElection, setManualElection] = useState<string | null>(null);
  const manualElectionId = manualElection ?? getElectionId(getCurrentScope(modes));
  const manualParties = contestingParties(manualElectionId);
  const [manualEc8aUrl, setManualEc8aUrl] = useState<string>('');

  const manualWards = React.useMemo(
    () => OYO_WARDS.filter((w) => w.lga_id === manualLgaId),
    [manualLgaId],
  );
  const manualPus = React.useMemo(
    () => OYO_POLLING_UNITS.filter((p) => p.ward_id === manualWardId),
    [manualWardId],
  );

  const handleManualEntrySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const pu = OYO_POLLING_UNITS.find((p) => p.id === manualPuId);
    if (!pu) return;

    const electionId = manualElectionId;
    const validVotes = manualParties.reduce((sum, party) => sum + (parseInt(manualPartyVotes[party], 10) || 0), 0);
    const invalidVotes = parseInt(manualRejected, 10) || 0;
    const totalVotesCast = validVotes + invalidVotes;
    const accreditedVoters = parseInt(manualBvas, 10) || 0;
    const hasMismatch = accreditedVoters <= 0 || totalVotesCast > accreditedVoters;
    const id = `manual-rev-${Date.now()}-${pu.id}`;
    const now = new Date().toISOString();

    const entries = manualParties.map((acronym, idx) => {
      const partyObj = findParty(`party-${acronym.toLowerCase()}`);
      const candObj = findCandidate(electionId, undefined, acronym);
      return {
        id: `entry-${id}-${idx}`,
        result_id: id,
        party_id: partyObj?.id || `party-${acronym.toLowerCase()}`,
        candidate_id: candObj?.id || `cand-${acronym.toLowerCase()}`,
        votes: parseInt(manualPartyVotes[acronym], 10) || 0,
        created_at: now,
        party: partyObj,
      };
    });

    const newResult: Result = {
      id,
      idempotency_key: `idem-${id}`,
      agent_id: 'reviewer-manual-entry',
      election_id: electionId,
      polling_unit_id: pu.id,
      assignment_id: `assign-${pu.id}`,
      source: 'WEBAPP',
      accredited_voters: accreditedVoters,
      total_votes_cast: totalVotesCast,
      valid_votes: validVotes,
      invalid_votes: invalidVotes,
      selfie_url: null,
      selfie_cloudinary_id: null,
      result_sheet_url: manualEc8aUrl.trim() || null,
      result_sheet_cloudinary_id: null,
      latitude: null,
      longitude: null,
      location_available: false,
      device_timestamp: now,
      server_received_at: now,
      status: hasMismatch ? 'UNDER_REVIEW' : 'SUBMITTED',
      verification_level: 'AGENT_REPORTED',
      has_mathematical_discrepancy: hasMismatch,
      discrepancy_explanation: hasMismatch
        ? `Manual entry math mismatch: Total cast (${totalVotesCast}) vs BVAS (${accreditedVoters}).`
        : null,
      is_consistent_with_other_agents: null,
      ai_analysis: {
        source_platform: 'Reviewer Manual Entry',
        ec8a_status: manualEc8aUrl.trim() ? 'Attached' : 'Pending — upload Form EC8A later',
      },
      reviewer_notes: manualEc8aUrl.trim()
        ? 'Entered manually by Reviewer.'
        : 'Entered manually by Reviewer (Form EC8A pending upload).',
      reviewed_by: null,
      reviewed_at: null,
      published_at: null,
      published_by: null,
      revision_number: 1,
      is_latest_revision: true,
      previous_revision_id: null,
      sync_status: 'SYNCED',
      created_at: now,
      updated_at: now,
      polling_unit: pu,
      entries,
    };

    const error = await addResult(newResult);
    if (error) {
      showToast(`Not saved: ${error}`);
      return;
    }
    setIsManualEntryOpen(false);
    setManualBvas('');
    setManualRejected('0');
    setManualEc8aUrl('');
    setManualPartyVotes({});
    showToast(`✓ Manual result saved for ${pu.name}${manualEc8aUrl.trim() ? '' : ' (Form EC8A can be uploaded later)'}.`);
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // 1. Approve & Certify Result (Publish to statutory collation)
  const handleApproveResult = (resultId: string) => {
    const target = results.find((r) => r.id === resultId);
    if (!target) return;
    const withoutForm = !target.result_sheet_url;
    if (
      withoutForm &&
      !window.confirm(
        `There is no Form EC8A photo for ${target.polling_unit?.name || 'this polling unit'}.\n\nPublish the figures without it? You can add the form later from the "No Form EC8A" tab.`,
      )
    ) {
      return;
    }

    updateResult(resultId, {
      verification_level: 'PUBLISHED',
      status: 'PUBLISHED',
      has_mathematical_discrepancy: false,
      reviewed_at: new Date().toISOString(),
      published_at: new Date().toISOString(),
      reviewer_notes: target.reviewer_notes ||
        (withoutForm ? 'Approved without Form EC8A. The form will be added later.' : 'Form EC8A photographic returns verified and certified by Review Desk.'),
    });

    broadcastLiveEvent('AUDIT_APPROVED', {
      resultId,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });

    showToast(`✓ Certified & Published: ${target.polling_unit?.name || 'PU Result'}. Active in statutory collation.`);

    if (inspectedResult?.id === resultId) {
      setInspectedResult((prev) =>
        prev
          ? {
            ...prev,
            verification_level: 'PUBLISHED',
            status: 'PUBLISHED',
            has_mathematical_discrepancy: false,
            reviewed_at: new Date().toISOString(),
            published_at: new Date().toISOString(),
          }
          : null
      );
    }
  };

  // Rescind / Undo Approval — reopen a certified result for correction
  const handleRescindApproval = (resultId: string) => {
    const target = results.find((r) => r.id === resultId);
    if (!target) return;

    updateResult(resultId, {
      verification_level: 'AGENT_REPORTED',
      status: 'SUBMITTED',
      has_mathematical_discrepancy: hasMathMismatch(target),
      published_at: null,
      published_by: null,
      reviewer_notes: (target.reviewer_notes || '') + ' [Rescinded by Review Desk for correction]',
      updated_at: new Date().toISOString(),
    });

    broadcastLiveEvent('AUDIT_RESCINDED', {
      resultId,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });

    showToast(`↩ Approval rescinded: ${target.polling_unit?.name || 'PU Result'} returned to awaiting audit.`);

    if (inspectedResult?.id === resultId) {
      setInspectedResult((prev) =>
        prev
          ? ({ ...prev, verification_level: 'AGENT_REPORTED', status: 'SUBMITTED', has_mathematical_discrepancy: hasMathMismatch(target), published_at: null, published_by: null } as Result)
          : null
      );
    }
  };

  // 2. Request Clarification / Reject Result
  const handleConfirmRejection = async () => {
    if (!rejectionModalResult) return;
    const resultId = rejectionModalResult.id;
    const finalReason = rejectionReason.trim() || 'Arithmetic discrepancy or unclear Form EC8A photograph';

    const { error, alertProblem } = await SupabaseDataService.requestClarification({
      resultId,
      reason: finalReason,
      notes: rejectionNotes.trim() || null,
    });
    if (error) {
      showToast(`Not sent: ${error}`);
      return;
    }
    refreshResults();

    showToast(alertProblem ? 'Correction requested, but the agent was not alerted.' : '✓ Correction requested. The agent was alerted on WhatsApp.');
    if (alertProblem) window.alert(`The correction request is saved and Form EC8A is open again for the agent.\n\n${alertProblem}`);

    if (inspectedResult?.id === resultId) {
      setInspectedResult((prev) =>
        prev
          ? {
            ...prev,
            status: 'CLARIFICATION_REQUIRED',
            has_mathematical_discrepancy: true,
            discrepancy_explanation: finalReason,
            reviewer_notes: rejectionNotes.trim() || null,
          }
          : null
      );
    }

    setRejectionModalResult(null);
    setRejectionReason(COMMON_REJECTION_REASONS[0]);
    setRejectionNotes('');
  };

  const openForm = (r: Result) => {
    setCustomImageUrl(''); // a photo chosen for another polling unit must not be saved here
    setImageZoom(1);
    setViewImageResult(r);
  };

  // 3. Attach / Update Form EC8A image (e.g. higher-res scan)
  const handleSaveEc8aImage = (resultId: string, url: string) => {
    if (!url.trim()) return;

    updateResult(resultId, {
      result_sheet_url: url.trim(),
      updated_at: new Date().toISOString(),
      reviewer_notes: 'Form EC8A added by Review Desk.',
    });

    showToast('✓ Form EC8A saved.');
    setViewImageResult(null);
    setCustomImageUrl('');
    setImageZoom(1);

    if (inspectedResult?.id === resultId) {
      setInspectedResult((prev) => (prev ? { ...prev, result_sheet_url: url.trim() } : null));
    }
  };

  // Handle local file upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      setCustomImageUrl(base64);
      setIsUploading(false);
    };
    reader.onerror = () => {
      setIsUploading(false);
      showToast('⚠ Failed to read file. Please try another image.');
    };
    reader.readAsDataURL(file);
  };

  // Restrict counts & list to assigned LGA when logged in as an LGA Reviewer
  const scopedResults = isLgaLockedReviewer && assignedLgaId
    ? results.filter((r) => resolveResultLgaId(r) === assignedLgaId)
    : results;

  // Counts for tabs and stat metric strip (scoped to Reviewer's LGA)
  const pendingCount = scopedResults.filter(
    (r) => r.verification_level === 'AGENT_REPORTED' && r.status !== 'REJECTED' && !hasMathMismatch(r) && r.status !== 'CLARIFICATION_REQUIRED'
  ).length;
  const certifiedCount = scopedResults.filter(
    (r) => r.verification_level === 'PUBLISHED' || r.status === 'PUBLISHED'
  ).length;
  const discrepancyCount = scopedResults.filter(
    (r) => hasMathMismatch(r) && r.status !== 'REJECTED' && r.status !== 'CLARIFICATION_REQUIRED'
  ).length;
  const noFormCount = scopedResults.filter((r) => !r.result_sheet_url && r.status !== 'REJECTED').length;
  const rejectedCount = scopedResults.filter((r) => r.status === 'REJECTED').length;
  const clarificationCount = scopedResults.filter((r) => r.status === 'CLARIFICATION_REQUIRED').length;

  // PU coverage: how many PUs in the reviewer's LGA have at least one return
  const totalPUsInLga = OYO_POLLING_UNITS.filter((pu) => !isLgaLockedReviewer || pu.lga_id === assignedLgaId).length;
  const returnedPUs = new Set(scopedResults.map((r) => r.polling_unit_id).filter(Boolean)).size;
  const coveragePercent = totalPUsInLga > 0 ? Math.round((returnedPUs / totalPUsInLga) * 100) : 0;

  // Filtered list
  const filteredResults = scopedResults.filter((r) => {
    // Tab filter
    if (activeTab === 'PENDING') {
      if (r.verification_level === 'PUBLISHED' || r.status === 'PUBLISHED' || r.status === 'REJECTED' || hasMathMismatch(r) || r.status === 'CLARIFICATION_REQUIRED') {
        return false;
      }
    } else if (activeTab === 'CLARIFICATION') {
      if (r.status !== 'CLARIFICATION_REQUIRED') return false;
    } else if (activeTab === 'CERTIFIED') {
      if (r.verification_level !== 'PUBLISHED' && r.status !== 'PUBLISHED') return false;
    } else if (activeTab === 'DISCREPANCY') {
      if (!hasMathMismatch(r) || r.status === 'REJECTED' || r.status === 'CLARIFICATION_REQUIRED') return false;
    } else if (activeTab === 'NO_FORM') {
      if (r.result_sheet_url || r.status === 'REJECTED') return false;
    } else if (activeTab === 'REJECTED') {
      if (r.status !== 'REJECTED') return false;
    }

    // LGA routing: if Reviewer is assigned one LGA, route only results from that LGA (via PU code / lga_id)
    const resolvedLgaId = resolveResultLgaId(r);
    if (isLgaLockedReviewer && assignedLgaId && resolvedLgaId !== assignedLgaId) {
      return false;
    }

    // Manual LGA filter (for Situation Room / Admin)
    if (!isLgaLockedReviewer && selectedLgaFilter !== 'ALL') {
      const puLga = OYO_LGAS.find((l) => l.id === resolvedLgaId)?.name || '';
      if (!puLga.toLowerCase().includes(selectedLgaFilter.toLowerCase())) return false;
    }

    // Search query
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const puName = r.polling_unit?.name?.toLowerCase() || '';
      const puCode = (r.polling_unit?.delimitation_code || r.polling_unit?.code || '').toLowerCase();
      const lgaName = (OYO_LGAS.find((l) => l.id === resolvedLgaId)?.name || '').toLowerCase();
      return puName.includes(q) || puCode.includes(q) || lgaName.includes(q);
    }

    return true;
  });

  return (
    <div style={{ maxWidth: 1440, margin: '0 auto', width: '100%', padding: '0 0 var(--space-12) 0' }}>
      {/* Toast Notification */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            top: 24,
            right: 24,
            zIndex: 9999,
            backgroundColor: '#1E293B',
            color: '#FFFFFF',
            padding: '12px 20px',
            borderRadius: 12,
            boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            fontSize: 13.5,
            fontWeight: 600,
            border: '1px solid rgba(255,255,255,0.1)',
          }}
        >
          <IconCheckCircle size={18} style={{ color: '#22c55e' }} />
          <span>{toastMessage}</span>
        </div>
      )}

      <InputterReviews
        results={results}
        onDecided={(message) => {
          showToast(message);
          refreshResults();
        }}
      />

      {/* 1. EDITORIAL HEADER */}
      <div className="flex items-start justify-between flex-wrap gap-4" style={{ marginBottom: 'var(--space-6)' }}>
        <div>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 12px',
              borderRadius: 9999,
              backgroundColor: 'rgba(201, 154, 39, 0.12)',
              border: '1px solid rgba(201, 154, 39, 0.3)',
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: 'var(--color-mustard, #C99A27)',
              marginBottom: 10,
            }}
          >
            <IconShield size={13} />
            Reviewer &amp; Collation Verification Desk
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
            Polling Unit Results Audit &amp; Certification
          </h1>
          <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-secondary)', maxWidth: 740, lineHeight: 1.5 }}>
            Accredited polling unit field agents capture BVAS figures and physical Form EC8A photographs on-site.
            Audit numbers, inspect the photographic evidence, and approve returns to certify them for statutory collation.
          </p>
        </div>

        {/* Status Chip */}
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
                backgroundColor: '#16A34A',
                boxShadow: '0 0 0 3px rgba(22, 163, 74, 0.2)',
              }}
            />
            Observer Flow: PU Agent ➔ Review Desk ➔ Collation Matrix
          </div>
        </div>
      </div>

      {/* 2. STATS & STATUS PILLS (Purity UI 4-Stat Strip) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 16,
          marginBottom: 'var(--space-6)',
        }}
      >
        {/* Card 1: Awaiting Audit */}
        <div className="purity-stat-card">
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
              Awaiting Audit
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--color-primary, #2A1C16)', marginTop: 4, letterSpacing: '-0.02em' }}>
              {pendingCount}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
              Field agent submissions queued
            </div>
          </div>
          <div
            className="purity-icon-box"
            style={{
              backgroundColor: 'rgba(201, 154, 39, 0.12)',
              color: 'var(--color-mustard, #C99A27)',
            }}
          >
            <IconClock size={20} />
          </div>
        </div>

        {/* Card 2: Certified & Published */}
        <div className="purity-stat-card">
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
              Certified &amp; Published
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--color-status-verified, #15803d)', marginTop: 4, letterSpacing: '-0.02em' }}>
              {certifiedCount}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
              Feeding statutory collation layers
            </div>
          </div>
          <div
            className="purity-icon-box"
            style={{
              backgroundColor: 'rgba(21, 128, 61, 0.12)',
              color: 'var(--color-status-verified, #15803d)',
            }}
          >
            <IconCheckCircle size={20} />
          </div>
        </div>

        {/* Card 3: Math Discrepancies */}
        <div className="purity-stat-card">
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
              Math Discrepancies
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--color-status-critical, #dc2626)', marginTop: 4, letterSpacing: '-0.02em' }}>
              {discrepancyCount}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
              Arithmetic mismatch flagged
            </div>
          </div>
          <div
            className="purity-icon-box"
            style={{
              backgroundColor: 'rgba(220, 38, 38, 0.1)',
              color: 'var(--color-status-critical, #dc2626)',
            }}
          >
            <IconAlertTriangle size={20} />
          </div>
        </div>

        {/* Card 4: Clarification Sent */}
        <div className="purity-stat-card">
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
              Clarification Sent
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: '#B45309', marginTop: 4, letterSpacing: '-0.02em' }}>
              {clarificationCount}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
              Awaiting agent re-submission
            </div>
          </div>
          <div
            className="purity-icon-box"
            style={{
              backgroundColor: 'rgba(180, 83, 9, 0.1)',
              color: '#B45309',
            }}
          >
            <IconRefresh size={20} />
          </div>
        </div>

        {/* Card 5: PU Returns Coverage */}
        <div className="purity-stat-card">
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
              PUs Returned
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--color-primary, #2A1C16)', marginTop: 4, letterSpacing: '-0.02em' }}>
              {returnedPUs} / {totalPUsInLga}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
              {coveragePercent}% LGA coverage
            </div>
          </div>
          <div
            className="purity-icon-box"
            style={{
              backgroundColor: 'rgba(42, 28, 22, 0.1)',
              color: 'var(--color-primary, #2A1C16)',
            }}
          >
            <IconEye size={20} />
          </div>
        </div>
      </div>

      {/* 3. SEGMENTED TAB TRACK (Purity UI Segmented Control) */}
      <div
        className="purity-segmented-control"
        style={{
          marginBottom: 'var(--space-4)',
          maxWidth: '100%',
          overflowX: 'auto',
          padding: 4,
        }}
      >
        {[
          { id: 'ALL', label: `All Submissions (${results.length})` },
          { id: 'PENDING', label: `Awaiting Audit (${pendingCount})` },
          { id: 'CLARIFICATION', label: `Clarification Sent (${clarificationCount})` },
          { id: 'DISCREPANCY', label: `Math Discrepancies (${discrepancyCount})` },
          { id: 'NO_FORM', label: `No Form EC8A (${noFormCount})` },
          { id: 'REJECTED', label: `Rejected (${rejectedCount})` },
          { id: 'CERTIFIED', label: `Certified & Published (${certifiedCount})` },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className="purity-segmented-item"
              data-active={isActive}
              style={{
                border: 'none',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 4. SEARCH & LGA FILTER BAR */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
          marginBottom: 'var(--space-6)',
        }}
      >
        <div style={{ position: 'relative', flex: 1, minWidth: 260 }}>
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
            placeholder="Search by PU name, code (30/...), ward, or LGA..."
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

        <button
          type="button"
          onClick={() => setIsManualEntryOpen(true)}
          style={{
            height: 40,
            padding: '0 16px',
            borderRadius: 'var(--radius-purity-pill, 15px)',
            border: 'none',
            backgroundColor: 'var(--color-primary, #2A1C16)',
            color: '#FAF8F2',
            fontSize: '12.5px',
            fontWeight: 700,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          + Manual Result Entry
        </button>

        {isLgaLockedReviewer ? (
          <div
            style={{
              height: 40,
              padding: '0 16px',
              borderRadius: 'var(--radius-purity-pill, 15px)',
              border: '1px solid #C99A27',
              backgroundColor: 'rgba(201, 154, 39, 0.1)',
              fontSize: '12.5px',
              fontWeight: 700,
              color: '#92400E',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <span>Assigned LGA Desk: {assignedLgaName || assignedLgaId}</span>
          </div>
        ) : (
          <select
            value={selectedLgaFilter}
            onChange={(e) => setSelectedLgaFilter(e.target.value)}
            style={{
              height: 40,
              padding: '0 16px',
              borderRadius: 'var(--radius-purity-pill, 15px)',
              border: '1px solid #ECE6DC',
              backgroundColor: '#FFFFFF',
              fontSize: '12.5px',
              fontWeight: 500,
              color: 'var(--text-primary)',
              outline: 'none',
              cursor: 'pointer',
              boxShadow: 'var(--shadow-purity-card)',
            }}
          >
            <option value="ALL">All 33 Local Governments</option>
            {OYO_LGAS.map((l) => (
              <option key={l.id} value={l.name}>
                {l.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* 5. DATA TABLE / MOBILE ACCORDIONS */}
      {filteredResults.length === 0 ? (
        <EmptyState
          title="No Results in this Category"
          description="There are currently no polling unit results matching this filter. Switch tabs or wait for field agents to submit their Form EC8A returns."
          actionText="Show All Submissions"
          onActionClick={() => {
            setActiveTab('ALL');
            setSearchTerm('');
            setSelectedLgaFilter('ALL');
          }}
        />
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="table-desktop-view">
            <div
              className="table-container purity-card"
              style={{
                borderRadius: 'var(--radius-purity-card, 20px)',
                border: '1px solid #ECE6DC',
                boxShadow: 'var(--shadow-purity-card)',
                overflow: 'hidden',
                backgroundColor: '#FFFFFF',
              }}
            >
              <table className="table">
                <thead>
                  <tr>
                    <th>Status &amp; Verification</th>
                    <th>Polling Unit &amp; Code</th>
                    <th>LGA &amp; Ward</th>
                    <th style={{ textAlign: 'right' }}>BVAS Accredited</th>
                    <th style={{ textAlign: 'right' }}>Total Cast</th>
                    <th>Top Candidate</th>
                    <th>Form EC8A Photo</th>
                    <th style={{ textAlign: 'right' }}>Audit Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredResults.map((r) => {
                    const lga = OYO_LGAS.find((l) => l.id === r.polling_unit?.lga_id)?.name || 'Ibadan North';
                    const ward = OYO_WARDS.find((w) => w.id === r.polling_unit?.ward_id)?.name || 'Ward 01';
                    const isPublished = r.verification_level === 'PUBLISHED' || r.status === 'PUBLISHED';
                    const isRejected = r.status === 'REJECTED';
                    const hasDiscrepancy = hasMathMismatch(r) && !isRejected;
                    const hasImage = Boolean(r.result_sheet_url);

                    // Find lead entry
                    const sortedEntries = (r.entries || []).slice().sort((a, b) => b.votes - a.votes);
                    const lead = sortedEntries[0];

                    return (
                      <tr key={r.id}>
                        {/* Status Badge */}
                        <td>
                          {isPublished ? (
                            <span
                              className="badge badge-verified"
                              style={{ borderRadius: 9999, fontSize: 11, fontWeight: 700 }}
                            >
                              ✓ Certified &amp; Published
                            </span>
                          ) : isRejected ? (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                padding: '3px 10px',
                                borderRadius: 9999,
                                backgroundColor: 'rgba(239, 68, 68, 0.12)',
                                color: '#B91C1C',
                                border: '1px solid rgba(239, 68, 68, 0.25)',
                                fontSize: 11,
                                fontWeight: 700,
                              }}
                            >
                              ✖ Clarification Sent
                            </span>
                          ) : hasDiscrepancy ? (
                            <span
                              className="badge badge-critical"
                              style={{ borderRadius: 9999, fontSize: 11, fontWeight: 700 }}
                            >
                              ⚠ Math Discrepancy
                            </span>
                          ) : (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                padding: '3px 10px',
                                borderRadius: 9999,
                                backgroundColor: 'rgba(59, 130, 246, 0.12)',
                                color: '#1D4ED8',
                                border: '1px solid rgba(59, 130, 246, 0.25)',
                                fontSize: 11,
                                fontWeight: 700,
                              }}
                            >
                              ● Awaiting Audit (PU Agent)
                            </span>
                          )}
                        </td>

                        {/* PU & Delimitation Code */}
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                              {r.polling_unit?.name || 'Polling Unit'}
                            </span>
                            {r.source === 'PARTNER' && <span className="badge badge-mustard">Partner</span>}
                            {(r.source === 'WHATSAPP' || r.ai_analysis?.source_platform === 'WhatsApp (via Numa)' || String(r.ai_analysis?.source_platform || '').startsWith('WhatsApp')) && (
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 3,
                                  padding: '2px 7px',
                                  borderRadius: 9999,
                                  backgroundColor: 'rgba(22, 163, 74, 0.12)',
                                  color: '#15803D',
                                  border: '1px solid rgba(22, 163, 74, 0.3)',
                                  fontSize: 10,
                                  fontWeight: 700,
                                  letterSpacing: '0.02em',
                                }}
                                title={r.agent_phone ? `Submitted via WhatsApp (${r.agent_phone})` : 'Submitted via WhatsApp'}
                              >
                                WHATSAPP
                              </span>
                            )}
                          </div>
                          <div className="font-mono text-muted" style={{ fontSize: '12px' }}>
                            {r.polling_unit?.delimitation_code || r.polling_unit?.code || '30/...'}
                          </div>
                        </td>

                        {/* LGA & Ward */}
                        <td>
                          <div style={{ fontWeight: 500, color: 'var(--text-primary)', fontSize: 12.5 }}>{lga}</div>
                          <div className="text-muted" style={{ fontSize: 11 }}>
                            {ward}
                          </div>
                        </td>

                        {/* Accredited */}
                        <td style={{ textAlign: 'right' }} className="font-mono">
                          {r.accredited_voters || '—'}
                        </td>

                        {/* Total Cast */}
                        <td style={{ textAlign: 'right' }} className="font-mono font-bold">
                          {r.total_votes_cast || '—'}
                        </td>

                        {/* Leading Candidate */}
                        <td>
                          {lead ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <span
                                style={{
                                  padding: '2px 6px',
                                  borderRadius: 4,
                                  backgroundColor: lead.party?.colour || '#1e40af',
                                  color: '#FFFFFF',
                                  fontSize: 10,
                                  fontWeight: 700,
                                }}
                              >
                                {lead.party?.abbreviation || 'PARTY'}
                              </span>
                              <span className="font-mono" style={{ fontSize: 12, fontWeight: 600 }}>
                                {lead.votes.toLocaleString()} votes
                              </span>
                            </div>
                          ) : (
                            <span className="text-muted" style={{ fontSize: 12 }}>
                              —
                            </span>
                          )}
                        </td>

                        {/* Form EC8A Photo Indicator */}
                        <td>
                          {hasImage ? (
                            <button
                              type="button"
                              onClick={() => {
                                openForm(r);
                              }}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6,
                                padding: '4px 10px',
                                borderRadius: 9999,
                                backgroundColor: '#F0FDF4',
                                border: '1px solid #BBF7D0',
                                color: '#166534',
                                fontSize: 11.5,
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              <IconFileText size={13} />
                              View Form EC8A
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openForm(r)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                padding: '4px 10px',
                                borderRadius: 9999,
                                backgroundColor: '#FFFBEB',
                                border: '1px solid #FDE68A',
                                color: '#92400E',
                                fontSize: 11.5,
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              Add Form EC8A
                            </button>
                          )}
                        </td>

                        {/* Actions */}
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            {!isPublished && (
                              <button
                                type="button"
                                onClick={() => handleApproveResult(r.id)}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  padding: '5px 12px',
                                  borderRadius: 9999,
                                  backgroundColor: 'var(--color-primary, #2A1C16)',
                                  color: '#FAF8F2',
                                  border: 'none',
                                  fontSize: 12,
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                }}
                              >
                                Approve &amp; Certify
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => setInspectedResult(r)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                padding: '5px 12px',
                                borderRadius: 9999,
                                backgroundColor: '#FAF8F2',
                                border: '1px solid #ECE6DC',
                                color: 'var(--text-primary)',
                                fontSize: 12,
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              Audit Details →
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Accordion Cards View */}
          <div className="table-mobile-accordion">
            {filteredResults.map((r) => {
              const isExpanded = expandedResultId === r.id;
              const isPublished = r.verification_level === 'PUBLISHED' || r.status === 'PUBLISHED';
              const isRejected = r.status === 'REJECTED';
              const hasImage = Boolean(r.result_sheet_url);
              const lga = OYO_LGAS.find((l) => l.id === r.polling_unit?.lga_id)?.name || 'Ibadan North';

              return (
                <div
                  key={r.id}
                  className={`accordion-row-card ${isExpanded ? 'is-expanded' : ''}`}
                  onClick={() => setExpandedResultId(isExpanded ? null : r.id)}
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: 16,
                    border: '1px solid #ECE6DC',
                    padding: 16,
                    marginBottom: 12,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14.5, color: 'var(--text-primary)' }}>
                        {r.polling_unit?.name || 'PU Result'}
                      </div>
                      <div className="font-mono text-muted" style={{ fontSize: 11, marginTop: 2 }}>
                        {r.polling_unit?.delimitation_code || r.polling_unit?.code} • {lga}
                      </div>
                    </div>

                    <div>
                      {isPublished ? (
                        <span
                          className="badge badge-verified"
                          style={{ borderRadius: 9999, fontSize: 10.5 }}
                        >
                          ✓ Certified
                        </span>
                      ) : isRejected ? (
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: 9999,
                            backgroundColor: 'rgba(239, 68, 68, 0.12)',
                            color: '#B91C1C',
                            fontSize: 10.5,
                            fontWeight: 700,
                          }}
                        >
                          ✖ Clarification
                        </span>
                      ) : (
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: 9999,
                            backgroundColor: 'rgba(59, 130, 246, 0.12)',
                            color: '#1D4ED8',
                            fontSize: 10.5,
                            fontWeight: 700,
                          }}
                        >
                          ● Awaiting Audit
                        </span>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 }}>
                    <div className="font-mono text-muted" style={{ fontSize: 12 }}>
                      Accredited: <strong style={{ color: 'var(--text-primary)' }}>{r.accredited_voters || '—'}</strong> | Cast:{' '}
                      <strong style={{ color: 'var(--text-primary)' }}>{r.total_votes_cast || '—'}</strong>
                    </div>

                    <div style={{ color: 'var(--text-muted)' }}>
                      {isExpanded ? <IconChevronUp size={18} /> : <IconChevronDown size={18} />}
                    </div>
                  </div>

                  {isExpanded && (
                    <div
                      style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid #ECE6DC' }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      {/* Candidate entries */}
                      <div style={{ marginBottom: 12 }}>
                        <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 6 }}>
                          Candidate Vote Breakdown
                        </div>
                        {r.entries?.map((e) => (
                          <div
                            key={e.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '4px 0',
                              fontSize: 12.5,
                            }}
                          >
                            <span style={{ fontWeight: 600 }}>{e.party?.abbreviation || 'PARTY'}</span>
                            <span className="font-mono">{e.votes.toLocaleString()} votes</span>
                          </div>
                        ))}
                      </div>

                      {/* Mobile action buttons */}
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
                        {!isPublished && (
                          <button
                            type="button"
                            onClick={() => handleApproveResult(r.id)}
                            style={{
                              flex: 1,
                              height: 38,
                              borderRadius: 9999,
                              backgroundColor: 'var(--color-primary, #2A1C16)',
                              color: '#FAF8F2',
                              border: 'none',
                              fontSize: 12,
                              fontWeight: 600,
                            }}
                          >
                            Approve &amp; Certify
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            openForm(r);
                          }}
                          style={{
                            flex: 1,
                            height: 38,
                            borderRadius: 9999,
                            backgroundColor: hasImage ? '#F0FDF4' : '#FFFBEB',
                            border: '1px solid #ECE6DC',
                            color: hasImage ? '#166534' : '#92400E',
                            fontSize: 12,
                            fontWeight: 600,
                          }}
                        >
                          {hasImage ? 'View Form EC8A' : 'Add Form EC8A'}
                        </button>

                        <button
                          type="button"
                          onClick={() => setInspectedResult(r)}
                          style={{
                            height: 38,
                            padding: '0 16px',
                            borderRadius: 9999,
                            backgroundColor: '#FAF8F2',
                            border: '1px solid #ECE6DC',
                            fontSize: 12,
                            fontWeight: 600,
                          }}
                        >
                          Audit Details
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* 6. FORM EC8A HIGH-RES VIEWER MODAL */}
      {viewImageResult && createPortal(
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10020,
            backgroundColor: 'rgba(0,0,0,0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={() => setViewImageResult(null)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 24,
              maxWidth: 780,
              width: '100%',
              maxHeight: '92vh',
              overflowY: 'auto',
              boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
              padding: 24,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16 }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-mustard)' }}>
                  Form EC8A Photographic Result Sheet
                </div>
                <h3 style={{ margin: '4px 0 0 0', fontSize: 18, fontWeight: 600 }}>
                  {viewImageResult.polling_unit?.name}
                </h3>
                <div className="font-mono text-muted" style={{ fontSize: 11.5 }}>
                  Code: {viewImageResult.polling_unit?.delimitation_code || viewImageResult.polling_unit?.code}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setViewImageResult(null)}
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

            {/* Image Preview Container */}
            <div
              style={{
                position: 'relative',
                borderRadius: 16,
                border: '1px solid #ECE6DC',
                overflow: 'hidden',
                backgroundColor: '#F8FAFC',
                marginBottom: 16,
                textAlign: 'center',
              }}
            >
              {/* Zoom controls */}
              <div
                style={{
                  position: 'absolute',
                  top: 10,
                  right: 10,
                  zIndex: 10,
                  display: 'flex',
                  gap: 6,
                  backgroundColor: 'rgba(255,255,255,0.95)',
                  backdropFilter: 'blur(4px)',
                  padding: 4,
                  borderRadius: 9999,
                  border: '1px solid #ECE6DC',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.1)',
                }}
              >
                <button
                  type="button"
                  onClick={() => setImageZoom((z) => Math.min(z + 0.25, 2.5))}
                  style={{ border: 'none', background: 'none', fontWeight: 700, padding: '2px 8px', cursor: 'pointer' }}
                >
                  +
                </button>
                <button
                  type="button"
                  onClick={() => setImageZoom(1)}
                  style={{ border: 'none', background: 'none', fontSize: 11, padding: '2px 6px', cursor: 'pointer' }}
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => setImageZoom((z) => Math.max(z - 0.25, 0.5))}
                  style={{ border: 'none', background: 'none', fontWeight: 700, padding: '2px 8px', cursor: 'pointer' }}
                >
                  -
                </button>
              </div>

              <div style={{ overflow: 'auto', maxHeight: 420, padding: 12 }}>
                {viewImageResult.result_sheet_url ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={viewImageResult.result_sheet_url}
                    alt="Form EC8A Sheet"
                    style={{
                      transform: `scale(${imageZoom})`,
                      transformOrigin: 'top center',
                      transition: 'transform 0.15s ease',
                      maxWidth: '100%',
                      borderRadius: 8,
                      boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                    }}
                  />
                ) : (
                  <p style={{ margin: 0, padding: 32, fontSize: 13, color: 'var(--text-secondary)' }}>No Form EC8A yet. Add the photo below.</p>
                )}
              </div>
            </div>

            {/* PU Agent Dual Selfie Verification */}
            { (viewImageResult.selfie_url || viewImageResult.morning_selfie_url) && (
              <div style={{ borderTop: '1px solid #ECE6DC', paddingTop: 16, marginTop: 14 }}>
                <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <IconCamera size={14} />
                  <span style={{ color: '#1A1A1A' }}>PU Agent Dual Selfie Verification</span>
                </div>
                <div style={{ display: 'flex', gap: 12 }}>
                  {viewImageResult.selfie_url && (
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ fontSize: 11, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        Check-in Selfie
                      </div>
                      <div style={{ position: 'relative', borderRadius: 8, border: '1px solid #ECE6DC', overflow: 'hidden', backgroundColor: '#F8FAFC', minHeight: 200, aspectRatio: '3/4' }}>
                        <img
                          src={viewImageResult.selfie_url}
                          alt="Agent Check-in Selfie"
                          style={{ width: '100%', height: '100%', objectFit: 'cover', cursor: 'pointer' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (viewImageResult.selfie_url) window.open(viewImageResult.selfie_url, '_blank');
                          }}
                        />
                        <div style={{ position: 'absolute', bottom: 6, left: 6, right: 6, display: 'flex', justifyContent: 'space-between', pointerEvents: 'none' }}>
                          <span style={{ backgroundColor: 'rgba(0,0,0,0.6)', color: '#fff', padding: '2px 8px', borderRadius: 4, fontSize: 10 }}>Check-in</span>
                        </div>
                      </div>
                    </div>
                  )}
                  {viewImageResult.morning_selfie_url && (
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ fontSize: 11, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        Morning Selfie
                      </div>
                      <div style={{ position: 'relative', borderRadius: 8, border: '1px solid #ECE6DC', overflow: 'hidden', backgroundColor: '#F8FAFC', minHeight: 200, aspectRatio: '3/4' }}>
                        <img
                          src={viewImageResult.morning_selfie_url}
                          alt="Agent Morning Selfie"
                          style={{ width: '100%', height: '100%', objectFit: 'cover', cursor: 'pointer' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (viewImageResult.morning_selfie_url) window.open(viewImageResult.morning_selfie_url, '_blank');
                          }}
                        />
                        <div style={{ position: 'absolute', bottom: 6, left: 6, right: 6, display: 'flex', justifyContent: 'space-between', pointerEvents: 'none' }}>
                          <span style={{ backgroundColor: 'rgba(0,0,0,0.6)', color: '#fff', padding: '2px 8px', borderRadius: 4, fontSize: 10 }}>Morning</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                </div>
              )}
            {/* Re-upload / Enhance scan section */}
            <div style={{ borderTop: '1px solid #ECE6DC', paddingTop: 14, marginTop: 10 }}>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8 }}>
                {viewImageResult.result_sheet_url ? 'Replace this photo' : 'Add the Form EC8A photo'}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="text"
                  placeholder="Paste direct URL or browse local file..."
                  value={customImageUrl}
                  onChange={(e) => setCustomImageUrl(e.target.value)}
                  style={{
                    flex: 1,
                    height: 38,
                    padding: '0 14px',
                    borderRadius: 9999,
                    border: '1px solid #ECE6DC',
                    fontSize: 12.5,
                    outline: 'none',
                  }}
                />

                <label
                  htmlFor={fileInputId}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    height: 38,
                    padding: '0 16px',
                    borderRadius: 9999,
                    backgroundColor: '#FAF8F2',
                    border: '1px solid #ECE6DC',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Browse File
                </label>
                <input
                  id={fileInputId}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  style={{ display: 'none' }}
                />

                {customImageUrl.trim() && (
                  <button
                    type="button"
                    onClick={() => handleSaveEc8aImage(viewImageResult.id, customImageUrl)}
                    style={{
                      height: 38,
                      padding: '0 16px',
                      borderRadius: 9999,
                      backgroundColor: 'var(--color-primary, #2A1C16)',
                      color: '#FAF8F2',
                      border: 'none',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Save photo
                  </button>
                )}
              </div>
            </div>

            {/* Footer Actions */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
              <button
                type="button"
                onClick={() => setViewImageResult(null)}
                style={{
                  height: 38,
                  padding: '0 20px',
                  borderRadius: 9999,
                  backgroundColor: '#FAF8F2',
                  border: '1px solid #ECE6DC',
                  fontSize: 12.5,
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}

      {/* 7. DETAILED DUAL-AUDIT INSPECTION MODAL */}
      {inspectedResult && createPortal(
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10000,
            backgroundColor: 'rgba(0,0,0,0.55)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'center',
            padding: 0,
          }}
          onClick={() => setInspectedResult(null)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              width: '100vw',
              maxHeight: '100dvh',
              overflowY: 'auto',
              padding: '16px clamp(8px, 3vw, 20px)',
              borderRadius: 0,
              border: 'none',
              boxShadow: 'none',
              display: 'flex',
              flexDirection: 'column',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20 }}>
              <div>
                <span
                  style={{
                    display: 'inline-block',
                    padding: '3px 10px',
                    borderRadius: 9999,
                    backgroundColor: 'rgba(201, 154, 39, 0.12)',
                    color: '#B45309',
                    fontSize: 11,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    marginBottom: 6,
                  }}
                >
                  Dual-Audit Ledger • Polling Unit Return
                </span>
                <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
                  {inspectedResult.polling_unit?.name || 'PU Result Audit'}
                </h2>
                <div className="font-mono text-muted" style={{ fontSize: 12, marginTop: 2 }}>
                  {inspectedResult.polling_unit?.delimitation_code || inspectedResult.polling_unit?.code}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setInspectedResult(null)}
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

            {/* Reporting Agent Information */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 14px',
                borderRadius: 12,
                backgroundColor: '#FAF8F2',
                border: '1px solid #ECE6DC',
                marginBottom: 16,
                fontSize: 12,
              }}
            >
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Reporting Field Agent:</span>{' '}
                <strong>{inspectedResult.agent?.full_name || 'Not recorded'}</strong>
              </div>
              <div className="font-mono text-muted">
                {inspectedResult.device_timestamp
                  ? new Date(inspectedResult.device_timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                  : 'On-site'}
              </div>
            </div>

            {/* Revision & Clarification History */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 8 }}>
                Revision &amp; Clarification Trail
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, backgroundColor: '#FAF8F2', borderRadius: 8, padding: 12, border: '1px solid #ECE6DC' }}>
                <div>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Revision</div>
                  <div style={{ fontSize: 14, fontWeight: 800, fontFamily: "'JetBrains Mono', monospace" }}>{inspectedResult.revision_number}</div>
                </div>
                <div>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Status</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: inspectedResult.status === 'CLARIFICATION_REQUIRED' ? '#B45309' : 'var(--text-primary)' }}>{inspectedResult.status}</div>
                </div>
                {inspectedResult.previous_revision_id && (
                  <div>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Previous Revision</div>
                    <div style={{ fontSize: 12, fontWeight: 700, fontFamily: "'JetBrains Mono', monospace", color: 'var(--text-muted)' }}>{inspectedResult.previous_revision_id}</div>
                  </div>
                )}
                {inspectedResult.clarification_requested_at && (
                  <div>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Clarification Requested</div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#B45309' }}>{new Date(inspectedResult.clarification_requested_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                  </div>
                )}
                {inspectedResult.clarification_requested_by && (
                  <div>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Requested By</div>
                    <div style={{ fontSize: 12, fontWeight: 700 }}>{inspectedResult.clarification_requested_by}</div>
                  </div>
                )}
                {inspectedResult.clarification_response && (
                  <div>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Agent Response</div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#15803D' }}>{inspectedResult.clarification_response}</div>
                  </div>
                )}
                {inspectedResult.clarification_responded_at && (
                  <div>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Responded At</div>
                    <div style={{ fontSize: 12, fontWeight: 700, fontFamily: "'JetBrains Mono', monospace" }}>{new Date(inspectedResult.clarification_responded_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                  </div>
                )}
              </div>
            </div>

            <EvidencePanel key={inspectedResult.id} result={inspectedResult} />

            {/* Side-by-Side: Form EC8A Photo | Results & Arithmetic */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 20, marginBottom: 20 }}>
              {/* Left Column: Physical Form EC8A Photographic Evidence */}
              <div className="flex flex-col gap-12">
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 8, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span>Physical Form EC8A Photographic Evidence</span>
                  {inspectedResult.result_sheet_url && (
                    <button
                      type="button"
                      onClick={() => {
                        openForm(inspectedResult);
                      }}
                      style={{
                        border: 'none',
                        background: 'none',
                        color: 'var(--color-mustard, #C99A27)',
                        fontSize: 11.5,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Open Full Zoom ↗
                    </button>
                  )}
                </div>

                {inspectedResult.result_sheet_url ? (
                  <div
                    style={{
                      borderRadius: 12,
                      border: '1px solid #ECE6DC',
                      overflow: 'hidden',
                      minHeight: 260,
                      backgroundColor: '#F8FAFC',
                      textAlign: 'center',
                      cursor: 'pointer',
                    }}
                    onClick={() => {
                      openForm(inspectedResult);
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={inspectedResult.result_sheet_url}
                      alt="Form EC8A Preview"
                      style={{
                        maxHeight: 'none',
                        width: '100%',
                        maxWidth: '100%',
                        objectFit: 'contain',
                        display: 'block',
                      }}
                    />
                  </div>
                ) : (
                  <div
                    style={{
                      padding: 24,
                      textAlign: 'center',
                      backgroundColor: '#F8FAFC',
                      borderRadius: 12,
                      border: '1px dashed #CBD5E1',
                      color: 'var(--text-muted)',
                      fontSize: 12,
                      minHeight: 260,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <button type="button" className="btn btn-secondary" onClick={() => openForm(inspectedResult)}>
                      Add Form EC8A
                    </button>
                  </div>
                )}
              </div>

              {/* Right Column: Arithmetic Reconciliation + Candidate Breakdown */}
              <div className="flex flex-col gap-16">
                {/* Arithmetic Reconciliation Card */}
                <div
                  style={{
                    borderRadius: 16,
                    backgroundColor: hasMathMismatch(inspectedResult) ? '#FEF2F2' : '#F0FDF4',
                    border: `2px solid ${hasMathMismatch(inspectedResult) ? '#DC2626' : '#BBF7D0'}`,
                    padding: 16,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                    {hasMathMismatch(inspectedResult) ? (
                      <IconAlertTriangle size={18} style={{ color: '#DC2626' }} />
                    ) : (
                      <IconCheckCircle size={18} style={{ color: '#16A34A' }} />
                    )}
                    <span
                      style={{
                        fontSize: 13,
                        fontWeight: 800,
                        color: hasMathMismatch(inspectedResult) ? '#991B1B' : '#166534',
                      }}
                    >
                      {hasMathMismatch(inspectedResult)
                        ? 'Arithmetic Mismatch Detected'
                        : 'BVAS & Arithmetic Reconciled'}
                    </span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8, marginTop: 10 }}>
                    <div style={{ backgroundColor: '#FFFFFF', padding: 8, borderRadius: 8, textAlign: 'center' }}>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>Accredited (BVAS)</div>
                      <div className="font-mono" style={{ fontSize: 15, fontWeight: 700 }}>
                        {inspectedResult.accredited_voters || '—'}
                      </div>
                    </div>
                    <div style={{ backgroundColor: '#FFFFFF', padding: 8, borderRadius: 8, textAlign: 'center' }}>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>Valid Votes</div>
                      <div className="font-mono" style={{ fontSize: 15, fontWeight: 700 }}>
                        {inspectedResult.valid_votes || '—'}
                      </div>
                    </div>
                    <div style={{ backgroundColor: '#FFFFFF', padding: 8, borderRadius: 8, textAlign: 'center' }}>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>Invalid Votes</div>
                      <div className="font-mono" style={{ fontSize: 15, fontWeight: 700 }}>
                        {inspectedResult.invalid_votes || '—'}
                      </div>
                    </div>
                    <div style={{ backgroundColor: '#FFFFFF', padding: 8, borderRadius: 8, textAlign: 'center' }}>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>Total Cast</div>
                      <div className="font-mono" style={{ fontSize: 15, fontWeight: 700 }}>
                        {inspectedResult.total_votes_cast || '—'}
                      </div>
                    </div>
                  </div>

                  {inspectedResult.discrepancy_explanation && (
                    <div style={{ fontSize: 12, color: '#DC2626', marginTop: 10, fontWeight: 500 }}>
                      <strong>Flagged Issue:</strong> {inspectedResult.discrepancy_explanation}
                    </div>
                  )}
                </div>

                {/* Candidate Breakdown */}
                <div style={{ borderRadius: 12, border: '1px solid #ECE6DC', overflow: 'hidden' }}>
                  <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 8, padding: '10px 12px', backgroundColor: '#FAF8F2', borderBottom: '1px solid #ECE6DC' }}>
                    Party Vote Entries (Transcribed by Agent)
                  </div>
                  <div style={{ padding: '8px 12px' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                      <thead>
                        <tr style={{ backgroundColor: '#FAF8F2', borderBottom: '1px solid #ECE6DC' }}>
                          <th style={{ padding: '8px 12px', textAlign: 'left' }}>Party</th>
                          <th style={{ padding: '8px 12px', textAlign: 'left' }}>Candidate</th>
                          <th style={{ padding: '8px 12px', textAlign: 'right' }}>Votes</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(inspectedResult.entries || []).map((e) => {
                          const party = findParty(e.party_id);
                          const candidate = findCandidate(inspectedResult.election_id, e.candidate_id, party?.abbreviation);
                          return (
                            <tr key={e.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                              <td style={{ padding: '8px 12px', fontWeight: 700 }}>
                                <span
                                  style={{
                                    padding: '2px 6px',
                                    borderRadius: 4,
                                    backgroundColor: party?.colour || '#1e40af',
                                    color: '#FFFFFF',
                                    fontSize: 10,
                                  }}
                                >
                                  {party?.abbreviation || 'PARTY'}
                                </span>
                              </td>
                              <td style={{ padding: '8px 12px' }}>
                                {candidate?.candidateName || 'Flagbearer'}
                              </td>
                              <td style={{ padding: '8px 12px', textAlign: 'right', fontWeight: 700 }} className="font-mono">
                                {e.votes.toLocaleString()}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>

            {/* Drawer Actions */}
            <div style={{ marginTop: 'auto', paddingTop: 16, borderTop: '1px solid #ECE6DC', display: 'flex', gap: 10 }}>
              {inspectedResult.verification_level !== 'PUBLISHED' && inspectedResult.status !== 'PUBLISHED' ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleApproveResult(inspectedResult.id)}
                    style={{
                      flex: 1.4,
                      height: 42,
                      borderRadius: 9999,
                      backgroundColor: 'var(--color-primary, #2A1C16)',
                      color: '#FAF8F2',
                      border: 'none',
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    ✓ Approve &amp; Certify
                  </button>

                  <button
                    type="button"
                    onClick={() => setRejectionModalResult(inspectedResult)}
                    style={{
                      flex: 1,
                      height: 42,
                      borderRadius: 9999,
                      backgroundColor: '#FEF2F2',
                      border: '1px solid #FECACA',
                      color: '#DC2626',
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Request Clarification
                  </button>
                </>
              ) : (
                <div
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 16px',
                    borderRadius: 9999,
                    backgroundColor: '#F0FDF4',
                    border: '1px solid #BBF7D0',
                    color: '#166534',
                    fontSize: 12.5,
                    fontWeight: 600,
                  }}
                >
                  <IconCheckCircle size={16} />
                  <span>Certified on {new Date(inspectedResult.published_at || inspectedResult.updated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              )}
              {inspectedResult.status === 'PUBLISHED' && (
                <button
                  type="button"
                  onClick={() => handleRescindApproval(inspectedResult.id)}
                  style={{
                    flex: 1,
                    height: 42,
                    borderRadius: 9999,
                    backgroundColor: '#FEF2F2',
                    border: '1px solid #FECACA',
                    color: '#DC2626',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  ↩ Rescind Approval
                </button>
              )}

              <button
                type="button"
                onClick={() => setInspectedResult(null)}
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
                Close
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}

      {/* 8. REJECTION / CLARIFICATION REASON MODAL */}
      {rejectionModalResult && createPortal(
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10001,
            backgroundColor: 'rgba(0,0,0,0.6)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={() => setRejectionModalResult(null)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 24,
              maxWidth: 520,
              width: '100%',
              padding: 24,
              boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, color: '#DC2626' }}>
              <IconAlertTriangle size={22} />
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: 'var(--text-primary)' }}>
                Request Clarification from Field Agent
              </h3>
            </div>

            <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 16px 0', lineHeight: 1.5 }}>
              This will notify <strong>{rejectionModalResult.agent?.full_name || 'the PU agent'}</strong> of the
              discrepancy. The physical Form EC8A sheet remains sealed; the agent will be instructed to revise figures
              or submit explanatory notes.
            </p>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                Primary Reason for Discrepancy
              </label>
              <select
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                style={{
                  width: '100%',
                  height: 40,
                  padding: '0 12px',
                  borderRadius: 12,
                  border: '1px solid #ECE6DC',
                  fontSize: 13,
                  outline: 'none',
                }}
              >
                {COMMON_REJECTION_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                Reviewer Instructions / Notes (Optional)
              </label>
              <textarea
                rows={3}
                placeholder="Provide specific advice for the agent (e.g. check Accord line tally vs Form EC8A)..."
                value={rejectionNotes}
                onChange={(e) => setRejectionNotes(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: 12,
                  border: '1px solid #ECE6DC',
                  fontSize: 12.5,
                  outline: 'none',
                  resize: 'vertical',
                }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                onClick={() => setRejectionModalResult(null)}
                style={{
                  height: 38,
                  padding: '0 16px',
                  borderRadius: 9999,
                  backgroundColor: 'transparent',
                  border: '1px solid #ECE6DC',
                  fontSize: 12.5,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmRejection}
                style={{
                  height: 38,
                  padding: '0 20px',
                  borderRadius: 9999,
                  backgroundColor: '#DC2626',
                  color: '#FFFFFF',
                  border: 'none',
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Send Clarification Request
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}
      {/* 9. MANUAL RESULT ENTRY MODAL (Form EC8A optional — can upload later) */}
      {isManualEntryOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10010,
            backgroundColor: 'rgba(0,0,0,0.55)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
          onClick={() => setIsManualEntryOpen(false)}
        >
          <form
            onSubmit={handleManualEntrySubmit}
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: '#FFFFFF',
              width: '100%',
              maxWidth: 560,
              maxHeight: '90dvh',
              overflowY: 'auto',
              borderRadius: 22,
              border: '1px solid #ECE6DC',
              padding: 24,
              boxShadow: '0 24px 60px rgba(0,0,0,0.22)',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Manual Result Entry</h3>
                <p style={{ margin: '2px 0 0', fontSize: 12.5, color: 'var(--text-secondary)' }}>
                  Enter manually reported PU results. Form EC8A image is optional and can be uploaded later.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsManualEntryOpen(false)}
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

            <div>
              <label htmlFor="manual-election" style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Election</label>
              <select
                id="manual-election"
                value={manualElectionId}
                onChange={(e) => {
                  setManualElection(e.target.value);
                  setManualPartyVotes({});
                }}
                style={{ width: '100%', height: 40, borderRadius: 10, border: '1px solid #ECE6DC', padding: '0 10px' }}
              >
                {ELECTION_SCOPES.map((s) => (
                  <option key={s} value={getElectionId(s)}>{getElectionTitle(s)}</option>
                ))}
              </select>
            </div>

            {!isLgaLockedReviewer && (
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>LGA</label>
                <select
                  value={manualLgaId}
                  onChange={(e) => {
                    const nextLga = e.target.value;
                    setManualLgaId(nextLga);
                    const w = OYO_WARDS.find((x) => x.lga_id === nextLga);
                    if (w) {
                      setManualWardId(w.id);
                      const pu = OYO_POLLING_UNITS.find((x) => x.ward_id === w.id);
                      if (pu) setManualPuId(pu.id);
                    }
                  }}
                  style={{ width: '100%', height: 40, borderRadius: 10, border: '1px solid #ECE6DC', padding: '0 10px' }}
                >
                  {OYO_LGAS.map((l) => (
                    <option key={l.id} value={l.id}>{l.name}</option>
                  ))}
                </select>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Ward</label>
                <select
                  value={manualWardId}
                  onChange={(e) => {
                    const nextWard = e.target.value;
                    setManualWardId(nextWard);
                    const pu = OYO_POLLING_UNITS.find((x) => x.ward_id === nextWard);
                    if (pu) setManualPuId(pu.id);
                  }}
                  style={{ width: '100%', height: 40, borderRadius: 10, border: '1px solid #ECE6DC', padding: '0 10px' }}
                >
                  {manualWards.map((w) => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Polling Unit</label>
                <select
                  value={manualPuId}
                  onChange={(e) => setManualPuId(e.target.value)}
                  style={{ width: '100%', height: 40, borderRadius: 10, border: '1px solid #ECE6DC', padding: '0 10px' }}
                >
                  {manualPus.map((p) => (
                    <option key={p.id} value={p.id}>{p.code} - {p.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>BVAS Accredited</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={manualBvas}
                  onChange={(e) => setManualBvas(e.target.value)}
                  placeholder="e.g. 300"
                  style={{ width: '100%', height: 40, borderRadius: 10, border: '1px solid #ECE6DC', padding: '0 10px', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Rejected / Invalid Votes</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={manualRejected}
                  onChange={(e) => setManualRejected(e.target.value)}
                  style={{ width: '100%', height: 40, borderRadius: 10, border: '1px solid #ECE6DC', padding: '0 10px', boxSizing: 'border-box' }}
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Party Votes</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                {manualParties.map((acronym) => (
                  <div key={acronym}>
                    <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-secondary)' }}>{acronym}</span>
                    <input
                      type="number"
                      min={0}
                      placeholder="0"
                      value={manualPartyVotes[acronym] ?? ''}
                      onChange={(e) => setManualPartyVotes((prev) => ({ ...prev, [acronym]: e.target.value }))}
                      style={{ width: '100%', height: 38, borderRadius: 8, border: '1px solid #ECE6DC', padding: '0 8px', boxSizing: 'border-box' }}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                Form EC8A Image URL (Optional — can be uploaded later)
              </label>
              <input
                type="url"
                value={manualEc8aUrl}
                onChange={(e) => setManualEc8aUrl(e.target.value)}
                placeholder="Leave blank to upload Form EC8A later"
                style={{ width: '100%', height: 40, borderRadius: 10, border: '1px solid #ECE6DC', padding: '0 10px', boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
              <button
                type="button"
                onClick={() => setIsManualEntryOpen(false)}
                style={{ height: 40, padding: '0 16px', borderRadius: 9999, backgroundColor: 'transparent', border: '1px solid #ECE6DC', cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                style={{ height: 40, padding: '0 20px', borderRadius: 9999, backgroundColor: '#2A1C16', color: '#FAF8F2', border: 'none', fontWeight: 700, cursor: 'pointer' }}
              >
                Save Manual Result
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
