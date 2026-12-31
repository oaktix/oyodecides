'use client';

import React, { useCallback, useState, useEffect, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import {
  AgentCheckIn,
  FieldAlert,
  PollingUnit,
  Result
} from '@/types';
import { DemoAccount, OYO_LGAS, OYO_WARDS, OYO_POLLING_UNITS } from '@/data/oyo-data';
import { useConnectivity } from '@/contexts/ConnectivityContext';
import { useElectionData } from '@/contexts/ElectionDataContext';
import { enqueueSubmission, getPendingSubmissions, removeQueueItem, type QueuedItem } from '@/lib/offline/db';
import { resultBelongsToElection, type SubmissionStatus } from '@/lib/results/active-election';
import { isPartnerResult } from '@/lib/results/status';
import { checkClock, locationState, onLocationChange, takeStamp, watchLocation, type LocationState } from '@/lib/evidence/geo';
import { sendOriginals } from '@/lib/evidence/photos';
import type { PhotoEvidence, PhotoKind } from '@/lib/evidence/types';
import { shrinkPhotos, submitResult, uploadPhoto } from '@/lib/results/results-api';
import { whatsAppLink } from '@/lib/phone';
import { EmptyState } from '@/components/common/EmptyState';

interface ReadinessItem {
  id: string;
  item: string;
  statusReady: string;
  statusPending: string;
  ok: boolean;
}

const DEFAULT_READINESS_CHECKLIST: ReadinessItem[] = [
  { id: 'bvas', item: 'BVAS Machine', statusReady: 'Working & Authenticated (100% Batt)', statusPending: 'Pending Power-On / Configuration', ok: false },
  { id: 'ballot_box', item: 'Ballot Box', statusReady: 'Sealed & Empty Before Voting', statusPending: 'Unsealed / Awaiting Inspection', ok: false },
  { id: 'voter_register', item: 'Voter Register', statusReady: 'Voter Register Present & Verified', statusPending: 'Register Sheets Pending Verification', ok: false },
  { id: 'inec_staff', item: 'INEC Ad-hoc Staff', statusReady: 'Staff Members On-site & Sworn', statusPending: 'Awaiting Presiding Officer Arrival', ok: false },
  { id: 'security', item: 'Security Presence', statusReady: 'Security Personnel Present', statusPending: 'Security Detail Not Stationed', ok: false },
  { id: 'ec8a_sheet', item: 'Form EC8A Sheet', statusReady: 'Official Serialized Sheet Intact', statusPending: 'EC8A Sheet Pending Inspection', ok: false },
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
import { PuMobileResultWizard, PuSubmissionReceipt } from './mobile/PuMobileResultWizard';
import { SubmittedResultCard } from './SubmittedResultCard';

type AgentViewTab = 'workspace' | 'results' | 'history';

const NO_LOCATION: LocationState = { problem: null, accuracy_m: null };

interface FieldAgentAppProps {
  currentAgent: DemoAccount;
  /** The election open to this agent now, decided by the server */
  submission: SubmissionStatus;
  supervisor?: { name: string; phone: string } | null;
  /** What this agent has already done, on the portal or WhatsApp */
  checkIn?: AgentCheckIn;
  serverResult?: Result | null;
  externalTab?: AgentViewTab;
}

export function FieldAgentApp(props: FieldAgentAppProps) {
  const pu = OYO_POLLING_UNITS.find((p) => p.id === props.currentAgent.assigned_polling_unit_id);
  if (!pu) {
    return (
      <EmptyState
        title="No polling unit assigned"
        description="Your phone number is not linked to a polling unit yet. Please contact your LGA Supervisor."
      />
    );
  }
  return <AgentConsole {...props} activePu={pu} />;
}

function AgentConsole({
  externalTab,
  currentAgent,
  submission,
  supervisor,
  checkIn,
  serverResult,
  activePu,
}: FieldAgentAppProps & { activePu: PollingUnit }) {
  const { isOnline, pendingCount, failedItems, syncNow, isSyncing, refreshQueueStats, waitingOriginals } = useConnectivity();
  const { results, elections, refreshResults, removedResultIds } = useElectionData();
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<AgentViewTab>(externalTab || 'workspace');

  const activeWard = OYO_WARDS.find((w) => w.id === activePu.ward_id);
  const activeLga = OYO_LGAS.find((l) => l.id === activePu.lga_id);
  const supervisorName = supervisor?.name ?? 'your LGA Supervisor';
  // Practice sessions are anonymous; live ones show who is responsible for the polling unit
  const displayName = submission.open && submission.training ? 'Training Agent' : currentAgent.name;
  const activeElection = submission.open ? elections.find((e) => e.id === submission.electionId) : undefined;

  // This polling unit's own return for the open election, and any correction asked for
  const ownResult = submission.open
    ? [serverResult && !removedResultIds.includes(serverResult.id) ? serverResult : undefined, ...results]
        .filter(
          (r): r is Result =>
            r?.polling_unit_id === activePu.id &&
            resultBelongsToElection(r, submission.electionId) &&
            Boolean(r.is_training) === submission.training &&
            // Several trainees can share a polling unit
            (!submission.training || r.agent_id === currentAgent.id || isPartnerResult(r)),
        )
        .reduce<Result | undefined>((newest, r) => (newest && newest.updated_at >= r.updated_at ? newest : r), undefined)
    : undefined;
  const rejectionNotice =
    ownResult && !isPartnerResult(ownResult) && (ownResult.status === 'CLARIFICATION_REQUIRED' || ownResult.status === 'REJECTED')
      ? {
          reason: ownResult.discrepancy_explanation || 'The Review Desk asked for a correction',
          notes: ownResult.reviewer_notes ?? undefined,
        }
      : null;
  const correctionOf = (rejectionNotice && ownResult?.id) || null;
  const [practising, setPractising] = useState(false);

  // A result saved on this phone and not refused is as good as sent: it must not be entered twice
  const [queue, setQueue] = useState<QueuedItem[]>([]);
  useEffect(() => {
    getPendingSubmissions().then(setQueue).catch(() => {});
  }, [pendingCount, failedItems]);
  const waitingResult = queue
    .filter((item) => item.type === 'RESULT' && !item.refused)
    .map((item) => item.payload as Partial<Result>)
    .find(
      (r) =>
        submission.open &&
        r.polling_unit_id === activePu.id &&
        r.election_id === submission.electionId &&
        Boolean(r.is_training) === submission.training &&
        // Entered before the Review Desk asked for a correction: the server will refuse it
        (!correctionOf || r.previous_revision_id === correctionOf),
    );
  const lockedResult = practising ? undefined : waitingResult ?? (rejectionNotice ? undefined : ownResult);

  // Interactive Station Readiness Checklist state (unchecked by default; persisted per agent)
  const checklistStorageKey = `oyo_readiness_checklist_v3_${currentAgent.id}_${new Date().toISOString().slice(0, 10)}`;
  const [readinessChecklist, setReadinessChecklist] = useState<ReadinessItem[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(checklistStorageKey);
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

  const isChecklistComplete = readinessChecklist.every((c) => c.ok);
  const isFormOpen = isChecklistComplete || Boolean(lockedResult) || Boolean(rejectionNotice);

  const toggleChecklistItem = (id: string) => {
    if (isChecklistComplete) return; // recorded for the day, here and on WhatsApp
    setReadinessChecklist((prev) => {
      const updated = prev.map((item) =>
        item.id === id ? { ...item, ok: !item.ok } : item
      );
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(checklistStorageKey, JSON.stringify(updated));
        } catch (e) {
          console.warn('Could not save readiness checklist', e);
        }
      }
      return updated;
    });
  };

  // Local submission ledger state
  const ledgerStorageKey = `oyo_submission_ledger_v1_${currentAgent.id}`;
  const [localSubmissions, setLocalSubmissions] = useState<Array<{
    id: string;
    title: string;
    time: string;
    payload: string;
    status: 'SYNCED' | 'QUEUED';
  }>>(() => {
    try {
      return JSON.parse(localStorage.getItem(ledgerStorageKey) || '[]');
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(ledgerStorageKey, JSON.stringify(localSubmissions));
    } catch { /* storage full: the ledger is only a convenience */ }
  }, [ledgerStorageKey, localSubmissions]);

  useEffect(() => {
    const handleQueueSynced = () => {
      setLocalSubmissions((prev) => prev.map((s) => ({ ...s, status: 'SYNCED' })));
      refreshResults(); // shows the sent result as locked
    };
    window.addEventListener('QUEUE_SYNCED', handleQueueSynced);
    return () => window.removeEventListener('QUEUE_SYNCED', handleQueueSynced);
  }, [refreshResults]);

  const handleManualSync = async () => {
    try {
      const remaining = await syncNow();
      if (remaining === 0) {
        setSubmittedSuccess('Everything has been sent');
        setTimeout(() => setSubmittedSuccess(null), 3000);
        refreshResults();
      }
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

  // Keep the location ready, so a stamp is available the moment the agent submits, even offline
  const location = useSyncExternalStore(onLocationChange, locationState, () => NO_LOCATION);
  useEffect(() => watchLocation(), []);
  useEffect(() => {
    if (isOnline) checkClock();
  }, [isOnline]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (externalTab) {
      setActiveTab(externalTab);
    }
  }, [externalTab]);

  // Dual-Selfie State (Task 18) - Clean initial uncaptured state
  const morningStorageKey = `oyo_morning_selfie_${currentAgent.id}_${new Date().toISOString().slice(0, 10)}`;
  const [morningSelfieUrl, setMorningSelfieUrl] = useState<string | null>(null);

  // Original photos, each still being fingerprinted and location-stamped until it resolves
  const photoWork = React.useRef<Partial<Record<PhotoKind, Promise<PhotoEvidence | null>>>>({});
  const morningEvidenceKey = `${morningStorageKey}_evidence`;
  const addEvidence = (kind: PhotoKind, work: Promise<PhotoEvidence | null>) => {
    photoWork.current[kind] = work;
    work.then((photo) => {
      if (photo && kind === 'MORNING_SELFIE') localStorage.setItem(morningEvidenceKey, JSON.stringify(photo));
      refreshQueueStats();
      if (navigator.onLine) sendOriginals().then(refreshQueueStats);
    }).catch(() => {});
  };
  const collectPhotos = async (): Promise<PhotoEvidence[]> => {
    const { MORNING_SELFIE, EC8A, CLOSING_SELFIE } = photoWork.current;
    const photos = await Promise.all([MORNING_SELFIE, EC8A, CLOSING_SELFIE].map((work) => work?.catch(() => null)));
    if (!photos[0]) {
      // Taken before the page was reloaded
      try {
        photos[0] = JSON.parse(localStorage.getItem(morningEvidenceKey) || 'null');
      } catch { /* nothing saved */ }
    }
    return photos.filter((p): p is PhotoEvidence => Boolean(p));
  };
  const [morningSelfieTaken, setMorningSelfieTaken] = useState<boolean>(false);
  const [showMorningSelfieModal, setShowMorningSelfieModal] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const savedUrl = localStorage.getItem(morningStorageKey);
      if (savedUrl) {
        setMorningSelfieUrl(savedUrl);
        setMorningSelfieTaken(true);
        setShowMorningSelfieModal(false);
      } else {
        setShowMorningSelfieModal(true);
      }
    } catch {
      setShowMorningSelfieModal(true);
    }
  }, [morningStorageKey]);

  // Take over what was already done today, for example on WhatsApp. The first selfie of the day counts.
  const applyCheckIn = useCallback((done: AgentCheckIn | undefined) => {
    if (done?.date !== new Date(Date.now() + 60 * 60 * 1000).toISOString().slice(0, 10)) return;
    if (done.selfie_url) {
      setMorningSelfieUrl(done.selfie_url);
      setMorningSelfieTaken(true);
      setShowMorningSelfieModal(false);
      try { localStorage.setItem(morningStorageKey, done.selfie_url); } catch { /* storage full */ }
    }
    if ((done.checklist_done ?? 0) >= DEFAULT_READINESS_CHECKLIST.length) {
      const complete = DEFAULT_READINESS_CHECKLIST.map((item) => ({ ...item, ok: true }));
      setReadinessChecklist((prev) => (prev.every((item) => item.ok) ? prev : complete));
      try { localStorage.setItem(checklistStorageKey, JSON.stringify(complete)); } catch { /* storage full */ }
    }
  }, [morningStorageKey, checklistStorageKey]);
  useEffect(() => applyCheckIn(checkIn), [applyCheckIn, checkIn]);

  // Tell staff about the selfie, checklist and battery: on every change, when back online,
  // and every 5 minutes so the roster shows who is still connected
  const checklistDone = readinessChecklist.filter((c) => c.ok).length;
  const batteryRef = React.useRef(batteryLevel);
  useEffect(() => {
    batteryRef.current = batteryLevel;
  }, [batteryLevel]);
  // One at a time, so an older check-in can never arrive after a newer one
  const checkInQueue = React.useRef<Promise<void>>(Promise.resolve());
  useEffect(() => {
    if (!isOnline) return;
    const post = async () => {
      try {
        const selfie = morningSelfieUrl && (await uploadPhoto(morningSelfieUrl));
        if (selfie && selfie !== morningSelfieUrl) {
          localStorage.setItem(morningStorageKey, selfie);
          setMorningSelfieUrl(selfie);
        }
        const res = await fetch('/api/checkin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ selfie_url: selfie, checklist_done: checklistDone, battery: batteryRef.current }),
        });
        if (res.ok) applyCheckIn((await res.json()).checkIn);
      } catch {
        // Sent again at the next interval
      }
    };
    const send = () => {
      checkInQueue.current = checkInQueue.current.then(post);
    };
    const first = setTimeout(send, 1500);
    const timer = setInterval(send, 5 * 60 * 1000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [isOnline, morningSelfieUrl, morningStorageKey, checklistDone, applyCheckIn]);

  // Live submission selfie for Form EC8A
  const [submissionSelfieUrl, setSubmissionSelfieUrl] = useState<string | null>(null);
  const [submissionSelfieTaken, setSubmissionSelfieTaken] = useState<boolean>(false);
  const [showSubmissionSelfieModal, setShowSubmissionSelfieModal] = useState<boolean>(false);

  // Quick report bottom sheet modal & live incident camera (Task 19)
  const [reportingCategory, setReportingCategory] = useState<string | null>(null);
  const [reportNote, setReportNote] = useState('');
  const [incidentPhotoUrl, setIncidentPhotoUrl] = useState<string | null>(null);
  const [showIncidentCamera, setShowIncidentCamera] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState<string | null>(null);
  const [submittedReceipt, setSubmittedReceipt] = useState<PuSubmissionReceipt | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Result sheet entry state - Clean zeroed-out state for training & live submission
  const [accreditedVoters, setAccreditedVoters] = useState<number>(0);
  const [invalidVotes, setInvalidVotes] = useState<number>(0);
  const [partyVotes, setPartyVotes] = useState<Record<string, number>>({});
  const [ec8aPhotoUploaded, setEc8aPhotoUploaded] = useState<boolean>(false);
  const [ec8aPhotoUrl, setEc8aPhotoUrl] = useState<string | null>(null);
  const [ec8aCloudinaryId, setEc8aCloudinaryId] = useState<string | null>(null);
  const [showEc8aCameraModal, setShowEc8aCameraModal] = useState<boolean>(false);

  // Emergency SOS modal
  const [isSosModalOpen, setIsSosModalOpen] = useState(false);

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

  // Total votes calculation
  const totalValidVotes = Object.values(partyVotes).reduce((sum, v) => sum + (Number(v) || 0), 0);
  const totalVotesCast = totalValidVotes + (Number(invalidVotes) || 0);
  const hasArithmeticViolation = totalVotesCast > accreditedVoters;

  const callSupervisor = supervisor
    ? `Please call ${supervisor.name} on ${supervisor.phone}.`
    : 'Please call your LGA Supervisor.';

  /** Sends an SOS or report. Returns null if it did not reach the server. */
  const sendAlert = async (body: Record<string, unknown>): Promise<FieldAlert | null> => {
    try {
      const res = await fetch('/api/incidents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      return res.ok ? (await res.json()).alert : null;
    } catch {
      return null;
    }
  };

  const handleQuickReport = async (category: string) => {
    setIsSubmitting(true);
    const photo = incidentPhotoUrl && (await uploadPhoto(incidentPhotoUrl).catch(() => null));
    const recorded =
      incidentPhotoUrl && !photo
        ? null
        : await sendAlert({ action: 'report', category, description: reportNote, photo_url: photo });
    setIsSubmitting(false);
    if (!recorded) {
      // Leave the form open so nothing the agent typed is lost
      window.alert(`This report was NOT sent. ${callSupervisor}`);
      return;
    }

    const label = category.replace(/_/g, ' ');
    setLocalSubmissions((prev) => [
      {
        id: `agent-rpt-${Date.now()}`,
        title: `${label} Observation`,
        time: `${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} WAT`,
        payload: reportNote || `${category} logged at ${activePu.code}`,
        status: 'SYNCED',
      },
      ...prev,
    ]);
    setSubmittedSuccess(`Report "${label}" received`);
    setReportingCategory(null);
    setReportNote('');
    setIncidentPhotoUrl(null);
    setTimeout(() => setSubmittedSuccess(null), 4000);
  };

  // Kept across retries so the server can recognise a resend of the same return
  const submissionId = React.useRef<string | null>(null);

  // A blank Form EC8A: new photo, new closing selfie, new figures
  const [formNumber, setFormNumber] = useState(0);
  const startBlankForm = useCallback(() => {
    setAccreditedVoters(0);
    setInvalidVotes(0);
    setPartyVotes({});
    setEc8aPhotoUploaded(false);
    setEc8aPhotoUrl(null);
    setSubmissionSelfieUrl(null);
    setSubmissionSelfieTaken(false);
    setSubmittedReceipt(null);
    setSubmitError(null);
    delete photoWork.current.EC8A;
    delete photoWork.current.CLOSING_SELFIE;
    submissionId.current = null;
    setFormNumber((n) => n + 1);
  }, []);

  // Reopen the form each time the Review Desk asks for a result to be sent again
  useEffect(() => {
    if (!correctionOf) return;
    startBlankForm();
    setActiveTab('results');
  }, [correctionOf, startBlankForm]);

  // The master admin deleted this polling unit's result: open a blank Form EC8A on the results
  // tab. The morning selfie and the readiness checklist stay as they are.
  const seenOwnResultId = React.useRef<string | null>(null);
  const ownResultId = ownResult?.id ?? null;
  useEffect(() => {
    if (ownResultId) {
      seenOwnResultId.current = ownResultId;
      return;
    }
    if (seenOwnResultId.current && submission.open && !waitingResult) {
      seenOwnResultId.current = null;
      startBlankForm();
      setSubmittedReceipt(null);
      setActiveTab('results');
    }
  }, [ownResultId, waitingResult, submission.open, startBlankForm]);

  const handleResultSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submission.open) return;
    // Checked here too, so an offline agent finds out now and not when the result is finally sent
    if (totalVotesCast > accreditedVoters) {
      setSubmitError(
        `Total votes cast (${totalVotesCast}) is more than BVAS accredited voters (${accreditedVoters}). Check the figures against Form EC8A.`,
      );
      return;
    }
    setIsSubmitting(true);
    setSubmitError(null);
    const id = (submissionId.current ??= `agent-res-${Date.now()}-${activePu.id}`);
    // The first location stamp: here, now, with or without internet
    const [stamp, photos] = await Promise.all([takeStamp(), collectPhotos()]);

    const payload: Partial<Result> = await shrinkPhotos({
      id,
      idempotency_key: `idem-${id}`,
      is_training: submission.training,
      election_id: submission.electionId,
      polling_unit_id: activePu.id,
      accredited_voters: accreditedVoters,
      invalid_votes: Number(invalidVotes) || 0,
      result_sheet_url: ec8aPhotoUrl,
      selfie_url: submissionSelfieUrl,
      morning_selfie_url: morningSelfieUrl,
      previous_revision_id: correctionOf,
      device_timestamp: stamp.device_at,
      evidence: { submission: stamp, upload: null, photos },
      entries: Object.entries(partyVotes).map(([party, votes]) => ({
        id: `${id}-${party}`,
        result_id: id,
        party_id: `party-${party.replace(/^party-/i, '').toLowerCase()}`,
        candidate_id: '',
        votes: Number(votes) || 0,
        created_at: new Date().toISOString(),
      })),
    });

    const { error, retryable } = isOnline
      ? await submitResult(payload)
      : { error: 'You are offline.', retryable: true };

    if (error && !retryable) {
      setSubmitError(error);
      setIsSubmitting(false);
      return;
    }
    if (error) {
      try {
        await enqueueSubmission({
          id,
          idempotency_key: `idem-${id}`,
          type: 'RESULT',
          endpoint: '/api/results/store',
          payload,
          created_at: new Date().toISOString(),
        });
        await refreshQueueStats();
      } catch {
        setSubmitError('This result could not be sent or saved on your phone. Keep this page open and try again.');
        setIsSubmitting(false);
        return;
      }
    }

    const time = `${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} WAT`;
    setLocalSubmissions((prev) => [
      {
        id,
        title: submission.training ? 'Training result' : 'Form EC8A result',
        time,
        payload: `Total Votes: ${totalVotesCast} • Accredited: ${accreditedVoters}`,
        status: error ? 'QUEUED' : 'SYNCED',
      },
      ...prev.filter((s) => s.id !== id),
    ]);
    setSubmittedReceipt({
      id,
      puName: activePu.name,
      puCode: activePu.delimitation_code || activePu.code || activePu.id,
      electionName: activeElection?.name,
      totalVotesCast,
      accreditedVoters,
      timestamp: time,
      training: submission.training,
      queued: Boolean(error),
    });
    submissionId.current = null;
    setPractising(false);
    setIsSubmitting(false);
    if (!error) {
      // Earlier entries the server refused have now been replaced
      const refused = queue.filter((item) => item.type === 'RESULT' && item.refused && item.payload.polling_unit_id === activePu.id);
      await Promise.all(refused.map((item) => removeQueueItem(item.idempotency_key))).catch(() => {});
      refreshQueueStats();
      refreshResults();
      syncNow(); // the original photos follow in the background
    }
  };

  const handleTriggerSOS = async () => {
    setIsSubmitting(true);
    const alert = await sendAlert({ action: 'sos' });
    setIsSubmitting(false);
    setIsSosModalOpen(false);
    if (!alert) {
      window.alert(`Your SOS was NOT delivered. ${callSupervisor} If you are in danger, call 112 now.`);
      return;
    }
    setSubmittedSuccess(
      `${alert.drill ? 'SOS drill' : 'SOS'} is on the Situation Room screens` +
        (alert.notified > 0 ? ` and was sent to ${alert.notified} responder(s) on WhatsApp.` : '.') +
        ' If you are in danger, move to safety and call 112.'
    );
    setTimeout(() => setSubmittedSuccess(null), 15000);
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
                <span className="badge badge-mustard font-mono" style={{ fontSize: '12px' }}>
                  PU AGENT CONSOLE
                </span>
              </div>
              <h1 style={{ fontSize: 'clamp(1.15rem, 3.5vw, 1.65rem)', fontWeight: 800, marginTop: 4, letterSpacing: '-0.02em', color: '#FAF8F2', wordBreak: 'break-word' }}>
                {displayName} <span style={{ color: 'var(--color-muted-mustard)', fontWeight: 400 }}>•</span> {activePu.name}
              </h1>
              <div style={{ fontSize: '12.5px', color: '#B8AFA6', marginTop: 4, wordBreak: 'break-word' }}>
                {activeWard?.name} • {activeLga?.name} LGA • Code: <strong style={{ color: '#FAF8F2' }}>{activePu.code}</strong>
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
                <div style={{ height: 12, width: 1, background: 'rgba(255,255,255,0.2)' }} />
                <div style={{ color: '#FAF8F2' }}>
                  GPS:{' '}
                  <strong>
                    {location.problem === 'DENIED' || location.problem === 'UNSUPPORTED'
                      ? 'Off'
                      : location.accuracy_m !== null
                        ? `Ready (±${location.accuracy_m} m)`
                        : 'Searching...'}
                  </strong>
                </div>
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

      {/* What can be submitted today */}
      <div
        role="status"
        style={{
          padding: '12px clamp(16px, 2.5vw, 32px)',
          fontSize: '13.5px',
          fontWeight: 700,
          backgroundColor: !submission.open ? '#F1F5F9' : submission.training ? '#FFFBEB' : '#F0FDF4',
          color: !submission.open ? '#334155' : submission.training ? '#92400E' : '#15803D',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        {activeElection ? `${activeElection.name}. ` : ''}{submission.message}
      </div>
      {failedItems.length > 0 && (
        <div role="alert" style={{ padding: '12px clamp(16px, 2.5vw, 32px)', fontSize: '13px', fontWeight: 600, backgroundColor: '#FEF2F2', color: '#B91C1C' }}>
          {failedItems.length} saved item(s) not sent yet: {failedItems[0].error_message || 'waiting for connection'}
        </div>
      )}

      {(location.problem === 'DENIED' || location.problem === 'UNSUPPORTED') && (
        <div role="alert" style={{ padding: '12px clamp(16px, 2.5vw, 32px)', fontSize: '13px', fontWeight: 600, backgroundColor: '#FFFBEB', color: '#92400E' }}>
          Location is off. You can still submit, but your result will be marked as having no location. To fix this, turn on
          Location on your phone, allow it for this site in your browser settings, then reload this page.
        </div>
      )}
      {pendingCount === 0 && waitingOriginals > 0 && (
        <div role="status" style={{ padding: '12px clamp(16px, 2.5vw, 32px)', fontSize: '13px', fontWeight: 600, backgroundColor: '#EFF6FF', color: '#1D4ED8' }}>
          {isOnline
            ? `Sending ${waitingOriginals} original photo(s) as evidence. Keep this page open until this message goes away.`
            : `${waitingOriginals} original photo(s) will be sent as evidence when you are back online. Do not clear your browser data.`}
        </div>
      )}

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
        {/* Phone: station, selfie, checklist, Form EC8A, then everything else. Desktop: two columns. */}
        <div className="agent-layout">

          {/* Station and morning selfie */}
          <div className={`agent-start ${activeTab === 'workspace' ? '' : 'hide-mobile'}`} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* PU Verification Box */}
            <div className="card" style={{ padding: '20px', background: 'var(--bg-surface)' }}>
              <div className="flex items-center justify-between">
                <span style={{ fontSize: '12px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.06em' }}>
                  STATION DELIMITATION
                </span>
              </div>
              <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', marginTop: 8 }}>
                {activePu.name}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: 4 }}>
                {activeWard?.name} • {activeLga?.name}
              </div>

              <div style={{ margin: '14px 0', padding: '12px', background: 'var(--bg-canvas)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: '12px' }}>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Accredited (BVAS):</span>
                  <div style={{ fontWeight: 800, color: 'var(--text-primary)', fontSize: '14px' }}>
                    {(waitingResult ?? ownResult)?.accredited_voters?.toLocaleString() ?? 'Not entered yet'}
                  </div>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Delimitation:</span>
                  <div style={{ fontWeight: 800, color: 'var(--text-primary)', fontSize: '12px' }}>
                    {activePu.code}
                  </div>
                </div>
              </div>

            </div>

            {/* Morning Attendance Biometric Selfie Card (Strictly Sealed & Immutable) */}
            <div className="card" style={{ padding: '20px', background: 'var(--bg-surface)' }}>
              <div className="flex items-center justify-between">
                <span style={{ fontSize: '12px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.06em' }}>
                  MORNING ATTENDANCE SELFIE
                </span>
                <span className={morningSelfieTaken ? 'badge badge-verified' : 'badge badge-critical'}>
                  {morningSelfieTaken ? '✓ Done' : '⚠️ Action Required'}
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
                  <span className="badge badge-verified" style={{ fontSize: '12px', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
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

          </div>

          {/* COLUMN 2: Active Tab Content (Workspace, Results, Chat, History) */}
          <div className="agent-main" style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>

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
                <span className="badge badge-mustard font-mono" style={{ fontSize: '12px' }}>
                  {activeTab === 'results' ? 'FORM EC8A' : 'MY SUBMISSIONS'}
                </span>
              </div>
            )}

            {/* VIEW 1: OBSERVATION WORKSPACE */}
            {activeTab === 'workspace' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                {/* Pre-election & Material Readiness Status Grid (Must be checked first before uploads) */}
                <div className="card" style={{ padding: '20px', background: 'var(--bg-surface)', border: isChecklistComplete ? '1.5px solid #16A34A' : '1.5px solid #C99A27' }}>
                  <div className="flex items-center justify-between flex-wrap gap-2" style={{ marginBottom: 14 }}>
                    <div>
                      <div style={{ fontSize: '12px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.06em' }}>
                        STEP 1: STATION READINESS CHECKLIST (REQUIRED BEFORE UPLOADS)
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: 2 }}>
                        Check off every item on-site before unlocking Form EC8A result upload
                      </div>
                    </div>
                    <span
                      className={`badge ${isChecklistComplete ? 'badge-verified' : 'badge-mustard'}`}
                      style={{ fontSize: '12px', fontWeight: 700 }}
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
                        aria-disabled={isChecklistComplete}
                        style={{
                          textAlign: 'left',
                          padding: '14px',
                          background: chk.ok ? 'var(--color-status-verified-bg, #F0FDF4)' : 'var(--bg-canvas, #FAF8F2)',
                          border: `1.5px solid ${chk.ok ? 'var(--color-status-verified, #16A34A)' : 'var(--border-subtle, #ECE6DC)'}`,
                          borderRadius: 'var(--radius-sm, 10px)',
                          cursor: isChecklistComplete ? 'default' : 'pointer',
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
                              fontSize: '12px',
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

                {/* Form EC8A, unlocked by the checklist */}
                <button
                  type="button"
                  disabled={!isFormOpen}
                  onClick={() => setActiveTab('results')}
                  className="card"
                  style={{
                    padding: '16px 18px',
                    textAlign: 'left',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: isFormOpen ? 'pointer' : 'not-allowed',
                    background: 'var(--bg-surface)',
                    border: isFormOpen ? '1.5px solid var(--color-mustard)' : '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-md)',
                  }}
                >
                  <div className="flex items-center gap-3">
                    <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(201, 154, 39, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-mustard)' }}>
                      <IconFileText size={20} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '14px', color: 'var(--text-primary)' }}>
                        STEP 2: Form EC8A Results
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: 2 }}>
                        {rejectionNotice && !lockedResult
                          ? 'Correction requested. Tap to send your result again.'
                          : lockedResult
                            ? 'Submitted. Tap to see what was sent.'
                            : isChecklistComplete
                              ? 'Ready. Tap to submit your result.'
                              : 'Complete the checklist above first.'}
                      </div>
                    </div>
                  </div>
                  {isFormOpen ? <IconChevronRight size={16} /> : <IconLock size={16} />}
                </button>

                {/* Structured Action Triggers */}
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
                  </div>
                </div>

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
            )}

            {/* VIEW 2: GUIDED MOBILE RESULT WIZARD (FORM EC8A) */}
            {activeTab === 'results' && (
              <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {!submission.open ? (
                  <EmptyState title="Submissions are not open" description={submission.message} />
                ) : lockedResult && !submittedReceipt ? (
                  <SubmittedResultCard
                    result={lockedResult}
                    agentId={currentAgent.id}
                    waiting={lockedResult === waitingResult}
                    onPractiseAgain={
                      submission.training && lockedResult !== waitingResult
                        ? () => {
                            startBlankForm();
                            setPractising(true);
                          }
                        : undefined
                    }
                  />
                ) : !isFormOpen ? (
                  <div className="card" style={{ padding: '24px 20px', textAlign: 'center', background: '#FFFBEB', border: '1.5px solid #FDE68A' }}>
                    <IconLock size={28} style={{ color: '#B45309', margin: '0 auto 10px' }} />
                    <h3 style={{ margin: '0 0 6px', fontSize: '16px', fontWeight: 800, color: '#92400E' }}>
                      Complete Station Readiness Checklist First
                    </h3>
                    <p style={{ margin: '0 0 16px', fontSize: '13.5px', color: '#78350F' }}>
                      You must verify all {readinessChecklist.length} readiness items on your workspace before uploading Form EC8A results.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('workspace')}
                      className="btn btn-primary"
                      style={{ margin: '0 auto' }}
                    >
                      Go to Readiness Checklist
                    </button>
                  </div>
                ) : (
                <PuMobileResultWizard
                  key={formNumber}
                  electionId={submission.electionId}
                  activePu={activePu}
                  activeWard={activeWard}
                  activeLga={activeLga}
                  accreditedVoters={accreditedVoters}
                  setAccreditedVoters={setAccreditedVoters}
                  invalidVotes={invalidVotes}
                  setInvalidVotes={setInvalidVotes}
                  partyVotes={partyVotes}
                  setPartyVotes={setPartyVotes}
                  ec8aPhotoUrl={ec8aPhotoUrl}
                  setEc8aPhotoUrl={setEc8aPhotoUrl}
                  ec8aPhotoUploaded={ec8aPhotoUploaded}
                  setEc8aPhotoUploaded={setEc8aPhotoUploaded}
                  submissionSelfieUrl={submissionSelfieUrl}
                  setSubmissionSelfieUrl={setSubmissionSelfieUrl}
                  submissionSelfieTaken={submissionSelfieTaken}
                  onEvidence={addEvidence}
                  setSubmissionSelfieTaken={setSubmissionSelfieTaken}
                  isSubmitting={isSubmitting}
                  submittedReceipt={submittedReceipt}
                  onSubmit={handleResultSubmit}
                  onCancel={() => {
                    setSubmittedReceipt(null);
                    setActiveTab('workspace');
                  }}
                  submitError={submitError}
                  training={submission.open && submission.training}
                  rejectionNotice={rejectionNotice}
                />
                )}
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
                  <span className="badge badge-neutral font-mono">{activePu.code}</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {localSubmissions.length === 0 && (
                    <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0 }}>Nothing sent from this phone yet.</p>
                  )}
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
                        <div className="font-mono text-muted" style={{ fontSize: '12px', marginTop: 4 }}>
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

          {/* Supervisor and sync */}
          <div className={`agent-more ${activeTab === 'workspace' ? '' : 'hide-mobile'}`} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Assigned Supervisor Card */}
            <div className="card" style={{ padding: '20px', background: 'var(--bg-surface)' }}>
              <div style={{ fontSize: '12px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.06em', marginBottom: 10 }}>
                LGA SUPERVISOR
              </div>
              <div className="flex items-center gap-3">
                <div style={{ width: 42, height: 42, borderRadius: '50%', background: 'var(--color-warm-surface)', border: '1px solid var(--border-default)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: 'var(--color-chocolate)' }}>
                  {(supervisor?.name ?? '-').split(' ').map((w) => w[0]).slice(0, 2).join('')}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '14.5px', fontWeight: 800, color: 'var(--text-primary)' }}>
                    {supervisor?.name ?? 'Not assigned yet'}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    {activeLga?.name} LGA Supervisor
                  </div>
                  <div className="font-mono" style={{ fontSize: '11.5px', color: 'var(--color-warm-brown)', marginTop: 2 }}>
                    {supervisor?.phone}
                  </div>
                </div>
              </div>

              {supervisor && (
                <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border-subtle)', display: 'flex', gap: 8 }}>
                  <a href={`tel:${supervisor.phone}`} className="btn btn-secondary btn-sm" style={{ flex: 1, justifyContent: 'center' }}>
                    Call
                  </a>
                  <a href={whatsAppLink(supervisor.phone)} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm" style={{ flex: 1, justifyContent: 'center' }}>
                    <IconMessageSquare size={14} />
                    <span>WhatsApp</span>
                  </a>
                </div>
              )}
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
                  style={{ fontSize: '12px' }}
                >
                  {pendingCount === 0 ? '0 Queued' : `${pendingCount} Queued`}
                </span>
              </button>
            </div>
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
                      fontSize: '12px',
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
                    evidenceKind="INCIDENT"
                    onEvidence={(work) => addEvidence('INCIDENT', work)}
                    onUploadComplete={(url) => {
                      setIncidentPhotoUrl(url);
                    }}
                  />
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
                  This will instantly alert Supervisor <strong>{supervisorName}</strong> and the central <strong>Oyo Situation Room</strong> about <strong>{activePu.name}</strong>. Use only for physical violence, voter intimidation, ballot snatching, or severe safety emergencies.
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
            {/* Layer 1: Backdrop Overlay (non-dismissible until morning selfie is completed) */}
            <div
              role="presentation"
              onClick={() => {
                if (morningSelfieTaken) setShowMorningSelfieModal(false);
              }}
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
                  <span className="badge badge-mustard font-mono" style={{ fontSize: '12px' }}>
                    BIOMETRIC CHECK-IN
                  </span>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary)', margin: '4px 0 0' }}>
                    Morning Attendance Check-In
                  </h3>
                </div>
                {morningSelfieTaken && (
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
                )}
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
                  liveCameraOnly={true}
                  defaultFacingMode="user"
                  label="Mandatory Morning Check-In Selfie"
                  helperText="You must complete your live morning attendance selfie before accessing your polling unit workspace."
                  initialImageUrl={morningSelfieUrl || undefined}
                  folder="oyo_agent_selfies"
                  evidenceKind="MORNING_SELFIE"
                  onEvidence={(work) => addEvidence('MORNING_SELFIE', work)}
                  required
                  onUploadComplete={(url) => {
                    setMorningSelfieUrl(url);
                    setMorningSelfieTaken(true);
                    setShowMorningSelfieModal(false);
                    try { localStorage.setItem(morningStorageKey, url); } catch { }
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
