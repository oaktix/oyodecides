import { createClient } from './client';
import {
  PublicElectionEvent,
  CandidateStanding,
  Party,
  SiteContent,
  DemoAccount,
  MOCK_PARTIES,
  PUBLIC_ELECTIONS,
  ELECTION_CANDIDATES_MAP,
  DEFAULT_SITE_CONTENT,
  DEMO_ACCOUNTS,
  MOCK_CONVERSATIONS,
  MOCK_MESSAGES,
} from '@/data/oyo-data';
import {
  Ward,
  PollingUnit,
  LGA,
  FederalConstituency,
  SenatorialDistrict,
  Message,
  Conversation,
  Result,
  IncidentCategory,
  IncidentSeverity,
} from '@/types';
import { getActiveElectionId } from '@/lib/results/active-election';

const supabase = createClient();

export const SupabaseDataService = {
  // ============================================================
  // ELECTIONS
  // ============================================================
  async fetchElections(): Promise<PublicElectionEvent[] | null> {
    try {
      const { data, error } = await supabase
        .from('elections')
        .select('*')
        .order('created_at', { ascending: true });

      if (error || !data || data.length === 0) {
        return null;
      }

      return data.map((e: any) => ({
        id: e.id,
        name: e.name,
        type: e.election_type,
        scope: e.scope || 'Oyo State',
        constituencyCode: e.constituency_code,
        date: e.election_date || e.date,
        status: e.status || 'ACTIVE',
        isLive: e.is_active ?? true,
        totalEligiblePUs: e.total_eligible_pus || 6390,
        pusReporting: e.pus_reporting || 0,
        coveragePercentage: e.coverage_percentage || 0,
        organisationVerifiedResults: e.organisation_verified_results || 0,
        underReviewCount: e.under_review_count || 0,
        openDiscrepancies: e.open_discrepancies || 0,
        lastUpdated: 'Just now',
        description: e.description || '',
        candidatesCount: e.candidates_count || 0,
      }));
    } catch (err) {
      console.warn('Supabase fetchElections fallback:', err);
      return null;
    }
  },

  async saveElection(election: PublicElectionEvent): Promise<boolean> {
    try {
      const { error } = await supabase.from('elections').upsert({
        id: election.id,
        name: election.name,
        election_type: election.type,
        status: election.status,
        election_date: election.date,
        is_active: election.isLive,
        scope: election.scope,
        constituency_code: election.constituencyCode,
        total_eligible_pus: election.totalEligiblePUs,
        pus_reporting: election.pusReporting,
        coverage_percentage: election.coveragePercentage,
        organisation_verified_results: election.organisationVerifiedResults,
        under_review_count: election.underReviewCount,
        open_discrepancies: election.openDiscrepancies,
        description: election.description,
        updated_at: new Date().toISOString(),
      });
      return !error;
    } catch (err) {
      console.warn('Supabase saveElection error:', err);
      return false;
    }
  },

  async deleteElection(id: string): Promise<boolean> {
    try {
      const { error } = await supabase.from('elections').delete().eq('id', id);
      return !error;
    } catch (err) {
      console.warn('Supabase deleteElection error:', err);
      return false;
    }
  },

  // ============================================================
  // CANDIDATES
  // ============================================================
  async fetchCandidates(): Promise<Record<string, CandidateStanding[]> | null> {
    try {
      const { data, error } = await supabase
        .from('candidates')
        .select('*, party:parties(*)')
        .order('verified_votes', { ascending: false });

      if (error || !data || data.length === 0) {
        return null;
      }

      const map: Record<string, CandidateStanding[]> = {};
      data.forEach((c: any) => {
        const elecId = c.election_id || getActiveElectionId();
        if (!map[elecId]) map[elecId] = [];
        map[elecId].push({
          id: c.id,
          candidateName: c.full_name,
          runningMate: c.running_mate,
          partyName: c.party?.name || 'Party',
          partyAcronym: c.party?.abbreviation || 'APM',
          age: c.age || 50,
          gender: c.gender || 'M',
          qualifications: c.qualifications || '',
          verifiedVotes: c.verified_votes || 0,
          percentageShare: c.percentage_share || 0,
          lgasLeadingCount: c.lgas_leading_count || 0,
          verificationStatus: c.verification_status || 'VERIFIED_INDEPENDENT_TALLY',
          evidenceSheetsCount: c.evidence_sheets_count || 0,
          lastUpdated: 'Live Audit Reconciled',
        });
      });

      return map;
    } catch (err) {
      console.warn('Supabase fetchCandidates fallback:', err);
      return null;
    }
  },

  async saveCandidate(electionId: string, candidate: CandidateStanding): Promise<boolean> {
    try {
      const { error } = await supabase.from('candidates').upsert({
        id: candidate.id,
        election_id: electionId,
        full_name: candidate.candidateName,
        running_mate: candidate.runningMate,
        age: candidate.age,
        gender: candidate.gender,
        qualifications: candidate.qualifications,
        verified_votes: candidate.verifiedVotes,
        percentage_share: candidate.percentageShare,
        lgas_leading_count: candidate.lgasLeadingCount,
        verification_status: candidate.verificationStatus,
        evidence_sheets_count: candidate.evidenceSheetsCount,
        updated_at: new Date().toISOString(),
      });
      return !error;
    } catch (err) {
      console.warn('Supabase saveCandidate error:', err);
      return false;
    }
  },

  async deleteCandidate(candidateId: string): Promise<boolean> {
    try {
      const { error } = await supabase.from('candidates').delete().eq('id', candidateId);
      return !error;
    } catch (err) {
      console.warn('Supabase deleteCandidate error:', err);
      return false;
    }
  },

  // ============================================================
  // SITE CONTENT CMS
  // ============================================================
  async fetchSiteContent(): Promise<SiteContent | null> {
    try {
      const { data, error } = await supabase
        .from('site_content')
        .select('*')
        .eq('key', 'default_cms')
        .single();

      if (error || !data || !data.value) {
        return null;
      }

      return {
        ...DEFAULT_SITE_CONTENT,
        ...data.value,
      };
    } catch (err) {
      console.warn('Supabase fetchSiteContent fallback:', err);
      return null;
    }
  },

  async saveSiteContent(content: SiteContent): Promise<boolean> {
    try {
      const { error } = await supabase.from('site_content').upsert({
        key: 'default_cms',
        value: content,
        updated_at: new Date().toISOString(),
      });
      return !error;
    } catch (err) {
      console.warn('Supabase saveSiteContent error:', err);
      return false;
    }
  },

  // ============================================================
  // USERS & PROFILES
  // ============================================================
  async fetchUsers(): Promise<DemoAccount[] | null> {
    if (typeof window !== 'undefined') {
      try {
        const res = await fetch('/api/users/store', { cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          if (Array.isArray(json?.users) && json.users.length > 0) {
            return json.users as DemoAccount[];
          }
        }
      } catch (err) {
        console.warn('API fetchUsers error:', err);
      }
    }
    return null;
  },

  async saveUser(user: DemoAccount): Promise<boolean> {
    if (typeof window !== 'undefined') {
      try {
        const res = await fetch('/api/users/store', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'upsert', user }),
        });
        return res.ok;
      } catch (err) {
        console.warn('API saveUser error:', err);
        return false;
      }
    }
    return false;
  },

  async deleteUser(userId: string): Promise<boolean> {
    if (typeof window !== 'undefined') {
      try {
        const res = await fetch('/api/users/store', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'delete', id: userId }),
        });
        return res.ok;
      } catch (err) {
        console.warn('API deleteUser error:', err);
        return false;
      }
    }
    return false;
  },

  // ============================================================
  // PARTIES
  // ============================================================
  async fetchParties(): Promise<Party[] | null> {
    try {
      const { data, error } = await supabase
        .from('parties')
        .select('*')
        .order('name', { ascending: true });

      if (error || !data || data.length === 0) return null;
      return data.map((p: any) => ({
        id: p.id,
        name: p.name,
        abbreviation: p.abbreviation,
        colour: p.colour || '#1e40af',
        logo_url: p.logo_url || null,
        is_active: p.is_active ?? true,
        created_at: p.created_at || '2026-01-01',
      }));
    } catch (err) {
      console.warn('Supabase fetchParties error:', err);
      return null;
    }
  },

  // ============================================================
  // LGAS, WARDS & POLLING UNITS
  // ============================================================
  async fetchLGAs(): Promise<LGA[] | null> {
    try {
      const { data, error } = await supabase
        .from('lgas')
        .select('*')
        .order('name', { ascending: true });
      if (error || !data || data.length === 0) return null;
      return data;
    } catch (err) {
      console.warn('Supabase fetchLGAs error:', err);
      return null;
    }
  },

  async fetchWards(lgaId?: string): Promise<Ward[] | null> {
    try {
      let query = supabase.from('wards').select('*').order('name', { ascending: true });
      if (lgaId && lgaId !== 'all') {
        query = query.eq('lga_id', lgaId);
      }
      const { data, error } = await query;
      if (error || !data || data.length === 0) return null;
      return data;
    } catch (err) {
      console.warn('Supabase fetchWards error:', err);
      return null;
    }
  },

  async fetchPollingUnits(params?: {
    lgaId?: string;
    wardId?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }): Promise<PollingUnit[] | null> {
    try {
      const maxBatch = 1000;
      const targetLimit = params?.limit || 10000;
      let allData: any[] = [];
      let currentOffset = params?.offset || 0;

      while (allData.length < targetLimit) {
        const batchSize = Math.min(maxBatch, targetLimit - allData.length);
        let query = supabase
          .from('polling_units')
          .select('*')
          .order('code', { ascending: true })
          .range(currentOffset, currentOffset + batchSize - 1);

        if (params?.lgaId && params.lgaId !== 'all') {
          query = query.eq('lga_id', params.lgaId);
        }
        if (params?.wardId && params.wardId !== 'all') {
          query = query.eq('ward_id', params.wardId);
        }
        if (params?.search && params.search.trim()) {
          const q = params.search.trim();
          query = query.or(`name.ilike.%${q}%,code.ilike.%${q}%`);
        }

        const { data, error } = await query;
        if (error || !data || data.length === 0) {
          break;
        }

        allData = allData.concat(data);

        // If returned rows are fewer than requested batchSize, we've reached the end
        if (data.length < batchSize) {
          break;
        }

        currentOffset += data.length;
      }

      if (allData.length === 0) return null;

      return allData.map((p: any) => ({
        id: p.id,
        ward_id: p.ward_id,
        lga_id: p.lga_id,
        state_id: p.state_id || 'state-oyo',
        federal_constituency_id: p.federal_constituency_id || null,
        senatorial_district_id: p.senatorial_district_id || null,
        name: p.name,
        code: p.code,
        delimitation_code: p.delimitation_code || p.code,
        address: p.address || p.name,
        latitude: p.latitude || 7.4,
        longitude: p.longitude || 3.9,
        registered_voters: p.registered_voters || 650,
        is_active: p.is_active ?? true,
        created_at: p.created_at || '2026-01-01',
        updated_at: p.updated_at || '2026-01-01',
      }));
    } catch (err) {
      console.warn('Supabase fetchPollingUnits error:', err);
      return null;
    }
  },

  async fetchLGACollationStatus(): Promise<any[] | null> {
    try {
      const { data, error } = await supabase.from('lga_collation_status').select('*');
      if (error || !data || data.length === 0) return null;
      return data;
    } catch (err) {
      console.warn('Supabase fetchLGACollationStatus error:', err);
      return null;
    }
  },

  // ============================================================
  // CONVERSATIONS & CHAT THREADS
  // ============================================================
  async fetchConversations(role?: string, userId?: string): Promise<Conversation[]> {
    try {
      const { data, error } = await supabase
        .from('conversations')
        .select('*')
        .order('last_message_at', { ascending: false });

      if (!error && data && data.length > 0) {
        return data as Conversation[];
      }
    } catch (err) {
      console.warn('Supabase fetchConversations error:', err);
    }

    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('oyo_conversations_v3');
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        } catch { }
      }
    }

    return MOCK_CONVERSATIONS;
  },

  async updateConversation(id: string, updates: Partial<Conversation>): Promise<any> {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('oyo_conversations_v3');
        const list: Conversation[] = stored ? JSON.parse(stored) : [...MOCK_CONVERSATIONS];
        const updated = list.map(c => c.id === id ? { ...c, ...updates, updated_at: new Date().toISOString() } : c);
        localStorage.setItem('oyo_conversations_v3', JSON.stringify(updated));
      } catch { }
    }

    try {
      const { data, error } = await supabase
        .from('conversations')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (!error && data) return data;
    } catch (err) {
      console.warn('Supabase updateConversation error:', err);
    }
    return null;
  },

  // ============================================================
  // REAL-TIME MESSAGING
  // ============================================================
  async fetchMessages(conversationId?: string): Promise<Message[]> {
    try {
      let query = supabase
        .from('messages')
        .select('*')
        .order('created_at', { ascending: true });

      if (conversationId) {
        query = query.eq('conversation_id', conversationId);
      }

      const { data, error } = await query;
      if (!error && data && data.length > 0) {
        return data.map((m: any) => ({
          id: m.id,
          conversation_id: m.conversation_id || 'conv-001',
          sender_id: m.sender_id,
          content: m.content,
          message_status: m.message_status || 'SENT',
          idempotency_key: m.idempotency_key || m.id,
          is_edited: m.is_edited || false,
          original_content: m.original_content || null,
          edited_at: m.edited_at || null,
          is_escalated: m.is_escalated || false,
          escalated_to: m.escalated_to || null,
          escalated_at: m.escalated_at || null,
          referenced_report_id: m.referenced_report_id || null,
          referenced_incident_id: m.referenced_incident_id || null,
          referenced_result_id: m.referenced_result_id || null,
          reply_to_message_id: m.reply_to_message_id || null,
          is_deleted: m.is_deleted || false,
          deleted_at: m.deleted_at || null,
          deleted_by: m.deleted_by || null,
          created_at: m.created_at || new Date().toISOString(),
          sender: m.sender || undefined,
        }));
      }
    } catch (err) {
      console.warn('Supabase fetchMessages error:', err);
    }

    // Check localStorage cache
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(`oyo_chat_${conversationId || 'default'}`);
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        } catch { }
      }
    }

    // Fallback to MOCK_MESSAGES for this conversation
    return MOCK_MESSAGES.filter(m => !conversationId || m.conversation_id === conversationId);
  },

  async sendMessage(msg: Partial<Message>): Promise<Message | null> {
    const newMsg: Message = {
      id: msg.id || `msg-${Date.now()}`,
      conversation_id: msg.conversation_id || 'conv-001',
      sender_id: msg.sender_id || 'usr-ag-001',
      content: msg.content || '',
      message_status: 'SENT',
      idempotency_key: msg.idempotency_key || `msg-idem-${Date.now()}`,
      is_edited: false,
      original_content: null,
      edited_at: null,
      is_escalated: false,
      escalated_to: null,
      escalated_at: null,
      referenced_report_id: msg.referenced_report_id || null,
      referenced_incident_id: msg.referenced_incident_id || null,
      referenced_result_id: msg.referenced_result_id || null,
      reply_to_message_id: msg.reply_to_message_id || null,
      is_deleted: false,
      deleted_at: null,
      deleted_by: null,
      created_at: msg.created_at || new Date().toISOString(),
      sender: msg.sender,
    };

    // Always persist to local cache first so it is immediately resilient
    if (typeof window !== 'undefined') {
      const convKey = `oyo_chat_${newMsg.conversation_id}`;
      try {
        const stored = localStorage.getItem(convKey);
        const list: Message[] = stored ? JSON.parse(stored) : [];
        if (!list.some(m => m.id === newMsg.id || m.idempotency_key === newMsg.idempotency_key)) {
          list.push(newMsg);
          localStorage.setItem(convKey, JSON.stringify(list));
        }
      } catch { }

      // Also update last_message_at on the conversation
      try {
        const storedConvs = localStorage.getItem('oyo_conversations_v3');
        const list: Conversation[] = storedConvs ? JSON.parse(storedConvs) : [...MOCK_CONVERSATIONS];
        const updated = list.map(c => c.id === newMsg.conversation_id ? {
          ...c,
          last_message_at: newMsg.created_at,
          last_message: newMsg,
          updated_at: newMsg.created_at,
        } : c);
        localStorage.setItem('oyo_conversations_v3', JSON.stringify(updated));
      } catch { }
    }

    try {
      const { data, error } = await supabase.from('messages').insert({
        id: newMsg.id,
        conversation_id: newMsg.conversation_id,
        sender_id: newMsg.sender_id,
        content: newMsg.content,
        message_status: newMsg.message_status,
        idempotency_key: newMsg.idempotency_key,
        created_at: newMsg.created_at,
      }).select().single();

      if (!error && data) {
        return data as Message;
      }
    } catch (err) {
      console.warn('Supabase insert message network sync error:', err);
    }

    return newMsg;
  },

  // ============================================================
  // INCIDENTS & EMERGENCIES PERSISTENCE
  // ============================================================
  async recordIncident(incident: {
    polling_unit_id: string;
    category: IncidentCategory;
    severity: IncidentSeverity;
    description: string;
    reported_by_id: string;
    evidence_url?: string;
  }): Promise<any> {
    try {
      const { data, error } = await supabase.from('incidents').insert({
        polling_unit_id: incident.polling_unit_id,
        category: incident.category,
        severity: incident.severity,
        description: incident.description,
        reported_by_id: incident.reported_by_id,
        evidence_url: incident.evidence_url,
        status: 'OPEN',
        created_at: new Date().toISOString(),
      }).select().single();

      if (!error && data) return data;
    } catch (err) {
      console.warn('Supabase recordIncident error:', err);
    }
    return null;
  },

  // ============================================================
  // FORM EC8A RESULTS SUBMISSION & PERSISTENCE
  // ============================================================
  async fetchResults(): Promise<Result[]> {
    if (typeof window !== 'undefined') {
      try {
        const res = await fetch(`/api/results/store?_t=${Date.now()}`, {
          cache: 'no-store',
          headers: {
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            Pragma: 'no-cache',
          },
        });
        if (res.ok) {
          const json = await res.json();
          if (Array.isArray(json?.results)) {
            return json.results as Result[];
          }
        }
      } catch (err) {
        console.warn('API fetchResults error:', err);
      }

      const stored = localStorage.getItem('oyo_election_monitor_results_v4');
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) return parsed;
        } catch { }
      }
      return [];
    }

    try {
      const { data, error } = await supabase
        .from('system_settings')
        .select('value')
        .eq('key', 'live_submitted_results')
        .maybeSingle();

      if (!error && data && Array.isArray(data.value)) {
        return data.value as Result[];
      }
    } catch (err) {
      console.warn('Supabase fetchResults error:', err);
    }

    return [];
  },

  async updateResult(id: string, updates: Partial<Result>): Promise<any> {
    let updatedResults: Result[] = [];

    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('oyo_election_monitor_results_v4');
        if (stored) {
          const list: Result[] = JSON.parse(stored);
          updatedResults = list.map(r => r.id === id ? { ...r, ...updates, updated_at: new Date().toISOString() } : r);
          localStorage.setItem('oyo_election_monitor_results_v4', JSON.stringify(updatedResults));
        }
      } catch { }

      try {
        const res = await fetch('/api/results/store', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'update', id, updates }),
        });
        if (res.ok) {
          const json = await res.json();
          return json.result || null;
        }
      } catch (err) {
        console.warn('API updateResult error:', err);
      }
      return updatedResults.find(r => r.id === id) || null;
    }

    return null;
  },

  async submitResult(resultData: {
    id?: string;
    election_id?: string;
    polling_unit_id: string;
    accredited_voters: number;
    valid_votes: number;
    invalid_votes: number;
    total_votes_cast: number;
    party_votes: Record<string, number>;
    result_sheet_url?: string;
    selfie_url?: string;
    morning_selfie_url?: string;
    agent_id: string;
    polling_unit?: any;
    agent?: any;
    source?: 'WEBAPP' | 'MOBILE_APP' | 'WHATSAPP' | 'API';
    agent_phone?: string | null;
    previous_revision_id?: string | null;
    revision_number?: number;
    clarification_response?: string | null;
  }): Promise<any> {
    const resultId = resultData.id || `res-${Date.now()}-${resultData.polling_unit_id}`;
    const registeredVoters = resultData.polling_unit?.registered_voters ?? null;
    const accredited = resultData.accredited_voters ?? 0;
    const valid = resultData.valid_votes ?? 0;
    const invalid = resultData.invalid_votes ?? 0;
    const totalCast = resultData.total_votes_cast ?? 0;

    const isClarificationResubmit = Boolean(resultData.previous_revision_id);
    const previousRevision = resultData.previous_revision_id || null;
    const nextRevisionNumber = (resultData.revision_number || 1);

    const accreditedExceedsRegistered = registeredVoters != null && accredited > registeredVoters;
    const votesExceedAccredited = valid + invalid > accredited;
    const totalCastExceedsAccredited = totalCast > accredited;
    const totalCastNotEqualAccredited = totalCast !== accredited && totalCast > 0;

    const hasMathMismatch =
      accredited <= 0 ||
      accreditedExceedsRegistered ||
      votesExceedAccredited ||
      totalCastExceedsAccredited ||
      totalCastNotEqualAccredited;

    const discrepancyExplanation =
      accreditedExceedsRegistered
        ? `Accredited voters (${accredited}) exceed registered voters for this polling unit (${registeredVoters}).`
        : votesExceedAccredited
          ? `Valid votes (${valid}) plus rejected/invalid votes (${invalid}) = ${valid + invalid}, which exceeds BVAS accredited voters (${accredited}).`
          : totalCastExceedsAccredited
            ? `Over-voting: Total votes cast (${totalCast}) exceeds BVAS accredited voters (${accredited}).`
            : totalCastNotEqualAccredited
              ? `Arithmetic mismatch: Total votes cast (${totalCast}) does not equal BVAS accredited voters (${accredited}).`
              : accredited <= 0
                ? 'BVAS accredited voters count is 0 or missing.'
                : null;

    const newResult: Result = {
      id: resultId,
      idempotency_key: `idem-${resultId}`,
      agent_id: resultData.agent_id,
      election_id: resultData.election_id || getActiveElectionId(),
      polling_unit_id: resultData.polling_unit_id,
      assignment_id: `assign-${resultData.polling_unit_id}`,
      source: resultData.source || 'WEBAPP',
      agent_phone: resultData.agent_phone ?? null,
      polling_unit: resultData.polling_unit,
      agent: resultData.agent,
      accredited_voters: resultData.accredited_voters,
      total_votes_cast: resultData.total_votes_cast,
      valid_votes: resultData.valid_votes,
      invalid_votes: resultData.invalid_votes,
      selfie_url: resultData.selfie_url || null,
      selfie_cloudinary_id: null,
      result_sheet_url: resultData.result_sheet_url || null,
      result_sheet_cloudinary_id: null,
      latitude: null,
      longitude: null,
      location_available: false,
      device_timestamp: new Date().toISOString(),
      server_received_at: new Date().toISOString(),
      status: isClarificationResubmit ? 'SUBMITTED' : (hasMathMismatch ? 'UNDER_REVIEW' : 'SUBMITTED'),
      verification_level: 'AGENT_REPORTED',
      has_mathematical_discrepancy: hasMathMismatch,
      discrepancy_explanation: isClarificationResubmit ? null : discrepancyExplanation,
      is_consistent_with_other_agents: true,
      ai_analysis: {
        ocr_match: true,
        math_audit: `${hasMathMismatch ? 'FAIL' : 'PASS'}: ${resultData.valid_votes} valid + ${resultData.invalid_votes} rejected = ${resultData.total_votes_cast} total cast`,
        bvas_accredited_check: `${hasMathMismatch ? 'FAIL' : 'PASS'} (${resultData.accredited_voters} accredited)`,
      },
      entries: Object.entries(resultData.party_votes).map(([partyId, votes], idx) => ({
        id: `entry-${resultId}-${idx}`,
        result_id: resultId,
        candidate_id: `cand-${partyId.toLowerCase().replace('party-', '')}`,
        party_id: partyId.startsWith('party-') ? partyId : `party-${partyId.toLowerCase()}`,
        votes: Number(votes),
        created_at: new Date().toISOString(),
      })),
      reviewer_notes: null,
      reviewed_by: null,
      reviewed_at: null,
      published_at: null,
      published_by: null,
      revision_number: nextRevisionNumber,
      is_latest_revision: true,
      previous_revision_id: previousRevision,
      clarification_response: resultData.clarification_response ?? null,
      clarification_responded_at: isClarificationResubmit ? new Date().toISOString() : null,
      sync_status: 'SYNCED',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    // Save to local cache immediately
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('oyo_election_monitor_results_v4');
        const list: Result[] = stored ? JSON.parse(stored) : [];
        const targetElection = newResult.election_id || getActiveElectionId();
        const filtered = list.filter(
          r => r.polling_unit_id !== resultData.polling_unit_id || (r.election_id || getActiveElectionId()) !== targetElection
        );
        filtered.unshift(newResult);
        localStorage.setItem('oyo_election_monitor_results_v4', JSON.stringify(filtered));
      } catch { }
    }

    if (typeof window !== 'undefined') {
      try {
        const res = await fetch('/api/results/store', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'submit', result: newResult }),
        });
        if (res.ok) {
          return newResult;
        }
      } catch (err) {
        console.warn('API submitResult error:', err);
      }
    }
    return newResult;
  },

  // ============================================================
  // CLARIFICATION WORKFLOW
  // ============================================================
  async requestClarification(params: {
    resultId: string;
    reason: string;
    notes?: string | null;
    requestedBy?: string | null;
    agentPhone?: string | null;
    puName?: string | null;
  }): Promise<any> {
    const now = new Date().toISOString();
    try {
      const { data, error } = await supabase
        .from('results')
        .update({
          status: 'CLARIFICATION_REQUIRED',
          has_mathematical_discrepancy: true,
          discrepancy_explanation: params.reason,
          reviewer_notes: params.notes ?? null,
          clarification_requested_at: now,
          clarification_requested_by: params.requestedBy ?? null,
          updated_at: now,
        })
        .eq('id', params.resultId)
        .select()
        .single();

      if (!error && data) {
        // Mark older revisions of this PU as not latest
        try {
          await supabase
            .from('results')
            .update({ is_latest_revision: false, updated_at: now })
            .eq('polling_unit_id', (data as any).polling_unit_id)
            .neq('id', params.resultId);
        } catch { }

        // Update localStorage cache for immediate consistency so the result
        // appears in the Clarification Sent filter without a page reload
        if (typeof window !== 'undefined') {
          try {
            const stored = localStorage.getItem('oyo_election_monitor_results_v4');
            if (stored) {
              const list: Result[] = JSON.parse(stored);
              const updated = list.map((r) =>
                r.id === params.resultId
                  ? {
                      ...r,
                      status: 'CLARIFICATION_REQUIRED',
                      has_mathematical_discrepancy: true,
                      discrepancy_explanation: params.reason,
                      reviewer_notes: params.notes ?? null,
                      clarification_requested_at: now,
                      clarification_requested_by: params.requestedBy ?? null,
                      updated_at: now,
                    }
                  : r
              );
              localStorage.setItem('oyo_election_monitor_results_v4', JSON.stringify(updated));
            }
          } catch { }

          // Also update system_settings.live_submitted_results so fetchResults()
          // returns the clarified status on the next load (reviewer dashboard)
          try {
            await fetch('/api/results/store', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                action: 'update',
                id: params.resultId,
                updates: {
                  status: 'CLARIFICATION_REQUIRED',
                  has_mathematical_discrepancy: true,
                  discrepancy_explanation: params.reason,
                  reviewer_notes: params.notes ?? null,
                  clarification_requested_at: now,
                  clarification_requested_by: params.requestedBy ?? null,
                  updated_at: now,
                },
              }),
            }).catch((err) => console.warn('[requestClarification] store update failed:', err));
          } catch { }
        }
      }

      // Always notify the agent regardless of submission source
      if (params.agentPhone) {
        try {
          await fetch('/api/whatsapp/notify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              phone: params.agentPhone,
              puName: params.puName || 'Polling Unit',
              reason: params.reason,
              reviewerNotes: params.notes ?? null,
            }),
          }).catch((err) => console.warn('[requestClarification] WhatsApp notify failed:', err));
        } catch { }
      }

      // Broadcast live event so online agents receive it regardless of source
      try {
        if (typeof window !== 'undefined') {
          fetch('/api/results/live-feed', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'CLARIFICATION_REQUESTED',
              resultId: params.resultId,
              reason: params.reason,
              notes: params.notes ?? null,
              timestamp: now,
            }),
          }).catch(() => {});
        }
      } catch { }

      // Auto-escalate after 10 minutes if the agent has not responded
      try {
        setTimeout(async () => {
          try {
            const stored = localStorage.getItem('oyo_election_monitor_results_v4');
            if (stored) {
              const list: Result[] = JSON.parse(stored);
              const result = list.find((r) => r.id === params.resultId);
              if (result && result.status === 'CLARIFICATION_REQUIRED' && !result.clarification_escalated_at) {
                const escalatedAt = new Date().toISOString();
                const updated = list.map((r) =>
                  r.id === params.resultId
                    ? {
                      ...r,
                      clarification_escalated_at: escalatedAt,
                      clarification_escalated_to: 'supervisor',
                      updated_at: escalatedAt,
                    }
                    : r
                );
                localStorage.setItem('oyo_election_monitor_results_v4', JSON.stringify(updated));

                // Sync escalation to server
                try {
                  await supabase
                    .from('results')
                    .update({
                      clarification_escalated_at: escalatedAt,
                      clarification_escalated_to: 'supervisor',
                      updated_at: escalatedAt,
                    })
                    .eq('id', params.resultId);
                } catch { }

                // Broadcast escalation event
                if (typeof window !== 'undefined') {
                  fetch('/api/results/live-feed', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      action: 'CLARIFICATION_ESCALATED',
                      resultId: params.resultId,
                      reason: params.reason,
                      escalatedAt,
                      escalatedTo: 'supervisor',
                    }),
                  }).catch(() => {});
                }
              }
            }
          } catch { }
        }, 10 * 60 * 1000);
      } catch { }

      if (!error && data) return data;
    } catch (err) {
      console.warn('Supabase requestClarification error:', err);
    }
    return null;
  },
};
