'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react';
import {
  PublicElectionEvent,
  PUBLIC_ELECTIONS,
  normalizeElections,
  CandidateStanding,
  ELECTION_CANDIDATES_MAP,
  GUBERNATORIAL_CANDIDATES,
  Party,
  MOCK_PARTIES,
  LGAStatusRow,
  MOCK_LGA_STATUS_ROWS,
  SiteContent,
  DEFAULT_SITE_CONTENT,
  DemoAccount,
  OYO_LGAS,
  OYO_WARDS,
  OYO_POLLING_UNITS,
} from '@/data/oyo-data';
import { Result, Ward, PollingUnit, LGA } from '@/types';
import { SupabaseDataService } from '@/lib/supabase/data-service';
import { createClient } from '@/lib/supabase/client';
import { broadcastLiveEvent, subscribeToLiveEvents, LiveSyncEvent } from '@/lib/sync/live-sync';
import {
  GOVERNORSHIP_ELECTION_ID,
  getElectionMode,
  type ElectionModes,
} from '@/lib/results/active-election';
import {
  deleteResultOnServer,
  fetchAllResults,
  mergeResults,
  overrideResultOnServer,
  submitResult,
  updateResultOnServer,
} from '@/lib/results/results-api';

type RealtimeChannel = {
  on: (event: string, filter: Record<string, unknown>, callback: (payload: unknown) => void) => RealtimeChannel;
  subscribe: (cb: (status: string) => void) => void;
  unsubscribe: () => void;
};

type RealtimeSupabase = {
  channel: (name: string) => RealtimeChannel;
  removeChannel: (channel: RealtimeChannel) => void;
};

export interface AnnouncementItem {
  id: string;
  text: string;
  active: boolean;
  timestamp: string;
}

const DEFAULT_ANNOUNCEMENTS: AnnouncementItem[] = [
  {
    id: 'ann-1',
    text: 'Oyo State Election Monitoring & Verification Platform active across all 33 LGAs, 351 Wards, and 6,390 Polling Units.',
    active: true,
    timestamp: 'Just now',
  },
  {
    id: 'ann-2',
    text: 'Standby Mode: Awaiting initial field returns from accredited polling unit observers. Results and certified Form EC8A sheets will populate live.',
    active: true,
    timestamp: '1 min ago',
  },
  {
    id: 'ann-3',
    text: 'Mathematical tally reconciliation, cryptographic audit trail, and discrepancy verification systems operational.',
    active: true,
    timestamp: '2 mins ago',
  },
];

interface ElectionDataContextType {
  // Elections
  elections: PublicElectionEvent[];
  selectedElectionId: string;
  setSelectedElectionId: (id: string) => void;
  currentElection: PublicElectionEvent;
  updateElection: (id: string, updates: Partial<PublicElectionEvent>) => void;
  resetElections: () => void;
  declareElectionWinner: (electionId: string, winnerName?: string) => void;
  revokeElectionDeclaration: (electionId: string) => void;

  // Candidates
  candidatesMap: Record<string, CandidateStanding[]>;
  currentCandidates: CandidateStanding[];
  addCandidate: (electionId: string, candidate: CandidateStanding) => void;
  updateCandidate: (electionId: string, candidateId: string, updates: Partial<CandidateStanding>) => void;
  deleteCandidate: (electionId: string, candidateId: string) => void;
  resetCandidates: () => void;

  // Parties
  parties: Party[];
  addParty: (party: Party) => void;
  updateParty: (id: string, updates: Partial<Party>) => void;
  deleteParty: (id: string) => void;
  resetParties: () => void;

  // LGA Statuses & Overrides
  lgaStatuses: LGAStatusRow[];
  updateLgaStatus: (lgaId: string, updates: Partial<LGAStatusRow>) => void;
  resetLgaStatuses: () => void;

  // Results (PU forms)
  results: Result[];
  /** Saves on the server first. Resolves to an error message, or null when saved. */
  addResult: (result: Result) => Promise<string | null>;
  refreshResults: () => Promise<void>;
  /** Training/Live switch per election; null until loaded */
  modes: ElectionModes | null;
  setModes: (modes: ElectionModes) => void;
  updateResult: (id: string, updates: Partial<Result>) => void;
  /** Master admin: replaces a result's figures. Returns an error message, or null when saved. */
  overrideResult: (
    id: string,
    figures: { accredited_voters: number; invalid_votes: number; party_votes: Record<string, number> },
    reason: string,
  ) => Promise<string | null>;
  /** Master admin: removes a result on the server. Returns an error message, or null when deleted. */
  deleteResult: (id: string) => Promise<string | null>;
  /** Results deleted during this session, so a stale copy is never shown as still submitted */
  removedResultIds: string[];
  resetResults: () => void;

  // Site Content CMS
  siteContent: SiteContent;
  updateSiteContent: <K extends keyof SiteContent>(field: K, value: SiteContent[K]) => void;
  updateBulkSiteContent: (content: Partial<SiteContent>) => void;
  resetSiteContent: () => void;

  // Announcements
  announcements: AnnouncementItem[];
  addAnnouncement: (text: string) => void;
  updateAnnouncement: (id: string, text: string, active: boolean) => void;
  deleteAnnouncement: (id: string) => void;
  toggleAnnouncement: (id: string) => void;
  resetAnnouncements: () => void;

  // Users & Accounts Management
  users: DemoAccount[];
  /** Saves an account. Resolves to an error message, or null when saved. */
  saveUser: (user: DemoAccount) => Promise<string | null>;
  refreshUsers: () => Promise<void>;
  deleteUser: (id: string) => Promise<string | null>;

  // Administrative Hierarchy (Supabase Source of Truth)
  lgas: LGA[];
  wards: Ward[];
  pollingUnits: PollingUnit[];
  getWardsForLga: (lgaId?: string) => Ward[];
  getPollingUnitsForWard: (wardId?: string) => PollingUnit[];
  getPollingUnitsForLga: (lgaId?: string) => PollingUnit[];
  loadWardsFromSupabase: (lgaId?: string) => Promise<Ward[] | null>;
  loadPollingUnitsFromSupabase: (params?: { lgaId?: string; wardId?: string; search?: string; limit?: number; offset?: number }) => Promise<PollingUnit[] | null>;

  // State status
  isLoaded: boolean;
}

const ElectionDataContext = createContext<ElectionDataContextType | undefined>(undefined);

const STORAGE_KEYS = {
  ELECTIONS: 'oyo_election_monitor_elections_v3',
  CANDIDATES_MAP: 'oyo_election_monitor_candidates_map_v3',
  PARTIES: 'oyo_election_monitor_parties_v4',
  LGA_STATUSES: 'oyo_election_monitor_lga_statuses_v3',
  RESULTS: 'oyo_election_monitor_results_v4',
  SITE_CONTENT: 'oyo_election_monitor_site_content_v3',
  ANNOUNCEMENTS: 'oyo_election_monitor_announcements_v3',
  USERS: 'oyo_election_monitor_users_v3',
  SELECTED_ELECTION: 'oyo_election_monitor_selected_election_v3',
};

// Edited candidates replace the built-in list for their election.
function normalizeCandidatesMap(
  stored: Record<string, CandidateStanding[]> | null | undefined
): Record<string, CandidateStanding[]> {
  const edited = Object.entries(stored ?? {}).filter(
    ([electionId, list]) => electionId in ELECTION_CANDIDATES_MAP && Array.isArray(list) && list.length > 0,
  );
  return { ...ELECTION_CANDIDATES_MAP, ...Object.fromEntries(edited) };
}

export function ElectionDataProvider({ children }: { children: ReactNode }) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [elections, setElections] = useState<PublicElectionEvent[]>(PUBLIC_ELECTIONS);
  const [selectedElectionId, setSelectedElectionId] = useState<string>(PUBLIC_ELECTIONS[0].id);
  const [candidatesMap, setCandidatesMap] = useState<Record<string, CandidateStanding[]>>(ELECTION_CANDIDATES_MAP);
  const [parties, setParties] = useState<Party[]>(MOCK_PARTIES);
  const [lgaStatuses, setLgaStatuses] = useState<LGAStatusRow[]>(MOCK_LGA_STATUS_ROWS);
  const [results, setResults] = useState<Result[]>([]);
  const [removedResultIds, setRemovedResultIds] = useState<string[]>([]);
  const [modes, setModes] = useState<ElectionModes | null>(null);
  const modesRef = useRef<ElectionModes | null>(null);
  useEffect(() => {
    modesRef.current = modes;
  }, [modes]);
  const [siteContent, setSiteContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>(DEFAULT_ANNOUNCEMENTS);
  const [users, setUsers] = useState<DemoAccount[]>([]);
  const [lgas, setLgas] = useState<LGA[]>(OYO_LGAS);
  const [wards, setWards] = useState<Ward[]>(OYO_WARDS);
  const [pollingUnits, setPollingUnits] = useState<PollingUnit[]>(OYO_POLLING_UNITS);

  const saveToStorage = (key: string, data: unknown) => {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      console.warn('Could not save to localStorage:', e);
    }
  };

  const refreshResults = useCallback(async () => {
    const latest = await fetchAllResults();
    if (!latest) return;
    setModes(latest.modes);
    setResults(latest.results);
    saveToStorage(STORAGE_KEYS.RESULTS, latest.results);
  }, []);

  const refreshUsers = useCallback(async () => {
    const remoteUsers = await SupabaseDataService.fetchUsers();
    if (remoteUsers) setUsers(remoteUsers);
  }, []);

  // Load from localStorage & Supabase
  useEffect(() => {
    try {
      // Clean up deprecated v3 results cache to ensure clean state
      localStorage.removeItem('oyo_election_monitor_results_v3');
      const rawStoredCands = localStorage.getItem(STORAGE_KEYS.CANDIDATES_MAP);
      if (rawStoredCands && (rawStoredCands.includes('492680') || rawStoredCands.includes('492,680') || rawStoredCands.includes('274310'))) {
        localStorage.removeItem(STORAGE_KEYS.CANDIDATES_MAP);
      }
      const rawStoredElecs = localStorage.getItem(STORAGE_KEYS.ELECTIONS);
      if (rawStoredElecs && (rawStoredElecs.includes('4032') || rawStoredElecs.includes('4783'))) {
        localStorage.removeItem(STORAGE_KEYS.ELECTIONS);
      }

      queueMicrotask(() => {
        const storedElections = localStorage.getItem(STORAGE_KEYS.ELECTIONS);
        if (storedElections) setElections(normalizeElections(JSON.parse(storedElections)));

        const storedSelectedElec = localStorage.getItem(STORAGE_KEYS.SELECTED_ELECTION);
        if (storedSelectedElec) {
          // saveToStorage JSON-encodes the ID, so strip quotes before matching
          const storedId = storedSelectedElec.replace(/"/g, '');
          if (PUBLIC_ELECTIONS.some((e) => e.id === storedId)) setSelectedElectionId(storedId);
        }

        const storedCandidatesMap = localStorage.getItem(STORAGE_KEYS.CANDIDATES_MAP);
        if (storedCandidatesMap) setCandidatesMap(normalizeCandidatesMap(JSON.parse(storedCandidatesMap)));

        const storedParties = localStorage.getItem(STORAGE_KEYS.PARTIES);
        if (storedParties) setParties(JSON.parse(storedParties));

        const storedLgaStatuses = localStorage.getItem(STORAGE_KEYS.LGA_STATUSES);
        if (storedLgaStatuses) {
          // Browsers may hold LGA codes from before they were aligned with INEC
          setLgaStatuses(
            (JSON.parse(storedLgaStatuses) as LGAStatusRow[]).map((row) => ({
              ...row,
              lga: OYO_LGAS.find((l) => l.id === row.lga.id) ?? row.lga,
            })),
          );
        }

        const storedResults = localStorage.getItem(STORAGE_KEYS.RESULTS);
        if (storedResults) setResults(JSON.parse(storedResults));

        const storedSiteContent = localStorage.getItem(STORAGE_KEYS.SITE_CONTENT);
        if (storedSiteContent) setSiteContent(JSON.parse(storedSiteContent));

        const storedAnnouncements = localStorage.getItem(STORAGE_KEYS.ANNOUNCEMENTS);
        if (storedAnnouncements) setAnnouncements(JSON.parse(storedAnnouncements));

        // Accounts hold phone numbers, so they are never kept in the browser
        localStorage.removeItem(STORAGE_KEYS.USERS);
      });

      // Asynchronously fetch from Supabase (sole source of truth when configured)
      SupabaseDataService.fetchElections().then((remoteElections) => {
        if (remoteElections && remoteElections.length > 0) {
          const official = normalizeElections(remoteElections);
          setElections(official);
          saveToStorage(STORAGE_KEYS.ELECTIONS, official);
        }
      });

      SupabaseDataService.fetchCandidates().then((remoteCandidates) => {
        if (remoteCandidates && Object.keys(remoteCandidates).length > 0) {
          const official = normalizeCandidatesMap(remoteCandidates);
          setCandidatesMap(official);
          saveToStorage(STORAGE_KEYS.CANDIDATES_MAP, official);
        }
      });

      SupabaseDataService.fetchParties().then((remoteParties) => {
        if (remoteParties && remoteParties.length > 0) {
          // Keep built-in parties the database does not have yet
          const known = new Set(remoteParties.map((p) => p.abbreviation));
          setParties([...remoteParties, ...MOCK_PARTIES.filter((p) => !known.has(p.abbreviation))]);
          saveToStorage(STORAGE_KEYS.PARTIES, remoteParties);
        }
      });

      SupabaseDataService.fetchSiteContent().then((remoteContent) => {
        if (remoteContent) {
          setSiteContent(remoteContent);
          saveToStorage(STORAGE_KEYS.SITE_CONTENT, remoteContent);
        }
      });

      refreshUsers();

      SupabaseDataService.fetchLGAs().then((remoteLGAs) => {
        if (remoteLGAs && remoteLGAs.length > 0) {
          setLgas(remoteLGAs);
        }
      });

      SupabaseDataService.fetchWards().then((remoteWards) => {
        if (remoteWards && remoteWards.length > 0) {
          setWards(remoteWards);
        }
      });

      // Polling units start from the complete bundled INEC list (6,390). Do not replace it
      // with a partial fetch: every coverage total is computed from this pool.

      refreshResults();
    } catch (e) {
      console.warn('Initialization error in ElectionDataContext:', e);
    } finally {
      setIsLoaded(true);
    }

    // Subscribe to cross-tab live updates without page refresh (Task 16)
    const unsubscribe = subscribeToLiveEvents((event: LiveSyncEvent) => {
      switch (event.type) {
        case 'RESULTS_UPDATED':
          if (Array.isArray(event.payload)) {
            setResults((prev) => mergeResults(prev, event.payload, modesRef.current));
          }
          break;
        case 'ELECTIONS_UPDATED':
          if (event.payload) setElections(normalizeElections(event.payload));
          break;
        case 'CANDIDATES_UPDATED':
          if (event.payload) setCandidatesMap(normalizeCandidatesMap(event.payload));
          break;
        case 'SITE_CONTENT_UPDATED':
          if (event.payload) setSiteContent(event.payload);
          break;
        case 'ANNOUNCEMENTS_UPDATED':
          if (event.payload) setAnnouncements(event.payload);
          break;
        case 'USERS_UPDATED':
          refreshUsers();
          break;
        case 'LGA_STATUS_UPDATED':
          if (event.payload) setLgaStatuses(event.payload);
          break;
        case 'CLARIFICATION_REQUESTED':
          if (event.payload && event.payload.resultId) {
            setResults((prev) =>
              prev.map((r) =>
                r.id === event.payload.resultId
                  ? {
                      ...r,
                      status: 'CLARIFICATION_REQUIRED',
                      has_mathematical_discrepancy: true,
                      discrepancy_explanation: event.payload.reason ?? null,
                      reviewer_notes: event.payload.notes ?? null,
                      clarification_requested_at: event.payload.timestamp,
                      clarification_requested_by: event.payload.requestedBy ?? null,
                      updated_at: event.payload.timestamp,
                    }
                  : r
              )
            );
          }
          break;
        case 'CLARIFICATION_ESCALATED':
          if (event.payload && event.payload.resultId) {
            setResults((prev) =>
              prev.map((r) =>
                r.id === event.payload.resultId
                  ? {
                      ...r,
                      clarification_escalated_at: event.payload.escalatedAt,
                      clarification_escalated_to: event.payload.escalatedTo ?? 'supervisor',
                      updated_at: event.payload.escalatedAt,
                    }
                  : r
              )
            );
          }
          break;
      }
    });

    // ------------------------------------------------------------
    // REAL-TIME: Supabase Realtime (primary push) + SSE (fallback)
    // Instant zero-refresh sync across all devices without polling.
    // ------------------------------------------------------------
    let eventSource: EventSource | null = null;
    let sseActive = true;
    let reconnectTimeout: NodeJS.Timeout | null = null;
    let reconnectDelay = 1000;
    let hasConnected = false;
    const supabase = createClient();
    let resultsChannel: RealtimeChannel | null = null;

    function applyDeltaResults(incoming: Result[] | null) {
      if (!Array.isArray(incoming) || incoming.length === 0) return;
      setResults((prev) => {
        const next = mergeResults(prev, incoming, modesRef.current);
        saveToStorage(STORAGE_KEYS.RESULTS, next);
        return next;
      });
    }

    // Staff see details (agent, phone, selfie) that public updates leave out, so reload
    // shortly after a change. At most one reload every 15 seconds.
    let staffReload: NodeJS.Timeout | null = null;
    function reloadForStaff() {
      const role = localStorage.getItem('oyo_session_role');
      if (!role || role === 'FIELD_AGENT' || staffReload) return;
      staffReload = setTimeout(() => {
        staffReload = null;
        refreshResults();
      }, 15000);
    }

    function initSupabaseRealtime() {
      if (typeof window === 'undefined') return;
      try {
        const channel = (supabase as unknown as RealtimeSupabase)
          .channel('oyo-election-results-realtime')
          .on(
            'postgres_changes',
            {
              event: 'INSERT',
              schema: 'public',
              table: 'results',
            },
            (payload: unknown) => {
              const newResult = (payload as { new: Result | null }).new;
              if (!newResult) return;
              setResults((prev) => {
                const exists = prev.some((r) => r.id === newResult.id);
                const result = exists ? prev : [newResult, ...prev];
                saveToStorage(STORAGE_KEYS.RESULTS, result);
                return result;
              });
            },
          )
          .on(
            'postgres_changes',
            {
              event: 'UPDATE',
              schema: 'public',
              table: 'results',
            },
            (payload: unknown) => {
              const updated = (payload as { new: Result | null }).new;
              if (!updated) return;
              setResults((prev) => {
                const idx = prev.findIndex((r) => r.id === updated.id);
                const result = idx === -1
                  ? [updated, ...prev]
                  : prev.map((r) => (r.id === updated.id ? { ...r, ...updated, updated_at: new Date().toISOString() } : r));
                saveToStorage(STORAGE_KEYS.RESULTS, result);
                return result;
              });
            },
          );
        channel.subscribe((status: string) => {
          if (status === 'SUBSCRIBED') {
            reconnectDelay = 1000;
          }
        });
        resultsChannel = channel;
      } catch (err) {
        console.warn('Supabase Realtime init warning:', err);
      }
    }

    function initServerSentEvents() {
      if (typeof window === 'undefined' || !('EventSource' in window)) return;

      try {
        eventSource = new EventSource('/api/results/live-feed?stream=true');
        const isReconnect = hasConnected;
        eventSource.onopen = () => {
          reconnectDelay = 1000;
          hasConnected = true;
          if (isReconnect) refreshResults(); // catch up on anything missed
        };

        eventSource.onmessage = (msg) => {
          if (!sseActive || !msg.data || msg.data.startsWith(':')) return;
          try {
            const data = JSON.parse(msg.data);
            if (!data) return;
            if (data.type === 'INIT' && Array.isArray(data.payload)) {
              applyDeltaResults(data.payload);
            } else if (data.type === 'RESULTS_UPDATED') {
              applyDeltaResults(data.payload);
              reloadForStaff();
            } else if (data.type === 'RESULTS_PENDING' && Array.isArray(data.payload)) {
              const role = localStorage.getItem('oyo_session_role');
              if (!role) {
                // No longer approved, or not yet: visitors do not see it
                const units = new Set(
                  (data.payload as Array<Pick<Result, 'election_id' | 'polling_unit_id'>>).map((r) => `${r.election_id}|${r.polling_unit_id}`),
                );
                setResults((prev) => prev.filter((r) => !units.has(`${r.election_id}|${r.polling_unit_id}`)));
              }
              reloadForStaff();
            } else if (data.type === 'RESULT_DELETED' && data.payload?.id) {
              const removedId: string = data.payload.id;
              setResults((prev) => prev.filter((r) => r.id !== removedId));
              setRemovedResultIds((prev) => (prev.includes(removedId) ? prev : [...prev, removedId]));
            }
          } catch {
            // Ignore heartbeat / malformed
          }
        };

        eventSource.onerror = () => {
          if (eventSource) {
            eventSource.close();
            eventSource = null;
          }
          if (!sseActive) return;
          reconnectDelay = Math.min(reconnectDelay * 2, 30000);
          reconnectTimeout = setTimeout(() => {
            if (sseActive) initServerSentEvents();
          }, reconnectDelay);
        };
      } catch {
        console.warn('Real-time SSE init warning:');
      }
    }

    initSupabaseRealtime();
    initServerSentEvents();

    // Server events can be missed between server instances, so also reload every minute
    const refreshTimer = setInterval(() => {
      if (document.visibilityState === 'visible') refreshResults();
    }, 60000);

    // Pause real-time streams when tab is hidden; resume when visible.
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        sseActive = false;
        if (eventSource) eventSource.close();
        eventSource = null;
        if (reconnectTimeout) clearTimeout(reconnectTimeout);
        if (resultsChannel) {
          (supabase as unknown as RealtimeSupabase).removeChannel(resultsChannel);
          resultsChannel = null;
        }
      } else {
        sseActive = true;
        if (!eventSource) initServerSentEvents();
        if (!resultsChannel) initSupabaseRealtime();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      sseActive = false;
      if (eventSource) eventSource.close();
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
      if (staffReload) clearTimeout(staffReload);
      clearInterval(refreshTimer);
      if (resultsChannel) {
        (supabase as unknown as RealtimeSupabase).removeChannel(resultsChannel);
        resultsChannel = null;
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      unsubscribe();
    };
  }, [refreshResults, refreshUsers]);

  // ------------------------------------------------------------
  // ELECTIONS CRUD
  // ------------------------------------------------------------
  const updateElection = useCallback((id: string, updates: Partial<PublicElectionEvent>) => {
    setElections((prev) => {
      const next = prev.map((e) => (e.id === id ? { ...e, ...updates } : e));
      saveToStorage(STORAGE_KEYS.ELECTIONS, next);
      broadcastLiveEvent('ELECTIONS_UPDATED', next);
      const updated = next.find((e) => e.id === id);
      if (updated) SupabaseDataService.saveElection(updated);
      return next;
    });
  }, []);

  const resetElections = useCallback(() => {
    setElections(PUBLIC_ELECTIONS);
    saveToStorage(STORAGE_KEYS.ELECTIONS, PUBLIC_ELECTIONS);
    broadcastLiveEvent('ELECTIONS_UPDATED', PUBLIC_ELECTIONS);
  }, []);

  const declareElectionWinner = useCallback((electionId: string, winnerName?: string) => {
    setElections((prev) => {
      const next = prev.map((e) => {
        if (e.id === electionId) {
          return {
            ...e,
            isDeclared: true,
            declaredWinnerName: winnerName || e.declaredWinnerName,
            declaredAt: new Date().toISOString(),
            status: 'COMPLETED' as const,
          };
        }
        return e;
      });
      saveToStorage(STORAGE_KEYS.ELECTIONS, next);
      broadcastLiveEvent('ELECTIONS_UPDATED', next);
      const updated = next.find((e) => e.id === electionId);
      if (updated) SupabaseDataService.saveElection(updated);
      return next;
    });
  }, []);

  const revokeElectionDeclaration = useCallback((electionId: string) => {
    setElections((prev) => {
      const next = prev.map((e) => {
        if (e.id === electionId) {
          const { isDeclared: _d, declaredWinnerName: _w, declaredAt: _a, ...rest } = e;
          return {
            ...rest,
            isDeclared: false,
            status: 'ACTIVE' as const,
          } as typeof e;
        }
        return e;
      });
      saveToStorage(STORAGE_KEYS.ELECTIONS, next);
      broadcastLiveEvent('ELECTIONS_UPDATED', next);
      const updated = next.find((e) => e.id === electionId);
      if (updated) SupabaseDataService.saveElection(updated);
      return next;
    });
  }, []);

  const handleSelectElection = useCallback((id: string) => {
    setSelectedElectionId(id);
    saveToStorage(STORAGE_KEYS.SELECTED_ELECTION, id);
  }, []);

  // ------------------------------------------------------------
  // CANDIDATES CRUD
  // ------------------------------------------------------------
  const addCandidate = useCallback((electionId: string, candidate: CandidateStanding) => {
    setCandidatesMap((prev) => {
      const currentList = prev[electionId] || [];
      const next = { ...prev, [electionId]: [candidate, ...currentList] };
      saveToStorage(STORAGE_KEYS.CANDIDATES_MAP, next);
      broadcastLiveEvent('CANDIDATES_UPDATED', next);
      return next;
    });
    SupabaseDataService.saveCandidate(electionId, candidate);
  }, []);

  const updateCandidate = useCallback((electionId: string, candidateId: string, updates: Partial<CandidateStanding>) => {
    setCandidatesMap((prev) => {
      const currentList = prev[electionId] || [];
      const updatedList = currentList.map((c) => (c.id === candidateId ? { ...c, ...updates } : c));
      const next = { ...prev, [electionId]: updatedList };
      saveToStorage(STORAGE_KEYS.CANDIDATES_MAP, next);
      broadcastLiveEvent('CANDIDATES_UPDATED', next);
      const updated = updatedList.find((c) => c.id === candidateId);
      if (updated) SupabaseDataService.saveCandidate(electionId, updated);
      return next;
    });
  }, []);

  const deleteCandidate = useCallback((electionId: string, candidateId: string) => {
    setCandidatesMap((prev) => {
      const currentList = prev[electionId] || [];
      const next = { ...prev, [electionId]: currentList.filter((c) => c.id !== candidateId) };
      saveToStorage(STORAGE_KEYS.CANDIDATES_MAP, next);
      broadcastLiveEvent('CANDIDATES_UPDATED', next);
      return next;
    });
    SupabaseDataService.deleteCandidate(candidateId);
  }, []);

  const resetCandidates = useCallback(() => {
    setCandidatesMap(ELECTION_CANDIDATES_MAP);
    saveToStorage(STORAGE_KEYS.CANDIDATES_MAP, ELECTION_CANDIDATES_MAP);
    broadcastLiveEvent('CANDIDATES_UPDATED', ELECTION_CANDIDATES_MAP);
  }, []);

  // ------------------------------------------------------------
  // PARTIES CRUD
  // ------------------------------------------------------------
  const addParty = useCallback((party: Party) => {
    setParties((prev) => {
      const next = [...prev, party];
      saveToStorage(STORAGE_KEYS.PARTIES, next);
      return next;
    });
  }, []);

  const updateParty = useCallback((id: string, updates: Partial<Party>) => {
    setParties((prev) => {
      const next = prev.map((p) => (p.id === id ? { ...p, ...updates } : p));
      saveToStorage(STORAGE_KEYS.PARTIES, next);
      return next;
    });
  }, []);

  const deleteParty = useCallback((id: string) => {
    setParties((prev) => {
      const next = prev.filter((p) => p.id !== id);
      saveToStorage(STORAGE_KEYS.PARTIES, next);
      return next;
    });
  }, []);

  const resetParties = useCallback(() => {
    setParties(MOCK_PARTIES);
    saveToStorage(STORAGE_KEYS.PARTIES, MOCK_PARTIES);
  }, []);

  // ------------------------------------------------------------
  // LGA STATUSES & OVERRIDES
  // ------------------------------------------------------------
  const updateLgaStatus = useCallback((lgaId: string, updates: Partial<LGAStatusRow>) => {
    setLgaStatuses((prev) => {
      const next = prev.map((r) => (r.lga.id === lgaId ? { ...r, ...updates } : r));
      saveToStorage(STORAGE_KEYS.LGA_STATUSES, next);
      broadcastLiveEvent('LGA_STATUS_UPDATED', next);
      return next;
    });
  }, []);

  const resetLgaStatuses = useCallback(() => {
    setLgaStatuses(MOCK_LGA_STATUS_ROWS);
    saveToStorage(STORAGE_KEYS.LGA_STATUSES, MOCK_LGA_STATUS_ROWS);
    broadcastLiveEvent('LGA_STATUS_UPDATED', MOCK_LGA_STATUS_ROWS);
  }, []);

  // ------------------------------------------------------------
  // RESULTS
  // ------------------------------------------------------------
  const addResult = useCallback(async (result: Result): Promise<string | null> => {
    const training = modesRef.current
      ? getElectionMode(result.election_id, modesRef.current) === 'training'
      : true;
    const { result: saved, error } = await submitResult({ ...result, is_training: result.is_training ?? training });
    if (!saved) return error ?? 'The result could not be saved.';
    setResults((prev) => {
      const next = mergeResults(prev, [saved], modesRef.current);
      saveToStorage(STORAGE_KEYS.RESULTS, next);
      return next;
    });
    broadcastLiveEvent('RESULTS_UPDATED', [saved]);
    return null;
  }, []);

  const updateResult = useCallback(async (id: string, updates: Partial<Result>) => {
    setResults((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...updates, updated_at: new Date().toISOString() } : r))
    );
    const { result: saved, error } = await updateResultOnServer(id, updates);
    if (saved) {
      setResults((prev) => mergeResults(prev.filter((r) => r.id !== id), [saved], modesRef.current));
      broadcastLiveEvent('RESULTS_UPDATED', [saved]);
    } else {
      window.alert(`This change was not saved: ${error}`);
      refreshResults();
    }
  }, [refreshResults]);

  const overrideResult = useCallback(
    async (
      id: string,
      figures: { accredited_voters: number; invalid_votes: number; party_votes: Record<string, number> },
      reason: string,
    ): Promise<string | null> => {
      const { result: saved, error } = await overrideResultOnServer(id, figures, reason);
      if (!saved) {
        window.alert(`This override was not saved: ${error}`);
        refreshResults();
        return error ?? 'Not saved.';
      }
      setResults((prev) => {
        const next = mergeResults(prev.filter((r) => r.id !== id), [saved], modesRef.current);
        saveToStorage(STORAGE_KEYS.RESULTS, next);
        return next;
      });
      broadcastLiveEvent('RESULTS_UPDATED', [saved]);
      return null;
    },
    [refreshResults],
  );

  const deleteResult = useCallback(
    async (id: string): Promise<string | null> => {
      const { error } = await deleteResultOnServer(id);
      if (error) {
        window.alert(`This result was not deleted: ${error}`);
        refreshResults();
        return error;
      }
      setResults((prev) => {
        const next = prev.filter((r) => r.id !== id);
        saveToStorage(STORAGE_KEYS.RESULTS, next);
        return next;
      });
      setRemovedResultIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
      return null;
    },
    [refreshResults],
  );

  const resetResults = useCallback(() => {
    setResults([]);
    saveToStorage(STORAGE_KEYS.RESULTS, []);
    broadcastLiveEvent('RESULTS_UPDATED', []);
  }, []);

  // ------------------------------------------------------------
  // SITE CONTENT CMS
  // ------------------------------------------------------------
  const updateSiteContent = useCallback(<K extends keyof SiteContent>(field: K, value: SiteContent[K]) => {
    setSiteContent((prev) => {
      const next = { ...prev, [field]: value };
      saveToStorage(STORAGE_KEYS.SITE_CONTENT, next);
      broadcastLiveEvent('SITE_CONTENT_UPDATED', next);
      SupabaseDataService.saveSiteContent(next);
      return next;
    });
  }, []);

  const updateBulkSiteContent = useCallback((content: Partial<SiteContent>) => {
    setSiteContent((prev) => {
      const next = { ...prev, ...content };
      saveToStorage(STORAGE_KEYS.SITE_CONTENT, next);
      broadcastLiveEvent('SITE_CONTENT_UPDATED', next);
      SupabaseDataService.saveSiteContent(next);
      return next;
    });
  }, []);

  const resetSiteContent = useCallback(() => {
    setSiteContent(DEFAULT_SITE_CONTENT);
    saveToStorage(STORAGE_KEYS.SITE_CONTENT, DEFAULT_SITE_CONTENT);
    broadcastLiveEvent('SITE_CONTENT_UPDATED', DEFAULT_SITE_CONTENT);
    SupabaseDataService.saveSiteContent(DEFAULT_SITE_CONTENT);
  }, []);

  // ------------------------------------------------------------
  // ANNOUNCEMENTS
  // ------------------------------------------------------------
  const addAnnouncement = useCallback((text: string) => {
    const newItem: AnnouncementItem = {
      id: `ann-${Date.now()}`,
      text,
      active: true,
      timestamp: 'Just now',
    };
    setAnnouncements((prev) => {
      const next = [newItem, ...prev];
      saveToStorage(STORAGE_KEYS.ANNOUNCEMENTS, next);
      broadcastLiveEvent('ANNOUNCEMENTS_UPDATED', next);
      return next;
    });
  }, []);

  const updateAnnouncement = useCallback((id: string, text: string, active: boolean) => {
    setAnnouncements((prev) => {
      const next = prev.map((a) => (a.id === id ? { ...a, text, active } : a));
      saveToStorage(STORAGE_KEYS.ANNOUNCEMENTS, next);
      broadcastLiveEvent('ANNOUNCEMENTS_UPDATED', next);
      return next;
    });
  }, []);

  const deleteAnnouncement = useCallback((id: string) => {
    setAnnouncements((prev) => {
      const next = prev.filter((a) => a.id !== id);
      saveToStorage(STORAGE_KEYS.ANNOUNCEMENTS, next);
      broadcastLiveEvent('ANNOUNCEMENTS_UPDATED', next);
      return next;
    });
  }, []);

  const toggleAnnouncement = useCallback((id: string) => {
    setAnnouncements((prev) => {
      const next = prev.map((a) => (a.id === id ? { ...a, active: !a.active } : a));
      saveToStorage(STORAGE_KEYS.ANNOUNCEMENTS, next);
      broadcastLiveEvent('ANNOUNCEMENTS_UPDATED', next);
      return next;
    });
  }, []);

  const resetAnnouncements = useCallback(() => {
    setAnnouncements(DEFAULT_ANNOUNCEMENTS);
    saveToStorage(STORAGE_KEYS.ANNOUNCEMENTS, DEFAULT_ANNOUNCEMENTS);
    broadcastLiveEvent('ANNOUNCEMENTS_UPDATED', DEFAULT_ANNOUNCEMENTS);
  }, []);

  // ------------------------------------------------------------
  // USERS / ACCOUNTS FULL CRUD
  // ------------------------------------------------------------
  const saveUser = useCallback(async (user: DemoAccount): Promise<string | null> => {
    let outcome = await SupabaseDataService.postUserAction({ action: 'upsert', user });
    if (outcome.needsReplace && window.confirm(`${outcome.error}\n\nReplace them with ${user.name}?`)) {
      outcome = await SupabaseDataService.postUserAction({ action: 'upsert', user, replace: true });
    }
    if (!outcome.error) {
      await refreshUsers();
      broadcastLiveEvent('USERS_UPDATED', null);
    }
    return outcome.error;
  }, [refreshUsers]);

  const deleteUser = useCallback(async (id: string): Promise<string | null> => {
    const { error } = await SupabaseDataService.postUserAction({ action: 'delete', id });
    if (!error) {
      await refreshUsers();
      broadcastLiveEvent('USERS_UPDATED', null);
    }
    return error;
  }, [refreshUsers]);

  // ------------------------------------------------------------
  // HIERARCHY HELPER QUERIES (351 Wards, 6,390 Polling Units)
  // ------------------------------------------------------------
  const getWardsForLga = useCallback((lgaId?: string) => {
    if (!lgaId || lgaId === 'all') return wards;
    return wards.filter((w) => w.lga_id === lgaId);
  }, [wards]);

  const getPollingUnitsForWard = useCallback((wardId?: string) => {
    if (!wardId || wardId === 'all') return pollingUnits;
    return pollingUnits.filter((pu) => pu.ward_id === wardId);
  }, [pollingUnits]);

  const getPollingUnitsForLga = useCallback((lgaId?: string) => {
    if (!lgaId || lgaId === 'all') return pollingUnits;
    return pollingUnits.filter((pu) => pu.lga_id === lgaId);
  }, [pollingUnits]);

  const loadWardsFromSupabase = useCallback(async (lgaId?: string) => {
    const data = await SupabaseDataService.fetchWards(lgaId);
    if (data && data.length > 0) {
      setWards((prev) => {
        const map = new Map(prev.map(w => [w.id, w]));
        data.forEach(w => map.set(w.id, w));
        return Array.from(map.values());
      });
    }
    return data;
  }, []);

  const loadPollingUnitsFromSupabase = useCallback(async (params?: { lgaId?: string; wardId?: string; search?: string; limit?: number; offset?: number }) => {
    const data = await SupabaseDataService.fetchPollingUnits(params);
    if (data && data.length > 0) {
      setPollingUnits((prev) => {
        const map = new Map(prev.map(pu => [pu.id, pu]));
        data.forEach(pu => map.set(pu.id, pu));
        return Array.from(map.values());
      });
    }
    return data;
  }, []);

  const currentElection = elections.find((e) => e.id === selectedElectionId) || elections[0] || PUBLIC_ELECTIONS[0];
  const currentCandidates = candidatesMap[selectedElectionId] || GUBERNATORIAL_CANDIDATES;

  return (
    <ElectionDataContext.Provider
      value={{
        elections,
        selectedElectionId,
        setSelectedElectionId: handleSelectElection,
        currentElection,
        updateElection,
        resetElections,
        declareElectionWinner,
        revokeElectionDeclaration,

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
        refreshResults,
        modes,
        setModes,
        updateResult,
        overrideResult,
        deleteResult,
        removedResultIds,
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
        resetAnnouncements,

        users,
        saveUser,
        deleteUser,
        refreshUsers,

        lgas,
        wards,
        pollingUnits,
        getWardsForLga,
        getPollingUnitsForWard,
        getPollingUnitsForLga,
        loadWardsFromSupabase,
        loadPollingUnitsFromSupabase,

        isLoaded,
      }}
    >
      {children}
    </ElectionDataContext.Provider>
  );
}

export function useElectionData() {
  const context = useContext(ElectionDataContext);
  if (!context) {
    throw new Error('useElectionData must be used within an ElectionDataProvider');
  }
  return context;
}
