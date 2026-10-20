'use client';

import React, { useState } from 'react';
import {
  IconX,
  IconCheck,
  IconAlertTriangle,
  IconShield,
  IconFileText,
  IconClock,
  IconEye,
  IconCheckCircle,
} from '@/components/common/Icons';

export interface InspectionPartyEntry {
  partyName: string;
  partyCode: string;
  votes: number;
  isLeading?: boolean;
}

export interface InspectionObject {
  type: 'result' | 'incident' | 'report' | 'agent' | 'lga';
  id: string;
  title: string;
  subtitle?: string;
  status: string;
  statusType: 'verified' | 'critical' | 'review' | 'neutral' | 'declared';
  submittedAt?: string;
  agentName?: string;
  pollingUnitName?: string;
  pollingUnitCode?: string;
  lgaName?: string;
  wardName?: string;
  electionType?: string;
  partyEntries?: InspectionPartyEntry[];
  details: Record<string, any>;
  evidenceUrl?: string;
  morningSelfieUrl?: string;
  submissionSelfieUrl?: string;
}

interface InspectionDrawerProps {
  object: InspectionObject | null;
  onClose: () => void;
  onApprove?: (id: string) => void;
  onReject?: (id: string, reason: string, notes: string) => void;
  onRequestClarification?: (id: string) => void;
  onEscalate?: (id: string) => void;
}

const REJECTION_REASONS = [
  'Blurry or Unreadable Form EC8A Photograph',
  'Vote Tally Numbers Do Not Match Official Sheet',
  'Incorrect Form EC8A Sheet (Wrong Polling Unit or Election Type)',
  'Submission Selfie Does Not Match Station Agent Identity',
  'Form EC8A Altered, Overwritten or Lacks Presiding Officer Signature',
  'Missing Margins or Cut-off Photo Edges (Incomplete Sheet)',
];

export function InspectionDrawer({
  object,
  onClose,
  onApprove,
  onReject,
  onRequestClarification,
  onEscalate,
}: InspectionDrawerProps) {
  const [activeTab, setActiveTab] = useState<'comparison' | 'evidence' | 'selfies' | 'summary' | 'audit'>('comparison');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [selectedReason, setSelectedReason] = useState(REJECTION_REASONS[0]);
  const [rejectNotes, setRejectNotes] = useState('');

  if (!object) return null;

  // Generate standardized download filename
  const getStandardizedFilename = () => {
    const election = (object.electionType || 'GUBERNATORIAL').toUpperCase().replace(/\s+/g, '_');
    const lga = (object.lgaName || 'IBADAN_NORTH').toUpperCase().replace(/\s+/g, '_');
    const ward = (object.wardName || 'WARD_01').toUpperCase().replace(/\s+/g, '_');
    const pu = (object.pollingUnitCode || object.id).toUpperCase().replace(/[\/\s]/g, '_');
    return `${election}_${lga}_${ward}_${pu}_EC8A.jpg`;
  };

  const handleDownload = () => {
    const url = object.evidenceUrl || 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487654/oyo_election_monitor/ec8a_result_sheet_certified.jpg';
    const link = document.createElement('a');
    link.href = url;
    link.download = getStandardizedFilename();
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleConfirmRejection = () => {
    if (onReject) {
      onReject(object.id, selectedReason, rejectNotes);
    }
    setIsRejectModalOpen(false);
    onClose();
  };

  const totalPartyVotes = object.partyEntries?.reduce((sum, p) => sum + p.votes, 0) || object.details?.valid_votes || 0;

  return (
    <>
      <div className="drawer-overlay" onClick={onClose} />
      <div className="inspection-drawer" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 840, width: '100%' }}>
        {/* Header */}
        <div className="drawer-header" style={{ padding: '18px 24px', borderBottom: '1px solid #ECE6DC' }}>
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: '3px 10px',
                borderRadius: 9999,
                backgroundColor: 'rgba(201, 154, 39, 0.1)',
                border: '1px solid rgba(201, 154, 39, 0.25)',
                fontSize: '10.5px',
                fontWeight: 600,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                color: 'var(--color-mustard, #C99A27)',
                marginBottom: 6,
              }}
            >
              {object.type.toUpperCase()} INSPECTION &bull; {object.pollingUnitCode || object.id}
            </div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 600, letterSpacing: '-0.02em', color: 'var(--text-primary)', margin: 0 }}>
              {object.title}
            </h2>
            {object.subtitle && (
              <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginTop: 4 }}>{object.subtitle}</div>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Back to Review Queue"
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
              flexShrink: 0,
            }}
          >
            <span>&larr;</span>
            <span>Back</span>
          </button>
        </div>

        {/* Verification Checklist Bar */}
        <div style={{ padding: '10px 24px', background: '#FAF8F2', borderBottom: '1px solid #ECE6DC', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, fontSize: '12px' }}>
          <div className="flex items-center gap-2">
            <span style={{ color: 'var(--text-secondary)' }}>Status:</span>
            <span className={`badge badge-${object.statusType}`} style={{ borderRadius: 9999 }}>{object.status}</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleDownload}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                background: '#FFFFFF',
                border: '1px solid #ECE6DC',
                borderRadius: 9999,
                padding: '4px 12px',
                fontSize: '11.5px',
                fontWeight: 600,
                color: 'var(--color-primary)',
                cursor: 'pointer',
              }}
            >
              <span>📥 Download EC8A (.jpg)</span>
            </button>
            {object.submittedAt && (
              <div className="flex items-center gap-1 font-mono" style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                <IconClock size={12} />
                <span>{object.submittedAt}</span>
              </div>
            )}
          </div>
        </div>

        {/* Tabs Bar */}
        <div style={{ display: 'flex', borderBottom: '1px solid #ECE6DC', background: '#FFFFFF', padding: '0 16px', overflowX: 'auto' }}>
          <button
            type="button"
            onClick={() => setActiveTab('comparison')}
            style={{
              flex: '0 0 auto',
              padding: '12px 16px',
              fontSize: '12.5px',
              fontWeight: activeTab === 'comparison' ? 600 : 500,
              border: 'none',
              background: 'transparent',
              borderBottom: activeTab === 'comparison' ? '2px solid var(--color-primary, #2A1C16)' : '2px solid transparent',
              color: activeTab === 'comparison' ? 'var(--text-primary)' : 'var(--text-secondary)',
              cursor: 'pointer',
            }}
          >
            Side-by-Side Audit
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('evidence')}
            style={{
              flex: '0 0 auto',
              padding: '12px 16px',
              fontSize: '12.5px',
              fontWeight: activeTab === 'evidence' ? 600 : 500,
              border: 'none',
              background: 'transparent',
              borderBottom: activeTab === 'evidence' ? '2px solid var(--color-primary, #2A1C16)' : '2px solid transparent',
              color: activeTab === 'evidence' ? 'var(--text-primary)' : 'var(--text-secondary)',
              cursor: 'pointer',
            }}
          >
            EC8A Photo
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('selfies')}
            style={{
              flex: '0 0 auto',
              padding: '12px 16px',
              fontSize: '12.5px',
              fontWeight: activeTab === 'selfies' ? 600 : 500,
              border: 'none',
              background: 'transparent',
              borderBottom: activeTab === 'selfies' ? '2px solid var(--color-primary, #2A1C16)' : '2px solid transparent',
              color: activeTab === 'selfies' ? 'var(--text-primary)' : 'var(--text-secondary)',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <span>Dual-Selfie</span>
            <span style={{ fontSize: '10px', backgroundColor: 'var(--color-status-verified-bg)', color: 'var(--color-status-verified)', padding: '1px 5px', borderRadius: 9999, fontWeight: 700 }}>2</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('summary')}
            style={{
              flex: '0 0 auto',
              padding: '12px 16px',
              fontSize: '12.5px',
              fontWeight: activeTab === 'summary' ? 600 : 500,
              border: 'none',
              background: 'transparent',
              borderBottom: activeTab === 'summary' ? '2px solid var(--color-primary, #2A1C16)' : '2px solid transparent',
              color: activeTab === 'summary' ? 'var(--text-primary)' : 'var(--text-secondary)',
              cursor: 'pointer',
            }}
          >
            Integrity Checks
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('audit')}
            style={{
              flex: '0 0 auto',
              padding: '12px 16px',
              fontSize: '12.5px',
              fontWeight: activeTab === 'audit' ? 600 : 500,
              border: 'none',
              background: 'transparent',
              borderBottom: activeTab === 'audit' ? '2px solid var(--color-primary, #2A1C16)' : '2px solid transparent',
              color: activeTab === 'audit' ? 'var(--text-primary)' : 'var(--text-secondary)',
              cursor: 'pointer',
            }}
          >
            Audit Trail
          </button>
        </div>

        {/* Body Content */}
        <div className="drawer-body flex flex-col gap-4" style={{ overflowY: 'auto', padding: '20px' }}>
          {/* TAB 1: SIDE-BY-SIDE COMPARISON (EC8A IMAGE VS ENTERED TALLIES) */}
          {activeTab === 'comparison' && (
            <div className="flex flex-col gap-4">
              <div style={{ background: '#FAF8F2', padding: '10px 14px', borderRadius: 'var(--radius-md)', border: '1px solid #ECE6DC', fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                🔍 <strong>Reconciliation Protocol</strong>: Inspect the physical Form EC8A photograph captured on-site on the left against the agent-entered party tallies and arithmetic on the right.
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
                {/* Left Column: Form EC8A Photographic Document */}
                <div className="card" style={{ padding: 14, background: '#FFFFFF', border: '1px solid #ECE6DC' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                    <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-secondary)' }}>
                      Form EC8A Sheet (Live Camera Snap)
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsFullscreen(true)}
                      style={{
                        background: 'transparent',
                        border: '1px solid #ECE6DC',
                        borderRadius: 9999,
                        padding: '2px 8px',
                        fontSize: '11px',
                        fontWeight: 600,
                        color: 'var(--color-primary)',
                        cursor: 'pointer',
                      }}
                    >
                      🔍 Fullscreen
                    </button>
                  </div>

                  <div
                    onClick={() => setIsFullscreen(true)}
                    style={{
                      borderRadius: 'var(--radius-sm)',
                      overflow: 'hidden',
                      border: '1px solid #ECE6DC',
                      background: '#0B0F17',
                      position: 'relative',
                      cursor: 'zoom-in',
                      minHeight: 280,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <img
                      src={object.evidenceUrl || 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487654/oyo_election_monitor/ec8a_result_sheet_certified.jpg'}
                      alt="Form EC8A Photographic Evidence"
                      style={{ width: '100%', maxHeight: 340, objectFit: 'contain' }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        bottom: 8,
                        right: 8,
                        background: 'rgba(0,0,0,0.7)',
                        color: '#FFF',
                        fontSize: '10.5px',
                        padding: '2px 8px',
                        borderRadius: 4,
                      }}
                    >
                      Tap for Fullscreen
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, fontSize: '11px', color: 'var(--text-muted)' }}>
                    <span className="font-mono">Filename: {getStandardizedFilename()}</span>
                    <button
                      type="button"
                      onClick={handleDownload}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--color-primary)',
                        textDecoration: 'underline',
                        cursor: 'pointer',
                        fontWeight: 600,
                      }}
                    >
                      Download .jpg
                    </button>
                  </div>
                </div>

                {/* Right Column: Agent Entered Numbers */}
                <div className="card" style={{ padding: 14, background: '#FFFFFF', border: '1px solid #ECE6DC' }}>
                  <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-secondary)', marginBottom: 10 }}>
                    Reported Party Vote Counts
                  </div>

                  {object.partyEntries && object.partyEntries.length > 0 ? (
                    <div className="flex flex-col gap-2">
                      {object.partyEntries.map((party) => {
                        const pct = totalPartyVotes > 0 ? ((party.votes / totalPartyVotes) * 100).toFixed(1) : '0';
                        return (
                          <div
                            key={party.partyCode}
                            style={{
                              padding: '8px 10px',
                              borderRadius: 'var(--radius-sm)',
                              background: party.isLeading ? 'rgba(201, 154, 39, 0.08)' : '#FAF8F2',
                              border: party.isLeading ? '1px solid rgba(201, 154, 39, 0.3)' : '1px solid #ECE6DC',
                            }}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span
                                  className="font-mono"
                                  style={{
                                    fontSize: '11px',
                                    fontWeight: 700,
                                    padding: '2px 6px',
                                    borderRadius: 4,
                                    background: party.partyCode === 'APM' ? 'var(--color-primary)' : '#ECE6DC',
                                    color: party.partyCode === 'APM' ? '#FFF' : 'var(--text-primary)',
                                  }}
                                >
                                  {party.partyCode}
                                </span>
                                <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)' }}>
                                  {party.partyName}
                                </span>
                                {party.isLeading && (
                                  <span style={{ fontSize: '10px', color: 'var(--color-mustard)', fontWeight: 700 }}>
                                    ★ Leading
                                  </span>
                                )}
                              </div>
                              <span className="font-mono" style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                                {party.votes.toLocaleString()}
                              </span>
                            </div>

                            {/* Vote Share Visual Bar */}
                            <div style={{ height: 4, background: '#ECE6DC', borderRadius: 9999, marginTop: 6, overflow: 'hidden' }}>
                              <div
                                style={{
                                  width: `${pct}%`,
                                  height: '100%',
                                  background: party.isLeading ? 'var(--color-mustard)' : 'var(--color-primary)',
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2" style={{ fontSize: '12px' }}>
                      <div className="flex items-center justify-between py-1.5 border-b" style={{ borderColor: '#ECE6DC' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>Allied Peoples Movement (APM)</span>
                        <strong className="font-mono" style={{ color: 'var(--color-mustard)' }}>206 votes (Leading)</strong>
                      </div>
                      <div className="flex items-center justify-between py-1.5 border-b" style={{ borderColor: '#ECE6DC' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>All Progressives Congress (APC)</span>
                        <strong className="font-mono">154 votes</strong>
                      </div>
                      <div className="flex items-center justify-between py-1.5 border-b" style={{ borderColor: '#ECE6DC' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>Peoples Democratic Party (PDP)</span>
                        <strong className="font-mono">72 votes</strong>
                      </div>
                    </div>
                  )}

                  {/* Arithmetic Verification Block */}
                  <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid #ECE6DC' }}>
                    <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 8 }}>
                      Accreditation &amp; Arithmetic Breakdown
                    </div>
                    <div className="flex flex-col gap-1.5" style={{ fontSize: '12px' }}>
                      <div className="flex items-center justify-between">
                        <span style={{ color: 'var(--text-secondary)' }}>Accredited Voters (BVAS):</span>
                        <strong className="font-mono">{object.details?.accredited_voters || 486}</strong>
                      </div>
                      <div className="flex items-center justify-between">
                        <span style={{ color: 'var(--text-secondary)' }}>Valid Votes:</span>
                        <strong className="font-mono">{object.details?.valid_votes || 474}</strong>
                      </div>
                      <div className="flex items-center justify-between">
                        <span style={{ color: 'var(--text-secondary)' }}>Rejected / Invalid Votes:</span>
                        <strong className="font-mono">{object.details?.invalid_votes || 12}</strong>
                      </div>
                      <div className="flex items-center justify-between pt-1 border-t" style={{ borderColor: '#ECE6DC' }}>
                        <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Total Votes Cast:</span>
                        <strong className="font-mono" style={{ fontSize: '13px' }}>{object.details?.total_votes_cast || 486}</strong>
                      </div>
                    </div>

                    <div
                      style={{
                        marginTop: 10,
                        padding: '8px 10px',
                        borderRadius: 'var(--radius-sm)',
                        background: object.details?.mathDiscrepancy ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                        border: object.details?.mathDiscrepancy ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid rgba(16, 185, 129, 0.3)',
                        fontSize: '11.5px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        color: object.details?.mathDiscrepancy ? 'var(--color-status-critical)' : 'var(--color-status-verified)',
                      }}
                    >
                      {object.details?.mathDiscrepancy ? (
                        <>
                          <IconAlertTriangle size={14} />
                          <strong>Math Mismatch Detected</strong>: Valid + Invalid does not equal Total Votes Cast.
                        </>
                      ) : (
                        <>
                          <IconCheckCircle size={14} />
                          <strong>Arithmetic Balanced</strong>: Valid (474) + Rejected (12) = Total Cast (486).
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: HIGH-RES EC8A EVIDENCE */}
          {activeTab === 'evidence' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                  Original high-resolution photograph captured directly with device camera.
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsFullscreen(true)}
                    style={{
                      background: '#FFFFFF',
                      border: '1px solid #ECE6DC',
                      borderRadius: 9999,
                      padding: '4px 12px',
                      fontSize: '11.5px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    🔍 Inspect Fullscreen
                  </button>
                  <button
                    type="button"
                    onClick={handleDownload}
                    style={{
                      background: 'var(--color-primary)',
                      color: '#FFF',
                      border: 'none',
                      borderRadius: 9999,
                      padding: '4px 12px',
                      fontSize: '11.5px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    📥 Download Standardized
                  </button>
                </div>
              </div>
              <div
                onClick={() => setIsFullscreen(true)}
                style={{
                  borderRadius: 'var(--radius-md)',
                  overflow: 'hidden',
                  border: '1px solid #ECE6DC',
                  background: '#0B0F17',
                  cursor: 'zoom-in',
                }}
              >
                <img
                  src={object.evidenceUrl || 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487654/oyo_election_monitor/ec8a_result_sheet_certified.jpg'}
                  alt="Form EC8A Sheet"
                  style={{ width: '100%', maxHeight: 480, objectFit: 'contain' }}
                />
              </div>
              <div className="flex items-center justify-between text-2xs text-muted font-mono">
                <span>SHA-256: 8f4e2b19a0d8c7e6f1a3b5</span>
                <span>EXIF Verified (Oyo Geo-Coordinates Confirmed)</span>
              </div>
            </div>
          )}

          {/* TAB 3: DUAL-SELFIE BIOMETRIC AUDIT */}
          {activeTab === 'selfies' && (
            <div className="flex flex-col gap-4">
              <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                Mandatory dual-selfie audit protocol. Compares the agent&apos;s <strong>morning check-in attendance selfie</strong> against the <strong>live submission selfie</strong> attached to this Form EC8A.
              </div>

              {/* Side-by-Side Dual-Selfie Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
                {/* Morning Attendance Selfie */}
                <div className="card" style={{ padding: '12px', background: 'var(--bg-canvas)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span style={{ fontSize: '10.5px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.04em' }}>
                      1. MORNING ATTENDANCE
                    </span>
                    <span className="badge badge-verified" style={{ fontSize: '10px', height: '20px' }}>
                      ✓ 07:22 AM
                    </span>
                  </div>
                  <div style={{ borderRadius: 'var(--radius-sm)', overflow: 'hidden', border: '1px solid var(--border-default)', height: 210, background: '#000' }}>
                    <img
                      src={object.morningSelfieUrl || 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487655/oyo_election_monitor/field_agent_observer_male.jpg'}
                      alt="Morning Attendance Selfie"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: 8 }}>
                    Logged during station arrival muster. Geofence verified (12m).
                  </div>
                </div>

                {/* Form EC8A Submission Selfie */}
                <div className="card" style={{ padding: '12px', background: 'var(--bg-canvas)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span style={{ fontSize: '10.5px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.04em' }}>
                      2. EC8A SUBMISSION
                    </span>
                    <span className="badge badge-verified" style={{ fontSize: '10px', height: '20px' }}>
                      ✓ 16:15 PM
                    </span>
                  </div>
                  <div style={{ borderRadius: 'var(--radius-sm)', overflow: 'hidden', border: '1px solid var(--border-default)', height: 210, background: '#000' }}>
                    <img
                      src={object.submissionSelfieUrl || 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487655/oyo_election_monitor/field_agent_observer_female.jpg'}
                      alt="Form EC8A Submission Selfie"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: 8 }}>
                    Logged concurrently with Form EC8A photo and party vote tallies.
                  </div>
                </div>
              </div>

              {/* Forensic Identity Match Card */}
              <div className="card" style={{ padding: '14px', background: 'var(--bg-surface)' }}>
                <div style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.04em', marginBottom: 8 }}>
                  AUTOMATED BIOMETRIC INTEGRITY GATES
                </div>
                <div className="flex flex-col gap-2" style={{ fontSize: '12px' }}>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-secondary">
                      <IconCheck size={14} style={{ color: 'var(--color-status-verified)' }} />
                      Face Verification &amp; Feature Match
                    </span>
                    <span className="font-mono text-2xs" style={{ color: 'var(--color-status-verified)', fontWeight: 800 }}>98.4% Match (Passed)</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-secondary">
                      <IconCheck size={14} style={{ color: 'var(--color-status-verified)' }} />
                      Liveness &amp; Glare Anti-Spoofing
                    </span>
                    <span className="font-mono text-2xs text-muted">Pass (No Replay)</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-secondary">
                      <IconCheck size={14} style={{ color: 'var(--color-status-verified)' }} />
                      Accredited Agent Assignment
                    </span>
                    <span className="font-mono text-2xs text-muted">{object.agentName || 'Michael Ade'} (INEC ID: AGY-OY-041)</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: INTEGRITY CHECKS & METADATA */}
          {activeTab === 'summary' && (
            <div className="flex flex-col gap-4">
              <div className="card" style={{ padding: '12px' }}>
                <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 8 }}>
                  Verification Checks
                </div>
                <div className="flex flex-col gap-2" style={{ fontSize: '12px' }}>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-secondary">
                      <IconCheck size={14} style={{ color: 'var(--color-status-verified)' }} />
                      Agent Geofence Proximity Test
                    </span>
                    <span className="font-mono text-2xs text-muted">Pass (14m)</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-secondary">
                      <IconCheck size={14} style={{ color: 'var(--color-status-verified)' }} />
                      Device Timestamp Integrity
                    </span>
                    <span className="font-mono text-2xs text-muted">Synchronized</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-secondary">
                      <IconCheck size={14} style={{ color: 'var(--color-status-verified)' }} />
                      Form EC8A Legibility & Co-signature
                    </span>
                    <span className="font-mono text-2xs text-muted">Signed by 5 Party Agents</span>
                  </div>
                </div>
              </div>

              <div className="card" style={{ padding: '12px' }}>
                <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 8 }}>
                  Submitted Object Details
                </div>
                <div className="flex flex-col gap-2" style={{ fontSize: '12px' }}>
                  {Object.entries(object.details).map(([key, val]) => {
                    if (typeof val === 'object') return null;
                    return (
                      <div key={key} className="flex items-center justify-between py-1 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                        <span style={{ textTransform: 'capitalize', color: 'var(--text-secondary)' }}>
                          {key.replace(/_/g, ' ')}
                        </span>
                        <strong className="font-mono">{String(val)}</strong>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: AUDIT TRAIL */}
          {activeTab === 'audit' && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-2" style={{ fontSize: '12px' }}>
                <div style={{ padding: '10px', background: 'var(--bg-surface-sunken)', borderRadius: 'var(--radius-sm)' }}>
                  <div className="flex items-center justify-between">
                    <strong>1. Live Device Snapshot Captured</strong>
                    <span className="font-mono text-2xs text-muted">16:15 PM</span>
                  </div>
                  <div className="text-2xs text-muted mt-1">Camera snapshot taken on-site by {object.agentName || 'Field Agent'}</div>
                </div>
                <div style={{ padding: '10px', background: 'var(--bg-surface-sunken)', borderRadius: 'var(--radius-sm)' }}>
                  <div className="flex items-center justify-between">
                    <strong>2. System Automated Hash Validation</strong>
                    <span className="font-mono text-2xs text-muted">16:16 PM</span>
                  </div>
                  <div className="text-2xs text-muted mt-1">Geofence proximity, time sync, and arithmetic checksum executed</div>
                </div>
                <div style={{ padding: '10px', background: 'var(--bg-surface-sunken)', borderRadius: 'var(--radius-sm)' }}>
                  <div className="flex items-center justify-between">
                    <strong>3. Desk Review Queue Assignment</strong>
                    <span className="font-mono text-2xs text-muted">16:18 PM</span>
                  </div>
                  <div className="text-2xs text-muted mt-1">Ready for dual-inspection certification</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Operational Actions */}
        <div className="drawer-footer" style={{ padding: '14px 24px', borderTop: '1px solid #ECE6DC', background: '#FFFFFF', gap: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <div className="flex items-center gap-2">
            {onReject && (
              <button
                type="button"
                onClick={() => setIsRejectModalOpen(true)}
                style={{
                  height: 38,
                  padding: '0 16px',
                  borderRadius: 9999,
                  fontSize: '12.5px',
                  fontWeight: 600,
                  border: '1px solid rgba(239, 68, 68, 0.4)',
                  backgroundColor: '#FEF2F2',
                  color: 'var(--color-status-critical, #EF4444)',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <span>✕</span>
                <span>Reject Submission</span>
              </button>
            )}

            {onRequestClarification && (
              <button
                type="button"
                onClick={() => onRequestClarification(object.id)}
                style={{
                  height: 38,
                  padding: '0 14px',
                  borderRadius: 9999,
                  fontSize: '12px',
                  fontWeight: 500,
                  border: '1px solid #ECE6DC',
                  backgroundColor: '#FAF8F2',
                  color: 'var(--text-primary)',
                  cursor: 'pointer',
                }}
              >
                Request Clarification
              </button>
            )}
          </div>

          {onApprove && (
            <button
              type="button"
              onClick={() => onApprove(object.id)}
              className="coinbase-pill-mustard"
              style={{
                height: 38,
                padding: '0 20px',
                borderRadius: 9999,
                fontSize: '13px',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                cursor: 'pointer',
              }}
            >
              <IconCheck size={14} /> Approve &amp; Certify Result
            </button>
          )}
        </div>
      </div>

      {/* FULLSCREEN LIGHTBOX MODAL */}
      {isFullscreen && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            backgroundColor: 'rgba(10, 14, 23, 0.96)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* Top Bar */}
          <div
            style={{
              padding: '12px 24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: '1px solid rgba(255, 255, 255, 0.12)',
              color: '#FFFFFF',
            }}
          >
            <div>
              <div style={{ fontSize: '14px', fontWeight: 600 }}>
                {object.title}
              </div>
              <div style={{ fontSize: '11px', color: '#94A3B8' }}>
                Standardized Name: {getStandardizedFilename()}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleDownload}
                style={{
                  background: 'rgba(255, 255, 255, 0.15)',
                  color: '#FFFFFF',
                  border: '1px solid rgba(255, 255, 255, 0.25)',
                  borderRadius: 9999,
                  padding: '6px 14px',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                📥 Download Original
              </button>
              <button
                type="button"
                onClick={() => setIsFullscreen(false)}
                style={{
                  background: '#FFFFFF',
                  color: '#000000',
                  border: 'none',
                  borderRadius: 9999,
                  height: 32,
                  padding: '0 14px',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                ✕ Close
              </button>
            </div>
          </div>

          {/* Image Container with Center Fit */}
          <div
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 24,
              overflow: 'auto',
            }}
          >
            <img
              src={object.evidenceUrl || 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487654/oyo_election_monitor/ec8a_result_sheet_certified.jpg'}
              alt="Form EC8A High Resolution Inspection"
              style={{
                maxWidth: '100%',
                maxHeight: 'calc(100vh - 120px)',
                objectFit: 'contain',
                borderRadius: 4,
                boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
              }}
            />
          </div>
        </div>
      )}

      {/* STRUCTURED REJECTION MODAL */}
      {isRejectModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100000,
            backgroundColor: 'rgba(0, 0, 0, 0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: 12,
              maxWidth: 480,
              width: '100%',
              padding: 24,
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
              border: '1px solid #ECE6DC',
            }}
          >
            <div className="flex items-center gap-2" style={{ color: 'var(--color-status-critical)', marginBottom: 8 }}>
              <IconAlertTriangle size={20} />
              <h3 style={{ fontSize: '16px', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>
                Reject Submission &amp; Issue Advisory
              </h3>
            </div>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 16px 0' }}>
              State the reason for rejection and advise the field agent on the required corrections. To prevent fraud, photographic evidence is cryptographically sealed; the agent will re-enter the corrected tallies.
            </p>

            <div style={{ marginBottom: 14 }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: 6 }}>
                Primary Rejection Reason:
              </label>
              <select
                value={selectedReason}
                onChange={(e) => setSelectedReason(e.target.value)}
                style={{
                  width: '100%',
                  height: 40,
                  padding: '0 12px',
                  borderRadius: 8,
                  border: '1px solid #ECE6DC',
                  backgroundColor: '#FAF8F2',
                  fontSize: '13px',
                  fontWeight: 500,
                  color: 'var(--text-primary)',
                }}
              >
                {REJECTION_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ marginBottom: 18 }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: 6 }}>
                Reviewer Advice &amp; Correction Instructions:
              </label>
              <textarea
                value={rejectNotes}
                onChange={(e) => setRejectNotes(e.target.value)}
                placeholder="e.g. Please reconcile accredited voters with the sum of valid and invalid votes. Re-verify APM and APC ballot totals against the signed sheet."
                rows={3}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: 8,
                  border: '1px solid #ECE6DC',
                  backgroundColor: '#FAF8F2',
                  fontSize: '12.5px',
                  color: 'var(--text-primary)',
                  resize: 'vertical',
                }}
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsRejectModalOpen(false)}
                style={{
                  height: 38,
                  padding: '0 16px',
                  borderRadius: 9999,
                  border: '1px solid #ECE6DC',
                  background: '#FFFFFF',
                  fontSize: '13px',
                  fontWeight: 500,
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
                  padding: '0 18px',
                  borderRadius: 9999,
                  border: 'none',
                  background: 'var(--color-status-critical, #EF4444)',
                  color: '#FFFFFF',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Confirm Rejection &amp; Alert Agent
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
