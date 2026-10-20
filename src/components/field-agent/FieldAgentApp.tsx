'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  IncidentCategory,
  IncidentSeverity,
  Message,
  Result
} from '@/types';
import { DEMO_AGENT_ASSIGNMENT, MOCK_USERS, MOCK_PARTIES } from '@/data/oyo-data';
import { useConnectivity } from '@/contexts/ConnectivityContext';
import { useElectionData } from '@/contexts/ElectionDataContext';
import { enqueueSubmission } from '@/lib/offline/db';
import { SupabaseDataService } from '@/lib/supabase/data-service';
import { EmptyState } from '@/components/common/EmptyState';

interface ReadinessItem {
  id: string;
  item: string;
  statusReady: string;
  statusPending: string;
  ok: boolean;
}

const DEFAULT_READINESS_CHECKLIST: ReadinessItem[] = [
  { id: 'bvas', item: 'BVAS Machine', statusReady: 'Working & Authenticated (100% Batt)', statusPending: 'Pending Power-On / Configuration', ok: true },
  { id: 'ballot_box', item: 'Ballot Box', statusReady: 'Sealed & Empty Before Voting', statusPending: 'Unsealed / Awaiting Inspection', ok: true },
  { id: 'voter_register', item: 'Voter Register', statusReady: '742 Registered Voters Present', statusPending: 'Register Sheets Pending Verification', ok: true },
  { id: 'inec_staff', item: 'INEC Ad-hoc Staff', statusReady: '4 Staff Members On-site & Sworn', statusPending: 'Awaiting Presiding Officer Arrival', ok: true },
  { id: 'security', item: 'Security Presence', statusReady: 'Police Personnel Present', statusPending: 'Security Detail Not Stationed', ok: true },
  { id: 'ec8a_sheet', item: 'Form EC8A Sheet', statusReady: 'Official Serialized Sheet Intact', statusPending: 'EC8A Sheet Pending Inspection', ok: true },
];
import {
  IconCheck,
  IconAlertTriangle,
  IconAlertOctagon,
  IconCamera,
  IconMapPin,
  IconSend,
  IconFileText,
  IconShield,
  IconClock,
  IconMessageSquare,
  IconUsers,
  IconX,
  IconCheckCircle,
  IconChevronRight,
  IconRefresh,
  IconLock,
} from '@/components/common/Icons';

import { CameraUpload } from '@/components/common/CameraUpload';
import { CommsView } from '@/components/comms/CommsView';
import { broadcastLiveEvent, subscribeToLiveEvents } from '@/lib/sync/live-sync';

type AgentViewTab = 'workspace' | 'results' | 'messages' | 'history';

export function FieldAgentApp({ externalTab }: { externalTab?: AgentViewTab } = {}) {
  const { isOnline, pendingCount, syncNow, isSyncing, refreshQueueStats } = useConnectivity();
  const { addResult } = useElectionData();
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<AgentViewTab>(externalTab || 'workspace');
  const [checkedIn, setCheckedIn] = useState(true);
  const [rejectionNotice, setRejectionNotice] = useState<{ reason: string; notes?: string } | null>(null);

  // Interactive Station Readiness Checklist state (persisted instantly to localStorage and broadcasted)
  const [readinessChecklist, setReadinessChecklist] = useState<ReadinessItem[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('oyo_pu001_readiness_checklist');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch (e) {
        console.warn('Could not read readiness checklist from storage', e);
      }
    }
    return DEFAULT_READINESS_CHECKLIST;
  });

  const toggleChecklistItem = (id: string) => {
    setReadinessChecklist((prev) => {
      const updated = prev.map((item) =>
        item.id === id ? { ...item, ok: !item.ok } : item
      );
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('oyo_pu001_readiness_checklist', JSON.stringify(updated));
        } catch (e) {
          console.warn('Could not save readiness checklist', e);
        }
      }
      const toggled = updated.find((i) => i.id === id);
      broadcastLiveEvent('STATION_READINESS_UPDATED', {
        itemId: id,
        itemName: toggled?.item,
        status: toggled?.ok ? 'VERIFIED' : 'PENDING',
        puId: DEMO_AGENT_ASSIGNMENT.polling_unit_id,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
      return updated;
    });
  };

  // Local submission ledger state
  const [localSubmissions, setLocalSubmissions] = useState<Array<{
    id: string;
    title: string;
    time: string;
    payload: string;
    status: 'SYNCED' | 'QUEUED';
  }>>([
    { id: 'sub-1', title: 'Agent Arrival Check-In', time: '07:22 AM WAT', payload: 'Verified at PU 001', status: 'SYNCED' },
    { id: 'sub-2', title: 'Materials & Setup Checklist', time: '07:55 AM WAT', payload: 'BVAS Functional • Ballot Boxes Sealed', status: 'SYNCED' },
    { id: 'sub-3', title: 'Voting Commenced Observation', time: '08:30 AM WAT', payload: 'Queue: 64 voters • Ad-hoc staff prompt', status: 'SYNCED' },
    { id: 'sub-4', title: 'Hourly Queue Assessment 01', time: '09:30 AM WAT', payload: 'Queue: 112 voters • 88 accredited', status: 'QUEUED' },
  ]);

  useEffect(() => {
    const handleQueueSynced = () => {
      setLocalSubmissions((prev) => prev.map((s) => ({ ...s, status: 'SYNCED' })));
    };
    window.addEventListener('QUEUE_SYNCED', handleQueueSynced);
    return () => window.removeEventListener('QUEUE_SYNCED', handleQueueSynced);
  }, []);

  const handleManualSync = async () => {
    try {
      await syncNow();
      setLocalSubmissions((prev) => prev.map((s) => ({ ...s, status: 'SYNCED' })));
      setSubmittedSuccess('Queue synced — 0 items remaining');
      setTimeout(() => setSubmittedSuccess(null), 3000);
    } catch (err) {
      console.error('Manual sync error:', err);
    }
  };

  // Live Battery Hook (Task: If permissions not allowed or API unsupported, don't display at all)
  const [batteryLevel, setBatteryLevel] = useState<number | null>(null);

  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'getBattery' in navigator) {
      (navigator as any).getBattery()
        .then((battery: any) => {
          if (battery && typeof battery.level === 'number') {
            setBatteryLevel(Math.round(battery.level * 100));
            const onLevelChange = () => setBatteryLevel(Math.round(battery.level * 100));
            battery.addEventListener('levelchange', onLevelChange);
          }
        })
        .catch(() => {
          setBatteryLevel(null);
        });
    } else {
      setBatteryLevel(null);
    }
  }, []);

  // Polling Unit GPS Coordinates Check (Task: If INEC does not give GPS or cannot determine, drop completely)
  const puLatitude = DEMO_AGENT_ASSIGNMENT.polling_unit?.latitude ?? null;
  const puLongitude = DEMO_AGENT_ASSIGNMENT.polling_unit?.longitude ?? null;
  const hasGpsCoordinates = Boolean(puLatitude && puLongitude && puLatitude !== 0 && puLongitude !== 0);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (externalTab) {
      setActiveTab(externalTab);
    }
  }, [externalTab]);

  useEffect(() => {
    const unsub = subscribeToLiveEvents((event) => {
      if (event.type === 'SUBMISSION_REJECTED') {
        const payload = event.payload || {};
        setRejectionNotice({
          reason: payload.reason || 'Rejection reported by Review Desk',
          notes: payload.notes,
        });
        setActiveTab('results');
        // EC8A photographic record is sealed and immutable to avoid fraud; agent can only revise tallies
      }
    });
    return () => unsub();
  }, []);

  // Dual-Selfie State (Task 18)
  const [morningSelfieUrl, setMorningSelfieUrl] = useState<string | null>(
    'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487655/oyo_election_monitor/field_agent_observer_male.jpg'
  );
  const [morningSelfieTaken, setMorningSelfieTaken] = useState<boolean>(true);
  const [showMorningSelfieModal, setShowMorningSelfieModal] = useState<boolean>(false);

  // Live submission selfie for Form EC8A
  const [submissionSelfieUrl, setSubmissionSelfieUrl] = useState<string | null>(
    'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487655/oyo_election_monitor/field_agent_observer_female.jpg'
  );
  const [submissionSelfieTaken, setSubmissionSelfieTaken] = useState<boolean>(true);
  const [showSubmissionSelfieModal, setShowSubmissionSelfieModal] = useState<boolean>(false);

  // Quick report bottom sheet modal & live incident camera (Task 19)
  const [reportingCategory, setReportingCategory] = useState<string | null>(null);
  const [reportNote, setReportNote] = useState('');
  const [incidentPhotoUrl, setIncidentPhotoUrl] = useState<string | null>(null);
  const [showIncidentCamera, setShowIncidentCamera] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState<string | null>(null);

  // Result sheet entry state - APM Leading
  const [accreditedVoters, setAccreditedVoters] = useState<number>(420);
  const [invalidVotes, setInvalidVotes] = useState<number>(6);
  const [partyVotes, setPartyVotes] = useState<Record<string, number>>({
    APM: 206,
    APC: 112,
    PDP: 64,
    A: 22,
    LP: 10,
    ADC: 4,
    ADP: 2,
  });
  const [ec8aPhotoUploaded, setEc8aPhotoUploaded] = useState<boolean>(true);
  const [ec8aPhotoUrl, setEc8aPhotoUrl] = useState<string | null>('/oyo-state-lg-map.png');
  const [ec8aCloudinaryId, setEc8aCloudinaryId] = useState<string | null>('cld_ec8a_init_001');
  const [showEc8aCameraModal, setShowEc8aCameraModal] = useState<boolean>(false);

  // Emergency SOS modal
  const [isSosModalOpen, setIsSosModalOpen] = useState(false);
  const [sosSent, setSosSent] = useState(false);

  // Prevent background scroll and touch bleeding while any full-screen popup modal is visible
  useEffect(() => {
    if (showMorningSelfieModal || showSubmissionSelfieModal || reportingCategory || isSosModalOpen) {
      const prevDocOverflow = document.documentElement.style.overflow;
      const prevBodyOverflow = document.body.style.overflow;
      const prevBodyOverscroll = document.body.style.overscrollBehavior;
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
      document.body.style.overscrollBehavior = 'none';

      const handleTouchMove = (e: TouchEvent) => {
        const target = e.target as HTMLElement;
        if (!target.closest('.field-agent-modal-scroll-area') && !target.closest('.camera-modal-scroll-area')) {
          e.preventDefault();
        }
      };

      window.addEventListener('touchmove', handleTouchMove, { passive: false });

      return () => {
        document.documentElement.style.overflow = prevDocOverflow;
        document.body.style.overflow = prevBodyOverflow;
        document.body.style.overscrollBehavior = prevBodyOverscroll;
        window.removeEventListener('touchmove', handleTouchMove);
      };
    }
  }, [showMorningSelfieModal, showSubmissionSelfieModal, reportingCategory, isSosModalOpen]);

  // Real-time Chat Messages with Supabase
  const [messages, setMessages] = useState<Message[]>([]);
  const [chatInput, setChatInput] = useState('');

  // Fetch initial messages and subscribe to real-time chats
  useEffect(() => {
    let isCancelled = false;
    SupabaseDataService.fetchMessages('conv-001').then((loaded) => {
      if (!isCancelled) {
        setMessages(loaded || []);
      }
    });

    const unsub = subscribeToLiveEvents((event) => {
      if (event.type === 'CHAT_MESSAGE_SENT' && event.payload) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === event.payload.id || m.idempotency_key === event.payload.idempotency_key)) {
            return prev;
          }
          return [...prev, event.payload];
        });
      }
    });

    return () => {
      isCancelled = true;
      unsub();
    };
  }, []);

  // Total votes calculation
  const totalValidVotes = Object.values(partyVotes).reduce((sum, v) => sum + (Number(v) || 0), 0);
  const totalVotesCast = totalValidVotes + (Number(invalidVotes) || 0);
  const hasArithmeticViolation = totalVotesCast > accreditedVoters;

  const handleQuickReport = async (category: string) => {
    setIsSubmitting(true);
    const key = `agent-rpt-${Date.now()}`;
    const payload = {
      agent_id: DEMO_AGENT_ASSIGNMENT.agent_id,
      polling_unit_id: DEMO_AGENT_ASSIGNMENT.polling_unit_id,
      category,
      notes: reportNote,
      photo_url: incidentPhotoUrl,
      latitude: hasGpsCoordinates ? (puLatitude ?? undefined) : undefined,
      longitude: hasGpsCoordinates ? (puLongitude ?? undefined) : undefined,
      device_timestamp: new Date().toISOString(),
    };

    let submissionStatus: 'SYNCED' | 'QUEUED' = 'SYNCED';

    if (isOnline) {
      try {
        await SupabaseDataService.recordIncident({
          polling_unit_id: DEMO_AGENT_ASSIGNMENT.polling_unit_id,
          category: (category as any) || 'OTHER',
          severity: category === 'SECURITY' ? 'CRITICAL' : 'MEDIUM',
          description: reportNote || `${category} reported by field agent`,
          reported_by_id: DEMO_AGENT_ASSIGNMENT.agent_id,
          evidence_url: incidentPhotoUrl || undefined,
        });
      } catch (e) {
        submissionStatus = 'QUEUED';
        await enqueueSubmission({
          id: key,
          idempotency_key: key,
          type: 'REPORT',
          endpoint: '/api/reports',
          payload,
          created_at: new Date().toISOString(),
        });
        await refreshQueueStats();
      }
    } else {
      submissionStatus = 'QUEUED';
      await enqueueSubmission({
        id: key,
        idempotency_key: key,
        type: 'REPORT',
        endpoint: '/api/reports',
        payload,
        created_at: new Date().toISOString(),
      });
      await refreshQueueStats();
    }

    setLocalSubmissions((prev) => [
      {
        id: key,
        title: `${category.replace(/_/g, ' ')} Observation`,
        time: `${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} WAT`,
        payload: reportNote || `${category} logged at PU 001`,
        status: submissionStatus,
      },
      ...prev,
    ]);

    setIsSubmitting(false);
    broadcastLiveEvent('INCIDENT_RECORDED', { category, notes: reportNote, photo_url: incidentPhotoUrl });
    setSubmittedSuccess(isOnline ? `Report "${category.replace(/_/g, ' ')}" transmitted to Command Center` : `Report "${category.replace(/_/g, ' ')}" saved to queue`);
    setReportingCategory(null);
    setReportNote('');
    setIncidentPhotoUrl(null);
    setTimeout(() => setSubmittedSuccess(null), 4000);
  };

  const handleResultSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    const key = `agent-res-${Date.now()}`;
    const payload = {
      agent_id: DEMO_AGENT_ASSIGNMENT.agent_id,
      polling_unit_id: DEMO_AGENT_ASSIGNMENT.polling_unit_id,
      accredited_voters: accreditedVoters,
      valid_votes: totalValidVotes,
      invalid_votes: invalidVotes,
      total_votes_cast: totalVotesCast,
      party_votes: partyVotes,
      photo_attached: !!ec8aCloudinaryId || ec8aPhotoUploaded,
      result_sheet_url: ec8aPhotoUrl,
      result_sheet_cloudinary_id: ec8aCloudinaryId,
      morning_selfie_url: morningSelfieUrl,
      submission_selfie_url: submissionSelfieUrl,
      device_timestamp: new Date().toISOString(),
    };

    if (isOnline) {
      try {
        await SupabaseDataService.submitResult({
          polling_unit_id: DEMO_AGENT_ASSIGNMENT.polling_unit_id,
          accredited_voters: accreditedVoters,
          valid_votes: totalValidVotes,
          invalid_votes: invalidVotes,
          total_votes_cast: totalVotesCast,
          party_votes: partyVotes,
          result_sheet_url: ec8aPhotoUrl || undefined,
          selfie_url: submissionSelfieUrl || undefined,
          morning_selfie_url: morningSelfieUrl || undefined,
          agent_id: DEMO_AGENT_ASSIGNMENT.agent_id,
        });
      } catch (e) {
        await enqueueSubmission({
          id: key,
          idempotency_key: key,
          type: 'RESULT',
          endpoint: '/api/results',
          payload,
          created_at: new Date().toISOString(),
        });
        await refreshQueueStats();
      }
    } else {
      await enqueueSubmission({
        id: key,
        idempotency_key: key,
        type: 'RESULT',
        endpoint: '/api/results',
        payload,
        created_at: new Date().toISOString(),
      });
      await refreshQueueStats();
    }

    setLocalSubmissions((prev) => [
      {
        id: key,
        title: 'Form EC8A Result Submission',
        time: `${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} WAT`,
        payload: `Total Votes: ${totalVotesCast} • Accredited: ${accreditedVoters}`,
        status: isOnline ? 'SYNCED' : 'QUEUED',
      },
      ...prev,
    ]);

    const submittedResult: Result = {
      id: key,
      idempotency_key: `idem-${key}`,
      agent_id: DEMO_AGENT_ASSIGNMENT.agent_id,
      election_id: 'elec-oyo-gov-2027',
      polling_unit_id: DEMO_AGENT_ASSIGNMENT.polling_unit_id,
      assignment_id: `assign-${DEMO_AGENT_ASSIGNMENT.polling_unit_id}`,
      accredited_voters: accreditedVoters,
      valid_votes: totalValidVotes,
      invalid_votes: invalidVotes,
      total_votes_cast: totalVotesCast,
      result_sheet_url: ec8aPhotoUrl || 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487654/oyo_election_monitor/ec8a_result_sheet_certified.jpg',
      selfie_url: submissionSelfieUrl || null,
      morning_selfie_url: morningSelfieUrl || null,
      status: 'SUBMITTED',
      verification_level: 'AGENT_REPORTED',
      has_mathematical_discrepancy: false,
      discrepancy_explanation: null,
      is_consistent_with_other_agents: true,
      agent: {
        id: DEMO_AGENT_ASSIGNMENT.agent_id,
        full_name: 'Abayomi Balogun',
        phone: '+234 803 111 2233',
        role: 'FIELD_AGENT',
      } as any,
      polling_unit: DEMO_AGENT_ASSIGNMENT.polling_unit || undefined,
      entries: Object.entries(partyVotes).map(([party_id, votes], idx) => ({
        id: `entry-${key}-${idx}`,
        result_id: key,
        party_id: party_id.startsWith('party-') ? party_id : `party-${party_id.toLowerCase()}`,
        candidate_id: `cand-${party_id}`,
        votes: Number(votes),
        created_at: new Date().toISOString(),
        party: MOCK_PARTIES.find(p => p.id === party_id || p.abbreviation.toLowerCase() === party_id.toLowerCase()) || undefined,
      })),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    } as any as Result;

    addResult(submittedResult);

    setIsSubmitting(false);
    broadcastLiveEvent('RESULTS_UPDATED', {
      polling_unit_id: DEMO_AGENT_ASSIGNMENT.polling_unit_id,
      party_votes: partyVotes,
      valid_votes: totalValidVotes,
      total_votes_cast: totalVotesCast,
      result_sheet_url: ec8aPhotoUrl,
    });
    setSubmittedSuccess(isOnline ? 'Form EC8A result submission recorded to Supabase for verification' : 'Form EC8A result submission recorded to local queue for auto-sync');
    setTimeout(() => setSubmittedSuccess(null), 5000);
  };

  const handleTriggerSOS = async () => {
    setIsSubmitting(true);
    const key = `agent-sos-${Date.now()}`;
    const payload = {
      agent_id: DEMO_AGENT_ASSIGNMENT.agent_id,
      polling_unit_id: DEMO_AGENT_ASSIGNMENT.polling_unit_id,
      severity: 'CRITICAL',
      latitude: hasGpsCoordinates ? (puLatitude ?? undefined) : undefined,
      longitude: hasGpsCoordinates ? (puLongitude ?? undefined) : undefined,
      device_timestamp: new Date().toISOString(),
    };

    if (isOnline) {
      try {
        await SupabaseDataService.recordIncident({
          polling_unit_id: DEMO_AGENT_ASSIGNMENT.polling_unit_id,
          category: 'SECURITY_PRESENCE',
          severity: 'CRITICAL',
          description: 'EMERGENCY SOS BROADCAST SENT by Field Agent',
          reported_by_id: DEMO_AGENT_ASSIGNMENT.agent_id,
        });
      } catch (e) {
        await enqueueSubmission({
          id: key,
          idempotency_key: key,
          type: 'EMERGENCY',
          endpoint: '/api/emergencies',
          payload,
          created_at: new Date().toISOString(),
        });
      }
    } else {
      await enqueueSubmission({
        id: key,
        idempotency_key: key,
        type: 'EMERGENCY',
        endpoint: '/api/emergencies',
        payload,
        created_at: new Date().toISOString(),
      });
    }

    setIsSubmitting(false);
    setIsSosModalOpen(false);
    setSosSent(true);
    setSubmittedSuccess('EMERGENCY SOS BROADCAST SENT to Supervisor Mrs. Folake Adesina & Situation Room');
    setTimeout(() => setSubmittedSuccess(null), 6000);
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const newMsg: Message = {
      id: `msg-${Date.now()}`,
      conversation_id: 'conv-001',
      sender_id: DEMO_AGENT_ASSIGNMENT.agent_id,
      content: chatInput.trim(),
      message_status: isOnline ? 'SENT' : 'QUEUED_OFFLINE',
      idempotency_key: `msg-idem-${Date.now()}`,
      is_edited: false,
      original_content: null,
      edited_at: null,
      is_escalated: false,
      escalated_to: null,
      escalated_at: null,
      referenced_report_id: null,
      referenced_incident_id: null,
      referenced_result_id: null,
      reply_to_message_id: null,
      is_deleted: false,
      deleted_at: null,
      deleted_by: null,
      created_at: new Date().toISOString(),
      sender: MOCK_USERS[0],
    };

    setMessages((prev) => [...prev, newMsg]);
    setChatInput('');

    // Transmit to Supabase & broadcast live
    try {
      await SupabaseDataService.sendMessage(newMsg);
      broadcastLiveEvent('CHAT_MESSAGE_SENT', newMsg);
    } catch (err) {
      console.warn('Chat send error:', err);
    }
  };

  return (
    <div style={{ width: '100%', maxWidth: '100vw', overflowX: 'hidden', minHeight: '100dvh', background: 'var(--bg-canvas)', display: 'flex', flexDirection: 'column', paddingBottom: 'calc(80px + env(safe-area-inset-bottom, 16px))' }}>
      {/* 1. INSTITUTIONAL AGENT STATION BANNER */}
      <section
        style={{
          background: 'var(--color-deep-chocolate)',
          color: '#FAF8F2',
          padding: '24px clamp(16px, 2.5vw, 32px)',
          borderBottom: '2px solid var(--color-mustard)',
          width: '100%',
          maxWidth: '100vw',
          overflowX: 'hidden',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ maxWidth: 1400, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div style={{ minWidth: 0, flex: '1 1 280px' }}>
              <div className="flex items-center gap-2">
                <span className="badge badge-mustard font-mono" style={{ fontSize: '10.5px' }}>
                  PU AGENT CONSOLE
                </span>
              </div>
              <h1 style={{ fontSize: 'clamp(1.15rem, 3.5vw, 1.65rem)', fontWeight: 800, marginTop: 4, letterSpacing: '-0.02em', color: '#FAF8F2', wordBreak: 'break-word' }}>
                Abayomi Balogun <span style={{ color: 'var(--color-muted-mustard)', fontWeight: 400 }}>•</span> PU 001 Agodi Post Office
              </h1>
              <div style={{ fontSize: '12.5px', color: '#B8AFA6', marginTop: 4, wordBreak: 'break-word' }}>
                Ward 01 (N1 - Agodi/Secretariat) • Ibadan North LGA • Code: <strong style={{ color: '#FAF8F2' }}>30/01/01/001</strong> • Registered Voters: <strong style={{ color: '#FAF8F2' }}>742</strong>
              </div>
            </div>

            {/* Quick Actions Strip on Top */}
            <div className="flex items-center gap-3 flex-wrap" style={{ maxWidth: '100%' }}>
              {/* Telemetry pill */}
              <div
                style={{
                  background: 'rgba(255, 255, 255, 0.08)',
                  padding: '6px 12px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 10,
                  fontSize: '11.5px',
                  maxWidth: '100%',
                }}
              >
                <div className="flex items-center gap-1.5">
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: isOnline ? 'var(--color-status-verified)' : 'var(--color-status-critical)' }} />
                  <span style={{ fontWeight: 700 }}>{isOnline ? 'Online (Sync Active)' : 'Offline'}</span>
                </div>
                {batteryLevel !== null && (
                  <>
                    <div style={{ height: 12, width: 1, background: 'rgba(255,255,255,0.2)' }} />
                    <div style={{ color: 'var(--color-muted-mustard)' }}>
                      Batt: <strong>{batteryLevel}%</strong>
                    </div>
                  </>
                )}
                {hasGpsCoordinates && (
                  <>
                    <div style={{ height: 12, width: 1, background: 'rgba(255,255,255,0.2)' }} />
                    <div style={{ color: '#FAF8F2' }}>
                      GPS: <strong>Verified ±12m</strong>
                    </div>
                  </>
                )}
              </div>

              {/* Emergency SOS Button - Hidden on mobile screens to prevent 820px horizontal overflow; accessible via mobile FAB */}
              <button
                type="button"
                onClick={() => setIsSosModalOpen(true)}
                className="btn btn-danger hide-mobile"
                style={{
                  height: 38,
                  padding: '0 14px',
                  fontWeight: 800,
                  fontSize: '12px',
                  letterSpacing: '0.02em',
                  background: 'var(--color-status-critical)',
                  color: '#FFFFFF',
                  borderColor: 'var(--color-status-critical)',
                  boxShadow: '0 4px 12px rgba(158, 42, 43, 0.35)',
                }}
              >
                <IconAlertOctagon size={15} />
                <span>1-Tap SOS Emergency</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Success Notification Banner */}
      {submittedSuccess && (
        <div
          className="animate-fade-in"
          style={{
            background: 'var(--color-status-verified-bg)',
            color: 'var(--color-status-verified)',
            padding: '12px clamp(16px, 2.5vw, 32px)',
            fontSize: '13.5px',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            borderBottom: '1px solid var(--color-status-verified-border)',
          }}
        >
          <IconCheckCircle size={18} />
          <span>{submittedSuccess}</span>
        </div>
      )}



      {/* 3. MAIN RESPONSIVE CONTENT AREA */}
      <main style={{ maxWidth: 1400, margin: '0 auto', width: '100%', boxSizing: 'border-box', padding: '20px clamp(12px, 2vw, 32px) 80px', flex: 1, overflowX: 'hidden' }}>
        {/* Layout Grid: 3 columns on desktop, 1 on mobile */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20, alignItems: 'start' }}>
          
          {/* COLUMN 1: Station Status, Proximity, Supervisor & SOS */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* PU Verification Box */}
            <div className="card" style={{ padding: '20px', background: 'var(--bg-surface)' }}>
              <div className="flex items-center justify-between">
                <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.06em' }}>
                  STATION DELIMITATION
                </span>
                <span className="badge badge-verified">
                  ✓ Location Verified
                </span>
              </div>
              <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)', marginTop: 8 }}>
                PU 001 — Agodi Post Office Open Space
              </div>
              <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginTop: 4 }}>
                Opposite State Secretariat Gate 2, Agodi, Ibadan
              </div>

              <div style={{ margin: '14px 0', padding: '12px', background: 'var(--bg-canvas)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: '12px' }}>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Registered Voters:</span>
                  <div style={{ fontWeight: 800, color: 'var(--text-primary)', fontSize: '14px' }}>742</div>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Delimitation:</span>
                  <div style={{ fontWeight: 800, color: 'var(--text-primary)', fontSize: '13px' }}>30/01/01/001</div>
                </div>
                {hasGpsCoordinates && (
                  <>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>GPS Target:</span>
                      <div className="font-mono" style={{ fontSize: '11px', color: 'var(--text-primary)' }}>{puLatitude}, {puLongitude}</div>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Proximity Check:</span>
                      <div style={{ color: 'var(--color-status-verified)', fontWeight: 700 }}>12m (Within PU)</div>
                    </div>
                  </>
                )}
              </div>

              <div className="flex items-center justify-between" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                <span>Arrival Check-in:</span>
                <span className="badge badge-verified" style={{ height: '22px' }}>
                  ✓ 07:22 AM WAT
                </span>
              </div>
            </div>

            {/* Morning Attendance Biometric Selfie Card (Strictly Sealed & Immutable) */}
            <div className="card" style={{ padding: '20px', background: 'var(--bg-surface)' }}>
              <div className="flex items-center justify-between">
                <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.06em' }}>
                  MORNING ATTENDANCE SELFIE
                </span>
                <span className={morningSelfieTaken ? 'badge badge-verified' : 'badge badge-critical'}>
                  {morningSelfieTaken ? '✓ Verified 07:22 AM' : '⚠️ Action Required'}
                </span>
              </div>
              <div style={{ fontSize: '14.5px', fontWeight: 800, color: 'var(--text-primary)', marginTop: 8, marginBottom: 12 }}>
                Biometric Agent Check-in
              </div>

              {morningSelfieUrl ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px', background: 'var(--bg-canvas)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
                  <img
                    src={morningSelfieUrl}
                    alt="Agent Morning Attendance"
                    style={{ width: 48, height: 48, borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--color-mustard)' }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)' }}>
                      Attendance Verified
                    </div>
                  </div>
                  <span className="badge badge-verified" style={{ fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <IconLock size={12} /> Sealed
                  </span>
                </div>
              ) : (
                <button
                  id="btn-morning-attendance-snap"
                  data-testid="morning-attendance-snap"
                  type="button"
                  onClick={() => setShowMorningSelfieModal(true)}
                  className="btn btn-primary btn-sm"
                  style={{ width: '100%', justifyContent: 'center' }}
                >
                  <IconCamera size={14} />
                  <span>Snap Morning Attendance Selfie</span>
                </button>
              )}
            </div>

            {/* Assigned Supervisor Card */}
            <div className="card" style={{ padding: '20px', background: 'var(--bg-surface)' }}>
              <div style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.06em', marginBottom: 10 }}>
                LGA SUPERVISOR
              </div>
              <div className="flex items-center gap-3">
                <div style={{ width: 42, height: 42, borderRadius: '50%', background: 'var(--color-warm-surface)', border: '1px solid var(--border-default)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: 'var(--color-chocolate)' }}>
                  FA
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '14.5px', fontWeight: 800, color: 'var(--text-primary)' }}>
                    Mrs. Folake Adesina
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    Ibadan North LGA Desk Supervisor
                  </div>
                  <div className="font-mono" style={{ fontSize: '11.5px', color: 'var(--color-warm-brown)', marginTop: 2 }}>
                    +234 802 444 5566
                  </div>
                </div>
              </div>

              <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border-subtle)', display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setActiveTab('messages')}
                  className="btn btn-secondary btn-sm"
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  <IconMessageSquare size={14} />
                  <span>Direct Message</span>
                </button>
              </div>
            </div>

            {/* Trigger Button with Sync Queue Tag */}
            <div style={{ width: '100%' }}>
              <button
                type="button"
                onClick={handleManualSync}
                disabled={isSyncing}
                className="btn btn-outline"
                style={{
                  width: '100%',
                  justifyContent: 'space-between',
                  padding: '12px 16px',
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-md)',
                  cursor: isSyncing ? 'not-allowed' : 'pointer',
                }}
              >
                <div className="flex items-center gap-2">
                  <IconRefresh size={14} className={isSyncing ? 'animate-spin' : ''} />
                  <span style={{ fontWeight: 700, fontSize: '13px' }}>{isSyncing ? 'Syncing...' : 'Sync Queue'}</span>
                </div>
                <span
                  className={`badge font-mono ${pendingCount === 0 ? 'badge-verified' : 'badge-mustard'}`}
                  style={{ fontSize: '10.5px' }}
                >
                  {pendingCount === 0 ? '0 Queued' : `${pendingCount} Queued`}
                </span>
              </button>
            </div>
          </div>

          {/* COLUMN 2: Active Tab Content (Workspace, Results, Chat, History) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20, gridColumn: 'span 2', minWidth: 0 }}>
            
            {/* Contextual Back Navigation for phones without hardware buttons */}
            {activeTab !== 'workspace' && (
              <div
                style={{
                  position: 'sticky',
                  top: 0,
                  zIndex: 20,
                  background: 'var(--bg-canvas)',
                  paddingBottom: 10,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderBottom: '1px solid var(--border-subtle)',
                }}
              >
                <button
                  type="button"
                  onClick={() => setActiveTab('workspace')}
                  className="btn btn-secondary btn-sm"
                  style={{
                    borderRadius: 9999,
                    fontWeight: 700,
                    fontSize: '12.5px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <span>&larr; Back to Station Workspace</span>
                </button>
                <span className="badge badge-mustard font-mono" style={{ fontSize: '10px' }}>
                  {activeTab === 'results' ? 'FORM EC8A' : activeTab === 'messages' ? 'SUPERVISOR COMMS' : 'AUDIT LEDGER'}
                </span>
              </div>
            )}

            {/* VIEW 1: OBSERVATION WORKSPACE */}
            {activeTab === 'workspace' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                {/* Voting Status Header */}
                <div className="card" style={{ padding: '20px', background: 'var(--bg-surface)' }}>
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <div style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--color-mustard)', letterSpacing: '0.06em' }}>
                        LIVE POLLING STATUS
                      </div>
                      <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: 2 }}>
                        Accreditation &amp; Voting Ongoing
                      </div>
                      <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: 2 }}>
                        Ad-hoc staff present • BVAS accreditation functioning normally • Peaceful environment
                      </div>
                    </div>
                    <span className="badge badge-verified" style={{ height: '26px' }}>
                      Status: Active
                    </span>
                  </div>
                </div>

                {/* Decluttered Section Cards pointing to dedicated views */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
                  <button
                    type="button"
                    onClick={() => setActiveTab('results')}
                    className="card"
                    style={{
                      padding: '16px 18px',
                      textAlign: 'left',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      cursor: 'pointer',
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-default)',
                      borderRadius: 'var(--radius-md)',
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(201, 154, 39, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-mustard)' }}>
                        <IconFileText size={20} />
                      </div>
                      <div style={{ fontWeight: 800, fontSize: '14px', color: 'var(--text-primary)' }}>
                        Form EC8A Results
                      </div>
                    </div>
                    <IconChevronRight size={16} style={{ color: 'var(--text-muted)' }} />
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('messages')}
                    className="card"
                    style={{
                      padding: '16px 18px',
                      textAlign: 'left',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      cursor: 'pointer',
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-default)',
                      borderRadius: 'var(--radius-md)',
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(5, 177, 105, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-status-verified)' }}>
                        <IconMessageSquare size={20} />
                      </div>
                      <div style={{ fontWeight: 800, fontSize: '14px', color: 'var(--text-primary)' }}>
                        Communications &amp; Chat History
                      </div>
                    </div>
                    <IconChevronRight size={16} style={{ color: 'var(--text-muted)' }} />
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('history')}
                    className="card"
                    style={{
                      padding: '16px 18px',
                      textAlign: 'left',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      cursor: 'pointer',
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-default)',
                      borderRadius: 'var(--radius-md)',
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(42, 28, 22, 0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-chocolate)' }}>
                        <IconClock size={20} />
                      </div>
                      <div style={{ fontWeight: 800, fontSize: '14px', color: 'var(--text-primary)' }}>
                        Local Submission Ledger
                      </div>
                    </div>
                    <IconChevronRight size={16} style={{ color: 'var(--text-muted)' }} />
                  </button>
                </div>

                {/* Structured Action Triggers without explanatory subtext */}
                <div className="card" style={{ padding: '20px', background: 'var(--bg-surface)' }}>
                  <div style={{ fontSize: '12px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.06em', marginBottom: 14 }}>
                    OBSERVATION REPORTS
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                    {/* Action 1: Hourly Queue Assessment */}
                    <button
                      type="button"
                      onClick={() => setReportingCategory('QUEUE_ASSESSMENT')}
                      className="btn btn-secondary"
                      style={{
                        padding: '14px 16px',
                        height: 'auto',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        textAlign: 'left',
                        background: 'var(--bg-canvas)',
                        border: '1px solid var(--border-default)',
                        borderRadius: 'var(--radius-md)',
                      }}
                    >
                      <span style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--text-primary)' }}>
                        Hourly Queue Checkpoint
                      </span>
                      <IconChevronRight size={16} style={{ color: 'var(--color-chocolate)' }} />
                    </button>

                    {/* Action 2: Materials & BVAS Checklist */}
                    <button
                      type="button"
                      onClick={() => setReportingCategory('MATERIALS_CHECK')}
                      className="btn btn-secondary"
                      style={{
                        padding: '14px 16px',
                        height: 'auto',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        textAlign: 'left',
                        background: 'var(--bg-canvas)',
                        border: '1px solid var(--border-default)',
                        borderRadius: 'var(--radius-md)',
                      }}
                    >
                      <span style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--text-primary)' }}>
                        BVAS &amp; Materials Checklist
                      </span>
                      <IconChevronRight size={16} style={{ color: 'var(--color-chocolate)' }} />
                    </button>

                    {/* Action 3: Incident Report */}
                    <button
                      type="button"
                      onClick={() => setReportingCategory('INCIDENT')}
                      className="btn btn-secondary"
                      style={{
                        padding: '14px 16px',
                        height: 'auto',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        textAlign: 'left',
                        background: 'var(--color-status-critical-bg)',
                        border: '1px solid var(--color-status-critical-border)',
                        borderRadius: 'var(--radius-md)',
                      }}
                    >
                      <span style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--color-status-critical)' }}>
                        Report Field Incident
                      </span>
                      <IconAlertTriangle size={16} style={{ color: 'var(--color-status-critical)' }} />
                    </button>

                    {/* Action 4: Submit Final Results */}
                    <button
                      type="button"
                      onClick={() => setActiveTab('results')}
                      className="btn btn-primary"
                      style={{
                        padding: '14px 16px',
                        height: 'auto',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        textAlign: 'left',
                        borderRadius: 'var(--radius-md)',
                      }}
                    >
                      <span style={{ fontSize: '13.5px', fontWeight: 800 }}>
                        Submit Final Form EC8A
                      </span>
                      <IconChevronRight size={16} />
                    </button>
                  </div>
                </div>

                {/* Pre-election & Material Readiness Status Grid (Interactive Live Effect) */}
                <div className="card" style={{ padding: '20px', background: 'var(--bg-surface)' }}>
                  <div className="flex items-center justify-between flex-wrap gap-2" style={{ marginBottom: 14 }}>
                    <div>
                      <div style={{ fontSize: '12px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.06em' }}>
                        STATION READINESS CHECKLIST
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: 2 }}>
                        Tap any item to toggle verified state in real time
                      </div>
                    </div>
                    <span
                      className={`badge ${readinessChecklist.filter(c => c.ok).length === readinessChecklist.length ? 'badge-verified' : 'badge-mustard'}`}
                      style={{ fontSize: '11px', fontWeight: 700 }}
                    >
                      {readinessChecklist.filter(c => c.ok).length} of {readinessChecklist.length} Verified
                    </span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
                    {readinessChecklist.map((chk) => (
                      <button
                        key={chk.id}
                        type="button"
                        onClick={() => toggleChecklistItem(chk.id)}
                        role="checkbox"
                        aria-checked={chk.ok}
                        style={{
                          textAlign: 'left',
                          padding: '14px',
                          background: chk.ok ? 'var(--color-status-verified-bg, #F0FDF4)' : 'var(--bg-canvas, #FAF8F2)',
                          border: `1.5px solid ${chk.ok ? 'var(--color-status-verified, #16A34A)' : 'var(--border-subtle, #ECE6DC)'}`,
                          borderRadius: 'var(--radius-sm, 10px)',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 6,
                          width: '100%',
                          outline: 'none',
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2" style={{ color: chk.ok ? 'var(--color-status-verified, #16A34A)' : 'var(--text-primary)', fontWeight: 800, fontSize: '13px' }}>
                            <div
                              style={{
                                width: 20,
                                height: 20,
                                borderRadius: '50%',
                                background: chk.ok ? 'var(--color-status-verified, #16A34A)' : '#E5E7EB',
                                color: '#FFFFFF',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                                transition: 'all 0.15s ease',
                              }}
                            >
                              {chk.ok ? <IconCheck size={13} /> : <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#9CA3AF' }} />}
                            </div>
                            <span>{chk.item}</span>
                          </div>
                          <span
                            className="badge"
                            style={{
                              fontSize: '10px',
                              padding: '2px 8px',
                              borderRadius: 9999,
                              backgroundColor: chk.ok ? 'rgba(5, 177, 105, 0.15)' : 'rgba(217, 119, 6, 0.15)',
                              color: chk.ok ? 'var(--color-status-verified)' : 'var(--color-status-review)',
                              fontWeight: 700,
                            }}
                          >
                            {chk.ok ? 'Verified' : 'Pending'}
                          </span>
                        </div>
                        <div style={{ color: chk.ok ? '#15803D' : 'var(--text-secondary)', fontSize: '11.5px', paddingLeft: 28, lineHeight: 1.3 }}>
                          {chk.ok ? chk.statusReady : chk.statusPending}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* VIEW 2: FORM EC8A RESULT SUBMISSION */}
            {activeTab === 'results' && (
              <form onSubmit={handleResultSubmit} className="card animate-fade-in" style={{ padding: '24px', background: 'var(--bg-surface)' }}>
                <div className="flex items-center justify-between border-b pb-4 mb-5" style={{ borderColor: 'var(--border-subtle)' }}>
                  <div>
                    <span className="badge badge-mustard" style={{ fontSize: '11px' }}>
                      FORM EC8A RESULTS
                    </span>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: 4 }}>
                      Enter Polling Unit Tallies
                    </h2>
                  </div>
                  <span className="badge badge-neutral font-mono">
                    PU: 30/01/01/001
                  </span>
                </div>

                {/* Urgent Rejection Notice from Reviewer Desk */}
                {rejectionNotice && (
                  <div
                    className="animate-shake"
                    style={{
                      background: '#FEF2F2',
                      border: '2px solid #EF4444',
                      borderRadius: 'var(--radius-md)',
                      padding: '16px',
                      marginBottom: '20px',
                      boxShadow: '0 4px 12px rgba(239, 68, 68, 0.15)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#B91C1C', fontWeight: 800, fontSize: '14px' }}>
                        <IconAlertOctagon size={20} />
                        <span>REVISION REQUIRED: Submission Flagged by Review Desk</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setRejectionNotice(null)}
                        style={{ background: 'none', border: 'none', color: '#991B1B', cursor: 'pointer', fontWeight: 700, fontSize: '16px' }}
                      >
                        ✕
                      </button>
                    </div>

                    <div style={{ marginTop: 8, fontSize: '13px', color: '#7F1D1D', lineHeight: 1.4 }}>
                      <strong>Primary Rejection Reason:</strong> {rejectionNotice.reason}
                    </div>

                    {rejectionNotice.notes && (
                      <div style={{ marginTop: 6, fontSize: '12.5px', color: '#991B1B', background: 'rgba(255,255,255,0.7)', padding: '8px 12px', borderRadius: 6, border: '1px solid #FECACA' }}>
                        <strong>Reviewer Desk Advice &amp; Instructions:</strong> {rejectionNotice.notes}
                      </div>
                    )}

                    <div style={{ marginTop: 10, fontSize: '12px', color: '#7F1D1D', display: 'flex', alignItems: 'center', gap: 6, background: '#FEE2E2', padding: '8px 12px', borderRadius: 6 }}>
                      <IconLock size={13} style={{ color: '#B91C1C', flexShrink: 0 }} />
                      <span><strong>Sealed Evidence:</strong> Photographic evidence is sealed. Update vote tallies according to instructions and re-submit.</span>
                    </div>
                  </div>
                )}

                {/* Evidence Photo Upload Section (Immutable Once Captured) */}
                <div style={{ marginBottom: 24, padding: '16px', background: 'var(--bg-canvas)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)' }}>
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)' }}>
                        Form EC8A Official Photograph
                      </div>
                    </div>
                    {ec8aPhotoUploaded ? (
                      <span className="badge badge-verified" style={{ fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <IconLock size={12} /> Sealed &amp; Immutable
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowEc8aCameraModal(true)}
                        className="btn btn-secondary btn-sm"
                      >
                        <IconCamera size={14} />
                        <span>Capture Live Photo</span>
                      </button>
                    )}
                  </div>

                  {ec8aPhotoUploaded && (
                    <div style={{ marginTop: 12, padding: '10px 14px', background: 'var(--color-status-verified-bg)', border: '1px solid var(--color-status-verified-border)', borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', gap: 10, fontSize: '12.5px', color: 'var(--color-status-verified)', fontWeight: 600 }}>
                      <IconCheck size={16} />
                      <span>Form EC8A Sheet Attached</span>
                    </div>
                  )}
                </div>

                {/* Voter Accreditation Figures */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                      Registered Voters (Fixed)
                    </label>
                    <input
                      type="number"
                      disabled
                      value={742}
                      className="input"
                      style={{ background: 'var(--bg-canvas)', fontWeight: 800 }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                      Accredited Voters (BVAS Total)
                    </label>
                    <input
                      type="number"
                      value={accreditedVoters}
                      onChange={(e) => setAccreditedVoters(Number(e.target.value) || 0)}
                      className="input"
                      style={{ fontWeight: 800 }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                      Rejected / Spoiled Ballots
                    </label>
                    <input
                      type="number"
                      value={invalidVotes}
                      onChange={(e) => setInvalidVotes(Number(e.target.value) || 0)}
                      className="input"
                      style={{ fontWeight: 800 }}
                    />
                  </div>
                </div>

                {/* Party Vote Tallies */}
                <div style={{ marginBottom: 20 }}>
                  <div style={{ fontSize: '12px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.06em', marginBottom: 12 }}>
                    CONTESTING PARTIES BALLOT TALLY
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
                    {MOCK_PARTIES.map((party) => {
                      const count = partyVotes[party.abbreviation] || 0;
                      return (
                        <div
                          key={party.id}
                          style={{
                            padding: '12px 14px',
                            background: 'var(--bg-canvas)',
                            border: '1px solid var(--border-default)',
                            borderRadius: 'var(--radius-sm)',
                          }}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)' }}>
                              {party.abbreviation}
                            </span>
                            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                              {party.name}
                            </span>
                          </div>
                          <input
                            type="number"
                            min={0}
                            value={count}
                            onChange={(e) => {
                              const val = Number(e.target.value) || 0;
                              setPartyVotes((prev) => ({ ...prev, [party.abbreviation]: val }));
                            }}
                            className="input"
                            style={{ fontWeight: 800, fontSize: '15px' }}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Dual Photographic Evidence Attachment (Task 18) */}
                <div style={{ marginBottom: 24 }}>
                  <div style={{ fontSize: '12px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.06em', marginBottom: 12 }}>
                    VERIFICATION EVIDENCE
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
                    <div style={{ padding: '16px', background: 'var(--bg-canvas)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)' }}>
                      <div className="flex items-center justify-between mb-2">
                        <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)' }}>
                          1. Form EC8A Result Sheet
                        </span>
                        <span className="badge badge-mustard" style={{ fontSize: '10px' }}>Evidence Sheet</span>
                      </div>
                      <CameraUpload
                        label="Result Sheet Camera Snapshot"
                        helperText="Full-frame photograph of the signed and stamped Form EC8A."
                        initialImageUrl={ec8aPhotoUrl}
                        folder="oyo_results_ec8a"
                        required
                        onUploadComplete={(url, publicId) => {
                          setEc8aPhotoUrl(url);
                          setEc8aCloudinaryId(publicId);
                          setEc8aPhotoUploaded(true);
                        }}
                      />
                    </div>

                    <div style={{ padding: '16px', background: 'var(--bg-canvas)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)' }}>
                      <div className="flex items-center justify-between mb-2">
                        <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)' }}>
                          2. Live Submission Selfie
                        </span>
                        <span className="badge badge-verified" style={{ fontSize: '10px' }}>Biometric Auth</span>
                      </div>
                      <CameraUpload
                        label="Live Agent Face Verification"
                        helperText="Live front-facing photo holding your accreditation tag alongside the sheet."
                        initialImageUrl={submissionSelfieUrl || undefined}
                        folder="oyo_agent_selfies"
                        required
                        onUploadComplete={(url) => {
                          setSubmissionSelfieUrl(url);
                          setSubmissionSelfieTaken(true);
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Automatic Arithmetic Validation Strip */}
                <div
                  style={{
                    padding: '16px',
                    borderRadius: 'var(--radius-md)',
                    background: hasArithmeticViolation ? 'var(--color-status-critical-bg)' : 'var(--bg-canvas)',
                    border: hasArithmeticViolation ? '1px solid var(--color-status-critical-border)' : '1px solid var(--border-default)',
                    marginBottom: 20,
                  }}
                >
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <div style={{ fontSize: '12px', fontWeight: 700, color: hasArithmeticViolation ? 'var(--color-status-critical)' : 'var(--text-secondary)' }}>
                        Mathematical Consistency Check:
                      </div>
                      <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)', marginTop: 2 }}>
                        Valid Votes ({totalValidVotes}) + Rejected ({invalidVotes}) = Total Cast ({totalVotesCast})
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                        Accredited: {accreditedVoters} • Registered: 742
                      </div>
                    </div>

                    {hasArithmeticViolation ? (
                      <span className="badge badge-critical">
                        ⚠️ Over-Voting Violation Detected
                      </span>
                    ) : (
                      <span className="badge badge-verified">
                        ✓ Arithmetic Fully Consistent
                      </span>
                    )}
                  </div>
                </div>

                {/* Submission Actions */}
                <div className="flex items-center justify-end flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="btn btn-primary"
                    style={{ height: 46, padding: '0 24px', fontSize: '13.5px', fontWeight: 800 }}
                  >
                    {isSubmitting ? 'Submitting...' : 'Submit Certified Form EC8A'}
                  </button>
                </div>
              </form>
            )}

            {/* VIEW 3: SUPERVISOR DIRECT COMMS & WHATSAPP-STYLE HUB */}
            {activeTab === 'messages' && (
              <div className="animate-fade-in" style={{ borderRadius: 'var(--radius-lg)', overflow: 'hidden', border: '1px solid var(--border-default)' }}>
                <CommsView
                  currentRole="FIELD_AGENT"
                  currentUserId={DEMO_AGENT_ASSIGNMENT.agent_id}
                  onBackToDashboard={() => setActiveTab('workspace')}
                  isEmbedded
                />
              </div>
            )}

            {/* VIEW 4: LOCAL SYNC AUDIT LEDGER */}
            {activeTab === 'history' && (
              <div className="card animate-fade-in" style={{ padding: '24px', background: 'var(--bg-surface)' }}>
                <div className="flex items-center justify-between pb-3 mb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                  <div>
                    <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                      Local Device Submission Ledger
                    </h2>
                  </div>
                  <span className="badge badge-neutral font-mono">PU 001 Agodi</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {localSubmissions.map((sub) => (
                    <div
                      key={sub.id}
                      style={{
                        padding: '14px 16px',
                        background: 'var(--bg-canvas)',
                        border: '1px solid var(--border-default)',
                        borderRadius: 'var(--radius-sm)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 16,
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '13.5px', fontWeight: 800, color: 'var(--text-primary)' }}>
                          {sub.title}
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: 2 }}>
                          {sub.payload}
                        </div>
                        <div className="font-mono text-muted" style={{ fontSize: '11px', marginTop: 4 }}>
                          Logged: {sub.time}
                        </div>
                      </div>
                      <span className={sub.status === 'SYNCED' ? 'badge badge-verified' : 'badge badge-mustard'}>
                        {sub.status === 'SYNCED' ? '✓ Synced' : '⏳ Queued'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* QUICK REPORT BOTTOM SHEET MODAL */}
      {mounted && typeof document !== 'undefined' && reportingCategory
        ? createPortal(
            <div
              style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                width: '100vw',
                height: '100dvh',
                zIndex: 999980,
                pointerEvents: 'auto',
              }}
            >
              {/* Layer 1: Backdrop Overlay */}
              <div
                role="presentation"
                onClick={() => setReportingCategory(null)}
                style={{
                  position: 'fixed',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  width: '100vw',
                  height: '100dvh',
                  backgroundColor: 'rgba(20, 12, 8, 0.85)',
                  backdropFilter: 'blur(14px)',
                  WebkitBackdropFilter: 'blur(14px)',
                  touchAction: 'none',
                  overscrollBehavior: 'none',
                  zIndex: 1,
                }}
              />

              {/* Layer 2: Mathematically Centered Card */}
              <div
                role="dialog"
                aria-modal="true"
                className="modal-center-card animate-fade-in"
                style={{
                  position: 'fixed',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  WebkitTransform: 'translate(-50%, -50%)',
                  width: 'calc(100vw - 28px)',
                  maxWidth: 520,
                  maxHeight: 'calc(100dvh - 36px)',
                  backgroundColor: 'var(--bg-surface, #FFFFFF)',
                  borderRadius: 'clamp(16px, 2vw, 24px)',
                  border: '1px solid var(--border-default, #ECE6DC)',
                  boxShadow: '0 25px 60px -10px rgba(0, 0, 0, 0.6)',
                  display: 'flex',
                  flexDirection: 'column',
                  overflow: 'hidden',
                  zIndex: 2,
                  boxSizing: 'border-box',
                }}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Header (Pinned) */}
                <div
                  style={{
                    padding: '16px 20px',
                    borderBottom: '1px solid var(--border-subtle, #ECE6DC)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexShrink: 0,
                  }}
                >
                  <div>
                    <span
                      className="font-mono"
                      style={{
                        fontSize: '10.5px',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: 9999,
                        backgroundColor: 'rgba(201, 154, 39, 0.15)',
                        color: 'var(--color-mustard, #C99A27)',
                      }}
                    >
                      FIELD OBSERVATION
                    </span>
                    <h3 style={{ fontSize: '1.2rem', fontWeight: 500, color: 'var(--text-primary)', margin: '4px 0 0 0', letterSpacing: '-0.02em' }}>
                      {reportingCategory.replace(/_/g, ' ')}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReportingCategory(null)}
                    aria-label="Back and Cancel"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      height: 36,
                      padding: '0 12px',
                      borderRadius: 9999,
                      border: '1px solid var(--border-subtle, #ECE6DC)',
                      background: 'var(--bg-surface-raised, #FAF8F2)',
                      color: 'var(--text-primary)',
                      fontWeight: 600,
                      fontSize: '12px',
                      cursor: 'pointer',
                    }}
                  >
                    <span>&larr;</span>
                    <span>Back</span>
                  </button>
                </div>

                {/* Body (Scrollable inside card if screen is short) */}
                <div
                  className="field-agent-modal-scroll-area"
                  style={{
                    padding: '18px 20px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 14,
                    flex: '1 1 auto',
                    minHeight: 0,
                    overflowY: 'auto',
                    WebkitOverflowScrolling: 'touch',
                    overscrollBehavior: 'contain',
                  }}
                >
                  <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    Field Observation Notes &amp; Numbers
                  </label>
                  <textarea
                    rows={4}
                    placeholder="Provide accurate, neutral description of situation, queue length, or BVAS message..."
                    value={reportNote}
                    onChange={(e) => setReportNote(e.target.value)}
                    className="input"
                    style={{ height: 'auto', padding: '12px', resize: 'vertical', borderRadius: 14, border: '1px solid #ECE6DC' }}
                  />

                  <div style={{ marginTop: 6, marginBottom: 6 }}>
                    <CameraUpload
                      label="Attach Incident / Situation Evidence Photo (Optional)"
                      helperText="Snap clear photographic evidence of disruption, queue, or BVAS alert if safe to do so."
                      initialImageUrl={incidentPhotoUrl || undefined}
                      folder="oyo_incidents"
                      onUploadComplete={(url) => {
                        setIncidentPhotoUrl(url);
                      }}
                    />
                  </div>

                  <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                    Coordinates: 7.4112° N, 3.9059° E (PU 001) • Certified satellite timestamped
                  </div>

                  <div className="flex justify-end gap-2 mt-2">
                    <button
                      type="button"
                      onClick={() => setReportingCategory(null)}
                      style={{
                        height: 42,
                        padding: '0 18px',
                        borderRadius: 9999,
                        border: '1px solid #ECE6DC',
                        background: '#FAF8F2',
                        color: 'var(--text-primary)',
                        fontWeight: 600,
                        fontSize: '13px',
                        cursor: 'pointer',
                      }}
                    >
                      &larr; Back
                    </button>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => handleQuickReport(reportingCategory)}
                      className="coinbase-pill-primary"
                      style={{ height: 42, padding: '0 20px', fontWeight: 500, fontSize: '13px' }}
                    >
                      {isSubmitting ? 'Recording...' : 'Submit to Offline Ledger'}
                    </button>
                  </div>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}

      {/* 1-TAP EMERGENCY SOS MODAL */}
      {mounted && typeof document !== 'undefined' && isSosModalOpen
        ? createPortal(
            <div
              style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                width: '100vw',
                height: '100dvh',
                zIndex: 999985,
                pointerEvents: 'auto',
              }}
            >
              {/* Layer 1: Backdrop Overlay */}
              <div
                role="presentation"
                onClick={() => setIsSosModalOpen(false)}
                style={{
                  position: 'fixed',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  width: '100vw',
                  height: '100dvh',
                  backgroundColor: 'rgba(38, 10, 10, 0.88)',
                  backdropFilter: 'blur(14px)',
                  WebkitBackdropFilter: 'blur(14px)',
                  touchAction: 'none',
                  overscrollBehavior: 'none',
                  zIndex: 1,
                }}
              />

              {/* Layer 2: Mathematically Centered Dialog Card */}
              <div
                role="dialog"
                aria-modal="true"
                className="modal-center-card animate-fade-in"
                style={{
                  position: 'fixed',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  WebkitTransform: 'translate(-50%, -50%)',
                  width: 'calc(100vw - 28px)',
                  maxWidth: 480,
                  maxHeight: 'calc(100dvh - 36px)',
                  backgroundColor: 'var(--bg-surface, #FFFFFF)',
                  borderRadius: 'clamp(16px, 2vw, 24px)',
                  border: '2px solid var(--color-status-critical)',
                  boxShadow: '0 25px 60px -10px rgba(220, 38, 38, 0.45)',
                  display: 'flex',
                  flexDirection: 'column',
                  overflow: 'hidden',
                  zIndex: 2,
                  boxSizing: 'border-box',
                }}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Header (Pinned) */}
                <div
                  style={{
                    padding: '16px 20px',
                    borderBottom: '1px solid var(--border-subtle, #ECE6DC)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexShrink: 0,
                  }}
                >
                  <div className="flex items-center gap-3">
                    <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--color-status-critical-bg)', color: 'var(--color-status-critical)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <IconAlertOctagon size={22} />
                    </div>
                    <div>
                      <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--color-status-critical)', margin: 0 }}>
                        Trigger Emergency SOS?
                      </h3>
                      <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: 2 }}>
                        Immediate Priority Escalation Broadcast
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsSosModalOpen(false)}
                    aria-label="Back and Cancel"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      height: 34,
                      padding: '0 12px',
                      borderRadius: 9999,
                      border: '1px solid var(--border-subtle, #ECE6DC)',
                      background: 'var(--bg-surface-raised, #FAF8F2)',
                      color: 'var(--text-primary)',
                      fontWeight: 600,
                      fontSize: '12px',
                      cursor: 'pointer',
                    }}
                  >
                    <span>&larr;</span>
                    <span>Back</span>
                  </button>
                </div>

                {/* Body (Scrollable inside card if needed) */}
                <div
                  className="field-agent-modal-scroll-area"
                  style={{
                    padding: '18px 20px',
                    flex: '1 1 auto',
                    minHeight: 0,
                    overflowY: 'auto',
                    WebkitOverflowScrolling: 'touch',
                    overscrollBehavior: 'contain',
                  }}
                >
                  <p style={{ fontSize: '13px', color: 'var(--text-primary)', lineHeight: 1.5, margin: 0 }}>
                    This will instantly alert Supervisor <strong>Mrs. Folake Adesina</strong> and the central <strong>Oyo Situation Room</strong> with your exact coordinates at <strong>PU 001 Agodi Post Office</strong>. Use only for physical violence, voter intimidation, ballot snatching, or severe safety emergencies.
                  </p>
                </div>

                {/* Footer (Pinned) */}
                <div
                  style={{
                    padding: '14px 20px',
                    borderTop: '1px solid var(--border-subtle, #ECE6DC)',
                    display: 'flex',
                    justifyContent: 'flex-end',
                    gap: 10,
                    flexShrink: 0,
                    background: 'var(--bg-surface, #FFFFFF)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setIsSosModalOpen(false)}
                    style={{
                      height: 42,
                      padding: '0 18px',
                      borderRadius: 9999,
                      border: '1px solid var(--border-subtle, #ECE6DC)',
                      background: '#FAF8F2',
                      color: 'var(--text-primary)',
                      fontWeight: 600,
                      fontSize: '13px',
                      cursor: 'pointer',
                    }}
                  >
                    &larr; Back
                  </button>
                  <button
                    type="button"
                    onClick={handleTriggerSOS}
                    disabled={isSubmitting}
                    className="btn btn-danger"
                    style={{ height: 42, padding: '0 20px', borderRadius: 9999, fontWeight: 700, fontSize: '13px' }}
                  >
                    {isSubmitting ? 'Broadcasting...' : 'CONFIRM & BROADCAST SOS'}
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}

      {/* MORNING ATTENDANCE SELFIE MODAL (Task 18) */}
      {mounted && typeof document !== 'undefined' && showMorningSelfieModal
        ? createPortal(
            <div
              style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                width: '100vw',
                height: '100dvh',
                zIndex: 999990,
                pointerEvents: 'auto',
              }}
            >
              {/* Layer 1: Backdrop Overlay */}
              <div
                role="presentation"
                onClick={() => setShowMorningSelfieModal(false)}
                style={{
                  position: 'fixed',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  width: '100vw',
                  height: '100dvh',
                  backgroundColor: 'rgba(20, 12, 8, 0.85)',
                  backdropFilter: 'blur(14px)',
                  WebkitBackdropFilter: 'blur(14px)',
                  touchAction: 'none',
                  overscrollBehavior: 'none',
                  zIndex: 1,
                }}
              />

              {/* Layer 2: Mathematically Centered Dialog Card */}
              <div
                role="dialog"
                aria-modal="true"
                className="modal-center-card animate-fade-in"
                style={{
                  position: 'fixed',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  WebkitTransform: 'translate(-50%, -50%)',
                  width: 'calc(100vw - 28px)',
                  maxWidth: 500,
                  maxHeight: 'calc(100dvh - 36px)',
                  backgroundColor: 'var(--bg-surface, #FFFFFF)',
                  borderRadius: 'clamp(16px, 2vw, 24px)',
                  border: '1px solid var(--border-default, #ECE6DC)',
                  boxShadow: '0 25px 60px -10px rgba(0, 0, 0, 0.6)',
                  display: 'flex',
                  flexDirection: 'column',
                  overflow: 'hidden',
                  zIndex: 2,
                  boxSizing: 'border-box',
                }}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Header (Pinned) */}
                <div
                  style={{
                    padding: '16px 20px',
                    borderBottom: '1px solid var(--border-subtle, #ECE6DC)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexShrink: 0,
                  }}
                >
                  <div>
                    <span className="badge badge-mustard font-mono" style={{ fontSize: '10.5px' }}>
                      BIOMETRIC CHECK-IN
                    </span>
                    <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary)', margin: '4px 0 0' }}>
                      Morning Attendance Check-In
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowMorningSelfieModal(false)}
                    aria-label="Back and Cancel"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      height: 36,
                      padding: '0 12px',
                      borderRadius: 9999,
                      border: '1px solid var(--border-subtle, #ECE6DC)',
                      background: 'var(--bg-surface-raised, #FAF8F2)',
                      color: 'var(--text-primary)',
                      fontWeight: 600,
                      fontSize: '12px',
                      cursor: 'pointer',
                    }}
                  >
                    <span>&larr;</span>
                    <span>Back</span>
                  </button>
                </div>

                {/* Body (Scrollable inside card if needed) */}
                <div
                  className="field-agent-modal-scroll-area"
                  style={{
                    padding: '18px 20px',
                    flex: '1 1 auto',
                    minHeight: 0,
                    overflowY: 'auto',
                    WebkitOverflowScrolling: 'touch',
                    overscrollBehavior: 'contain',
                  }}
                >
                  <CameraUpload
                    label="Live Face Capture"
                    helperText="Position your face inside the camera frame."
                    initialImageUrl={morningSelfieUrl || undefined}
                    folder="oyo_agent_selfies"
                    required
                    onUploadComplete={(url) => {
                      setMorningSelfieUrl(url);
                      setMorningSelfieTaken(true);
                      setShowMorningSelfieModal(false);
                    }}
                  />
                </div>
              </div>
            </div>,
            document.body
          )
        : null}

      {/* Floating 1-Tap Emergency SOS FAB for Mobile Screen Quick-Access */}
      <div
        className="hide-desktop"
        style={{
          position: 'fixed',
          bottom: 'calc(70px + env(safe-area-inset-bottom, 8px))',
          right: 16,
          zIndex: 890,
        }}
      >
        <button
          type="button"
          onClick={() => setIsSosModalOpen(true)}
          aria-label="1-Tap Emergency SOS"
          style={{
            height: 46,
            padding: '0 16px',
            borderRadius: 9999,
            fontWeight: 800,
            fontSize: '12px',
            background: 'var(--color-status-critical, #EF4444)',
            color: '#FFFFFF',
            border: '2px solid #FFFFFF',
            boxShadow: '0 6px 18px rgba(239, 68, 68, 0.45)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            cursor: 'pointer',
          }}
        >
          <IconAlertOctagon size={16} />
          <span>SOS ALERT</span>
        </button>
      </div>
    </div>
  );
}
