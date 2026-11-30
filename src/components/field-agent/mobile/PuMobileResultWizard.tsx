'use client';

import React, { useState, useRef, useMemo } from 'react';
import { PollingUnit, Ward, LGA } from '@/types';
import { MOCK_PARTIES, PublicElectionEvent } from '@/data/oyo-data';
import {
  IconCamera,
  IconCheck,
  IconCheckCircle,
  IconAlertTriangle,
  IconAlertOctagon,
  IconChevronRight,
  IconChevronDown,
  IconRefresh,
  IconLock,
  IconArrowLeft,
} from '@/components/common/Icons';

export interface PuSubmissionReceipt {
  id: string;
  puName: string;
  puCode: string;
  electionName?: string;
  totalVotesCast: number;
  accreditedVoters: number;
  timestamp: string;
}

export interface PuMobileResultWizardProps {
  activePu: PollingUnit;
  activeWard?: Ward;
  activeLga?: LGA;
  assignedElections?: PublicElectionEvent[];
  selectedElectionId?: string;
  onSelectElectionId?: (id: string) => void;
  accreditedVoters: number;
  setAccreditedVoters: (val: number) => void;
  invalidVotes: number;
  setInvalidVotes: (val: number) => void;
  partyVotes: Record<string, number>;
  setPartyVotes: React.Dispatch<React.SetStateAction<Record<string, number>>>;
  ec8aPhotoUrl: string | null;
  setEc8aPhotoUrl: (url: string | null) => void;
  ec8aPhotoUploaded: boolean;
  setEc8aPhotoUploaded: (val: boolean) => void;
  submissionSelfieUrl: string | null;
  setSubmissionSelfieUrl: (url: string | null) => void;
  submissionSelfieTaken: boolean;
  setSubmissionSelfieTaken: (val: boolean) => void;
  isSubmitting: boolean;
  submittedReceipt?: PuSubmissionReceipt | null;
  onSubmit: (e: React.FormEvent) => void;
  onCancel?: () => void;
  rejectionNotice?: { reason: string; notes?: string } | null;
}

// Oyo State Big 4 priority parties (APM, APC, PDP, Accord)
const BIG_FOUR_PARTIES = [
  { acronym: 'APM', name: 'Allied Peoples Movement', colour: '#1e40af', bgLight: '#EFF6FF', border: '#93C5FD' },
  { acronym: 'APC', name: 'All Progressives Congress', colour: '#0284c7', bgLight: '#F0F9FF', border: '#BAE6FD' },
  { acronym: 'PDP', name: 'Peoples Democratic Party', colour: '#16a34a', bgLight: '#F0FDF4', border: '#BBF7D0' },
  { acronym: 'A', name: 'Accord Party', colour: '#d97706', bgLight: '#FFFBEB', border: '#FDE68A' },
];

export function PuMobileResultWizard({
  activePu,
  activeWard,
  activeLga,
  assignedElections,
  selectedElectionId,
  onSelectElectionId,
  accreditedVoters,
  setAccreditedVoters,
  invalidVotes,
  setInvalidVotes,
  partyVotes,
  setPartyVotes,
  ec8aPhotoUrl,
  setEc8aPhotoUrl,
  ec8aPhotoUploaded,
  setEc8aPhotoUploaded,
  submissionSelfieUrl,
  setSubmissionSelfieUrl,
  submissionSelfieTaken,
  setSubmissionSelfieTaken,
  isSubmitting,
  submittedReceipt,
  onSubmit,
  onCancel,
  rejectionNotice,
}: PuMobileResultWizardProps) {
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(
    ec8aPhotoUploaded ? (submissionSelfieTaken ? 3 : 2) : 1
  );
  const [isOtherPartiesOpen, setIsOtherPartiesOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const selfieInputRef = useRef<HTMLInputElement | null>(null);

  // Compute live vote totals
  const totalValidVotes = useMemo(() => {
    return Object.values(partyVotes).reduce((sum, v) => sum + (Number(v) || 0), 0);
  }, [partyVotes]);

  const totalVotesCast = totalValidVotes + (Number(invalidVotes) || 0);
  const isBalanced = accreditedVoters > 0 && totalVotesCast === accreditedVoters;
  const isOverAccredited = totalVotesCast > accreditedVoters && accreditedVoters > 0;
  const discrepancy = Math.abs(totalVotesCast - accreditedVoters);

  // Separate Big 4 from remaining minor parties
  const bigFourAcronyms = new Set(BIG_FOUR_PARTIES.map((p) => p.acronym.toUpperCase()));
  const minorParties = useMemo(() => {
    return MOCK_PARTIES.filter((p) => {
      const acr = p.abbreviation.toUpperCase();
      return !bigFourAcronyms.has(acr) && acr !== 'ACCORD';
    });
  }, [bigFourAcronyms]);

  // Handle direct phone camera photo capture (Form EC8A)
  const handlePhotoCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setEc8aPhotoUrl(reader.result);
          setEc8aPhotoUploaded(true);
          // Immediately prompt agent selfie verification after Form EC8A photo
          setCurrentStep(2);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Handle front-camera verification selfie capture
  const handleSelfieCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setSubmissionSelfieUrl(reader.result);
          setSubmissionSelfieTaken(true);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePartyVoteChange = (acronym: string, valStr: string) => {
    const num = Math.max(0, parseInt(valStr, 10) || 0);
    setPartyVotes((prev) => ({
      ...prev,
      [acronym]: num,
    }));
  };

  if (submittedReceipt) {
    return (
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 20,
          border: '2px solid #16A34A',
          boxShadow: '0 8px 28px rgba(22, 163, 74, 0.14)',
          overflow: 'hidden',
          maxWidth: 680,
          margin: '0 auto',
        }}
      >
        <div
          style={{
            backgroundColor: '#15803D',
            color: '#FFFFFF',
            padding: '28px 24px',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              backgroundColor: 'rgba(255,255,255,0.2)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 12,
            }}
          >
            <IconCheckCircle size={32} />
          </div>
          <h3 style={{ margin: 0, fontSize: '20px', fontWeight: 800 }}>
            Official Result Submitted!
          </h3>
          <p style={{ margin: '6px 0 0 0', fontSize: '13px', opacity: 0.9 }}>
            Your Form EC8A return, verification selfie, and vote tallies have been transmitted.
          </p>
        </div>

        <div style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div
            style={{
              padding: '14px 16px',
              borderRadius: 12,
              backgroundColor: '#F0FDF4',
              border: '1px solid #BBF7D0',
              fontSize: '13px',
              color: '#166534',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <IconLock size={16} />
            <span>Status: Queued for Situation Room Reviewer Certification</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10, fontSize: '13px' }}>
            <div style={{ padding: '10px 12px', background: '#FAF8F2', borderRadius: 10, border: '1px solid #ECE6DC' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '11px', display: 'block' }}>Polling Unit</span>
              <strong style={{ color: 'var(--text-primary)' }}>{submittedReceipt.puName}</strong>
              <div className="font-mono" style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                {submittedReceipt.puCode}
              </div>
              {submittedReceipt.electionName && (
                <div style={{ fontSize: '11px', fontWeight: 700, color: '#15803D', marginTop: 2 }}>
                  {submittedReceipt.electionName}
                </div>
              )}
            </div>

            <div style={{ padding: '10px 12px', background: '#FAF8F2', borderRadius: 10, border: '1px solid #ECE6DC' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '11px', display: 'block' }}>Reference ID</span>
              <strong className="font-mono" style={{ color: 'var(--text-primary)', fontSize: '12px' }}>
                {submittedReceipt.id}
              </strong>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{submittedReceipt.timestamp}</div>
            </div>

            <div style={{ padding: '10px 12px', background: '#FAF8F2', borderRadius: 10, border: '1px solid #ECE6DC' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '11px', display: 'block' }}>BVAS Accredited</span>
              <strong className="font-mono" style={{ color: 'var(--text-primary)' }}>
                {submittedReceipt.accreditedVoters}
              </strong>
            </div>

            <div style={{ padding: '10px 12px', background: '#FAF8F2', borderRadius: 10, border: '1px solid #ECE6DC' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '11px', display: 'block' }}>Total Votes Cast</span>
              <strong className="font-mono" style={{ color: '#15803D' }}>
                {submittedReceipt.totalVotesCast}
              </strong>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 6 }}>
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                style={{
                  height: 48,
                  width: '100%',
                  borderRadius: 12,
                  backgroundColor: '#2A1C16',
                  color: '#FAF8F2',
                  border: 'none',
                  fontSize: '14px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Return to Agent Workspace
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        border: '1px solid #ECE6DC',
        boxShadow: '0 4px 20px rgba(42, 28, 22, 0.08)',
        overflow: 'hidden',
        maxWidth: 680,
        margin: '0 auto',
      }}
    >
      {/* 1. Header Bar with Station Delimitation */}
      <div
        style={{
          background: 'linear-gradient(135deg, #2A1C16 0%, #1A110D 100%)',
          padding: '16px 20px',
          color: '#FAF8F2',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span
            style={{
              padding: '3px 8px',
              borderRadius: 6,
              backgroundColor: 'var(--color-mustard, #C99A27)',
              color: '#2A1C16',
              fontSize: '11px',
              fontWeight: 800,
              letterSpacing: '0.04em',
            }}
          >
            FORM EC8A WIZARD
          </span>
          <span className="font-mono" style={{ fontSize: '11.5px', color: '#D4C5B9', fontWeight: 600 }}>
            {activePu.code}
          </span>
        </div>

        <h2 style={{ fontSize: '16.5px', fontWeight: 800, margin: '8px 0 2px 0', lineHeight: 1.3 }}>
          {activePu.name}
        </h2>
        <div style={{ fontSize: '12px', color: '#B8AFA6' }}>
          {activeWard?.name} • {activeLga?.name}
        </div>

        {/* 4-Step Progress Indicators */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 6,
            marginTop: 14,
            paddingTop: 12,
            borderTop: '1px solid rgba(255, 255, 255, 0.12)',
          }}
        >
          {/* Step 1 Pill */}
          <button
            type="button"
            onClick={() => setCurrentStep(1)}
            style={{
              background: currentStep === 1 ? '#C99A27' : ec8aPhotoUploaded ? '#16A34A' : 'rgba(255,255,255,0.12)',
              color: currentStep === 1 ? '#2A1C16' : '#FFFFFF',
              border: 'none',
              borderRadius: 8,
              padding: '6px 4px',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3,
            }}
          >
            {ec8aPhotoUploaded ? '✓ 1. EC8A' : '1. EC8A'}
          </button>

          {/* Step 2 Pill: Agent Selfie */}
          <button
            type="button"
            onClick={() => setCurrentStep(2)}
            style={{
              background: currentStep === 2 ? '#C99A27' : submissionSelfieTaken ? '#16A34A' : 'rgba(255,255,255,0.12)',
              color: currentStep === 2 ? '#2A1C16' : '#FFFFFF',
              border: 'none',
              borderRadius: 8,
              padding: '6px 4px',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3,
            }}
          >
            {submissionSelfieTaken ? '✓ 2. Selfie' : '2. Selfie'}
          </button>

          {/* Step 3 Pill: Votes */}
          <button
            type="button"
            onClick={() => setCurrentStep(3)}
            style={{
              background: currentStep === 3 ? '#C99A27' : totalVotesCast > 0 ? '#16A34A' : 'rgba(255,255,255,0.12)',
              color: currentStep === 3 ? '#2A1C16' : '#FFFFFF',
              border: 'none',
              borderRadius: 8,
              padding: '6px 4px',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3,
            }}
          >
            {totalVotesCast > 0 ? '✓ 3. Votes' : '3. Votes'}
          </button>

          {/* Step 4 Pill: Send */}
          <button
            type="button"
            onClick={() => setCurrentStep(4)}
            style={{
              background: currentStep === 4 ? '#C99A27' : 'rgba(255,255,255,0.12)',
              color: currentStep === 4 ? '#2A1C16' : '#FFFFFF',
              border: 'none',
              borderRadius: 8,
              padding: '6px 4px',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3,
            }}
          >
            4. Send
          </button>
        </div>
      </div>

      {/* Urgent Rejection Notice Banner if Review Desk requested correction */}
      {rejectionNotice && (
        <div
          style={{
            background: '#FEF2F2',
            borderBottom: '2px solid #EF4444',
            padding: '14px 20px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#B91C1C', fontWeight: 800, fontSize: '13.5px' }}>
            <IconAlertOctagon size={18} />
            <span>REVISION REQUIRED BY REVIEW DESK</span>
          </div>
          <div style={{ fontSize: '12.5px', color: '#7F1D1D', marginTop: 4 }}>
            <strong>Reason:</strong> {rejectionNotice.reason}
          </div>
          {rejectionNotice.notes && (
            <div style={{ fontSize: '12px', color: '#991B1B', marginTop: 4, background: '#FEE2E2', padding: '6px 10px', borderRadius: 6 }}>
              {rejectionNotice.notes}
            </div>
          )}
        </div>
      )}

      {/* 2. Wizard Content Body */}
      <div style={{ padding: '20px clamp(16px, 4vw, 28px)' }}>
        {/* Election Type Selector — only shown when agent is assigned 2+ election types */}
        {assignedElections && assignedElections.length > 1 && (
          <div
            style={{
              marginBottom: 18,
              padding: '12px 14px',
              borderRadius: 12,
              backgroundColor: '#FFFBEB',
              border: '1px solid #FDE68A',
            }}
          >
            <div style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: '#92400E', marginBottom: 8 }}>
              Select Election Type for This Upload
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 8 }}>
              {assignedElections.map((elec) => {
                const isSelected = elec.id === selectedElectionId;
                const typeLabel =
                  elec.type === 'SENATORIAL'
                    ? 'Senatorial'
                    : elec.type === 'FEDERAL_HOUSE_OF_REPRESENTATIVES'
                      ? 'House of Reps'
                      : elec.type === 'GOVERNORSHIP'
                        ? 'Governorship'
                        : elec.type === 'STATE_HOUSE_OF_ASSEMBLY'
                          ? 'House of Assembly'
                          : elec.type;
                return (
                  <button
                    key={elec.id}
                    type="button"
                    onClick={() => onSelectElectionId?.(elec.id)}
                    style={{
                      textAlign: 'left',
                      padding: '10px 12px',
                      borderRadius: 10,
                      border: isSelected ? '2px solid #C99A27' : '1px solid #E5E0D5',
                      backgroundColor: isSelected ? '#FFFFFF' : '#FAF8F2',
                      cursor: 'pointer',
                      boxShadow: isSelected ? '0 2px 8px rgba(201, 154, 39, 0.18)' : 'none',
                    }}
                  >
                    <div style={{ fontSize: '11px', fontWeight: 800, color: isSelected ? '#B45309' : 'var(--text-muted)', textTransform: 'uppercase' }}>
                      {typeLabel}
                    </div>
                    <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)', marginTop: 2 }}>
                      {elec.name}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------ */}
        {/* STEP 1: FORM EC8A PHOTO CAPTURE                             */}
        {/* ------------------------------------------------------------ */}
        {currentStep === 1 && (
          <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div>
              <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--color-mustard, #C99A27)' }}>
                STEP 1 OF 4
              </span>
              <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', margin: '4px 0 4px 0' }}>
                Snap Stamped Form EC8A Sheet
              </h3>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0 }}>
                Point your phone camera straight at the physical paper. Ensure the INEC official stamp and signatures are clearly visible.
              </p>
            </div>

            {/* Hidden native camera capture input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handlePhotoCapture}
              style={{ display: 'none' }}
            />

            {ec8aPhotoUrl ? (
              /* Photo Preview with Clarity Confirmation */
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div
                  style={{
                    position: 'relative',
                    borderRadius: 14,
                    overflow: 'hidden',
                    border: '2px solid #16A34A',
                    boxShadow: '0 4px 14px rgba(22, 163, 74, 0.15)',
                    background: '#000000',
                  }}
                >
                  <img
                    src={ec8aPhotoUrl}
                    alt="Captured Form EC8A"
                    style={{ width: '100%', maxHeight: 380, objectFit: 'contain', display: 'block' }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      top: 10,
                      right: 10,
                      background: 'rgba(22, 163, 74, 0.9)',
                      color: '#FFFFFF',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      padding: '4px 10px',
                      borderRadius: 9999,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <IconCheck size={14} /> Photo Attached
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(2)}
                    style={{
                      height: 52,
                      width: '100%',
                      borderRadius: 14,
                      backgroundColor: '#16A34A',
                      color: '#FFFFFF',
                      border: 'none',
                      fontSize: '15px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      boxShadow: '0 4px 12px rgba(22, 163, 74, 0.3)',
                    }}
                  >
                    <span>Photo Is Clear &mdash; Proceed to Agent Selfie</span>
                    <IconChevronRight size={18} />
                  </button>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    style={{
                      height: 44,
                      width: '100%',
                      borderRadius: 12,
                      backgroundColor: '#FAF8F2',
                      color: 'var(--text-secondary)',
                      border: '1px solid #ECE6DC',
                      fontSize: '13.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                    }}
                  >
                    <IconRefresh size={15} />
                    <span>Retake Photo</span>
                  </button>
                </div>
              </div>
            ) : (
              /* Big 1-Tap Camera Shutter Button */
              <div
                style={{
                  padding: '32px 20px',
                  borderRadius: 16,
                  border: '2px dashed #C99A27',
                  backgroundColor: '#FFFDF9',
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 16,
                }}
              >
                <div
                  style={{
                    width: 72,
                    height: 72,
                    borderRadius: '50%',
                    backgroundColor: 'rgba(201, 154, 39, 0.15)',
                    color: '#C99A27',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <IconCamera size={36} />
                </div>

                <div>
                  <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)' }}>
                    No Photo Taken Yet
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: 4 }}>
                    Tap the button below to launch your phone camera immediately
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    height: 54,
                    width: '100%',
                    maxWidth: 360,
                    borderRadius: 14,
                    backgroundColor: 'var(--color-primary, #2A1C16)',
                    color: '#FAF8F2',
                    border: 'none',
                    fontSize: '15px',
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    boxShadow: '0 4px 14px rgba(42, 28, 22, 0.2)',
                  }}
                >
                  <IconCamera size={20} style={{ color: '#C99A27' }} />
                  <span>TAP TO OPEN CAMERA</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* ------------------------------------------------------------ */}
        {/* STEP 2: LIVE AGENT VERIFICATION SELFIE (DUAL-SELFIE CHECK)   */}
        {/* ------------------------------------------------------------ */}
        {currentStep === 2 && (
          <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--color-mustard, #C99A27)' }}>
                  STEP 2 OF 4
                </span>
                <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', margin: '4px 0 4px 0' }}>
                  Live Agent Verification Selfie
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-secondary)',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <IconArrowLeft size={13} />
                <span>EC8A Photo</span>
              </button>
            </div>

            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0 }}>
              Dual-selfie verification confirms you are physically at <strong>{activePu.name}</strong> submitting this Form EC8A return.
            </p>

            {/* Hidden front-camera selfie capture input */}
            <input
              ref={selfieInputRef}
              type="file"
              accept="image/*"
              capture="user"
              onChange={handleSelfieCapture}
              style={{ display: 'none' }}
            />

            {submissionSelfieUrl ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div
                  style={{
                    position: 'relative',
                    borderRadius: 14,
                    overflow: 'hidden',
                    border: '2px solid #16A34A',
                    boxShadow: '0 4px 14px rgba(22, 163, 74, 0.15)',
                    background: '#000000',
                  }}
                >
                  <img
                    src={submissionSelfieUrl}
                    alt="Agent Verification Selfie"
                    style={{ width: '100%', maxHeight: 340, objectFit: 'contain', display: 'block' }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      top: 10,
                      right: 10,
                      background: 'rgba(22, 163, 74, 0.9)',
                      color: '#FFFFFF',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      padding: '4px 10px',
                      borderRadius: 9999,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <IconCheck size={14} /> Selfie Verified
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(3)}
                    style={{
                      height: 52,
                      width: '100%',
                      borderRadius: 14,
                      backgroundColor: '#16A34A',
                      color: '#FFFFFF',
                      border: 'none',
                      fontSize: '15px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      boxShadow: '0 4px 12px rgba(22, 163, 74, 0.3)',
                    }}
                  >
                    <span>Selfie Verified — Proceed to Enter Votes</span>
                    <IconChevronRight size={18} />
                  </button>

                  <button
                    type="button"
                    onClick={() => selfieInputRef.current?.click()}
                    style={{
                      height: 44,
                      width: '100%',
                      borderRadius: 12,
                      backgroundColor: '#FAF8F2',
                      color: 'var(--text-primary)',
                      border: '1px solid #ECE6DC',
                      fontSize: '13.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                    }}
                  >
                    <IconRefresh size={15} />
                    <span>Retake Verification Selfie</span>
                  </button>
                </div>
              </div>
            ) : (
              <div
                style={{
                  padding: '32px 20px',
                  borderRadius: 16,
                  border: '2px dashed #C99A27',
                  backgroundColor: '#FFFDF9',
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 16,
                }}
              >
                <div
                  style={{
                    width: 72,
                    height: 72,
                    borderRadius: '50%',
                    backgroundColor: 'rgba(201, 154, 39, 0.15)',
                    color: '#C99A27',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <IconCamera size={36} />
                </div>

                <div>
                  <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)' }}>
                    Take Verification Selfie
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: 4 }}>
                    Required before entering vote tallies for dual-selfie authentication
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => selfieInputRef.current?.click()}
                  style={{
                    height: 54,
                    width: '100%',
                    maxWidth: 360,
                    borderRadius: 14,
                    backgroundColor: '#2A1C16',
                    color: '#FAF8F2',
                    border: 'none',
                    fontSize: '15px',
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    boxShadow: '0 4px 12px rgba(42, 28, 22, 0.25)',
                  }}
                >
                  <IconCamera size={20} style={{ color: '#C99A27' }} />
                  <span>TAP TO TAKE SELFIE</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* ------------------------------------------------------------ */}
        {/* STEP 3: ENTER BVAS COUNT & PARTY VOTE TALLIES               */}
        {/* ------------------------------------------------------------ */}
        {currentStep === 3 && (
          <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--color-mustard, #C99A27)' }}>
                  STEP 3 OF 4
                </span>
                <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', margin: '4px 0 0 0' }}>
                  Enter Vote Tallies
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCurrentStep(2)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-secondary)',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <IconArrowLeft size={13} />
                <span>View Photo</span>
              </button>
            </div>

            {/* CARD 1: BVAS Accreditation Input */}
            <div
              style={{
                padding: '16px 18px',
                borderRadius: 14,
                backgroundColor: '#FAF8F2',
                border: '1px solid #ECE6DC',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <label style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)' }}>
                  1. Accredited Voters (BVAS Machine Total)
                </label>
                <span className="font-mono" style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  Reg: {activePu.registered_voters || 650}
                </span>
              </div>
              <input
                type="tel"
                inputMode="numeric"
                pattern="[0-9]*"
                value={accreditedVoters === 0 ? '' : accreditedVoters}
                onChange={(e) => setAccreditedVoters(Math.max(0, parseInt(e.target.value, 10) || 0))}
                placeholder="0"
                style={{
                  width: '100%',
                  height: 52,
                  borderRadius: 12,
                  border: '2px solid #D1D5DB',
                  fontSize: '24px',
                  fontWeight: 800,
                  textAlign: 'center',
                  backgroundColor: '#FFFFFF',
                  color: 'var(--text-primary)',
                  outline: 'none',
                }}
                onFocus={(e) => (e.target.style.borderColor = '#C99A27')}
                onBlur={(e) => (e.target.style.borderColor = '#D1D5DB')}
              />
            </div>

            {/* CARD 2: BIG 4 PARTIES (APM, APC, PDP, ACCORD) */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <span style={{ fontSize: '12px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-primary)', letterSpacing: '0.04em' }}>
                  2. Major Political Parties (Oyo State)
                </span>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  Large Dial Keypad
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {BIG_FOUR_PARTIES.map((party) => {
                  const currentVote = partyVotes[party.acronym] || 0;
                  return (
                    <div
                      key={party.acronym}
                      style={{
                        padding: '12px 16px',
                        borderRadius: 14,
                        backgroundColor: party.bgLight,
                        border: `1.5px solid ${party.border}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span
                            style={{
                              padding: '4px 10px',
                              borderRadius: 8,
                              backgroundColor: party.colour,
                              color: '#FFFFFF',
                              fontSize: '13px',
                              fontWeight: 800,
                              letterSpacing: '0.04em',
                            }}
                          >
                            {party.acronym}
                          </span>
                          <span style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {party.name}
                          </span>
                        </div>
                      </div>

                      {/* Large Thumb Input for this party */}
                      <input
                        type="tel"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        value={currentVote === 0 ? '' : currentVote}
                        onChange={(e) => handlePartyVoteChange(party.acronym, e.target.value)}
                        placeholder="0"
                        style={{
                          width: 100,
                          height: 48,
                          borderRadius: 10,
                          border: `2px solid ${party.border}`,
                          fontSize: '20px',
                          fontWeight: 800,
                          textAlign: 'center',
                          backgroundColor: '#FFFFFF',
                          color: 'var(--text-primary)',
                          outline: 'none',
                        }}
                        onFocus={(e) => (e.target.style.borderColor = party.colour)}
                        onBlur={(e) => (e.target.style.borderColor = party.border)}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* CARD 3: REJECTED BALLOTS */}
            <div
              style={{
                padding: '14px 16px',
                borderRadius: 14,
                backgroundColor: '#FEF2F2',
                border: '1.5px solid #FECACA',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <div>
                <div style={{ fontSize: '13.5px', fontWeight: 800, color: '#991B1B' }}>
                  Rejected / Spoiled Ballots
                </div>
                <div style={{ fontSize: '11.5px', color: '#B91C1C' }}>
                  Ballots declared invalid by the Presiding Officer
                </div>
              </div>

              <input
                type="tel"
                inputMode="numeric"
                pattern="[0-9]*"
                value={invalidVotes === 0 ? '' : invalidVotes}
                onChange={(e) => setInvalidVotes(Math.max(0, parseInt(e.target.value, 10) || 0))}
                placeholder="0"
                style={{
                  width: 100,
                  height: 48,
                  borderRadius: 10,
                  border: '2px solid #FCA5A5',
                  fontSize: '20px',
                  fontWeight: 800,
                  textAlign: 'center',
                  backgroundColor: '#FFFFFF',
                  color: '#991B1B',
                  outline: 'none',
                }}
              />
            </div>

            {/* CARD 4: COLLAPSIBLE MINOR PARTIES (Defaults to 0) */}
            <div
              style={{
                borderRadius: 14,
                border: '1px solid #ECE6DC',
                backgroundColor: '#FAF8F2',
                overflow: 'hidden',
              }}
            >
              <button
                type="button"
                onClick={() => setIsOtherPartiesOpen(!isOtherPartiesOpen)}
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  background: 'none',
                  border: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    + Other 14 Minor Parties (LP, ADC, ADP, etc.)
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    Pre-filled with 0. Tap to edit only if votes were recorded.
                  </div>
                </div>
                <IconChevronDown
                  size={18}
                  style={{
                    color: 'var(--text-secondary)',
                    transform: isOtherPartiesOpen ? 'rotate(180deg)' : 'none',
                    transition: 'transform 0.2s ease',
                  }}
                />
              </button>

              {isOtherPartiesOpen && (
                <div
                  style={{
                    padding: '12px 16px',
                    borderTop: '1px solid #ECE6DC',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                    gap: 10,
                    backgroundColor: '#FFFFFF',
                  }}
                >
                  {minorParties.map((p) => {
                    const acr = p.abbreviation.toUpperCase();
                    const v = partyVotes[acr] || 0;
                    return (
                      <div
                        key={p.id}
                        style={{
                          padding: '8px 10px',
                          borderRadius: 10,
                          backgroundColor: '#F8F9FA',
                          border: '1px solid #ECE6DC',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 6,
                        }}
                      >
                        <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--text-primary)' }}>
                          {acr}
                        </span>
                        <input
                          type="tel"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          value={v === 0 ? '' : v}
                          onChange={(e) => handlePartyVoteChange(acr, e.target.value)}
                          placeholder="0"
                          style={{
                            width: 60,
                            height: 36,
                            borderRadius: 6,
                            border: '1px solid #D1D5DB',
                            fontSize: '15px',
                            fontWeight: 700,
                            textAlign: 'center',
                            backgroundColor: '#FFFFFF',
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Bottom Proceed Button */}
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                style={{
                  height: 52,
                  padding: '0 18px',
                  borderRadius: 14,
                  backgroundColor: '#FAF8F2',
                  color: 'var(--text-primary)',
                  border: '1px solid #ECE6DC',
                  fontSize: '14px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                &larr; Back
              </button>

              <button
                type="button"
                onClick={() => setCurrentStep(4)}
                style={{
                  height: 52,
                  flex: 1,
                  borderRadius: 14,
                  backgroundColor: 'var(--color-primary, #2A1C16)',
                  color: '#FAF8F2',
                  border: 'none',
                  fontSize: '15px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                }}
              >
                <span>Check Balance &amp; Review</span>
                <IconChevronRight size={18} />
              </button>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------ */}
        {/* STEP 4: ARITHMETIC AUDIT & 1-TAP SEND                       */}
        {/* ------------------------------------------------------------ */}
        {currentStep === 4 && (
          <form onSubmit={onSubmit} className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--color-mustard, #C99A27)' }}>
                  STEP 4 OF 4
                </span>
                <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', margin: '4px 0 0 0' }}>
                  Audit Math &amp; Submit
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCurrentStep(3)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-secondary)',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <IconArrowLeft size={13} />
                <span>Edit Votes</span>
              </button>
            </div>

            {/* LIVE ARITHMETIC BALANCE INDICATOR BOX */}
            <div
              style={{
                padding: '18px 20px',
                borderRadius: 16,
                backgroundColor: isBalanced ? '#F0FDF4' : isOverAccredited ? '#FEF2F2' : '#FFFBEB',
                border: `2px solid ${isBalanced ? '#16A34A' : isOverAccredited ? '#EF4444' : '#F59E0B'}`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {isBalanced ? (
                  <IconCheckCircle size={24} style={{ color: '#16A34A', flexShrink: 0 }} />
                ) : (
                  <IconAlertTriangle size={24} style={{ color: isOverAccredited ? '#EF4444' : '#F59E0B', flexShrink: 0 }} />
                )}
                <div>
                  <div
                    style={{
                      fontSize: '15px',
                      fontWeight: 800,
                      color: isBalanced ? '#15803D' : isOverAccredited ? '#B91C1C' : '#B45309',
                    }}
                  >
                    {isBalanced
                      ? 'âœ“ PERFECT BALANCE: All Numbers Reconcile!'
                      : isOverAccredited
                        ? `âš ï¸ ARITHMETIC MISMATCH (+${discrepancy} Votes Exceeded)`
                        : 'âš ï¸ Attention: BVAS Count Not Reached'}
                  </div>
                  <div style={{ fontSize: '12.5px', color: 'var(--text-primary)', marginTop: 4 }}>
                    Valid Votes (<strong>{totalValidVotes}</strong>) + Rejected (<strong>{invalidVotes}</strong>) = Total Cast (<strong>{totalVotesCast}</strong>) â€¢ BVAS Machine: <strong>{accreditedVoters}</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* SUMMARY REVIEW CARD */}
            <div
              style={{
                padding: '16px 18px',
                borderRadius: 14,
                backgroundColor: '#FAF8F2',
                border: '1px solid #ECE6DC',
              }}
            >
              <div style={{ fontSize: '12px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: 12 }}>
                Submission Summary
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10, fontSize: '13px' }}>
                <div style={{ padding: '8px 10px', background: '#FFFFFF', borderRadius: 8, border: '1px solid #ECE6DC' }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '11px', display: 'block' }}>Form EC8A Sheet</span>
                  <strong style={{ color: ec8aPhotoUrl ? '#16A34A' : '#EF4444' }}>
                    {ec8aPhotoUrl ? '✓ Photo Attached' : '✕ Missing Photo'}
                  </strong>
                </div>

                <div style={{ padding: '8px 10px', background: '#FFFFFF', borderRadius: 8, border: '1px solid #ECE6DC' }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '11px', display: 'block' }}>Agent Selfie</span>
                  <strong style={{ color: submissionSelfieUrl ? '#16A34A' : '#EF4444' }}>
                    {submissionSelfieUrl ? '✓ Selfie Verified' : '✕ Missing Selfie'}
                  </strong>
                </div>

                <div style={{ padding: '8px 10px', background: '#FFFFFF', borderRadius: 8, border: '1px solid #ECE6DC', gridColumn: '1 / -1' }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: '11px', display: 'block' }}>BVAS Accredited</span>
                  <strong style={{ color: 'var(--text-primary)' }}>{accreditedVoters} Voters</strong>
                </div>
              </div>

              {/* Top Party Returns */}
              <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid #ECE6DC' }}>
                <div style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 6 }}>
                  Major Parties Breakdown:
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
                  {BIG_FOUR_PARTIES.map((p) => (
                    <div key={p.acronym} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 10px', background: '#FFFFFF', borderRadius: 6, border: '1px solid #ECE6DC' }}>
                      <span style={{ fontWeight: 800, color: p.colour, fontSize: '12.5px' }}>{p.acronym}</span>
                      <strong className="font-mono" style={{ fontSize: '14px' }}>{partyVotes[p.acronym] || 0}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* STICKY BOTTOM SUBMIT ACTION BUTTON */}
            <button
              type="submit"
              disabled={isSubmitting || !ec8aPhotoUrl || !submissionSelfieUrl}
              style={{
                height: 56,
                width: '100%',
                borderRadius: 16,
                backgroundColor: isBalanced ? '#16A34A' : '#C99A27',
                color: '#FFFFFF',
                border: 'none',
                fontSize: '16px',
                fontWeight: 800,
                cursor: isSubmitting || !ec8aPhotoUrl || !submissionSelfieUrl ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                boxShadow: '0 4px 16px rgba(22, 163, 74, 0.35)',
                transition: 'all 0.15s ease',
              }}
            >
              <span>{isSubmitting ? 'TRANSMITTING OFFICIAL RETURN...' : 'TRANSMIT OFFICIAL RESULT'}</span>
            </button>

            {!ec8aPhotoUrl && (
              <div style={{ textAlign: 'center', fontSize: '12px', color: '#B91C1C', fontWeight: 600 }}>
                âš ï¸ Official Form EC8A photograph is required before transmission
              </div>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
