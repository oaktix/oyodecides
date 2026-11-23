'use client';

import React, { useState, useEffect } from 'react';
import {
  OYO_LGAS,
  OYO_SENATORIAL_DISTRICTS,
  OYO_FEDERAL_CONSTITUENCIES,
  OYO_WARDS,
  OYO_POLLING_UNITS,
  MOCK_USERS,
  searchInecPollingUnits,
  getLgasForFederalConstituency,
  getLgasForSenatorialDistrict,
  CandidateStanding,
  PublicElectionEvent,
  Party,
  LGAStatusRow,
  DemoAccount,
} from '@/data/oyo-data';
import { UserRole, Profile, PollingUnit, Result, ElectionType } from '@/types';
import { useElectionData } from '@/contexts/ElectionDataContext';
import { CameraUpload } from '@/components/common/CameraUpload';
import {
  IconSettings,
  IconClock,
  IconUsers,
  IconShield,
  IconCheck,
  IconFileText,
  IconMapPin,
  IconPlus,
  IconSearch,
  IconLock,
  IconKey,
  IconCheckCircle,
  IconX,
  IconEdit,
  IconTrash,
  IconRefresh,
  IconAlertTriangle,
  IconBarChart2,
  IconLayers,
  IconCamera,
  IconSend,
  IconArrowLeft,
  IconChevronRight,
} from '@/components/common/Icons';
import { AdminPushDispatcher } from '@/components/admin/AdminPushDispatcher';
import { subscribeToLiveEvents, broadcastLiveEvent } from '@/lib/sync/live-sync';

export interface LiveAuditEntry {
  id: string;
  time: string;
  timestamp: number;
  action: string;
  user: string;
  category: 'AUDIT' | 'RESULT' | 'INCIDENT' | 'READINESS' | 'BROADCAST' | 'CONFIG';
}

const INITIAL_AUDIT_LOGS: LiveAuditEntry[] = [
  { id: 'log-1', time: 'Just now', timestamp: Date.now() - 30000, action: 'APM certified leading with 54.2% vote share across 33 LGAs', user: 'System Sentinel', category: 'AUDIT' },
  { id: 'log-2', time: '2 mins ago', timestamp: Date.now() - 120000, action: 'Form EC8A certified for PU 001 Agodi Post Office, Ibadan North', user: 'Dr. Kehinde Ojo (Reviewer)', category: 'RESULT' },
  { id: 'log-3', time: '8 mins ago', timestamp: Date.now() - 480000, action: 'Materials & BVAS readiness verified for PU 001 Agodi', user: 'Abayomi Balogun (Field Agent)', category: 'READINESS' },
  { id: 'log-4', time: '15 mins ago', timestamp: Date.now() - 900000, action: 'Incident acknowledged: Security presence stationed at Bodija Market', user: 'Mrs. Folake Adesina (Supervisor)', category: 'INCIDENT' },
  { id: 'log-5', time: '28 mins ago', timestamp: Date.now() - 1680000, action: 'Electoral register published for Oyo State 2027 General Elections', user: 'Olufunke Williams (Admin)', category: 'CONFIG' },
];

export type AdminTab =
  | 'home'
  | 'candidates'
  | 'elections'
  | 'cms'
  | 'parties'
  | 'results'
  | 'lga_collation'
  | 'users'
  | 'audit_logs'
  | 'push_dispatcher';

export interface AdminViewProps {
  initialTab?: AdminTab;
  onTabChange?: (tab: AdminTab) => void;
}

export function AdminView({ initialTab, onTabChange }: AdminViewProps = {}) {
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab || 'home');

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const {
    elections,
    selectedElectionId,
    setSelectedElectionId,
    currentElection,
    addElection,
    updateElection,
    deleteElection,
    resetElections,
    declareElectionWinner,
    revokeElectionDeclaration,
    toggleAllPUsReturned,

    candidatesMap,
    currentCandidates,
    addCandidate,
    updateCandidate,
    deleteCandidate,
    resetCandidates,

    parties,
    addParty,
    updateParty,
    deleteParty,
    resetParties,

    lgaStatuses,
    updateLgaStatus,
    resetLgaStatuses,

    results,
    addResult,
    updateResult,
    deleteResult,
    resetResults,

    siteContent,
    updateSiteContent,
    updateBulkSiteContent,
    resetSiteContent,

    announcements,
    addAnnouncement,
    updateAnnouncement,
    deleteAnnouncement,
    toggleAnnouncement,

    users,
    addUser,
    updateUser,
    deleteUser,
    resetUsers,
    wards,
    pollingUnits,
  } = useElectionData();

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // ============================================================
  // LIVE AUDIT TRAIL STATE & REAL-TIME LISTENER
  // ============================================================
  const [liveAuditLogs, setLiveAuditLogs] = useState<LiveAuditEntry[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('oyo_live_audit_logs_v3');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch {}
    }
    return INITIAL_AUDIT_LOGS;
  });

  const [auditFilterQuery, setAuditFilterQuery] = useState('');
  const [auditFilterCategory, setAuditFilterCategory] = useState<string>('ALL');

  const appendAuditLog = (action: string, user: string, category: LiveAuditEntry['category'] = 'AUDIT') => {
    const newEntry: LiveAuditEntry = {
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      time: 'Just now',
      timestamp: Date.now(),
      action,
      user,
      category,
    };
    setLiveAuditLogs((prev) => {
      const next = [newEntry, ...prev];
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('oyo_live_audit_logs_v3', JSON.stringify(next));
        } catch {}
      }
      return next;
    });
  };

  useEffect(() => {
    const unsub = subscribeToLiveEvents((event) => {
      if (event.type === 'AUDIT_APPROVED') {
        appendAuditLog(
          `Form EC8A result approved & published (${event.payload?.resultId || 'Polling Unit'})`,
          'Dr. Kehinde Ojo (Review Desk)',
          'RESULT'
        );
      } else if (event.type === 'SUBMISSION_REJECTED') {
        appendAuditLog(
          `Form EC8A returned for clarification: ${event.payload?.reason || 'Mathematical Discrepancy'}`,
          'Dr. Kehinde Ojo (Review Desk)',
          'AUDIT'
        );
      } else if (event.type === 'STATION_READINESS_UPDATED') {
        appendAuditLog(
          `Station readiness checkpoint "${event.payload?.itemName}" marked as ${event.payload?.status} for ${event.payload?.puId || 'PU 001'}`,
          'Abayomi Balogun (Field Agent)',
          'READINESS'
        );
      } else if (event.type === 'INCIDENT_RECORDED') {
        appendAuditLog(
          `Incident reported: ${event.payload?.category || 'Security Alert'}`,
          'Field Observer',
          'INCIDENT'
        );
      } else if (event.type === 'CHAT_MESSAGE_SENT') {
        appendAuditLog(
          `Comms dispatch: ${event.payload?.content?.substring(0, 60) || 'Field communication recorded'}`,
          'Communications Desk',
          'BROADCAST'
        );
      }
    });

    return () => unsub();
  }, []);

  const filteredAuditLogs = liveAuditLogs.filter((log) => {
    const q = auditFilterQuery.toLowerCase().trim();
    const matchesCategory = auditFilterCategory === 'ALL' || log.category === auditFilterCategory;
    const matchesQuery = !q || log.action.toLowerCase().includes(q) || log.user.toLowerCase().includes(q);
    return matchesCategory && matchesQuery;
  });

  // ============================================================
  // 1. CANDIDATES CRUD STATE & HANDLERS
  // ============================================================
  const [candidateSearch, setCandidateSearch] = useState('');
  const [isCandidateModalOpen, setIsCandidateModalOpen] = useState(false);
  const [editingCandidate, setEditingCandidate] = useState<CandidateStanding | null>(null);

  const [candidateForm, setCandidateForm] = useState({
    candidateName: '',
    runningMate: '',
    partyAcronym: 'APM',
    partyName: 'Allied Peoples Movement',
    age: 50,
    gender: 'M' as 'M' | 'F',
    qualifications: 'FSLC, SSCE, B.Sc',
    verifiedVotes: 0,
    percentageShare: 0,
    lgasLeadingCount: 0,
    verificationStatus: 'VERIFIED_INDEPENDENT_TALLY',
    photoUrl: '',
  });

  const handleOpenAddCandidate = () => {
    setEditingCandidate(null);
    setCandidateForm({
      candidateName: '',
      runningMate: '',
      partyAcronym: 'APM',
      partyName: 'Allied Peoples Movement',
      age: 50,
      gender: 'M',
      qualifications: 'FSLC, SSCE, B.Sc',
      verifiedVotes: 0,
      percentageShare: 0,
      lgasLeadingCount: 0,
      verificationStatus: 'VERIFIED_INDEPENDENT_TALLY',
      photoUrl: '',
    });
    setIsCandidateModalOpen(true);
  };

  const handleOpenEditCandidate = (cand: CandidateStanding) => {
    setEditingCandidate(cand);
    setCandidateForm({
      candidateName: cand.candidateName,
      runningMate: cand.runningMate || '',
      partyAcronym: cand.partyAcronym,
      partyName: cand.partyName,
      age: cand.age || 50,
      gender: (cand.gender === 'F' ? 'F' : 'M') as 'M' | 'F',
      qualifications: cand.qualifications || '',
      verifiedVotes: cand.verifiedVotes,
      percentageShare: cand.percentageShare,
      lgasLeadingCount: cand.lgasLeadingCount,
      verificationStatus: cand.verificationStatus,
      photoUrl: cand.photoUrl || '',
    });
    setIsCandidateModalOpen(true);
  };

  const handleSaveCandidate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!candidateForm.candidateName.trim()) return;

    if (editingCandidate) {
      updateCandidate(selectedElectionId, editingCandidate.id, {
        candidateName: candidateForm.candidateName.trim().toUpperCase(),
        runningMate: candidateForm.runningMate.trim().toUpperCase(),
        partyAcronym: candidateForm.partyAcronym,
        partyName: candidateForm.partyName,
        age: Number(candidateForm.age),
        gender: candidateForm.gender,
        qualifications: candidateForm.qualifications,
        verifiedVotes: Number(candidateForm.verifiedVotes),
        percentageShare: Number(candidateForm.percentageShare),
        lgasLeadingCount: Number(candidateForm.lgasLeadingCount),
        verificationStatus: candidateForm.verificationStatus as any,
        photoUrl: candidateForm.photoUrl || undefined,
        lastUpdated: 'Admin Edited Just Now',
      });
      showToast(`Updated candidate profile: ${candidateForm.candidateName}`);
    } else {
      const newCand: CandidateStanding = {
        id: `cand-${Date.now()}`,
        candidateName: candidateForm.candidateName.trim().toUpperCase(),
        runningMate: candidateForm.runningMate.trim().toUpperCase() || undefined,
        partyAcronym: candidateForm.partyAcronym,
        partyName: candidateForm.partyName,
        age: Number(candidateForm.age),
        gender: candidateForm.gender,
        qualifications: candidateForm.qualifications,
        verifiedVotes: Number(candidateForm.verifiedVotes),
        percentageShare: Number(candidateForm.percentageShare),
        lgasLeadingCount: Number(candidateForm.lgasLeadingCount),
        verificationStatus: candidateForm.verificationStatus as any,
        evidenceSheetsCount: 120,
        photoUrl: candidateForm.photoUrl || undefined,
        lastUpdated: 'Admin Created Just Now',
      };
      addCandidate(selectedElectionId, newCand);
      showToast(`Added candidate: ${candidateForm.candidateName}`);
    }
    setIsCandidateModalOpen(false);
  };

  const handleDeleteCandidate = (candId: string, name: string) => {
    if (confirm(`Are you sure you want to delete candidate ${name}?`)) {
      deleteCandidate(selectedElectionId, candId);
      showToast(`Deleted candidate: ${name}`);
    }
  };

  const activeCandidatesList = candidatesMap[selectedElectionId] || currentCandidates;
  const filteredCandidates = activeCandidatesList.filter((c) => {
    const q = candidateSearch.toLowerCase().trim();
    return (
      !q ||
      c.candidateName.toLowerCase().includes(q) ||
      c.partyAcronym.toLowerCase().includes(q) ||
      (c.runningMate && c.runningMate.toLowerCase().includes(q))
    );
  });

  // ============================================================
  // 2. ELECTIONS CRUD STATE & HANDLERS
  // ============================================================
  const [isElectionModalOpen, setIsElectionModalOpen] = useState(false);
  const [editingElection, setEditingElection] = useState<PublicElectionEvent | null>(null);

  const [electionForm, setElectionForm] = useState({
    name: '',
    type: 'GOVERNORSHIP' as ElectionType,
    scope: 'Statewide (33 LGAs)',
    constituencyCode: 'ST/30/GOV',
    date: 'Saturday, 13 March 2027',
    status: 'ACTIVE' as 'ACTIVE' | 'CONFIGURED' | 'COMPLETED',
    totalEligiblePUs: 6289,
    description: '',
  });

  const handleOpenAddElection = () => {
    setEditingElection(null);
    setElectionForm({
      name: '',
      type: 'GOVERNORSHIP',
      scope: 'Statewide (33 LGAs)',
      constituencyCode: 'ST/30/GOV',
      date: 'Saturday, 13 March 2027',
      status: 'ACTIVE',
      totalEligiblePUs: 6289,
      description: '',
    });
    setIsElectionModalOpen(true);
  };

  const handleOpenEditElection = (elec: PublicElectionEvent) => {
    setEditingElection(elec);
    setElectionForm({
      name: elec.name,
      type: elec.type,
      scope: elec.scope,
      constituencyCode: elec.constituencyCode || '',
      date: elec.date,
      status: elec.status,
      totalEligiblePUs: elec.totalEligiblePUs,
      description: elec.description,
    });
    setIsElectionModalOpen(true);
  };

  const handleSaveElection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!electionForm.name.trim()) return;

    if (editingElection) {
      updateElection(editingElection.id, {
        name: electionForm.name.trim(),
        type: electionForm.type,
        scope: electionForm.scope.trim(),
        constituencyCode: electionForm.constituencyCode.trim(),
        date: electionForm.date.trim(),
        status: electionForm.status,
        totalEligiblePUs: Number(electionForm.totalEligiblePUs),
        description: electionForm.description.trim(),
      });
      showToast(`Updated election & date: ${electionForm.name}`);
    } else {
      const newElec: PublicElectionEvent = {
        id: `elec-${Date.now()}`,
        name: electionForm.name.trim(),
        type: electionForm.type,
        scope: electionForm.scope.trim(),
        constituencyCode: electionForm.constituencyCode.trim(),
        date: electionForm.date.trim(),
        status: electionForm.status,
        isLive: true,
        totalEligiblePUs: Number(electionForm.totalEligiblePUs),
        pusReporting: 0,
        coveragePercentage: 0,
        organisationVerifiedResults: 0,
        underReviewCount: 0,
        openDiscrepancies: 0,
        lastUpdated: 'Created Just Now',
        description: electionForm.description.trim(),
        candidatesCount: 0,
      };
      addElection(newElec);
      showToast(`Created election: ${electionForm.name}`);
    }
    setIsElectionModalOpen(false);
  };

  const handleDeleteElection = (elecId: string, name: string) => {
    if (confirm(`Are you sure you want to delete election "${name}"?`)) {
      deleteElection(elecId);
      showToast(`Deleted election: ${name}`);
    }
  };

  // ============================================================
  // 3. CMS COPY MANAGEMENT STATE & HANDLERS
  // ============================================================
  const [cmsDraft, setCmsDraft] = useState({ ...siteContent });

  const handleSaveCms = (e: React.FormEvent) => {
    e.preventDefault();
    updateBulkSiteContent(cmsDraft);
    showToast('All website copy & CMS content saved and published live!');
  };

  const handleResetCms = () => {
    if (confirm('Reset all website texts and titles back to initial defaults?')) {
      resetSiteContent();
      setCmsDraft({ ...siteContent });
      showToast('Restored default website copy');
    }
  };

  // ============================================================
  // 4. PARTIES CRUD STATE & HANDLERS
  // ============================================================
  const [isPartyModalOpen, setIsPartyModalOpen] = useState(false);
  const [editingParty, setEditingParty] = useState<Party | null>(null);
  const [partyForm, setPartyForm] = useState({
    name: '',
    abbreviation: '',
    colour: '#1e40af',
  });

  const handleOpenAddParty = () => {
    setEditingParty(null);
    setPartyForm({ name: '', abbreviation: '', colour: '#1e40af' });
    setIsPartyModalOpen(true);
  };

  const handleOpenEditParty = (p: Party) => {
    setEditingParty(p);
    setPartyForm({ name: p.name, abbreviation: p.abbreviation, colour: p.colour || '#1e40af' });
    setIsPartyModalOpen(true);
  };

  const handleSaveParty = (e: React.FormEvent) => {
    e.preventDefault();
    if (!partyForm.abbreviation.trim()) return;

    if (editingParty) {
      updateParty(editingParty.id, {
        name: partyForm.name.trim(),
        abbreviation: partyForm.abbreviation.trim().toUpperCase(),
        colour: partyForm.colour,
      });
      showToast(`Updated party: ${partyForm.abbreviation}`);
    } else {
      const newP: Party = {
        id: `party-${Date.now()}`,
        name: partyForm.name.trim(),
        abbreviation: partyForm.abbreviation.trim().toUpperCase(),
        colour: partyForm.colour,
        logo_url: null,
        is_active: true,
        created_at: new Date().toISOString(),
      };
      addParty(newP);
      showToast(`Added party: ${partyForm.abbreviation}`);
    }
    setIsPartyModalOpen(false);
  };

  // ============================================================
  // 5. MANUAL RESULTS & POLLING UNIT SUBMISSIONS CRUD
  // ============================================================
  const [isResultModalOpen, setIsResultModalOpen] = useState(false);
  const [resultForm, setResultForm] = useState({
    puCode: '30/01/01/001',
    puName: 'Agodi Post Office Court',
    lgaName: 'Ibadan North',
    apmVotes: 210,
    apcVotes: 150,
    pdpVotes: 60,
    accordVotes: 25,
    invalidVotes: 10,
    accreditedVoters: 460,
  });

  const totalCalculatedValid =
    Number(resultForm.apmVotes) +
    Number(resultForm.apcVotes) +
    Number(resultForm.pdpVotes) +
    Number(resultForm.accordVotes);
  const totalCalculatedCast = totalCalculatedValid + Number(resultForm.invalidVotes);
  const isMathBalanced = totalCalculatedCast <= Number(resultForm.accreditedVoters);

  const handleSaveManualResult = (e: React.FormEvent) => {
    e.preventDefault();
    const newRes: Result = {
      id: `res-${Date.now()}`,
      idempotency_key: `idem-${Date.now()}`,
      agent_id: 'user-admin-1',
      election_id: selectedElectionId,
      polling_unit_id: 'pu-manual',
      assignment_id: 'assign-manual',
      accredited_voters: Number(resultForm.accreditedVoters),
      total_votes_cast: totalCalculatedCast,
      valid_votes: totalCalculatedValid,
      invalid_votes: Number(resultForm.invalidVotes),
      selfie_url: null,
      selfie_cloudinary_id: null,
      result_sheet_url: 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487656/oyo_election_monitor/ec8a_result_sheet_audit_2.jpg',
      result_sheet_cloudinary_id: 'ec8a_manual',
      latitude: 7.4112,
      longitude: 3.9059,
      location_available: true,
      device_timestamp: new Date().toISOString(),
      server_received_at: new Date().toISOString(),
      status: 'PUBLISHED',
      verification_level: 'PUBLISHED',
      has_mathematical_discrepancy: !isMathBalanced,
      discrepancy_explanation: isMathBalanced ? null : 'Accredited count exceeded',
      is_consistent_with_other_agents: true,
      ai_analysis: { math_audit: isMathBalanced ? 'PASS' : 'FAIL' },
      reviewer_notes: 'Entered manually via System Admin Console',
      reviewed_by: 'Super Admin',
      reviewed_at: new Date().toISOString(),
      published_at: new Date().toISOString(),
      published_by: 'Super Admin',
      revision_number: 1,
      is_latest_revision: true,
      previous_revision_id: null,
      sync_status: 'SYNCED',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      polling_unit: {
        id: 'pu-manual',
        delimitation_code: resultForm.puCode,
        code: resultForm.puCode,
        name: resultForm.puName,
        ward_id: 'ward-01',
        lga_id: 'lga-ibadan-north',
        state_id: 'oyo',
        federal_constituency_id: 'fc-ibadan-north',
        senatorial_district_id: 'sd-south',
        address: 'Agodi, Ibadan',
        latitude: 7.4112,
        longitude: 3.9059,
        registered_voters: 650,
        is_active: true,
        created_at: '2026-01-01',
        updated_at: '2026-01-01',
      },
      entries: [
        {
          id: `re-${Date.now()}-1`,
          result_id: `res-${Date.now()}`,
          candidate_id: 'cand-apm',
          party_id: 'party-apm',
          votes: Number(resultForm.apmVotes),
          created_at: new Date().toISOString(),
        },
        {
          id: `re-${Date.now()}-2`,
          result_id: `res-${Date.now()}`,
          candidate_id: 'cand-1',
          party_id: 'party-apc',
          votes: Number(resultForm.apcVotes),
          created_at: new Date().toISOString(),
        },
        {
          id: `re-${Date.now()}-3`,
          result_id: `res-${Date.now()}`,
          candidate_id: 'cand-2',
          party_id: 'party-pdp',
          votes: Number(resultForm.pdpVotes),
          created_at: new Date().toISOString(),
        },
      ],
    };

    addResult(newRes);
    showToast(`Saved Form EC8A for PU: ${resultForm.puCode}`);
    setIsResultModalOpen(false);
  };

  // ============================================================
  // 6. LGA COLLATION OVERRIDES
  // ============================================================
  const [editingLgaRow, setEditingLgaRow] = useState<LGAStatusRow | null>(null);
  const [lgaOverrideForm, setLgaOverrideForm] = useState({
    leadingParty: 'APM' as 'APM' | 'APC' | 'PDP' | 'A',
    apmVotes: 0,
    apcVotes: 0,
    pdpVotes: 0,
    accordVotes: 0,
    turnout: '62.5%',
    collationStatus: '100% COLLATED & CERTIFIED',
  });

  const handleOpenEditLga = (row: LGAStatusRow) => {
    setEditingLgaRow(row);
    setLgaOverrideForm({
      leadingParty: row.leading_party,
      apmVotes: row.apm_votes,
      apcVotes: row.apc_votes,
      pdpVotes: row.pdp_votes,
      accordVotes: row.accord_votes,
      turnout: row.turnout_rate,
      collationStatus: row.collation_status,
    });
  };

  const handleSaveLgaOverride = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLgaRow) return;

    updateLgaStatus(editingLgaRow.lga.id, {
      leading_party: lgaOverrideForm.leadingParty,
      apm_votes: Number(lgaOverrideForm.apmVotes),
      apc_votes: Number(lgaOverrideForm.apcVotes),
      pdp_votes: Number(lgaOverrideForm.pdpVotes),
      accord_votes: Number(lgaOverrideForm.accordVotes),
      turnout_rate: lgaOverrideForm.turnout,
      collation_status: lgaOverrideForm.collationStatus,
      leading_candidate: `${lgaOverrideForm.leadingParty === 'APM' ? 'ADEKANMBI ABIMBOLA' : lgaOverrideForm.leadingParty === 'APC' ? 'ALLI SHARAFADEEN' : 'GBOLARUMI HAZEEM'} (${lgaOverrideForm.leadingParty})`,
    });

    showToast(`Updated LGA Collation for ${editingLgaRow.lga.name}`);
    setEditingLgaRow(null);
  };

  // ============================================================
  // 7. USER ACCOUNTS FULL CRUD STATE & HANDLERS
  // ============================================================
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<DemoAccount | null>(null);
  const [userSearchQuery, setUserSearchQuery] = useState('');

  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    role: 'FIELD_AGENT' as UserRole,
    title: 'PU Observation Agent',
    password: 'Oyo2027Secure!',
    phone: '+234 803 000 0000',
    assigned_lga_id: 'lga-ibadan-north',
    assigned_ward_id: '',
    assigned_polling_unit_id: '',
    assigned_election_ids: ['all'] as string[],
  });

  const handleOpenAddUser = () => {
    setEditingUser(null);
    const defaultWards = wards.filter((w) => w.lga_id === 'lga-ibadan-north');
    const firstWardId = defaultWards[0]?.id || '';
    const defaultPUs = pollingUnits.filter((pu) => pu.ward_id === firstWardId);
    const firstPuId = defaultPUs[0]?.id || '';

    setUserForm({
      name: '',
      email: '',
      role: 'FIELD_AGENT',
      title: 'PU Observation Agent',
      password: 'Oyo2027Secure!',
      phone: '+234 803 000 0000',
      assigned_lga_id: 'lga-ibadan-north',
      assigned_ward_id: firstWardId,
      assigned_polling_unit_id: firstPuId,
      assigned_election_ids: ['all'],
    });
    setIsUserModalOpen(true);
  };

  const handleOpenEditUser = (u: DemoAccount) => {
    setEditingUser(u);
    const lgaId = u.assigned_lga_id || 'lga-ibadan-north';
    const wardId = u.assigned_ward_id || (wards.filter((w) => w.lga_id === lgaId)[0]?.id || '');
    const puId = u.assigned_polling_unit_id || (pollingUnits.filter((pu) => pu.ward_id === wardId)[0]?.id || '');
    const electionIds = u.assigned_election_ids && u.assigned_election_ids.length > 0
      ? u.assigned_election_ids
      : ['all'];

    setUserForm({
      name: u.name,
      email: u.email,
      role: u.role,
      title: u.title,
      password: u.password || 'password123',
      phone: u.phone || '+234 803 000 0000',
      assigned_lga_id: lgaId,
      assigned_ward_id: wardId,
      assigned_polling_unit_id: puId,
      assigned_election_ids: electionIds,
    });
    setIsUserModalOpen(true);
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userForm.name.trim() || !userForm.email.trim()) return;

    const assignedLga = OYO_LGAS.find((l) => l.id === userForm.assigned_lga_id);
    const assignedWard = wards.find((w) => w.id === userForm.assigned_ward_id);
    const assignedPU = pollingUnits.find((pu) => pu.id === userForm.assigned_polling_unit_id);

    let jurisdictionDesc = 'Statewide Operations (33 LGAs)';
    if (userForm.role === 'SUPERVISOR') {
      if (userForm.assigned_lga_id === 'all') {
        jurisdictionDesc = 'All Local Governments (Statewide Supervision — 33 LGAs)';
      } else {
        jurisdictionDesc = `${assignedLga?.name || 'Local Government'} (Field Supervision Desk)`;
      }
    } else if (userForm.role === 'REVIEWER') {
      if (userForm.assigned_lga_id === 'all') {
        jurisdictionDesc = 'All Local Governments (Statewide Verification Desk)';
      } else {
        jurisdictionDesc = `${assignedLga?.name || 'Local Government'} (EC8A Audit Queue)`;
      }
    } else if (userForm.role === 'FIELD_AGENT') {
      jurisdictionDesc = `${assignedLga?.name || 'LGA'} &bull; ${assignedWard?.name || 'Ward'} &bull; ${assignedPU?.name || 'PU'}`;
    }

    if (editingUser) {
      updateUser(editingUser.id, {
        name: userForm.name.trim(),
        email: userForm.email.trim().toLowerCase(),
        role: userForm.role,
        title: userForm.title.trim() || `${userForm.role} Officer`,
        password: userForm.password,
        phone: userForm.phone.trim(),
        assigned_lga_id: userForm.assigned_lga_id,
        assigned_ward_id: userForm.role === 'FIELD_AGENT' ? userForm.assigned_ward_id : null,
        assigned_polling_unit_id: userForm.role === 'FIELD_AGENT' ? userForm.assigned_polling_unit_id : null,
        assigned_election_ids: userForm.assigned_election_ids,
        jurisdiction: jurisdictionDesc,
      });
      showToast(`Updated account: ${userForm.name}`);
    } else {
      const newUser: DemoAccount = {
        id: `account-${Date.now()}`,
        role: userForm.role,
        name: userForm.name.trim(),
        title: userForm.title.trim() || `${userForm.role} Officer`,
        email: userForm.email.trim().toLowerCase(),
        password: userForm.password,
        phone: userForm.phone.trim(),
        assigned_lga_id: userForm.assigned_lga_id,
        assigned_ward_id: userForm.role === 'FIELD_AGENT' ? userForm.assigned_ward_id : null,
        assigned_polling_unit_id: userForm.role === 'FIELD_AGENT' ? userForm.assigned_polling_unit_id : null,
        assigned_election_ids: userForm.assigned_election_ids,
        jurisdiction: jurisdictionDesc,
      };
      addUser(newUser);
      showToast(`Provisioned new account: ${userForm.name} (${userForm.role})`);
    }
    setIsUserModalOpen(false);
  };

  const handleDeleteUser = (userId: string, name: string) => {
    if (confirm(`Are you sure you want to delete user account "${name}"?`)) {
      deleteUser(userId);
      showToast(`Deleted user account: ${name}`);
    }
  };

  return (
    <div style={{ maxWidth: 1400, margin: '0 auto', width: '100%', padding: '0 0 var(--space-12) 0' }}>
      {/* Editorial Header */}
      <div className="flex items-start justify-between flex-wrap gap-4" style={{ marginBottom: 'var(--space-6)' }}>
        <div>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '4px 12px',
              borderRadius: 9999,
              backgroundColor: 'rgba(201, 154, 39, 0.1)',
              border: '1px solid rgba(201, 154, 39, 0.25)',
              fontSize: '11px',
              fontWeight: 600,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: 'var(--color-mustard, #C99A27)',
              marginBottom: 10,
            }}
          >
            Administration Console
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
            Oyo State Master Data &amp; Editorial Console
          </h1>
        </div>

        {/* Global Toast Alert */}
        {toastMessage && (
          <div
            style={{
              padding: '8px 18px',
              borderRadius: 9999,
              backgroundColor: 'rgba(5, 177, 105, 0.1)',
              border: '1px solid rgba(5, 177, 105, 0.25)',
              color: 'var(--color-status-verified)',
              fontWeight: 600,
              fontSize: '12.5px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              animation: 'slideDown 0.2s ease',
              alignSelf: 'center',
            }}
          >
            <IconCheckCircle size={16} />
            <span>{toastMessage}</span>
          </div>
        )}
      </div>

      {/* ============================================================ */}
      {/* CENTRAL DASHBOARD HOME (CARDS GRID - NO SLIDERS) */}
      {/* ============================================================ */}
      {activeTab === 'home' && (
        <div className="flex flex-col gap-6 animate-fade-in">
          <div style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-secondary)' }}>
            SUPER ADMIN MODULES
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
            {/* CARD 1: CANDIDATES */}
            <div
              onClick={() => setActiveTab('candidates')}
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #ECE6DC',
                borderRadius: 'var(--radius-purity-card, 20px)',
                padding: '24px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: 'var(--shadow-purity-card)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
              className="purity-card hover-lift"
            >
              <div>
                <div className="flex items-center justify-between" style={{ marginBottom: 16 }}>
                  <div className="purity-icon-box" style={{ background: 'rgba(42, 28, 22, 0.06)', color: 'var(--color-primary)' }}>
                    <IconUsers size={20} />
                  </div>
                  <span className="badge badge-verified font-mono" style={{ fontSize: '11px' }}>
                    {activeCandidatesList.length} Candidates
                  </span>
                </div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>
                  Candidate Profiles &amp; Standings
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.4 }}>
                  Manage candidate profiles, running mates, credentials, and live verified vote tallies across all elections.
                </p>
              </div>
              <div style={{ marginTop: 20, paddingTop: 14, borderTop: '1px solid #ECE6DC', display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--color-primary)', fontWeight: 600, fontSize: '13px' }}>
                <span>Manage Candidates</span>
                <IconChevronRight size={16} />
              </div>
            </div>

            {/* CARD 2: ELECTIONS */}
            <div
              onClick={() => setActiveTab('elections')}
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #ECE6DC',
                borderRadius: 'var(--radius-purity-card, 20px)',
                padding: '24px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: 'var(--shadow-purity-card)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
              className="purity-card hover-lift"
            >
              <div>
                <div className="flex items-center justify-between" style={{ marginBottom: 16 }}>
                  <div className="purity-icon-box" style={{ background: 'rgba(201, 154, 39, 0.1)', color: 'var(--color-mustard)' }}>
                    <IconClock size={20} />
                  </div>
                  <span className="badge badge-mustard font-mono" style={{ fontSize: '11px' }}>
                    {elections.length} Elections
                  </span>
                </div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>
                  Elections &amp; Timelines
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.4 }}>
                  Configure election events, scheduled dates, polling unit targets, and active monitoring statuses.
                </p>
              </div>
              <div style={{ marginTop: 20, paddingTop: 14, borderTop: '1px solid #ECE6DC', display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--color-primary)', fontWeight: 600, fontSize: '13px' }}>
                <span>Configure Elections</span>
                <IconChevronRight size={16} />
              </div>
            </div>

            {/* CARD 3: WEBSITE CONTENT CMS */}
            <div
              onClick={() => setActiveTab('cms')}
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #ECE6DC',
                borderRadius: 'var(--radius-purity-card, 20px)',
                padding: '24px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: 'var(--shadow-purity-card)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
              className="purity-card hover-lift"
            >
              <div>
                <div className="flex items-center justify-between" style={{ marginBottom: 16 }}>
                  <div className="purity-icon-box" style={{ background: 'rgba(5, 177, 105, 0.1)', color: 'var(--color-status-verified)' }}>
                    <IconFileText size={20} />
                  </div>
                  <span className="badge badge-neutral font-mono" style={{ fontSize: '11px' }}>
                    Live CMS
                  </span>
                </div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>
                  Website Content CMS
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.4 }}>
                  Edit portal headlines, breaking news ticker bulletins, mission statements, and transparency notices.
                </p>
              </div>
              <div style={{ marginTop: 20, paddingTop: 14, borderTop: '1px solid #ECE6DC', display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--color-primary)', fontWeight: 600, fontSize: '13px' }}>
                <span>Edit Site Content</span>
                <IconChevronRight size={16} />
              </div>
            </div>

            {/* CARD 4: PARTIES */}
            <div
              onClick={() => setActiveTab('parties')}
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #ECE6DC',
                borderRadius: 'var(--radius-purity-card, 20px)',
                padding: '24px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: 'var(--shadow-purity-card)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
              className="purity-card hover-lift"
            >
              <div>
                <div className="flex items-center justify-between" style={{ marginBottom: 16 }}>
                  <div className="purity-icon-box" style={{ background: 'rgba(42, 28, 22, 0.06)', color: 'var(--color-primary)' }}>
                    <IconLayers size={20} />
                  </div>
                  <span className="badge badge-neutral font-mono" style={{ fontSize: '11px' }}>
                    {parties.length} Parties
                  </span>
                </div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>
                  Political Parties Registry
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.4 }}>
                  Manage recognized political parties, official acronyms, brand colors, and party emblem logos.
                </p>
              </div>
              <div style={{ marginTop: 20, paddingTop: 14, borderTop: '1px solid #ECE6DC', display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--color-primary)', fontWeight: 600, fontSize: '13px' }}>
                <span>Manage Parties</span>
                <IconChevronRight size={16} />
              </div>
            </div>

            {/* CARD 5: RESULTS LEDGER */}
            <div
              onClick={() => setActiveTab('results')}
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #ECE6DC',
                borderRadius: 'var(--radius-purity-card, 20px)',
                padding: '24px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: 'var(--shadow-purity-card)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
              className="purity-card hover-lift"
            >
              <div>
                <div className="flex items-center justify-between" style={{ marginBottom: 16 }}>
                  <div className="purity-icon-box" style={{ background: 'rgba(5, 177, 105, 0.1)', color: 'var(--color-status-verified)' }}>
                    <IconBarChart2 size={20} />
                  </div>
                  <span className="badge badge-verified font-mono" style={{ fontSize: '11px' }}>
                    {results.length} Submissions
                  </span>
                </div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>
                  Polling Unit Results Ledger
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.4 }}>
                  Inspect certified Form EC8A returns, photographic sheets, arithmetic audits, and revisions.
                </p>
              </div>
              <div style={{ marginTop: 20, paddingTop: 14, borderTop: '1px solid #ECE6DC', display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--color-primary)', fontWeight: 600, fontSize: '13px' }}>
                <span>Inspect Results Ledger</span>
                <IconChevronRight size={16} />
              </div>
            </div>

            {/* CARD 6: LGA COLLATION OVERRIDES */}
            <div
              onClick={() => setActiveTab('lga_collation')}
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #ECE6DC',
                borderRadius: 'var(--radius-purity-card, 20px)',
                padding: '24px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: 'var(--shadow-purity-card)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
              className="purity-card hover-lift"
            >
              <div>
                <div className="flex items-center justify-between" style={{ marginBottom: 16 }}>
                  <div className="purity-icon-box" style={{ background: 'rgba(201, 154, 39, 0.1)', color: 'var(--color-mustard)' }}>
                    <IconMapPin size={20} />
                  </div>
                  <span className="badge badge-neutral font-mono" style={{ fontSize: '11px' }}>
                    33 LGAs
                  </span>
                </div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>
                  LGA Collation Overrides
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.4 }}>
                  Live administrative status, leading candidate allocations, and collation completion per LGA.
                </p>
              </div>
              <div style={{ marginTop: 20, paddingTop: 14, borderTop: '1px solid #ECE6DC', display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--color-primary)', fontWeight: 600, fontSize: '13px' }}>
                <span>Configure Collation</span>
                <IconChevronRight size={16} />
              </div>
            </div>

            {/* CARD 7: USERS & OBSERVERS */}
            <div
              onClick={() => setActiveTab('users')}
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #ECE6DC',
                borderRadius: 'var(--radius-purity-card, 20px)',
                padding: '24px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: 'var(--shadow-purity-card)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
              className="purity-card hover-lift"
            >
              <div>
                <div className="flex items-center justify-between" style={{ marginBottom: 16 }}>
                  <div className="purity-icon-box" style={{ background: 'rgba(42, 28, 22, 0.06)', color: 'var(--color-primary)' }}>
                    <IconShield size={20} />
                  </div>
                  <span className="badge badge-neutral font-mono" style={{ fontSize: '11px' }}>
                    {users.length} Users
                  </span>
                </div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>
                  Users &amp; Observers Directory
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.4 }}>
                  Provision observer credentials, supervisor assignments, security clearance, and account access.
                </p>
              </div>
              <div style={{ marginTop: 20, paddingTop: 14, borderTop: '1px solid #ECE6DC', display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--color-primary)', fontWeight: 600, fontSize: '13px' }}>
                <span>Manage Users</span>
                <IconChevronRight size={16} />
              </div>
            </div>

            {/* CARD 8: PUSH & BROADCAST ALERTS */}
            <div
              onClick={() => setActiveTab('push_dispatcher')}
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #ECE6DC',
                borderRadius: 'var(--radius-purity-card, 20px)',
                padding: '24px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: 'var(--shadow-purity-card)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
              className="purity-card hover-lift"
            >
              <div>
                <div className="flex items-center justify-between" style={{ marginBottom: 16 }}>
                  <div className="purity-icon-box" style={{ background: 'rgba(217, 119, 6, 0.1)', color: 'var(--color-mustard)' }}>
                    <IconSend size={20} />
                  </div>
                  <span className="badge badge-review font-mono" style={{ fontSize: '11px' }}>
                    Push Sentinel
                  </span>
                </div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>
                  Push Notifications &amp; Alerts
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.4 }}>
                  Dispatch critical operational alerts, security directives, and system broadcast notifications.
                </p>
              </div>
              <div style={{ marginTop: 20, paddingTop: 14, borderTop: '1px solid #ECE6DC', display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--color-primary)', fontWeight: 600, fontSize: '13px' }}>
                <span>Open Push Dispatcher</span>
                <IconChevronRight size={16} />
              </div>
            </div>

            {/* CARD 9: LIVE SYSTEM AUDIT TRAIL */}
            <div
              onClick={() => setActiveTab('audit_logs')}
              style={{
                backgroundColor: '#FFFFFF',
                border: '1.5px solid var(--color-status-verified, #16A34A)',
                borderRadius: 'var(--radius-purity-card, 20px)',
                padding: '24px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: 'var(--shadow-purity-card)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
              className="purity-card hover-lift"
            >
              <div>
                <div className="flex items-center justify-between" style={{ marginBottom: 16 }}>
                  <div className="purity-icon-box" style={{ background: 'rgba(22, 163, 74, 0.1)', color: 'var(--color-status-verified)' }}>
                    <IconCheckCircle size={22} />
                  </div>
                  <span className="badge badge-verified font-mono" style={{ fontSize: '11px' }}>
                    {liveAuditLogs.length} Events Live
                  </span>
                </div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 6px 0' }}>
                  Live System Audit Trail
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.4 }}>
                  Immutable live audit log capturing real-time reviewer approvals, station readiness, incidents, and CMS adjustments.
                </p>
              </div>
              <div style={{ marginTop: 20, paddingTop: 14, borderTop: '1px solid #ECE6DC', display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--color-status-verified)', fontWeight: 700, fontSize: '13px' }}>
                <span>Inspect Live Audit Trail</span>
                <IconChevronRight size={16} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 1: CANDIDATES CRUD */}
      {/* ============================================================ */}
      {activeTab === 'candidates' && (
        <div className="card" style={{ padding: 24 }}>
          {/* Sub-view Navigation Bar */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, paddingBottom: 16, borderBottom: '1px solid var(--border-subtle, #ECE6DC)' }}>
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="btn btn-secondary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '13px', borderRadius: 9999 }}
            >
              <IconArrowLeft size={16} />
              <span>Back to Dashboard Home</span>
            </button>
            <span className="badge badge-neutral font-mono">Candidate Profiles &amp; Credentials</span>
          </div>

          <div className="flex items-center justify-between flex-wrap gap-4" style={{ marginBottom: 20 }}>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Candidate Profiles &amp; Credentials</h2>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <select
                value={selectedElectionId}
                onChange={(e) => setSelectedElectionId(e.target.value)}
                className="form-input"
                style={{ width: 280, height: 40, fontSize: '12px' }}
              >
                {elections.map((elec) => (
                  <option key={elec.id} value={elec.id}>
                    {elec.name}
                  </option>
                ))}
              </select>

              <div style={{ position: 'relative', width: 220 }}>
                <IconSearch size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  placeholder="Filter candidates..."
                  value={candidateSearch}
                  onChange={(e) => setCandidateSearch(e.target.value)}
                  className="form-input"
                  style={{ paddingLeft: 30, height: 40, fontSize: '12px' }}
                />
              </div>

              <button
                type="button"
                onClick={handleOpenAddCandidate}
                className="btn btn-primary"
                style={{ height: 40, padding: '0 16px', fontSize: '12.5px', fontWeight: 700, gap: 6 }}
              >
                <IconPlus size={15} />
                <span>Add Candidate</span>
              </button>

              <button
                type="button"
                onClick={resetCandidates}
                className="btn btn-secondary"
                title="Restore Official 2027 INEC PDF Candidates"
                style={{ height: 40, padding: '0 12px', fontSize: '12px', gap: 6 }}
              >
                <IconRefresh size={14} />
                <span>Reset to INEC Defaults</span>
              </button>
            </div>
          </div>

          <div className="table-container hide-mobile">
            <table className="table" style={{ fontSize: '12.5px' }}>
              <thead>
                <tr>
                  <th>Candidate &amp; Deputy</th>
                  <th>Party</th>
                  <th>Age / Gender</th>
                  <th>Educational Qualifications</th>
                  <th style={{ textAlign: 'right' }}>Verified Votes</th>
                  <th style={{ textAlign: 'right' }}>Vote Share</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCandidates.map((c, idx) => (
                  <tr key={c.id}>
                    <td>
                      <div style={{ fontWeight: 800, color: 'var(--text-primary)' }}>
                        {idx === 0 && <span style={{ color: '#1e40af', marginRight: 4 }}>★</span>}
                        {c.candidateName}
                      </div>
                      {c.runningMate && (
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                          Running Mate: <strong style={{ color: 'var(--text-secondary)' }}>{c.runningMate}</strong>
                        </div>
                      )}
                    </td>
                    <td>
                      <span
                        className="badge"
                        style={{
                          backgroundColor: c.partyAcronym === 'APM' ? '#1e40af' : c.partyAcronym === 'APC' ? '#0284c7' : c.partyAcronym === 'PDP' ? '#15803d' : '#d97706',
                          color: '#FFFFFF',
                          fontSize: '11px',
                          fontWeight: 800,
                        }}
                      >
                        {c.partyAcronym}
                      </span>
                    </td>
                    <td>
                      <span style={{ fontFamily: 'var(--font-mono)' }}>
                        {c.age || 50} yrs &bull; {c.gender || 'M'}
                      </span>
                    </td>
                    <td style={{ maxWidth: 280, whiteSpace: 'normal', fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                      {c.qualifications || 'FSLC, SSCE'}
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 800 }}>
                      {c.verifiedVotes.toLocaleString()}
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                      {c.percentageShare}%
                    </td>
                    <td>
                      <span className={`badge ${c.verificationStatus.includes('WINNER') ? 'badge-verified' : 'badge-neutral'}`} style={{ fontSize: '10.5px' }}>
                        {c.verificationStatus.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenEditCandidate(c)}
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '4px 8px', fontSize: '11px', gap: 4 }}
                        >
                          <IconEdit size={12} />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCandidate(c.id, c.candidateName)}
                          className="btn btn-ghost btn-sm text-critical"
                          style={{ padding: '4px 8px', fontSize: '11px' }}
                        >
                          <IconTrash size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Candidate Cards List (<= 768px) */}
          <div className="hide-desktop flex flex-col gap-3" style={{ marginTop: 12 }}>
            {filteredCandidates.map((c, idx) => (
              <div
                key={c.id}
                className="card"
                style={{
                  padding: '14px',
                  background: '#FFFFFF',
                  border: c.partyAcronym === 'APM' ? '1.5px solid rgba(201, 154, 39, 0.4)' : '1px solid #ECE6DC',
                }}
              >
                <div className="flex items-center justify-between gap-2" style={{ marginBottom: 6 }}>
                  <div className="flex items-center gap-2">
                    <span
                      className="badge"
                      style={{
                        backgroundColor: c.partyAcronym === 'APM' ? '#1e40af' : c.partyAcronym === 'APC' ? '#0284c7' : c.partyAcronym === 'PDP' ? '#15803d' : '#d97706',
                        color: '#FFFFFF',
                        fontSize: '11px',
                        fontWeight: 800,
                      }}
                    >
                      {c.partyAcronym}
                    </span>
                    <span style={{ fontWeight: 800, fontSize: '13.5px', color: 'var(--text-primary)' }}>
                      {idx === 0 && <span style={{ color: '#1e40af', marginRight: 4 }}>★</span>}
                      {c.candidateName}
                    </span>
                  </div>
                  <span className={`badge ${c.verificationStatus.includes('WINNER') ? 'badge-verified' : 'badge-neutral'}`} style={{ fontSize: '10px' }}>
                    {c.verificationStatus.replace(/_/g, ' ')}
                  </span>
                </div>

                {c.runningMate && (
                  <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginBottom: 8 }}>
                    Running Mate: <strong>{c.runningMate}</strong>
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8, padding: '8px 10px', background: '#FAF8F2', borderRadius: 6, fontSize: '12px', marginBottom: 10 }}>
                  <div>
                    <div style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>Verified Votes</div>
                    <div className="font-mono" style={{ fontWeight: 800, color: 'var(--text-primary)' }}>{c.verifiedVotes.toLocaleString()}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>Vote Share</div>
                    <div className="font-mono" style={{ fontWeight: 700, color: 'var(--color-primary)' }}>{c.percentageShare}%</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>Demographics</div>
                    <div>{c.age || 50} yrs &bull; {c.gender || 'M'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>Qualifications</div>
                    <div style={{ fontSize: '11px' }}>{c.qualifications || 'FSLC, SSCE'}</div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t" style={{ borderColor: '#ECE6DC' }}>
                  <button
                    type="button"
                    onClick={() => handleOpenEditCandidate(c)}
                    className="btn btn-secondary btn-sm"
                    style={{ height: 34, padding: '0 14px', fontSize: '12px', gap: 4 }}
                  >
                    <IconEdit size={12} />
                    <span>Edit Candidate</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCandidate(c.id, c.candidateName)}
                    className="btn btn-ghost btn-sm text-critical"
                    style={{ height: 34, padding: '0 10px', fontSize: '12px' }}
                  >
                    <IconTrash size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 2: ELECTIONS & DATES CRUD */}
      {/* ============================================================ */}
      {activeTab === 'elections' && (
        <div className="card" style={{ padding: 24 }}>
          {/* Sub-view Navigation Bar */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, paddingBottom: 16, borderBottom: '1px solid var(--border-subtle, #ECE6DC)' }}>
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="btn btn-secondary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '13px', borderRadius: 9999 }}
            >
              <IconArrowLeft size={16} />
              <span>Back to Dashboard Home</span>
            </button>
            <span className="badge badge-neutral font-mono">Elections &amp; Timelines</span>
          </div>

          <div className="flex items-center justify-between flex-wrap gap-4" style={{ marginBottom: 20 }}>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Elections Catalog &amp; Election Dates</h2>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleOpenAddElection}
                className="btn btn-primary"
                style={{ height: 40, padding: '0 16px', fontSize: '12.5px', fontWeight: 700, gap: 6 }}
              >
                <IconPlus size={15} />
                <span>Create Election</span>
              </button>
              <button
                type="button"
                onClick={resetElections}
                className="btn btn-secondary"
                style={{ height: 40, padding: '0 12px', fontSize: '12px', gap: 6 }}
              >
                <IconRefresh size={14} />
                <span>Reset Elections</span>
              </button>
            </div>
          </div>

          <div className="table-container">
            <table className="table" style={{ fontSize: '12.5px' }}>
              <thead>
                <tr>
                  <th>Election Title</th>
                  <th>Category</th>
                  <th>Scheduled Date</th>
                  <th>Scope</th>
                  <th style={{ textAlign: 'right' }}>Eligible PUs</th>
                  <th>Status</th>
                  <th>Declaration</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {elections.map((elec) => (
                  <tr key={elec.id}>
                    <td>
                      <div style={{ fontWeight: 800, color: 'var(--text-primary)' }}>{elec.name}</div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                        {elec.constituencyCode || elec.id}
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-info" style={{ fontSize: '10.5px' }}>
                        {elec.type}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700, color: 'var(--color-mustard, #C99A27)' }}>
                        {elec.date}
                      </div>
                    </td>
                    <td>{elec.scope}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                      {elec.totalEligiblePUs.toLocaleString()}
                    </td>
                    <td>
                      <span className={`badge ${elec.status === 'ACTIVE' ? 'badge-verified' : 'badge-neutral'}`} style={{ fontSize: '10.5px' }}>
                        {elec.status}
                      </span>
                    </td>
                    <td>
                      {/* PUs Toggle + Declaration Controls */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 160 }}>
                        {/* Toggle All PUs Returned */}
                        <button
                          type="button"
                          onClick={() => toggleAllPUsReturned(elec.id)}
                          style={{
                            height: 26,
                            padding: '0 10px',
                            borderRadius: 9999,
                            border: '1px solid',
                            borderColor: elec.pusReporting >= elec.totalEligiblePUs ? '#BBF7D0' : '#DED8CE',
                            backgroundColor: elec.pusReporting >= elec.totalEligiblePUs ? '#F0FDF4' : 'var(--bg-surface-raised)',
                            color: elec.pusReporting >= elec.totalEligiblePUs ? '#15803D' : 'var(--text-secondary)',
                            fontSize: '10.5px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          {elec.pusReporting >= elec.totalEligiblePUs ? '✓ 100% PUs Returned' : `⟳ ${elec.coveragePercentage || 84.3}% — Toggle All`}
                        </button>
                        {/* Declare / Revoke Winner */}
                        <button
                          type="button"
                          onClick={() => {
                            if ((elec as any).isDeclared) {
                              revokeElectionDeclaration(elec.id);
                            } else {
                              declareElectionWinner(elec.id);
                            }
                          }}
                          style={{
                            height: 26,
                            padding: '0 10px',
                            borderRadius: 9999,
                            border: '1px solid',
                            borderColor: (elec as any).isDeclared ? '#86EFAC' : '#FCD34D',
                            backgroundColor: (elec as any).isDeclared ? '#DCFCE7' : '#FFFBEB',
                            color: (elec as any).isDeclared ? '#15803D' : '#B45309',
                            fontSize: '10.5px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          {(elec as any).isDeclared ? '✓ Declared — Click to Revoke' : '⚡ Declare Official Winner'}
                        </button>
                      </div>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenEditElection(elec)}
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '4px 8px', fontSize: '11px', gap: 4 }}
                        >
                          <IconEdit size={12} />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteElection(elec.id, elec.name)}
                          className="btn btn-ghost btn-sm text-critical"
                          style={{ padding: '4px 8px', fontSize: '11px' }}
                        >
                          <IconTrash size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 3: WEBSITE CONTENT MANAGEMENT (CMS) */}
      {/* ============================================================ */}
      {activeTab === 'cms' && (
        <form onSubmit={handleSaveCms} className="flex flex-col gap-6">
          <div className="card" style={{ padding: 24 }}>
            {/* Sub-view Navigation Bar */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, paddingBottom: 16, borderBottom: '1px solid var(--border-subtle, #ECE6DC)' }}>
              <button
                type="button"
                onClick={() => setActiveTab('home')}
                className="btn btn-secondary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '13px', borderRadius: 9999 }}
              >
                <IconArrowLeft size={16} />
                <span>Back to Dashboard Home</span>
              </button>
              <span className="badge badge-neutral font-mono">Website Content CMS</span>
            </div>

            <div className="flex items-center justify-between flex-wrap gap-4" style={{ marginBottom: 20 }}>
              <div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>Website Content Management (CMS)</h2>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleResetCms}
                  className="btn btn-secondary"
                  style={{ height: 40, padding: '0 14px', fontSize: '12px', gap: 6 }}
                >
                  <IconRefresh size={14} />
                  <span>Restore Defaults</span>
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ height: 40, padding: '0 20px', fontSize: '13px', fontWeight: 750, gap: 6 }}
                >
                  <IconCheck size={16} />
                  <span>Save &amp; Publish Words Everywhere</span>
                </button>
              </div>
            </div>

            {/* Section 0: Brand Assets, Logo & Hero Media Management */}
            <div
              style={{
                marginBottom: 28,
                padding: '20px',
                borderRadius: '16px',
                backgroundColor: 'rgba(201, 154, 39, 0.05)',
                border: '1px solid rgba(201, 154, 39, 0.25)',
              }}
            >
              <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
                <div>
                  <h3 style={{ fontSize: '14.5px', fontWeight: 800, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.04em', margin: 0 }}>
                    0. Website Media, Logo &amp; Visual Brand Assets
                  </h3>
                </div>
                <span className="badge badge-verified" style={{ fontSize: '10.5px' }}>
                  CLOUDINARY STORAGE SYNC
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
                {/* 1. Institutional Logo */}
                <div
                  style={{
                    padding: 16,
                    backgroundColor: '#FFFFFF',
                    borderRadius: 12,
                    border: '1px solid #ECE6DC',
                  }}
                >
                  <label className="form-label" style={{ fontSize: '12.5px', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span>Site Mission Logo</span>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Navbar &amp; Top Branding</span>
                  </label>
                  <div className="flex items-center gap-3 mb-3">
                    <div
                      style={{
                        width: 52,
                        height: 52,
                        borderRadius: 10,
                        backgroundColor: '#2A1C16',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                        border: '1px solid #ECE6DC',
                        flexShrink: 0,
                      }}
                    >
                      {cmsDraft.siteLogoUrl ? (
                        <img
                          src={cmsDraft.siteLogoUrl}
                          alt="Logo Preview"
                          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <span style={{ color: 'var(--color-mustard)', fontWeight: 800, fontSize: '16px' }}>OY</span>
                      )}
                    </div>
                    <div style={{ flex: 1 }}>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="https://res.cloudinary.com/... or /logo.png"
                        value={cmsDraft.siteLogoUrl}
                        onChange={(e) => setCmsDraft({ ...cmsDraft, siteLogoUrl: e.target.value })}
                        style={{ fontSize: '12px', fontFamily: 'var(--font-mono)' }}
                      />
                    </div>
                  </div>

                  {/* Camera / File Snap for Logo */}
                  <CameraUpload
                    label="Snap / Upload Brand Logo to Cloudinary"
                    helperText="Takes live camera photo or uploads image file to Cloudinary"
                    folder="oyo_brand_logo"
                    initialImageUrl={cmsDraft.siteLogoUrl}
                    onUploadComplete={(url) => {
                      setCmsDraft((prev) => ({ ...prev, siteLogoUrl: url }));
                      showToast('Uploaded new site logo to Cloudinary!');
                    }}
                  />
                </div>

                {/* 2. Hero Banner & Map Asset */}
                <div
                  style={{
                    padding: 16,
                    backgroundColor: '#FFFFFF',
                    borderRadius: 12,
                    border: '1px solid #ECE6DC',
                  }}
                >
                  <label className="form-label" style={{ fontSize: '12.5px', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span>Hero Background &amp; Interactive Map Base</span>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Default: /oyo-state-lg-map.png</span>
                  </label>
                  <div className="flex items-center gap-3 mb-3">
                    <div
                      style={{
                        width: 72,
                        height: 52,
                        borderRadius: 8,
                        backgroundColor: '#FAF8F2',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                        border: '1px solid #ECE6DC',
                        flexShrink: 0,
                      }}
                    >
                      <img
                        src={cmsDraft.heroBannerImageUrl || '/oyo-state-lg-map.png'}
                        alt="Hero Banner Preview"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    </div>
                    <div style={{ flex: 1 }}>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="/oyo-state-lg-map.png or Cloudinary URL"
                        value={cmsDraft.heroBannerImageUrl}
                        onChange={(e) => setCmsDraft({ ...cmsDraft, heroBannerImageUrl: e.target.value })}
                        style={{ fontSize: '12px', fontFamily: 'var(--font-mono)' }}
                      />
                    </div>
                  </div>

                  {/* Camera / File Snap for Hero */}
                  <CameraUpload
                    label="Snap / Upload Hero Image to Cloudinary"
                    helperText="Capture or upload high-resolution map/banner asset"
                    folder="oyo_hero_images"
                    initialImageUrl={cmsDraft.heroBannerImageUrl}
                    onUploadComplete={(url) => {
                      setCmsDraft((prev) => ({ ...prev, heroBannerImageUrl: url }));
                      showToast('Uploaded new hero banner to Cloudinary!');
                    }}
                  />
                </div>
              </div>

              {/* Real-Time Live Brand Preview Card */}
              <div
                style={{
                  marginTop: 18,
                  padding: '16px 20px',
                  backgroundColor: '#FFFFFF',
                  borderRadius: 12,
                  border: '1px solid #ECE6DC',
                }}
              >
                <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-mustard)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
                  Real-Time Visitor Preview Strip
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 16,
                    padding: '12px 16px',
                    borderRadius: 10,
                    backgroundColor: '#FAF8F2',
                    border: '1px solid #ECE6DC',
                  }}
                >
                  <div className="flex items-center gap-3">
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 8,
                        backgroundColor: '#2A1C16',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                      }}
                    >
                      {cmsDraft.siteLogoUrl ? (
                        <img src={cmsDraft.siteLogoUrl} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                      ) : (
                        <span style={{ color: 'var(--color-mustard)', fontWeight: 800, fontSize: '13px' }}>OY</span>
                      )}
                    </div>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '14px', color: '#2A1C16' }}>{cmsDraft.heroHeadline || 'Oyo State Election Monitor'}</div>
                      <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>{cmsDraft.heroBadge || 'OFFICIAL 2027 GENERAL ELECTIONS'}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="badge badge-verified" style={{ fontSize: '10px' }}>
                      AUDIT ACTIVE
                    </span>
                    <span className="badge badge-neutral" style={{ fontSize: '10px' }}>
                      33 LGAS ONLINE
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Section A: Hero & Header Copy */}
            <div style={{ marginBottom: 24 }}>
              <h3 style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 12 }}>
                1. Hero Section &amp; Main Headline
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="form-group">
                  <label className="form-label" style={{ fontSize: '12px', fontWeight: 700 }}>Hero Pill Badge Text</label>
                  <input
                    type="text"
                    className="form-input"
                    value={cmsDraft.heroBadge}
                    onChange={(e) => setCmsDraft({ ...cmsDraft, heroBadge: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" style={{ fontSize: '12px', fontWeight: 700 }}>Main Headline (H1)</label>
                  <input
                    type="text"
                    className="form-input"
                    value={cmsDraft.heroHeadline}
                    onChange={(e) => setCmsDraft({ ...cmsDraft, heroHeadline: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group mt-3">
                <label className="form-label" style={{ fontSize: '12px', fontWeight: 700 }}>Hero Subheadline Description</label>
                <textarea
                  className="form-input"
                  rows={2}
                  value={cmsDraft.heroSubheadline}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, heroSubheadline: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                <div className="form-group">
                  <label className="form-label" style={{ fontSize: '12px', fontWeight: 700 }}>Primary Button Label</label>
                  <input
                    type="text"
                    className="form-input"
                    value={cmsDraft.heroPrimaryCtaText}
                    onChange={(e) => setCmsDraft({ ...cmsDraft, heroPrimaryCtaText: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" style={{ fontSize: '12px', fontWeight: 700 }}>Secondary Button Label</label>
                  <input
                    type="text"
                    className="form-input"
                    value={cmsDraft.heroSecondaryCtaText}
                    onChange={(e) => setCmsDraft({ ...cmsDraft, heroSecondaryCtaText: e.target.value })}
                  />
                </div>
              </div>
            </div>

            {/* Section B: Announcements & Ticker */}
            <div style={{ marginBottom: 24, paddingTop: 18, borderTop: '1px solid var(--border-subtle)' }}>
              <h3 style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 12 }}>
                2. Live News Marquee &amp; Breaking News Ticker
              </h3>
              <div className="form-group">
                <label className="form-label" style={{ fontSize: '12px', fontWeight: 700 }}>Live Marquee Ticker Alert</label>
                <input
                  type="text"
                  className="form-input"
                  value={cmsDraft.heroMarqueeAlert}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, heroMarqueeAlert: e.target.value })}
                />
              </div>

              <div className="form-group mt-3">
                <label className="form-label" style={{ fontSize: '12px', fontWeight: 700 }}>Breaking News Advisory Note</label>
                <textarea
                  className="form-input"
                  rows={2}
                  value={cmsDraft.breakingNewsText}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, breakingNewsText: e.target.value })}
                />
              </div>
            </div>

            {/* Section C: Methodology & Verification Notices */}
            <div style={{ marginBottom: 24, paddingTop: 18, borderTop: '1px solid var(--border-subtle)' }}>
              <h3 style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 12 }}>
                3. Audit Standard, Methodology &amp; Disclaimers
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="form-group">
                  <label className="form-label" style={{ fontSize: '12px', fontWeight: 700 }}>Internal Audit Notice Title</label>
                  <input
                    type="text"
                    className="form-input"
                    value={cmsDraft.auditNoticeTitle}
                    onChange={(e) => setCmsDraft({ ...cmsDraft, auditNoticeTitle: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" style={{ fontSize: '12px', fontWeight: 700 }}>Methodology Headline</label>
                  <input
                    type="text"
                    className="form-input"
                    value={cmsDraft.methodologyTitle}
                    onChange={(e) => setCmsDraft({ ...cmsDraft, methodologyTitle: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group mt-3">
                <label className="form-label" style={{ fontSize: '12px', fontWeight: 700 }}>Internal Audit Notice Description</label>
                <textarea
                  className="form-input"
                  rows={3}
                  value={cmsDraft.auditNoticeBody}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, auditNoticeBody: e.target.value })}
                />
              </div>

              <div className="form-group mt-3">
                <label className="form-label" style={{ fontSize: '12px', fontWeight: 700 }}>INEC Declaration Legal Disclaimer</label>
                <input
                  type="text"
                  className="form-input"
                  value={cmsDraft.inecDeclarationDisclaimer}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, inecDeclarationDisclaimer: e.target.value })}
                />
              </div>
            </div>

            {/* Section D: Contact & Mission Info */}
            <div style={{ paddingTop: 18, borderTop: '1px solid var(--border-subtle)' }}>
              <h3 style={{ fontSize: '14px', fontWeight: 800, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 12 }}>
                4. Mission Secretariat Details &amp; Public Footer
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="form-group">
                  <label className="form-label" style={{ fontSize: '12px', fontWeight: 700 }}>Organization Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={cmsDraft.sentinelOrgName}
                    onChange={(e) => setCmsDraft({ ...cmsDraft, sentinelOrgName: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" style={{ fontSize: '12px', fontWeight: 700 }}>Hotline Phone</label>
                  <input
                    type="text"
                    className="form-input"
                    value={cmsDraft.sentinelHotline}
                    onChange={(e) => setCmsDraft({ ...cmsDraft, sentinelHotline: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" style={{ fontSize: '12px', fontWeight: 700 }}>Evidence Whistleblower Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={cmsDraft.whistleblowerEmail}
                    onChange={(e) => setCmsDraft({ ...cmsDraft, whistleblowerEmail: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group mt-3">
                <label className="form-label" style={{ fontSize: '12px', fontWeight: 700 }}>Collation Secretariat Physical Address</label>
                <input
                  type="text"
                  className="form-input"
                  value={cmsDraft.collationCenterAddress}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, collationCenterAddress: e.target.value })}
                />
              </div>

              <div className="form-group mt-3">
                <label className="form-label" style={{ fontSize: '12px', fontWeight: 700 }}>Footer Copyright Notice</label>
                <input
                  type="text"
                  className="form-input"
                  value={cmsDraft.footerCopy}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, footerCopy: e.target.value })}
                />
              </div>

              <div className="mt-4 flex justify-end">
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ height: 44, padding: '0 24px', fontSize: '13.5px', fontWeight: 800, gap: 8 }}
                >
                  <IconCheck size={18} />
                  <span>Save &amp; Update Website Words</span>
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* ============================================================ */}
      {/* TAB 4: POLITICAL PARTIES CRUD */}
      {/* ============================================================ */}
      {activeTab === 'parties' && (
        <div className="card" style={{ padding: 24 }}>
          {/* Sub-view Navigation Bar */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, paddingBottom: 16, borderBottom: '1px solid var(--border-subtle, #ECE6DC)' }}>
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="btn btn-secondary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '13px', borderRadius: 9999 }}
            >
              <IconArrowLeft size={16} />
              <span>Back to Dashboard Home</span>
            </button>
            <span className="badge badge-neutral font-mono">Political Parties Registry</span>
          </div>

          <div className="flex items-center justify-between flex-wrap gap-4" style={{ marginBottom: 20 }}>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>Registered Political Parties</h2>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleOpenAddParty}
                className="btn btn-primary"
                style={{ height: 40, padding: '0 16px', fontSize: '12.5px', fontWeight: 700, gap: 6 }}
              >
                <IconPlus size={15} />
                <span>Add Political Party</span>
              </button>
              <button
                type="button"
                onClick={resetParties}
                className="btn btn-secondary"
                style={{ height: 40, padding: '0 12px', fontSize: '12px', gap: 6 }}
              >
                <IconRefresh size={14} />
                <span>Reset Parties</span>
              </button>
            </div>
          </div>

          <div className="table-container">
            <table className="table" style={{ fontSize: '12.5px' }}>
              <thead>
                <tr>
                  <th>Acronym</th>
                  <th>Full Registered Party Name</th>
                  <th>Brand Swatch</th>
                  <th>Color Hex</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {parties.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <span className="badge badge-neutral" style={{ fontWeight: 800, fontSize: '12px' }}>
                        {p.abbreviation}
                      </span>
                    </td>
                    <td style={{ fontWeight: 650 }}>{p.name}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <span style={{ width: 16, height: 16, borderRadius: 4, backgroundColor: p.colour || '#64748b' }} />
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px' }}>{p.colour}</span>
                      </div>
                    </td>
                    <td>
                      <span className="font-mono text-muted">{p.colour}</span>
                    </td>
                    <td>
                      <span className="badge badge-verified" style={{ fontSize: '10.5px' }}>
                        ACTIVE
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenEditParty(p)}
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '4px 8px', fontSize: '11px', gap: 4 }}
                        >
                          <IconEdit size={12} />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteParty(p.id)}
                          className="btn btn-ghost btn-sm text-critical"
                          style={{ padding: '4px 8px', fontSize: '11px' }}
                        >
                          <IconTrash size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 5: POLLING UNIT RESULTS CRUD (MANUAL DATA INPUT) */}
      {/* ============================================================ */}
      {activeTab === 'results' && (
        <div className="card" style={{ padding: 24 }}>
          {/* Sub-view Navigation Bar */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, paddingBottom: 16, borderBottom: '1px solid var(--border-subtle, #ECE6DC)' }}>
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="btn btn-secondary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '13px', borderRadius: 9999 }}
            >
              <IconArrowLeft size={16} />
              <span>Back to Dashboard Home</span>
            </button>
            <span className="badge badge-neutral font-mono">Results Ledger</span>
          </div>

          <div className="flex items-center justify-between flex-wrap gap-4" style={{ marginBottom: 20 }}>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>Polling Unit Submissions &amp; Manual Overrides</h2>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsResultModalOpen(true)}
                className="btn btn-primary"
                style={{ height: 40, padding: '0 16px', fontSize: '12.5px', fontWeight: 700, gap: 6 }}
              >
                <IconPlus size={15} />
                <span>Record New Form EC8A</span>
              </button>
              <button
                type="button"
                onClick={resetResults}
                className="btn btn-secondary"
                style={{ height: 40, padding: '0 12px', fontSize: '12px', gap: 6 }}
              >
                <IconRefresh size={14} />
                <span>Reset Results Ledger</span>
              </button>
            </div>
          </div>

          <div className="table-container">
            <table className="table" style={{ fontSize: '12.5px' }}>
              <thead>
                <tr>
                  <th>Polling Unit &amp; Code</th>
                  <th>LGA</th>
                  <th style={{ textAlign: 'right' }}>Accredited</th>
                  <th style={{ textAlign: 'right' }}>Valid Votes</th>
                  <th style={{ textAlign: 'right' }}>Invalid</th>
                  <th style={{ textAlign: 'right' }}>Total Cast</th>
                  <th>Arithmetic Balance</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{r.polling_unit?.name || 'Agodi PU'}</div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                        {r.polling_unit?.code || r.polling_unit_id}
                      </div>
                    </td>
                    <td>{r.polling_unit?.lga_id || 'Ibadan North'}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                      {r.accredited_voters}
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)' }}>{r.valid_votes}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', color: 'var(--color-status-critical)' }}>
                      {r.invalid_votes}
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 800 }}>
                      {r.total_votes_cast}
                    </td>
                    <td>
                      <span className={`badge ${!r.has_mathematical_discrepancy ? 'badge-verified' : 'badge-critical'}`} style={{ fontSize: '10.5px' }}>
                        {!r.has_mathematical_discrepancy ? 'MATH BALANCED' : 'MISMATCH'}
                      </span>
                    </td>
                    <td>
                      <span className="badge badge-neutral" style={{ fontSize: '10.5px' }}>
                        {r.verification_level}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        onClick={() => deleteResult(r.id)}
                        className="btn btn-ghost btn-sm text-critical"
                        style={{ padding: '4px 8px', fontSize: '11px' }}
                      >
                        <IconTrash size={12} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 6: LGA COLLATION OVERRIDES */}
      {/* ============================================================ */}
      {activeTab === 'lga_collation' && (
        <div className="card" style={{ padding: 24 }}>
          {/* Sub-view Navigation Bar */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, paddingBottom: 16, borderBottom: '1px solid var(--border-subtle, #ECE6DC)' }}>
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="btn btn-secondary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '13px', borderRadius: 9999 }}
            >
              <IconArrowLeft size={16} />
              <span>Back to Dashboard Home</span>
            </button>
            <span className="badge badge-neutral font-mono">LGA Collation Overrides</span>
          </div>

          <div className="flex items-center justify-between flex-wrap gap-4" style={{ marginBottom: 20 }}>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>LGA Collation Management &amp; Return Overrides</h2>
            </div>
            <button
              type="button"
              onClick={resetLgaStatuses}
              className="btn btn-secondary"
              style={{ height: 40, padding: '0 14px', fontSize: '12px', gap: 6 }}
            >
              <IconRefresh size={14} />
              <span>Reset 33 LGA Defaults</span>
            </button>
          </div>

          <div className="table-container">
            <table className="table" style={{ fontSize: '12.5px' }}>
              <thead>
                <tr>
                  <th>LGA Name &amp; Code</th>
                  <th>Leading Party</th>
                  <th style={{ textAlign: 'right' }}>APM Votes</th>
                  <th style={{ textAlign: 'right' }}>APC Votes</th>
                  <th style={{ textAlign: 'right' }}>PDP Votes</th>
                  <th style={{ textAlign: 'right' }}>Turnout</th>
                  <th>Collation Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {lgaStatuses.map((row) => (
                  <tr key={row.lga.id}>
                    <td>
                      <div style={{ fontWeight: 800 }}>{row.lga.name}</div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                        {row.lga.code}
                      </div>
                    </td>
                    <td>
                      <span
                        className="badge"
                        style={{
                          backgroundColor: row.leading_party === 'APM' ? '#1e40af' : row.leading_party === 'APC' ? '#0284c7' : '#15803d',
                          color: '#FFFFFF',
                          fontSize: '11px',
                          fontWeight: 800,
                        }}
                      >
                        {row.leading_party}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 800, color: '#1e40af' }}>
                      {row.apm_votes.toLocaleString()}
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 650 }}>
                      {row.apc_votes.toLocaleString()}
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 650 }}>
                      {row.pdp_votes.toLocaleString()}
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)' }}>{row.turnout_rate}</td>
                    <td>
                      <span className={`badge ${row.collation_status.includes('100%') ? 'badge-verified' : 'badge-warning'}`} style={{ fontSize: '10.5px' }}>
                        {row.collation_status.includes('100%') ? '100% CERTIFIED' : 'IN PROGRESS'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        onClick={() => handleOpenEditLga(row)}
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '4px 8px', fontSize: '11px', gap: 4 }}
                      >
                        <IconEdit size={12} />
                        <span>Override</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 7: USERS & PROVISIONING (FULL CRUD & LGA ASSIGNMENT) */}
      {/* ============================================================ */}
      {activeTab === 'users' && (
        <div className="card" style={{ padding: 24 }}>
          {/* Sub-view Navigation Bar */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, paddingBottom: 16, borderBottom: '1px solid var(--border-subtle, #ECE6DC)' }}>
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="btn btn-secondary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '13px', borderRadius: 9999 }}
            >
              <IconArrowLeft size={16} />
              <span>Back to Dashboard Home</span>
            </button>
            <span className="badge badge-neutral font-mono">Users &amp; Observers</span>
          </div>

          <div className="flex items-center justify-between flex-wrap gap-4" style={{ marginBottom: 20 }}>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>Role-Gated Operational Accounts &amp; LGA Rosters</h2>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <div style={{ position: 'relative', width: 220 }}>
                <IconSearch size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  placeholder="Filter users..."
                  value={userSearchQuery}
                  onChange={(e) => setUserSearchQuery(e.target.value)}
                  className="form-input"
                  style={{ height: 40, paddingLeft: 32, fontSize: '12px' }}
                />
              </div>

              <button
                type="button"
                onClick={handleOpenAddUser}
                className="btn btn-primary"
                style={{ height: 40, padding: '0 16px', fontSize: '12.5px', fontWeight: 700, gap: 6 }}
              >
                <IconPlus size={15} />
                <span>Create User Account</span>
              </button>

              <button
                type="button"
                onClick={resetUsers}
                className="btn btn-secondary"
                style={{ height: 40, padding: '0 12px', fontSize: '12px', gap: 6 }}
                title="Restore initial system users"
              >
                <IconRefresh size={14} />
                <span>Reset Users</span>
              </button>
            </div>
          </div>

          <div className="table-container">
            <table className="table" style={{ fontSize: '12.5px' }}>
              <thead>
                <tr>
                  <th>Staff Identity &amp; Title</th>
                  <th>Official Email</th>
                  <th>Role</th>
                  <th>Assigned Jurisdiction (LGA / Ward / PU)</th>
                  <th>Assigned Election(s)</th>
                  <th>Access Password</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users
                  .filter((u) => {
                    const q = userSearchQuery.toLowerCase().trim();
                    if (!q) return true;
                    return (
                      u.name.toLowerCase().includes(q) ||
                      u.email.toLowerCase().includes(q) ||
                      u.role.toLowerCase().includes(q) ||
                      (u.assigned_lga_id && u.assigned_lga_id.toLowerCase().includes(q)) ||
                      (u.jurisdiction && u.jurisdiction.toLowerCase().includes(q))
                    );
                  })
                  .map((u) => {
                    const isAllLgas = u.assigned_lga_id === 'all' || !u.assigned_lga_id;
                    const assignedLga = OYO_LGAS.find((l) => l.id === u.assigned_lga_id);
                    const assignedWard = wards.find((w) => w.id === u.assigned_ward_id);
                    const assignedPU = pollingUnits.find((pu) => pu.id === u.assigned_polling_unit_id);
                    const isScoped = (u.role === 'SUPERVISOR' || u.role === 'REVIEWER') && !isAllLgas;

                    return (
                      <tr key={u.id}>
                        <td>
                          <div style={{ fontWeight: 800, color: 'var(--text-primary)' }}>{u.name}</div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{u.title}</div>
                        </td>
                        <td>
                          <span className="font-mono" style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                            {u.email}
                          </span>
                        </td>
                        <td>
                          <span
                            className="badge"
                            style={{
                              fontSize: '10.5px',
                              fontWeight: 700,
                              backgroundColor:
                                u.role === 'SUPER_ADMIN'
                                  ? 'rgba(201, 154, 39, 0.15)'
                                  : u.role === 'SUPERVISOR'
                                  ? 'rgba(5, 177, 105, 0.15)'
                                  : u.role === 'REVIEWER'
                                  ? 'rgba(59, 130, 246, 0.15)'
                                  : 'rgba(0, 0, 0, 0.05)',
                              color:
                                u.role === 'SUPER_ADMIN'
                                  ? 'var(--color-mustard)'
                                  : u.role === 'SUPERVISOR'
                                  ? 'var(--color-status-verified)'
                                  : u.role === 'REVIEWER'
                                  ? '#2563EB'
                                  : 'var(--text-primary)',
                              border: '1px solid rgba(0,0,0,0.1)',
                            }}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td>
                          {u.role === 'FIELD_AGENT' ? (
                            <div>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="badge badge-neutral" style={{ fontSize: '11px', fontWeight: 700 }}>
                                  {assignedLga ? assignedLga.name : 'Ibadan North'}
                                </span>
                                {assignedWard && (
                                  <span className="badge badge-review" style={{ fontSize: '10.5px' }}>
                                    {assignedWard.name}
                                  </span>
                                )}
                              </div>
                              {assignedPU ? (
                                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: 3 }}>
                                  <span className="font-mono" style={{ color: 'var(--color-mustard)' }}>[{assignedPU.code}]</span> {assignedPU.name}
                                </div>
                              ) : (
                                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: 2 }}>
                                  PU Observation Agent
                                </div>
                              )}
                            </div>
                          ) : (u.role === 'SUPERVISOR' || u.role === 'REVIEWER') && isAllLgas ? (
                            <span
                              className="badge badge-mustard"
                              style={{
                                fontSize: '11px',
                                fontWeight: 700,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                              }}
                            >
                              🌟 All 33 Local Governments (Statewide)
                            </span>
                          ) : isScoped ? (
                            <div className="flex items-center gap-2">
                              <span
                                className="badge badge-verified"
                                style={{
                                  fontSize: '11px',
                                  fontWeight: 700,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                }}
                              >
                                <IconLock size={11} />
                                {assignedLga ? assignedLga.name : 'Ibadan North'} ({assignedLga?.code || 'OY/01'})
                              </span>
                            </div>
                          ) : (
                            <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                              {u.jurisdiction || 'Statewide (33 LGAs)'}
                            </span>
                          )}
                        </td>
                        <td>
                          {(!u.assigned_election_ids || u.assigned_election_ids.includes('all') || u.assigned_election_ids.length === 0) ? (
                            <span className="badge badge-neutral" style={{ fontSize: '10.5px', fontWeight: 600 }}>
                              All Elections
                            </span>
                          ) : (
                            <div className="flex items-center gap-1 flex-wrap">
                              {u.assigned_election_ids.slice(0, 2).map((eid) => {
                                const el = elections.find((e) => e.id === eid);
                                return (
                                  <span key={eid} className="badge badge-neutral" style={{ fontSize: '10px' }}>
                                    {el ? el.name.split(' ')[0] : eid}
                                  </span>
                                );
                              })}
                              {u.assigned_election_ids.length > 2 && (
                                <span className="badge badge-neutral" style={{ fontSize: '10px' }}>
                                  +{u.assigned_election_ids.length - 2} more
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                        <td>
                          <span className="font-mono text-muted" style={{ fontSize: '11px' }}>
                            {u.password}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => handleOpenEditUser(u)}
                              className="btn btn-secondary btn-sm"
                              style={{ padding: '4px 10px', fontSize: '11px', gap: 4 }}
                              title="Edit user and assigned LGA"
                            >
                              <IconEdit size={12} />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u.id, u.name)}
                              className="btn btn-ghost btn-sm text-critical"
                              style={{ padding: '4px 8px', fontSize: '11px' }}
                              title="Delete user account"
                            >
                              <IconTrash size={12} />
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
      )}

      {/* ============================================================ */}
      {/* TAB 8: LIVE AUDIT TRAIL */}
      {/* ============================================================ */}
      {activeTab === 'audit_logs' && (
        <div className="card" style={{ padding: 24 }}>
          {/* Sub-view Navigation Bar */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, paddingBottom: 16, borderBottom: '1px solid var(--border-subtle, #ECE6DC)' }}>
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="btn btn-secondary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '13px', borderRadius: 9999 }}
            >
              <IconArrowLeft size={16} />
              <span>Back to Dashboard Home</span>
            </button>
            <span className="badge badge-verified font-mono">Live Audit Trail</span>
          </div>

          <div className="flex items-center justify-between flex-wrap gap-4" style={{ marginBottom: 16 }}>
            <div>
              <div className="flex items-center gap-3">
                <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>System Audit Logs</h2>
                <span className="badge badge-verified font-mono" style={{ fontSize: '11px' }}>
                  <span className="status-dot status-dot-live" style={{ marginRight: 5 }} />
                  {liveAuditLogs.length} Events Live
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div style={{ position: 'relative', width: 220 }}>
                <IconSearch size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  placeholder="Search live audit events..."
                  value={auditFilterQuery}
                  onChange={(e) => setAuditFilterQuery(e.target.value)}
                  className="form-input"
                  style={{ height: 38, paddingLeft: 32, fontSize: '12px' }}
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  appendAuditLog('Manual administrative audit seal verified', 'Super Admin (Manual Trigger)', 'CONFIG');
                  showToast('Recorded new manual audit checkpoint');
                }}
                className="btn btn-primary btn-sm"
                style={{ height: 38, padding: '0 14px', fontSize: '12px', gap: 6 }}
              >
                <IconCheckCircle size={14} />
                <span>Log Checkpoint</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (confirm('Reset live audit log entries back to system defaults?')) {
                    setLiveAuditLogs(INITIAL_AUDIT_LOGS);
                    if (typeof window !== 'undefined') {
                      localStorage.setItem('oyo_live_audit_logs_v3', JSON.stringify(INITIAL_AUDIT_LOGS));
                    }
                    showToast('Reset audit log to defaults');
                  }
                }}
                className="btn btn-secondary btn-sm"
                style={{ height: 38, padding: '0 12px', fontSize: '12px', gap: 6 }}
                title="Reset live audit trail"
              >
                <IconRefresh size={14} />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-2 flex-wrap" style={{ marginBottom: 16 }}>
            {(['ALL', 'RESULT', 'READINESS', 'INCIDENT', 'BROADCAST', 'AUDIT', 'CONFIG'] as const).map((cat) => {
              const count = cat === 'ALL' ? liveAuditLogs.length : liveAuditLogs.filter((l) => l.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setAuditFilterCategory(cat)}
                  className={`btn btn-sm ${auditFilterCategory === cat ? 'btn-primary' : 'btn-secondary'}`}
                  style={{
                    height: 28,
                    padding: '0 10px',
                    fontSize: '11px',
                    borderRadius: 9999,
                    fontWeight: 700,
                  }}
                >
                  <span>{cat}</span>
                  <span style={{ opacity: 0.7, marginLeft: 4, fontFamily: 'var(--font-mono)' }}>({count})</span>
                </button>
              );
            })}
          </div>

          {/* Live Audit Log List */}
          <div className="flex flex-col gap-2.5">
            {filteredAuditLogs.length === 0 ? (
              <div style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                No audit entries match your active filter.
              </div>
            ) : (
              filteredAuditLogs.map((log) => {
                const categoryColor =
                  log.category === 'RESULT'
                    ? { bg: 'rgba(5, 177, 105, 0.1)', text: 'var(--color-status-verified)', border: 'rgba(5, 177, 105, 0.25)' }
                    : log.category === 'INCIDENT'
                    ? { bg: 'rgba(239, 68, 68, 0.1)', text: 'var(--color-status-critical)', border: 'rgba(239, 68, 68, 0.25)' }
                    : log.category === 'READINESS'
                    ? { bg: 'rgba(59, 130, 246, 0.1)', text: '#2563EB', border: 'rgba(59, 130, 246, 0.25)' }
                    : log.category === 'BROADCAST'
                    ? { bg: 'rgba(168, 85, 247, 0.1)', text: '#9333EA', border: 'rgba(168, 85, 247, 0.25)' }
                    : { bg: 'rgba(201, 154, 39, 0.1)', text: 'var(--color-mustard)', border: 'rgba(201, 154, 39, 0.25)' };

                return (
                  <div
                    key={log.id}
                    style={{
                      padding: '12px 16px',
                      backgroundColor: '#FFFFFF',
                      borderRadius: 10,
                      border: '1px solid var(--border-subtle, #ECE6DC)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 16,
                      fontSize: '12.5px',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          padding: '2px 8px',
                          borderRadius: 6,
                          fontSize: '10px',
                          fontWeight: 800,
                          letterSpacing: '0.04em',
                          backgroundColor: categoryColor.bg,
                          color: categoryColor.text,
                          border: `1px solid ${categoryColor.border}`,
                          flexShrink: 0,
                          fontFamily: 'var(--font-mono)',
                        }}
                      >
                        {log.category}
                      </span>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontWeight: 700, color: 'var(--text-primary)', wordBreak: 'break-word' }}>
                          {log.action}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: 2 }}>
                          Triggered by: <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>{log.user}</span>
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', flexShrink: 0 }}>
                      <span className="font-mono" style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                        {log.time}
                      </span>
                      <span className="font-mono text-muted" style={{ fontSize: '9.5px', opacity: 0.7 }}>
                        {log.id.substring(0, 14)}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB: PUSH NOTIFICATION & BROADCAST CONSOLE (TASK 15) */}
      {/* ============================================================ */}
      {activeTab === 'push_dispatcher' && (
        <div className="card" style={{ padding: 24 }}>
          {/* Sub-view Navigation Bar */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, paddingBottom: 16, borderBottom: '1px solid var(--border-subtle, #ECE6DC)' }}>
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="btn btn-secondary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '13px', borderRadius: 9999 }}
            >
              <IconArrowLeft size={16} />
              <span>Back to Dashboard Home</span>
            </button>
            <span className="badge badge-neutral font-mono">Push Notifications &amp; Alerts</span>
          </div>
          <AdminPushDispatcher />
        </div>
      )}
      {/* MODAL 1: ADD / EDIT CANDIDATE */}
      {/* ============================================================ */}
      {isCandidateModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: 640 }}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingCandidate ? 'Edit Candidate Profile' : 'Add New Candidate'}
              </h2>
              <button
                type="button"
                onClick={() => setIsCandidateModalOpen(false)}
                className="btn btn-ghost btn-icon"
              >
                <IconX size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveCandidate} style={{ padding: 20 }}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="form-group">
                  <label className="form-label">Full Candidate Name *</label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    value={candidateForm.candidateName}
                    onChange={(e) => setCandidateForm({ ...candidateForm, candidateName: e.target.value })}
                    placeholder="e.g. ADEKANMBI ABIMBOLA"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Running Mate / Deputy Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={candidateForm.runningMate}
                    onChange={(e) => setCandidateForm({ ...candidateForm, runningMate: e.target.value })}
                    placeholder="e.g. SALAWU MUFTAU OPEN"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-3">
                <div className="form-group">
                  <label className="form-label">Political Party</label>
                  <select
                    className="form-input"
                    value={candidateForm.partyAcronym}
                    onChange={(e) => {
                      const p = parties.find((part) => part.abbreviation === e.target.value);
                      setCandidateForm({
                        ...candidateForm,
                        partyAcronym: e.target.value,
                        partyName: p?.name || candidateForm.partyName,
                      });
                    }}
                  >
                    {parties.map((p) => (
                      <option key={p.id} value={p.abbreviation}>
                        {p.abbreviation} - {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Candidate Age</label>
                  <input
                    type="number"
                    min={25}
                    max={90}
                    className="form-input"
                    value={candidateForm.age}
                    onChange={(e) => setCandidateForm({ ...candidateForm, age: Number(e.target.value) })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Gender</label>
                  <select
                    className="form-input"
                    value={candidateForm.gender}
                    onChange={(e) => setCandidateForm({ ...candidateForm, gender: e.target.value as 'M' | 'F' })}
                  >
                    <option value="M">Male (M)</option>
                    <option value="F">Female (F)</option>
                  </select>
                </div>
              </div>

              <div className="form-group mt-3">
                <label className="form-label">Educational Qualifications</label>
                <input
                  type="text"
                  className="form-input"
                  value={candidateForm.qualifications}
                  onChange={(e) => setCandidateForm({ ...candidateForm, qualifications: e.target.value })}
                  placeholder="e.g. FSLC, WAEC, B.Sc, M.Sc, LLB"
                />
              </div>

              {/* Candidate Photograph & Camera Capture */}
              <div
                style={{
                  marginTop: 12,
                  padding: 14,
                  borderRadius: 10,
                  backgroundColor: 'var(--bg-surface-raised, #FAF8F2)',
                  border: '1px solid #ECE6DC',
                }}
              >
                <label className="form-label" style={{ fontSize: '12px', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span>Candidate Official Photograph</span>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Cloudinary Media Upload</span>
                </label>
                <div className="flex items-center gap-3 mb-2">
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: '50%',
                      backgroundColor: '#2A1C16',
                      overflow: 'hidden',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: '2px solid var(--color-mustard, #C99A27)',
                      flexShrink: 0,
                    }}
                  >
                    {candidateForm.photoUrl ? (
                      <img src={candidateForm.photoUrl} alt="Photo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <IconUsers size={20} style={{ color: 'var(--color-mustard)' }} />
                    )}
                  </div>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Photo URL or snap using camera below..."
                    value={candidateForm.photoUrl}
                    onChange={(e) => setCandidateForm({ ...candidateForm, photoUrl: e.target.value })}
                    style={{ fontSize: '12px' }}
                  />
                </div>
                <CameraUpload
                  label="Snap / Upload Candidate Photo"
                  helperText="Snap portrait photo with device camera or select image file"
                  folder="oyo_candidate_portraits"
                  initialImageUrl={candidateForm.photoUrl}
                  onUploadComplete={(url) => {
                    setCandidateForm((prev) => ({ ...prev, photoUrl: url }));
                    showToast('Captured candidate photo to Cloudinary!');
                  }}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-3">
                <div className="form-group">
                  <label className="form-label">Verified Vote Tally</label>
                  <input
                    type="number"
                    className="form-input"
                    value={candidateForm.verifiedVotes}
                    onChange={(e) => setCandidateForm({ ...candidateForm, verifiedVotes: Number(e.target.value) })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Vote Share (%)</label>
                  <input
                    type="number"
                    step="0.01"
                    className="form-input"
                    value={candidateForm.percentageShare}
                    onChange={(e) => setCandidateForm({ ...candidateForm, percentageShare: Number(e.target.value) })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-input"
                    value={candidateForm.verificationStatus}
                    onChange={(e) => setCandidateForm({ ...candidateForm, verificationStatus: e.target.value })}
                  >
                    <option value="DECLARED_WINNER">DECLARED WINNER</option>
                    <option value="PROJECTED_WINNER">PROJECTED WINNER</option>
                    <option value="VERIFIED_INDEPENDENT_TALLY">VERIFIED INDEPENDENT TALLY</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 mt-4 pt-3" style={{ borderTop: '1px solid var(--border-subtle)' }}>
                <button
                  type="button"
                  onClick={() => setIsCandidateModalOpen(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingCandidate ? 'Save Changes' : 'Create Candidate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 2: ADD / EDIT ELECTION */}
      {/* ============================================================ */}
      {isElectionModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: 600 }}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingElection ? 'Edit Election & Date' : 'Create New Election'}
              </h2>
              <button
                type="button"
                onClick={() => setIsElectionModalOpen(false)}
                className="btn btn-ghost btn-icon"
              >
                <IconX size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveElection} style={{ padding: 20 }}>
              <div className="form-group">
                <label className="form-label">Election Title *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={electionForm.name}
                  onChange={(e) => setElectionForm({ ...electionForm, name: e.target.value })}
                  placeholder="e.g. Oyo State Governorship Election 2027"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                <div className="form-group">
                  <label className="form-label">Scheduled Date *</label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    value={electionForm.date}
                    onChange={(e) => setElectionForm({ ...electionForm, date: e.target.value })}
                    placeholder="e.g. Saturday, 13 March 2027"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="form-input"
                    value={electionForm.type}
                    onChange={(e) => setElectionForm({ ...electionForm, type: e.target.value as ElectionType })}
                  >
                    <option value="GOVERNORSHIP">Governorship</option>
                    <option value="SENATORIAL">Senatorial</option>
                    <option value="FEDERAL_HOUSE_OF_REPRESENTATIVES">House of Representatives</option>
                    <option value="STATE_HOUSE_OF_ASSEMBLY">State House of Assembly</option>
                    <option value="LOCAL_GOVERNMENT">Local Government Council</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                <div className="form-group">
                  <label className="form-label">Geographic Scope</label>
                  <input
                    type="text"
                    className="form-input"
                    value={electionForm.scope}
                    onChange={(e) => setElectionForm({ ...electionForm, scope: e.target.value })}
                    placeholder="e.g. Statewide (33 LGAs)"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    className="form-input"
                    value={electionForm.status}
                    onChange={(e) => setElectionForm({ ...electionForm, status: e.target.value as any })}
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="CONFIGURED">CONFIGURED / UPCOMING</option>
                    <option value="COMPLETED">COMPLETED</option>
                  </select>
                </div>
              </div>

              <div className="form-group mt-3">
                <label className="form-label">Description &amp; Notes</label>
                <textarea
                  className="form-input"
                  rows={2}
                  value={electionForm.description}
                  onChange={(e) => setElectionForm({ ...electionForm, description: e.target.value })}
                />
              </div>

              <div className="flex items-center justify-end gap-3 mt-4 pt-3" style={{ borderTop: '1px solid var(--border-subtle)' }}>
                <button
                  type="button"
                  onClick={() => setIsElectionModalOpen(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingElection ? 'Save Changes' : 'Create Election'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 3: ADD / EDIT PARTY */}
      {/* ============================================================ */}
      {isPartyModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: 480 }}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingParty ? 'Edit Political Party' : 'Add Political Party'}
              </h2>
              <button
                type="button"
                onClick={() => setIsPartyModalOpen(false)}
                className="btn btn-ghost btn-icon"
              >
                <IconX size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveParty} style={{ padding: 20 }}>
              <div className="form-group">
                <label className="form-label">Party Acronym *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={partyForm.abbreviation}
                  onChange={(e) => setPartyForm({ ...partyForm, abbreviation: e.target.value })}
                  placeholder="e.g. APM"
                />
              </div>

              <div className="form-group mt-3">
                <label className="form-label">Full Registered Party Name *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={partyForm.name}
                  onChange={(e) => setPartyForm({ ...partyForm, name: e.target.value })}
                  placeholder="e.g. Allied Peoples Movement"
                />
              </div>

              <div className="form-group mt-3">
                <label className="form-label">Brand Hex Color</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={partyForm.colour}
                    onChange={(e) => setPartyForm({ ...partyForm, colour: e.target.value })}
                    style={{ width: 44, height: 40, border: 'none', cursor: 'pointer', borderRadius: 6 }}
                  />
                  <input
                    type="text"
                    className="form-input"
                    value={partyForm.colour}
                    onChange={(e) => setPartyForm({ ...partyForm, colour: e.target.value })}
                    style={{ fontFamily: 'var(--font-mono)' }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 mt-4 pt-3" style={{ borderTop: '1px solid var(--border-subtle)' }}>
                <button
                  type="button"
                  onClick={() => setIsPartyModalOpen(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingParty ? 'Save Party' : 'Create Party'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 4: RECORD FORM EC8A MANUAL RESULT */}
      {/* ============================================================ */}
      {isResultModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: 560 }}>
            <div className="modal-header">
              <h2 className="modal-title">Record Form EC8A Result Sheet</h2>
              <button
                type="button"
                onClick={() => setIsResultModalOpen(false)}
                className="btn btn-ghost btn-icon"
              >
                <IconX size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveManualResult} style={{ padding: 20 }}>
              <div className="grid grid-cols-2 gap-4">
                <div className="form-group">
                  <label className="form-label">Polling Unit Code</label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    value={resultForm.puCode}
                    onChange={(e) => setResultForm({ ...resultForm, puCode: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Accredited Voters (BVAS)</label>
                  <input
                    type="number"
                    required
                    className="form-input"
                    value={resultForm.accreditedVoters}
                    onChange={(e) => setResultForm({ ...resultForm, accreditedVoters: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div className="mt-3" style={{ padding: 14, backgroundColor: 'var(--bg-surface-raised)', borderRadius: 8 }}>
                <div style={{ fontSize: '12px', fontWeight: 800, marginBottom: 8, textTransform: 'uppercase' }}>
                  Party Vote Inputs
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label style={{ fontSize: '11px', fontWeight: 700 }}>APM Votes</label>
                    <input
                      type="number"
                      className="form-input"
                      value={resultForm.apmVotes}
                      onChange={(e) => setResultForm({ ...resultForm, apmVotes: Number(e.target.value) })}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '11px', fontWeight: 700 }}>APC Votes</label>
                    <input
                      type="number"
                      className="form-input"
                      value={resultForm.apcVotes}
                      onChange={(e) => setResultForm({ ...resultForm, apcVotes: Number(e.target.value) })}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '11px', fontWeight: 700 }}>PDP Votes</label>
                    <input
                      type="number"
                      className="form-input"
                      value={resultForm.pdpVotes}
                      onChange={(e) => setResultForm({ ...resultForm, pdpVotes: Number(e.target.value) })}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '11px', fontWeight: 700 }}>Rejected Ballots</label>
                    <input
                      type="number"
                      className="form-input"
                      value={resultForm.invalidVotes}
                      onChange={(e) => setResultForm({ ...resultForm, invalidVotes: Number(e.target.value) })}
                    />
                  </div>
                </div>

                {/* Instant Math Balance Bar */}
                <div
                  style={{
                    marginTop: 12,
                    padding: '8px 12px',
                    borderRadius: 6,
                    backgroundColor: isMathBalanced ? 'var(--color-status-verified-bg)' : 'rgba(239, 68, 68, 0.1)',
                    border: `1px solid ${isMathBalanced ? 'var(--color-status-verified-border)' : 'rgba(239, 68, 68, 0.3)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '11.5px',
                  }}
                >
                  <span style={{ fontWeight: 700 }}>
                    Valid: {totalCalculatedValid} + Invalid: {resultForm.invalidVotes} = Total: {totalCalculatedCast}
                  </span>
                  <span
                    className={`badge ${isMathBalanced ? 'badge-verified' : 'badge-critical'}`}
                    style={{ fontSize: '10px' }}
                  >
                    {isMathBalanced ? 'MATH BALANCED' : 'EXCEEDS ACCREDITED'}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 mt-4 pt-3" style={{ borderTop: '1px solid var(--border-subtle)' }}>
                <button
                  type="button"
                  onClick={() => setIsResultModalOpen(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Form EC8A Return
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 5: LGA COLLATION OVERRIDE */}
      {/* ============================================================ */}
      {editingLgaRow && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: 520 }}>
            <div className="modal-header">
              <h2 className="modal-title">
                Override LGA Collation: {editingLgaRow.lga.name}
              </h2>
              <button
                type="button"
                onClick={() => setEditingLgaRow(null)}
                className="btn btn-ghost btn-icon"
              >
                <IconX size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveLgaOverride} style={{ padding: 20 }}>
              <div className="grid grid-cols-2 gap-4">
                <div className="form-group">
                  <label className="form-label">Leading Party</label>
                  <select
                    className="form-input"
                    value={lgaOverrideForm.leadingParty}
                    onChange={(e) => setLgaOverrideForm({ ...lgaOverrideForm, leadingParty: e.target.value as any })}
                  >
                    <option value="APM">APM (Default Winner)</option>
                    <option value="APC">APC</option>
                    <option value="PDP">PDP</option>
                    <option value="A">Accord (A)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Collation Status</label>
                  <select
                    className="form-input"
                    value={lgaOverrideForm.collationStatus}
                    onChange={(e) => setLgaOverrideForm({ ...lgaOverrideForm, collationStatus: e.target.value })}
                  >
                    <option value="100% COLLATED & CERTIFIED">100% COLLATED &amp; CERTIFIED</option>
                    <option value="COLLATION_IN_PROGRESS">COLLATION IN PROGRESS</option>
                    <option value="UNDER_FORENSIC_REVIEW">UNDER FORENSIC REVIEW</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 mt-3">
                <div className="form-group">
                  <label className="form-label">APM Votes in LGA</label>
                  <input
                    type="number"
                    className="form-input"
                    value={lgaOverrideForm.apmVotes}
                    onChange={(e) => setLgaOverrideForm({ ...lgaOverrideForm, apmVotes: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">APC Votes in LGA</label>
                  <input
                    type="number"
                    className="form-input"
                    value={lgaOverrideForm.apcVotes}
                    onChange={(e) => setLgaOverrideForm({ ...lgaOverrideForm, apcVotes: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">PDP Votes in LGA</label>
                  <input
                    type="number"
                    className="form-input"
                    value={lgaOverrideForm.pdpVotes}
                    onChange={(e) => setLgaOverrideForm({ ...lgaOverrideForm, pdpVotes: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Accord Votes in LGA</label>
                  <input
                    type="number"
                    className="form-input"
                    value={lgaOverrideForm.accordVotes}
                    onChange={(e) => setLgaOverrideForm({ ...lgaOverrideForm, accordVotes: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 mt-4 pt-3" style={{ borderTop: '1px solid var(--border-subtle)' }}>
                <button
                  type="button"
                  onClick={() => setEditingLgaRow(null)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save LGA Override
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 6: USER PROVISIONING */}
      {/* ============================================================ */}
      {isUserModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: 560 }}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingUser ? 'Edit Operational User Account' : 'Provision New Operational Account'}
              </h2>
              <button
                type="button"
                onClick={() => setIsUserModalOpen(false)}
                className="btn btn-ghost btn-icon"
              >
                <IconX size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveUser} style={{ padding: 20 }}>
              <div className="form-group">
                <label className="form-label">Full Official Name *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={userForm.name}
                  onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                  placeholder="e.g. Babatunde Olawale"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 mt-3">
                <div className="form-group">
                  <label className="form-label">Official Email (Login ID) *</label>
                  <input
                    type="email"
                    required
                    className="form-input"
                    value={userForm.email}
                    onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                    placeholder="user@oyomonitor.org"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">System Role *</label>
                  <select
                    className="form-input"
                    value={userForm.role}
                    onChange={(e) => setUserForm({ ...userForm, role: e.target.value as UserRole })}
                  >
                    <option value="FIELD_AGENT">Field Agent (PU App)</option>
                    <option value="SUPERVISOR">Supervisor (LGA Sector Roster)</option>
                    <option value="REVIEWER">Reviewer Desk (Audit & EC8A)</option>
                    <option value="SUPER_ADMIN">Super Admin (Master Data & CMS)</option>
                    <option value="OWNER">Situation Room Director (Statewide)</option>
                  </select>
                </div>
              </div>

              {/* ============================================================ */}
              {/* ASSIGNED ELECTIONS MULTI-SELECT (Task: Single/Multiple Election Assignment) */}
              {/* ============================================================ */}
              <div className="form-group mt-3">
                <div className="flex items-center justify-between" style={{ marginBottom: 6 }}>
                  <label className="form-label" style={{ marginBottom: 0 }}>
                    Assigned Election(s) *
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      if (userForm.assigned_election_ids.includes('all')) {
                        setUserForm({ ...userForm, assigned_election_ids: [elections[0]?.id || 'elec-oyo-gov-2027'] });
                      } else {
                        setUserForm({ ...userForm, assigned_election_ids: ['all'] });
                      }
                    }}
                    className="btn btn-ghost btn-sm"
                    style={{ fontSize: '11px', padding: '2px 8px', color: 'var(--color-mustard)' }}
                  >
                    {userForm.assigned_election_ids.includes('all') ? 'Customize Elections' : 'Select All Elections (Statewide)'}
                  </button>
                </div>

                {userForm.assigned_election_ids.includes('all') ? (
                  <div
                    style={{
                      padding: '10px 14px',
                      borderRadius: 10,
                      backgroundColor: 'rgba(201, 154, 39, 0.08)',
                      border: '1px solid rgba(201, 154, 39, 0.25)',
                      fontSize: '11.5px',
                      color: 'var(--text-primary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span>🌟 <strong>All Elections Attached:</strong> Gubernatorial, 3 Senatorial Districts &amp; 14 Reps Constituencies</span>
                    <span className="badge badge-mustard" style={{ fontSize: '10px' }}>18 Elections</span>
                  </div>
                ) : (
                  <div
                    style={{
                      maxHeight: 140,
                      overflowY: 'auto',
                      padding: 8,
                      borderRadius: 10,
                      backgroundColor: 'var(--bg-elevated, rgba(0,0,0,0.02))',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    {elections.map((elec) => {
                      const isChecked = userForm.assigned_election_ids.includes(elec.id);
                      return (
                        <label
                          key={elec.id}
                          className="flex items-center gap-2"
                          style={{
                            fontSize: '11.5px',
                            cursor: 'pointer',
                            padding: '4px 8px',
                            borderRadius: 6,
                            backgroundColor: isChecked ? 'rgba(201, 154, 39, 0.12)' : 'transparent',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              let updated = userForm.assigned_election_ids.filter((id) => id !== 'all');
                              if (checked) {
                                updated = [...updated, elec.id];
                              } else {
                                updated = updated.filter((id) => id !== elec.id);
                              }
                              if (updated.length === 0) updated = [elec.id];
                              setUserForm({ ...userForm, assigned_election_ids: updated });
                            }}
                          />
                          <span style={{ fontWeight: isChecked ? 700 : 400 }}>{elec.name}</span>
                          <span className="badge badge-neutral" style={{ fontSize: '9.5px', marginLeft: 'auto' }}>
                            {elec.type.split('_')[0]}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* ============================================================ */}
              {/* JURISDICTION & DELIMITATION ALLOCATION */}
              {/* ============================================================ */}
              {(userForm.role === 'SUPERVISOR' || userForm.role === 'REVIEWER') && (
                <div className="form-group mt-3">
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span>Assigned Supervisory Jurisdiction *</span>
                    <span style={{ fontSize: '11px', color: 'var(--color-mustard, #C99A27)', fontWeight: 700 }}>
                      All LGAs or Specific LGA
                    </span>
                  </label>
                  <select
                    className="form-input"
                    value={userForm.assigned_lga_id}
                    onChange={(e) => setUserForm({ ...userForm, assigned_lga_id: e.target.value })}
                  >
                    <option value="all" style={{ fontWeight: 800, color: 'var(--color-mustard)' }}>
                      🌟 All Local Governments (Statewide Supervision — All 33 LGAs)
                    </option>
                    <optgroup label="Oyo South (9 LGAs)">
                      {OYO_LGAS.filter((l) => l.senatorial_district_id === 'sd-south').map((lga) => (
                        <option key={lga.id} value={lga.id}>
                          {lga.name} ({lga.code})
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Oyo Central (11 LGAs)">
                      {OYO_LGAS.filter((l) => l.senatorial_district_id === 'sd-central').map((lga) => (
                        <option key={lga.id} value={lga.id}>
                          {lga.name} ({lga.code})
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Oyo North (13 LGAs)">
                      {OYO_LGAS.filter((l) => l.senatorial_district_id === 'sd-north').map((lga) => (
                        <option key={lga.id} value={lga.id}>
                          {lga.name} ({lga.code})
                        </option>
                      ))}
                    </optgroup>
                  </select>

                  {userForm.assigned_lga_id === 'all' ? (
                    <div
                      style={{
                        marginTop: 6,
                        padding: '8px 12px',
                        borderRadius: 8,
                        backgroundColor: 'rgba(201, 154, 39, 0.1)',
                        border: '1px solid rgba(201, 154, 39, 0.25)',
                        fontSize: '11px',
                        color: 'var(--text-primary)',
                      }}
                    >
                      🌟 <strong>Statewide Oversight:</strong> This {userForm.role.toLowerCase()} will have full supervisory access to all 33 Local Governments simultaneously.
                    </div>
                  ) : (
                    <div
                      style={{
                        marginTop: 6,
                        padding: '8px 12px',
                        borderRadius: 8,
                        backgroundColor: 'rgba(5, 177, 105, 0.1)',
                        border: '1px solid rgba(5, 177, 105, 0.25)',
                        fontSize: '11px',
                        color: 'var(--color-status-verified)',
                      }}
                    >
                      <strong>LGA Isolation Active:</strong> This {userForm.role.toLowerCase()} will be restricted to {OYO_LGAS.find((l) => l.id === userForm.assigned_lga_id)?.name}.
                    </div>
                  )}
                </div>
              )}

              {userForm.role === 'FIELD_AGENT' && (
                <div style={{ marginTop: 12, padding: 12, borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.02)', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>
                    Field Agent Delimitation Allocation (LGA &bull; Ward &bull; Polling Unit)
                  </div>

                  {/* Step 1: LGA Selection */}
                  <div className="form-group" style={{ marginBottom: 10 }}>
                    <label className="form-label" style={{ fontSize: '11.5px' }}>1. Local Government (33 LGAs) *</label>
                    <select
                      className="form-input"
                      value={userForm.assigned_lga_id === 'all' ? 'lga-ibadan-north' : userForm.assigned_lga_id}
                      onChange={(e) => {
                        const newLgaId = e.target.value;
                        const matchingWards = wards.filter((w) => w.lga_id === newLgaId);
                        const firstWardId = matchingWards[0]?.id || '';
                        const matchingPUs = pollingUnits.filter((pu) => pu.ward_id === firstWardId);
                        const firstPuId = matchingPUs[0]?.id || '';
                        setUserForm({
                          ...userForm,
                          assigned_lga_id: newLgaId,
                          assigned_ward_id: firstWardId,
                          assigned_polling_unit_id: firstPuId,
                        });
                      }}
                    >
                      <optgroup label="Oyo South (9 LGAs)">
                        {OYO_LGAS.filter((l) => l.senatorial_district_id === 'sd-south').map((lga) => (
                          <option key={lga.id} value={lga.id}>{lga.name} ({lga.code})</option>
                        ))}
                      </optgroup>
                      <optgroup label="Oyo Central (11 LGAs)">
                        {OYO_LGAS.filter((l) => l.senatorial_district_id === 'sd-central').map((lga) => (
                          <option key={lga.id} value={lga.id}>{lga.name} ({lga.code})</option>
                        ))}
                      </optgroup>
                      <optgroup label="Oyo North (13 LGAs)">
                        {OYO_LGAS.filter((l) => l.senatorial_district_id === 'sd-north').map((lga) => (
                          <option key={lga.id} value={lga.id}>{lga.name} ({lga.code})</option>
                        ))}
                      </optgroup>
                    </select>
                  </div>

                  {/* Step 2: Ward Selection */}
                  <div className="form-group" style={{ marginBottom: 10 }}>
                    <label className="form-label" style={{ fontSize: '11.5px' }}>2. Electoral Ward *</label>
                    <select
                      className="form-input"
                      value={userForm.assigned_ward_id}
                      onChange={(e) => {
                        const newWardId = e.target.value;
                        const matchingPUs = pollingUnits.filter((pu) => pu.ward_id === newWardId);
                        const firstPuId = matchingPUs[0]?.id || '';
                        setUserForm({
                          ...userForm,
                          assigned_ward_id: newWardId,
                          assigned_polling_unit_id: firstPuId,
                        });
                      }}
                    >
                      {wards
                        .filter((w) => w.lga_id === (userForm.assigned_lga_id === 'all' ? 'lga-ibadan-north' : userForm.assigned_lga_id))
                        .map((w) => (
                          <option key={w.id} value={w.id}>
                            {w.name} ({w.code})
                          </option>
                        ))}
                    </select>
                  </div>

                  {/* Step 3: Polling Unit Selection */}
                  <div className="form-group">
                    <label className="form-label" style={{ fontSize: '11.5px', display: 'flex', justifyContent: 'space-between' }}>
                      <span>3. Assigned Polling Unit *</span>
                      <span style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>
                        {pollingUnits.filter((pu) => pu.ward_id === userForm.assigned_ward_id).length} PUs available in Ward
                      </span>
                    </label>
                    <select
                      className="form-input"
                      style={{ maxHeight: 160 }}
                      value={userForm.assigned_polling_unit_id}
                      onChange={(e) => setUserForm({ ...userForm, assigned_polling_unit_id: e.target.value })}
                    >
                      {pollingUnits
                        .filter((pu) => pu.ward_id === userForm.assigned_ward_id)
                        .map((pu) => (
                          <option key={pu.id} value={pu.id}>
                            [{pu.code}] {pu.name}
                          </option>
                        ))}
                    </select>
                  </div>

                  {/* Delimitation Details Card */}
                  {(() => {
                    const selectedPU = pollingUnits.find((pu) => pu.id === userForm.assigned_polling_unit_id);
                    if (!selectedPU) return null;
                    return (
                      <div
                        style={{
                          marginTop: 8,
                          padding: '8px 12px',
                          borderRadius: 8,
                          backgroundColor: 'rgba(201, 154, 39, 0.08)',
                          border: '1px solid rgba(201, 154, 39, 0.2)',
                          fontSize: '11px',
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <span style={{ fontWeight: 700, color: 'var(--color-mustard)' }}>
                            INEC Delimitation: {selectedPU.delimitation_code || selectedPU.code}
                          </span>
                          <span>Registered Voters: {selectedPU.registered_voters || 650}</span>
                        </div>
                        <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>{selectedPU.address}</div>
                      </div>
                    );
                  })()}
                </div>
              )}

              {(userForm.role === 'SUPER_ADMIN' || userForm.role === 'OWNER') && (
                <div
                  style={{
                    marginTop: 12,
                    padding: '10px 14px',
                    borderRadius: 10,
                    backgroundColor: 'rgba(0, 0, 0, 0.03)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: '11.5px',
                    color: 'var(--text-secondary)',
                  }}
                >
                  🛡️ <strong>Statewide Operations Authority:</strong> Unrestricted master governance across all 33 LGAs, 351 Wards, and 6,289 Polling Units.
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 mt-3">
                <div className="form-group">
                  <label className="form-label">Official Position / Title</label>
                  <input
                    type="text"
                    className="form-input"
                    value={userForm.title}
                    onChange={(e) => setUserForm({ ...userForm, title: e.target.value })}
                    placeholder="e.g. Lead Collation Officer"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone Number</label>
                  <input
                    type="text"
                    className="form-input"
                    value={userForm.phone}
                    onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
                    placeholder="+234 803 000 0000"
                  />
                </div>
              </div>

              <div className="form-group mt-3">
                <label className="form-label">Demo Access Password</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={userForm.password}
                  onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                />
              </div>

              <div className="flex items-center justify-end gap-3 mt-4 pt-3" style={{ borderTop: '1px solid var(--border-subtle)' }}>
                <button
                  type="button"
                  onClick={() => setIsUserModalOpen(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingUser ? 'Save Account Changes' : 'Provision Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
