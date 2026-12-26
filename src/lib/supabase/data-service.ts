import { createClient } from './client';
import {
  PublicElectionEvent,
  CandidateStanding,
  Party,
  SiteContent,
  DemoAccount,
  DEFAULT_SITE_CONTENT,
  OYO_LGAS,
  OYO_WARDS,
} from '@/data/oyo-data';
import {
  Ward,
  PollingUnit,
  LGA,
} from '@/types';
import { GOVERNORSHIP_ELECTION_ID } from '@/lib/results/active-election';
import { updateResultOnServer } from '@/lib/results/results-api';

const supabase = createClient();

// LGA and ward codes always come from the bundled INEC list, so they match the polling unit codes
const INEC_CODES = new Map([...OYO_LGAS, ...OYO_WARDS].map((row) => [row.id, row.code]));
const withInecCode = <T extends { id: string; code: string | null }>(row: T): T => ({
  ...row,
  code: INEC_CODES.get(row.id) ?? row.code,
});
const byCode = (a: { code: string | null }, b: { code: string | null }) => (a.code ?? '').localeCompare(b.code ?? '');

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
        const elecId = c.election_id || GOVERNORSHIP_ELECTION_ID;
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

  /** Returns an error message, or null when saved. */
  async postUserAction(body: Record<string, unknown>): Promise<{ error: string | null; needsReplace?: boolean }> {
    try {
      const res = await fetch('/api/users/store', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) return { error: null };
      const json = await res.json().catch(() => ({}));
      return { error: json.error || 'The account could not be saved.', needsReplace: json.needsReplace };
    } catch {
      return { error: 'No connection. Please try again.' };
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
      return (data as LGA[]).map(withInecCode).sort(byCode);
    } catch (err) {
      console.warn('Supabase fetchLGAs error:', err);
      return null;
    }
  },

  async fetchWards(lgaId?: string): Promise<Ward[] | null> {
    try {
      let query = supabase.from('wards').select('*').order('code', { ascending: true });
      if (lgaId && lgaId !== 'all') {
        query = query.eq('lga_id', lgaId);
      }
      const { data, error } = await query;
      if (error || !data || data.length === 0) return null;
      return (data as Ward[]).map(withInecCode).sort(byCode);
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
  // ============================================================
  // CLARIFICATION WORKFLOW
  // ============================================================
  /** `error` if the request was not saved; `alertProblem` if it was, but the agent got no WhatsApp alert. */
  async requestClarification(params: {
    resultId: string;
    reason: string;
    notes?: string | null;
  }): Promise<{ error: string | null; alertProblem: string | null }> {
    const { error } = await updateResultOnServer(params.resultId, {
      status: 'CLARIFICATION_REQUIRED',
      has_mathematical_discrepancy: true,
      discrepancy_explanation: params.reason,
      reviewer_notes: params.notes ?? null,
      clarification_requested_at: new Date().toISOString(),
    });
    if (error) return { error, alertProblem: null };

    let alertProblem: string | null = null;
    try {
      const res = await fetch('/api/whatsapp/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resultId: params.resultId }),
      });
      if (!res.ok) alertProblem = (await res.json().catch(() => null))?.error || 'The WhatsApp alert was not sent. Please call the agent.';
    } catch {
      alertProblem = 'The WhatsApp alert was not sent. Please call the agent.';
    }

    // Escalate to the supervisor if the agent has not responded after 10 minutes
    setTimeout(() => {
      updateResultOnServer(params.resultId, {
        clarification_escalated_at: new Date().toISOString(),
        clarification_escalated_to: 'supervisor',
      });
    }, 10 * 60 * 1000);
    return { error: null, alertProblem };
  },
};
