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
} from '@/data/oyo-data';
import { Ward, PollingUnit, LGA, FederalConstituency, SenatorialDistrict, Message, IncidentCategory, IncidentSeverity } from '@/types';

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
        totalEligiblePUs: e.total_eligible_pus || 4783,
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
        const elecId = c.election_id || 'elec-oyo-gov-2027';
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
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: true });

      if (error || !data || data.length === 0) {
        return null;
      }

      return data.map((p: any) => ({
        id: p.id,
        organisation_id: p.organisation_id || 'org-oyo-lead',
        email: p.email,
        phone: p.phone || '',
        name: p.full_name || p.name || 'User',
        full_name: p.full_name || p.name || 'User',
        title: p.title || `${p.role || 'Field'} Officer`,
        role: p.role,
        password: p.password || 'password123',
        jurisdiction: p.jurisdiction || 'Oyo State',
        avatarInitials: p.avatar_initials || (p.full_name ? p.full_name.substring(0, 2).toUpperCase() : 'OY'),
        deviceInfo: p.device_info || 'Mobile Android / PWA',
        allowedCapabilities: p.allowed_capabilities || [],
        restrictedCapabilities: p.restricted_capabilities || [],
        primaryTab: p.primary_tab || 'situation-room',
        accessibleTabs: p.accessible_tabs || ['situation-room'],
        account_status: p.account_status || 'ACTIVE',
        avatar_url: p.avatar_url,
        is_online: p.is_online ?? true,
        assigned_lga_id: p.assigned_lga_id || 'lga-ibadan-north',
        assigned_ward_id: p.assigned_ward_id,
        assigned_polling_unit_id: p.assigned_polling_unit_id,
        created_at: p.created_at || '2026-01-10',
        updated_at: p.updated_at || '2026-10-07',
      }));
    } catch (err) {
      console.warn('Supabase fetchUsers fallback:', err);
      return null;
    }
  },

  async saveUser(user: DemoAccount): Promise<boolean> {
    try {
      const { error } = await supabase.from('profiles').upsert({
        id: user.id,
        email: user.email,
        phone: user.phone,
        full_name: user.full_name || user.name,
        role: user.role,
        account_status: user.account_status || 'ACTIVE',
        assigned_lga_id: user.assigned_lga_id || null,
        assigned_ward_id: user.assigned_ward_id || null,
        assigned_polling_unit_id: user.assigned_polling_unit_id || null,
        updated_at: new Date().toISOString(),
      });
      return !error;
    } catch (err) {
      console.warn('Supabase saveUser error:', err);
      return false;
    }
  },

  async deleteUser(userId: string): Promise<boolean> {
    try {
      const { error } = await supabase.from('profiles').delete().eq('id', userId);
      return !error;
    } catch (err) {
      console.warn('Supabase deleteUser error:', err);
      return false;
    }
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
      const targetLimit = params?.limit || 5000;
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
      if (error || !data) {
        // Fallback to locally stored active conversation if table not yet populated
        if (typeof window !== 'undefined') {
          const stored = localStorage.getItem(`oyo_chat_${conversationId || 'default'}`);
          if (stored) {
            try { return JSON.parse(stored); } catch {}
          }
        }
        return [];
      }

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
    } catch (err) {
      console.warn('Supabase fetchMessages error:', err);
      return [];
    }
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
      } catch {}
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
  // FORM EC8A RESULTS SUBMISSION PERSISTENCE
  // ============================================================
  async submitResult(resultData: {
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
  }): Promise<any> {
    try {
      const { data, error } = await supabase.from('results').upsert({
        polling_unit_id: resultData.polling_unit_id,
        accredited_voters: resultData.accredited_voters,
        valid_votes: resultData.valid_votes,
        invalid_votes: resultData.invalid_votes,
        total_votes_cast: resultData.total_votes_cast,
        result_sheet_url: resultData.result_sheet_url,
        selfie_url: resultData.selfie_url,
        morning_selfie_url: resultData.morning_selfie_url,
        status: 'SUBMITTED',
        verification_level: 'AGENT_REPORTED',
        updated_at: new Date().toISOString(),
      }, { onConflict: 'polling_unit_id' }).select().single();

      if (!error && data) return data;
    } catch (err) {
      console.warn('Supabase submitResult error:', err);
    }
    return null;
  },
};
