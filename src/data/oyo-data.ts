import {
  LGA,
  Ward,
  PollingUnit,
  Party,
  Candidate,
  Profile,
  Report,
  Incident,
  Result,
  Emergency,
  Conversation,
  Message,
  SituationRoomMetrics,
  DemoAccount,
  FederalConstituency,
  ElectionType
} from '@/types';

export type {
  LGA,
  Ward,
  PollingUnit,
  Party,
  Candidate,
  Profile,
  Report,
  Incident,
  Result,
  Emergency,
  Conversation,
  Message,
  SituationRoomMetrics,
  DemoAccount,
  FederalConstituency,
  ElectionType
};

// ============================================================
// 1. OYO STATE 33 LOCAL GOVERNMENT AREAS (3 SENATORIAL DISTRICTS)
// ============================================================

export const OYO_SENATORIAL_DISTRICTS = [
  { id: 'sd-central', name: 'Oyo Central', code: 'OY-C' },
  { id: 'sd-south', name: 'Oyo South', code: 'OY-S' },
  { id: 'sd-north', name: 'Oyo North', code: 'OY-N' },
];

export const OYO_FEDERAL_CONSTITUENCIES: (FederalConstituency & { lga_ids: string[] })[] = [
  { id: 'fc-ibadan-north', state_id: 'oyo', senatorial_district_id: 'sd-south', name: 'Ibadan North', code: 'FC/OY/01', created_at: '2026-01-01', lga_ids: ['lga-ibadan-north'] },
  { id: 'fc-ibadan-ne-se', state_id: 'oyo', senatorial_district_id: 'sd-south', name: 'Ibadan North-East / Ibadan South-East', code: 'FC/OY/02', created_at: '2026-01-01', lga_ids: ['lga-ibadan-ne', 'lga-ibadan-se'] },
  { id: 'fc-ibadan-nw-sw', state_id: 'oyo', senatorial_district_id: 'sd-south', name: 'Ibadan North-West / Ibadan South-West', code: 'FC/OY/03', created_at: '2026-01-01', lga_ids: ['lga-ibadan-nw', 'lga-ibadan-sw'] },
  { id: 'fc-ibarapa-east-ido', state_id: 'oyo', senatorial_district_id: 'sd-south', name: 'Ibarapa East / Ido', code: 'FC/OY/04', created_at: '2026-01-01', lga_ids: ['lga-ibarapa-east', 'lga-ido'] },
  { id: 'fc-ibarapa-central-north', state_id: 'oyo', senatorial_district_id: 'sd-south', name: 'Ibarapa Central / Ibarapa North', code: 'FC/OY/05', created_at: '2026-01-01', lga_ids: ['lga-ibarapa-central', 'lga-ibarapa-north'] },
  { id: 'fc-oluyole', state_id: 'oyo', senatorial_district_id: 'sd-central', name: 'Oluyole', code: 'FC/OY/06', created_at: '2026-01-01', lga_ids: ['lga-oluyole'] },
  { id: 'fc-egbeda-onaara', state_id: 'oyo', senatorial_district_id: 'sd-central', name: 'Egbeda / Ona Ara', code: 'FC/OY/07', created_at: '2026-01-01', lga_ids: ['lga-egbeda', 'lga-ona-ara'] },
  { id: 'fc-akinyele-lagelu', state_id: 'oyo', senatorial_district_id: 'sd-central', name: 'Akinyele / Lagelu', code: 'FC/OY/08', created_at: '2026-01-01', lga_ids: ['lga-akinyele', 'lga-lagelu'] },
  { id: 'fc-afijio-atiba-oyo', state_id: 'oyo', senatorial_district_id: 'sd-central', name: 'Afijio / Atiba / Oyo East / Oyo West', code: 'FC/OY/09', created_at: '2026-01-01', lga_ids: ['lga-afijio', 'lga-atiba', 'lga-oyo-east', 'lga-oyo-west'] },
  { id: 'fc-ogbomoso-surulere', state_id: 'oyo', senatorial_district_id: 'sd-central', name: 'Ogo Oluwa / Surulere', code: 'FC/OY/10', created_at: '2026-01-01', lga_ids: ['lga-ogo-oluwa', 'lga-surulere'] },
  { id: 'fc-ogbomoso-north-south', state_id: 'oyo', senatorial_district_id: 'sd-north', name: 'Ogbomoso North / Ogbomoso South / Oriire', code: 'FC/OY/11', created_at: '2026-01-01', lga_ids: ['lga-ogbomoso-north', 'lga-ogbomoso-south', 'lga-oriire'] },
  { id: 'fc-iseyin-itesiwaju', state_id: 'oyo', senatorial_district_id: 'sd-north', name: 'Iseyin / Itesiwaju / Iwajowa / Kajola', code: 'FC/OY/12', created_at: '2026-01-01', lga_ids: ['lga-iseyin', 'lga-itesiwaju', 'lga-iwajowa', 'lga-kajola'] },
  { id: 'fc-saki', state_id: 'oyo', senatorial_district_id: 'sd-north', name: 'Saki East / Saki West / Atisbo', code: 'FC/OY/13', created_at: '2026-01-01', lga_ids: ['lga-saki-east', 'lga-saki-west', 'lga-atisbo'] },
  { id: 'fc-irepo-olornsogo', state_id: 'oyo', senatorial_district_id: 'sd-north', name: 'Irepo / Olorunsogo / Oorelope', code: 'FC/OY/14', created_at: '2026-01-01', lga_ids: ['lga-irepo', 'lga-olorunsogo', 'lga-oorelope'] },
];

export const OYO_LGAS: LGA[] = [
  // --- Oyo South (9 LGAs) ---
  { id: 'lga-ibadan-north', state_id: 'oyo', senatorial_district_id: 'sd-south', federal_constituency_id: 'fc-ibadan-north', name: 'Ibadan North', code: '30/06', created_at: '2026-01-01' },
  { id: 'lga-ibadan-ne', state_id: 'oyo', senatorial_district_id: 'sd-south', federal_constituency_id: 'fc-ibadan-ne-se', name: 'Ibadan North-East', code: '30/07', created_at: '2026-01-01' },
  { id: 'lga-ibadan-nw', state_id: 'oyo', senatorial_district_id: 'sd-south', federal_constituency_id: 'fc-ibadan-nw-sw', name: 'Ibadan North-West', code: '30/08', created_at: '2026-01-01' },
  { id: 'lga-ibadan-se', state_id: 'oyo', senatorial_district_id: 'sd-south', federal_constituency_id: 'fc-ibadan-ne-se', name: 'Ibadan South-East', code: '30/09', created_at: '2026-01-01' },
  { id: 'lga-ibadan-sw', state_id: 'oyo', senatorial_district_id: 'sd-south', federal_constituency_id: 'fc-ibadan-nw-sw', name: 'Ibadan South-West', code: '30/10', created_at: '2026-01-01' },
  { id: 'lga-ido', state_id: 'oyo', senatorial_district_id: 'sd-south', federal_constituency_id: 'fc-ibarapa-east-ido', name: 'Ido', code: '30/14', created_at: '2026-01-01' },
  { id: 'lga-ibarapa-central', state_id: 'oyo', senatorial_district_id: 'sd-south', federal_constituency_id: 'fc-ibarapa-central-north', name: 'Ibarapa Central', code: '30/11', created_at: '2026-01-01' },
  { id: 'lga-ibarapa-east', state_id: 'oyo', senatorial_district_id: 'sd-south', federal_constituency_id: 'fc-ibarapa-east-ido', name: 'Ibarapa East', code: '30/12', created_at: '2026-01-01' },
  { id: 'lga-ibarapa-north', state_id: 'oyo', senatorial_district_id: 'sd-south', federal_constituency_id: 'fc-ibarapa-central-north', name: 'Ibarapa North', code: '30/13', created_at: '2026-01-01' },

  // --- Oyo Central (11 LGAs) ---
  { id: 'lga-afijio', state_id: 'oyo', senatorial_district_id: 'sd-central', federal_constituency_id: 'fc-afijio-atiba-oyo', name: 'Afijio', code: '30/01', created_at: '2026-01-01' },
  { id: 'lga-akinyele', state_id: 'oyo', senatorial_district_id: 'sd-central', federal_constituency_id: 'fc-akinyele-lagelu', name: 'Akinyele', code: '30/02', created_at: '2026-01-01' },
  { id: 'lga-atiba', state_id: 'oyo', senatorial_district_id: 'sd-central', federal_constituency_id: 'fc-afijio-atiba-oyo', name: 'Atiba', code: '30/03', created_at: '2026-01-01' },
  { id: 'lga-egbeda', state_id: 'oyo', senatorial_district_id: 'sd-central', federal_constituency_id: 'fc-egbeda-onaara', name: 'Egbeda', code: '30/05', created_at: '2026-01-01' },
  { id: 'lga-lagelu', state_id: 'oyo', senatorial_district_id: 'sd-central', federal_constituency_id: 'fc-akinyele-lagelu', name: 'Lagelu', code: '30/20', created_at: '2026-01-01' },
  { id: 'lga-ogo-oluwa', state_id: 'oyo', senatorial_district_id: 'sd-central', federal_constituency_id: 'fc-ogbomoso-surulere', name: 'Ogo Oluwa', code: '30/23', created_at: '2026-01-01' },
  { id: 'lga-oluyole', state_id: 'oyo', senatorial_district_id: 'sd-central', federal_constituency_id: 'fc-oluyole', name: 'Oluyole', code: '30/25', created_at: '2026-01-01' },
  { id: 'lga-ona-ara', state_id: 'oyo', senatorial_district_id: 'sd-central', federal_constituency_id: 'fc-egbeda-onaara', name: 'Ona Ara', code: '30/26', created_at: '2026-01-01' },
  { id: 'lga-oyo-east', state_id: 'oyo', senatorial_district_id: 'sd-central', federal_constituency_id: 'fc-afijio-atiba-oyo', name: 'Oyo East', code: '30/29', created_at: '2026-01-01' },
  { id: 'lga-oyo-west', state_id: 'oyo', senatorial_district_id: 'sd-central', federal_constituency_id: 'fc-afijio-atiba-oyo', name: 'Oyo West', code: '30/30', created_at: '2026-01-01' },
  { id: 'lga-surulere', state_id: 'oyo', senatorial_district_id: 'sd-central', federal_constituency_id: 'fc-ogbomoso-surulere', name: 'Surulere', code: '30/33', created_at: '2026-01-01' },

  // --- Oyo North (13 LGAs) ---
  { id: 'lga-atisbo', state_id: 'oyo', senatorial_district_id: 'sd-north', federal_constituency_id: 'fc-saki', name: 'Atisbo', code: '30/04', created_at: '2026-01-01' },
  { id: 'lga-irepo', state_id: 'oyo', senatorial_district_id: 'sd-north', federal_constituency_id: 'fc-irepo-olornsogo', name: 'Irepo', code: '30/15', created_at: '2026-01-01' },
  { id: 'lga-iseyin', state_id: 'oyo', senatorial_district_id: 'sd-north', federal_constituency_id: 'fc-iseyin-itesiwaju', name: 'Iseyin', code: '30/16', created_at: '2026-01-01' },
  { id: 'lga-itesiwaju', state_id: 'oyo', senatorial_district_id: 'sd-north', federal_constituency_id: 'fc-iseyin-itesiwaju', name: 'Itesiwaju', code: '30/17', created_at: '2026-01-01' },
  { id: 'lga-iwajowa', state_id: 'oyo', senatorial_district_id: 'sd-north', federal_constituency_id: 'fc-iseyin-itesiwaju', name: 'Iwajowa', code: '30/18', created_at: '2026-01-01' },
  { id: 'lga-kajola', state_id: 'oyo', senatorial_district_id: 'sd-north', federal_constituency_id: 'fc-iseyin-itesiwaju', name: 'Kajola', code: '30/19', created_at: '2026-01-01' },
  { id: 'lga-ogbomoso-north', state_id: 'oyo', senatorial_district_id: 'sd-north', federal_constituency_id: 'fc-ogbomoso-north-south', name: 'Ogbomoso North', code: '30/21', created_at: '2026-01-01' },
  { id: 'lga-ogbomoso-south', state_id: 'oyo', senatorial_district_id: 'sd-north', federal_constituency_id: 'fc-ogbomoso-north-south', name: 'Ogbomoso South', code: '30/22', created_at: '2026-01-01' },
  { id: 'lga-olorunsogo', state_id: 'oyo', senatorial_district_id: 'sd-north', federal_constituency_id: 'fc-irepo-olornsogo', name: 'Olorunsogo', code: '30/24', created_at: '2026-01-01' },
  { id: 'lga-oorelope', state_id: 'oyo', senatorial_district_id: 'sd-north', federal_constituency_id: 'fc-irepo-olornsogo', name: 'Oorelope', code: '30/27', created_at: '2026-01-01' },
  { id: 'lga-oriire', state_id: 'oyo', senatorial_district_id: 'sd-north', federal_constituency_id: 'fc-ogbomoso-north-south', name: 'Oriire', code: '30/28', created_at: '2026-01-01' },
  { id: 'lga-saki-east', state_id: 'oyo', senatorial_district_id: 'sd-north', federal_constituency_id: 'fc-saki', name: 'Saki East', code: '30/31', created_at: '2026-01-01' },
  { id: 'lga-saki-west', state_id: 'oyo', senatorial_district_id: 'sd-north', federal_constituency_id: 'fc-saki', name: 'Saki West', code: '30/32', created_at: '2026-01-01' },
].sort((a, b) => a.code.localeCompare(b.code)); // every page lists LGAs in INEC code order

/** Preselected LGA on staff screens when none is assigned. */
export const DEFAULT_LGA: LGA = OYO_LGAS.find((l) => l.id === 'lga-ibadan-north')!;

// Complete Authoritative INEC Wards across all 33 Oyo State LGAs (351 Wards)
// and Polling Units (6,390 Polling Units) sourced from Supabase & oyo-hierarchy
import { ALL_OYO_WARDS, ALL_OYO_POLLING_UNITS } from './oyo-hierarchy';
export const OYO_WARDS: Ward[] = ALL_OYO_WARDS;
export const OYO_POLLING_UNITS: PollingUnit[] = ALL_OYO_POLLING_UNITS;

// ============================================================
// 2. PARTIES & CANDIDATES (Neutral representation)
// ============================================================

export const MOCK_PARTIES: Party[] = [
  { id: 'party-apm', name: "Allied Peoples Movement", abbreviation: "APM", logo_url: null, colour: "#1e40af", is_active: true, created_at: '2026-01-01' },
  { id: 'party-apc', name: "All Progressives Congress", abbreviation: "APC", logo_url: null, colour: "#0284c7", is_active: true, created_at: '2026-01-01' },
  { id: 'party-pdp', name: "Peoples Democratic Party", abbreviation: "PDP", logo_url: null, colour: "#15803d", is_active: true, created_at: '2026-01-01' },
  { id: 'party-a', name: "Accord", abbreviation: "A", logo_url: null, colour: "#d97706", is_active: true, created_at: '2026-01-01' },
  { id: 'party-accord', name: "Accord", abbreviation: "A", logo_url: null, colour: "#d97706", is_active: true, created_at: '2026-01-01' },
  { id: 'party-lp', name: "Labour Party", abbreviation: "LP", logo_url: null, colour: "#dc2626", is_active: true, created_at: '2026-01-01' },
  { id: 'party-adc', name: "African Democratic Congress", abbreviation: "ADC", logo_url: null, colour: "#0891b2", is_active: true, created_at: '2026-01-01' },
  { id: 'party-adp', name: "Action Democratic Party", abbreviation: "ADP", logo_url: null, colour: "#4a148c", is_active: true, created_at: '2026-01-01' },
  { id: 'party-apga', name: "All Progressives Grand Alliance", abbreviation: "APGA", logo_url: null, colour: "#2e7d32", is_active: true, created_at: '2026-01-01' },
  { id: 'party-aac', name: "African Action Congress", abbreviation: "AAC", logo_url: null, colour: "#d32f2f", is_active: true, created_at: '2026-01-01' },
  { id: 'party-app', name: "Action Peoples Party", abbreviation: "APP", logo_url: null, colour: "#6a1b9a", is_active: true, created_at: '2026-01-01' },
  { id: 'party-sdp', name: "Social Democratic Party", abbreviation: "SDP", logo_url: null, colour: "#ea580c", is_active: true, created_at: '2026-01-01' },
  { id: 'party-nnpp', name: "New Nigeria Peoples Party", abbreviation: "NNPP", logo_url: null, colour: "#7c3aed", is_active: true, created_at: '2026-01-01' },
  { id: 'party-prp', name: "Peoples Redemption Party", abbreviation: "PRP", logo_url: null, colour: "#c62828", is_active: true, created_at: '2026-01-01' },
  { id: 'party-ypp', name: "Young Progressives Party", abbreviation: "YPP", logo_url: null, colour: "#f57c00", is_active: true, created_at: '2026-01-01' },
  { id: 'party-zlp', name: "Zenith Labour Party", abbreviation: "ZLP", logo_url: null, colour: "#37474f", is_active: true, created_at: '2026-01-01' },
  { id: 'party-aa', name: "Action Alliance", abbreviation: "AA", logo_url: null, colour: "#e11d48", is_active: true, created_at: '2026-01-01' },
  { id: 'party-ndc', name: "National Democratic Congress", abbreviation: "NDC", logo_url: null, colour: "#0d9488", is_active: true, created_at: '2026-01-01' },
  { id: 'party-ndp', name: "National Democratic Party", abbreviation: "NDP", logo_url: null, colour: "#ca8a04", is_active: true, created_at: '2026-01-01' },
  { id: 'party-nrm', name: "National Rescue Movement", abbreviation: "NRM", logo_url: null, colour: "#9333ea", is_active: true, created_at: '2026-01-01' },
];

// ------------------------------------------------------------
// INEC Delimitation Search & Electoral Hierarchy Helpers
// ------------------------------------------------------------
export function searchInecPollingUnits(query: string): PollingUnit[] {
  if (!query || !query.trim()) return OYO_POLLING_UNITS.slice(0, 10);
  const q = query.toLowerCase().trim();
  return OYO_POLLING_UNITS.filter((pu) => {
    const lga = OYO_LGAS.find((l) => l.id === pu.lga_id)?.name.toLowerCase() || '';
    const ward = OYO_WARDS.find((w) => w.id === pu.ward_id)?.name.toLowerCase() || '';
    return (
      pu.name.toLowerCase().includes(q) ||
      Boolean(pu.code?.toLowerCase().includes(q)) ||
      Boolean(pu.delimitation_code?.toLowerCase().includes(q)) ||
      lga.includes(q) ||
      ward.includes(q)
    );
  });
}

export function getWardsForLga(lgaId: string): Ward[] {
  return OYO_WARDS.filter((ward) => ward.lga_id === lgaId);
}

export function getPollingUnitsForWard(wardId: string): PollingUnit[] {
  return OYO_POLLING_UNITS.filter((pu) => pu.ward_id === wardId);
}

export function getPollingUnitsForLga(lgaId: string): PollingUnit[] {
  return OYO_POLLING_UNITS.filter((pu) => pu.lga_id === lgaId);
}

export function getHierarchyForPollingUnit(puId: string) {
  const pu = OYO_POLLING_UNITS.find((p) => p.id === puId);
  if (!pu) return null;
  const ward = OYO_WARDS.find((w) => w.id === pu.ward_id);
  const lga = OYO_LGAS.find((l) => l.id === pu.lga_id);
  const fc = OYO_FEDERAL_CONSTITUENCIES.find((f) => f.id === pu.federal_constituency_id);
  const sd = OYO_SENATORIAL_DISTRICTS.find((s) => s.id === pu.senatorial_district_id);
  return { pu, ward, lga, fc, sd };
}

// Active assigned polling unit for demo field agent
// LGA Status rollup for Situation Room 33-LGA table & Map views
export interface LGAStatusRow {
  lga: LGA;
  total_pus: number;
  covered_pus: number;
  active_agents: number;
  checked_in: number;
  incidents_count: number;
  emergencies_count: number;
  results_received: number;
  verified_results: number;
  turnout_rate: string;
  status: 'OPTIMAL' | 'ATTENTION' | 'CRITICAL';
  leading_party: 'APM' | 'APC' | 'PDP' | 'A';
  leading_candidate: string;
  apm_votes: number;
  apc_votes: number;
  pdp_votes: number;
  accord_votes: number;
  lp_votes: number;
  total_valid_votes: number;
  rejected_votes: number;
  registered_voters: number;
  accredited_voters: number;
  collation_status: string;
}

export const MOCK_LGA_STATUS_ROWS: LGAStatusRow[] = OYO_LGAS.map((lga) => {
  return {
    lga,
    total_pus: 0,
    covered_pus: 0,
    active_agents: 0,
    checked_in: 0,
    incidents_count: 0,
    emergencies_count: 0,
    results_received: 0,
    verified_results: 0,
    turnout_rate: '0.0%',
    status: 'OPTIMAL' as const,
    leading_party: 'AWAITING' as any,
    leading_candidate: 'Awaiting returns',
    apm_votes: 0,
    apc_votes: 0,
    pdp_votes: 0,
    accord_votes: 0,
    lp_votes: 0,
    total_valid_votes: 0,
    rejected_votes: 0,
    registered_voters: 0,
    accredited_voters: 0,
    collation_status: 'AWAITING RETURNS',
  };
});

// ============================================================
// CONTENT MANAGEMENT SYSTEM (CMS) — DEFAULT TEXT COPY
// ============================================================

export interface SiteContent {
  // Brand & Media (CMS)
  siteLogoUrl: string;
  siteFaviconUrl: string;
  heroBannerImageUrl: string;
  situationRoomBadgeUrl: string;
  footerLogoUrl: string;

  // Hero Section
  heroBadge: string;
  heroHeadline: string;
  heroSubheadline: string;
  heroPrimaryCtaText: string;
  heroSecondaryCtaText: string;
  heroStatusTicker: string;
  heroMarqueeAlert: string;

  // Announcements
  breakingNewsEnabled: boolean;
  breakingNewsText: string;

  // Internal Audit & Verification
  auditNoticeTitle: string;
  auditNoticeBody: string;
  methodologyTitle: string;
  methodologyDescription: string;
  inecDeclarationDisclaimer: string;

  // Results Page Copy
  resultsPageTitle: string;
  resultsPageSubtitle: string;
  candidateStandingsTitle: string;
  marginExplanation: string;

  // Contact & Organization Info
  sentinelOrgName: string;
  sentinelHotline: string;
  whistleblowerEmail: string;
  collationCenterAddress: string;
  footerCopy: string;
}

export const DEFAULT_SITE_CONTENT: SiteContent = {
  // Media Assets (Migrated to Cloudinary CDN)
  siteLogoUrl: 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792485481/oyo_election_monitor/oyo_sentinel_logo.png',
  siteFaviconUrl: 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792485481/oyo_election_monitor/oyo_sentinel_logo.png',
  heroBannerImageUrl: 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792485482/oyo_election_monitor/oyo_hero_map_banner.png',
  situationRoomBadgeUrl: 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792485481/oyo_election_monitor/oyo_sentinel_logo.png',
  footerLogoUrl: 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792485481/oyo_election_monitor/oyo_sentinel_logo.png',

  heroBadge: '2027 GENERAL ELECTIONS • CITIZEN MONITORING PLATFORM',
  heroHeadline: 'Oyo State Election Monitoring & Verification Platform',
  heroSubheadline: 'Independent, evidence-backed election monitoring, observation, and verification platform for Oyo State.',
  heroPrimaryCtaText: 'Explore Verified Live Results',
  heroSecondaryCtaText: 'Open Situation Room Portal',
  heroStatusTicker: '33 LGAs Reporting • 6,390 Polling Units Monitored Live',
  heroMarqueeAlert: 'Live Collation Ingestion Active: Real-time Form EC8A result sheets verified through dual-desk audit across all 33 Local Government Areas.',

  breakingNewsEnabled: true,
  breakingNewsText: 'ELECTION DAY ADVISORY: Collation is proceeding peacefully across all 33 Oyo State LGAs. Arithmetic checks and photo audits are active on all incoming Form EC8A uploads.',

  auditNoticeTitle: 'Citizen Observation & Audit Standard',
  auditNoticeBody: 'Unlike partisan or unverified social media claims, this platform provides clear photographic Form EC8A evidence submitted by accredited field observers. We publish verified observer tallies and transparent audits. Official declaration of winners remains the constitutional mandate of the Independent National Electoral Commission (INEC).',
  methodologyTitle: 'Dual-Layer Photographic Verification Standard',
  methodologyDescription: 'Every polling unit submission requires GPS-tagged on-site photo capture of Form EC8A, automated voter accreditation reconciliation, and observer sign-off.',
  inecDeclarationDisclaimer: 'Observer-collated independent tally. INEC remains the sole constitutional authority to declare official winners.',

  resultsPageTitle: 'Oyo State 2027 General Elections Results Ledger',
  resultsPageSubtitle: 'Live verified returns, voter accreditation tracking, and photographic Form EC8A inspection for all 33 Local Government Areas.',
  candidateStandingsTitle: 'Official Candidate Standings & Certified Tallies',
  marginExplanation: 'Verified votes reflect only polling units with confirmed, stamped, and cross-signed Form EC8A sheets.',

  sentinelOrgName: 'Oyo State Election Monitoring & Verification Platform',
  sentinelHotline: '+234 (0) 201 888 2027',
  whistleblowerEmail: 'evidence@oyoelectionmonitor.org',
  collationCenterAddress: 'State Collation Observation Hub, Agodi GRA, Ibadan, Oyo State, Nigeria',
  footerCopy: '© 2027 Oyo State Election Monitoring & Verification Platform. Dedicated to electoral integrity, transparent democracy, and verifiable citizen governance.',
};

// ============================================================
// 6. PUBLIC ELECTION CATALOG (EXCLUSIVELY OYO STATE)
// ============================================================

export interface PublicElectionEvent {
  id: string;
  name: string;
  type: ElectionType;
  scope: string;
  constituencyCode?: string;
  date: string;
  isoDate?: string;
  status: 'ACTIVE' | 'CONFIGURED' | 'COMPLETED';
  isLive: boolean;
  totalEligiblePUs: number;
  pusReporting: number;
  coveragePercentage: number;
  organisationVerifiedResults: number;
  underReviewCount: number;
  openDiscrepancies: number;
  lastUpdated: string;
  description: string;
  candidatesCount: number;
  isDeclared?: boolean;
  declaredAt?: string;
  declaredWinnerName?: string;
}

export const PUBLIC_ELECTIONS: PublicElectionEvent[] = [
  {
    id: 'elec-oyo-gov-2027',
    name: 'Oyo State Governorship Election 2027',
    type: 'GOVERNORSHIP',
    scope: 'Statewide (33 LGAs)',
    constituencyCode: 'ST/30/GOV',
    date: 'Saturday, 6 February 2027',
    isoDate: '2027-02-06T08:00:00Z',
    status: 'ACTIVE',
    isLive: true,
    totalEligiblePUs: 6390,
    pusReporting: 0,
    coveragePercentage: 0,
    organisationVerifiedResults: 0,
    underReviewCount: 0,
    openDiscrepancies: 0,
    lastUpdated: 'Awaiting returns',
    description: 'Executive office of the Governor of Oyo State across all 33 Local Government Areas and 351 Wards.',
    candidatesCount: 16,
  },
  {
    id: 'elec-oyo-lg-ibadan-north-2027',
    name: 'Ibadan North Local Government Election',
    type: 'LOCAL_GOVERNMENT_CHAIRMANSHIP',
    scope: 'Ibadan North LGA',
    constituencyCode: '30/06',
    date: 'Tuesday, 29 December 2026',
    isoDate: '2026-12-29T08:00:00Z',
    status: 'ACTIVE',
    isLive: true,
    totalEligiblePUs: 512,
    pusReporting: 0,
    coveragePercentage: 0,
    organisationVerifiedResults: 0,
    underReviewCount: 0,
    openDiscrepancies: 0,
    lastUpdated: 'Awaiting returns',
    description: 'Local Government Council Chairmanship & Councillorship election in Ibadan North LGA.',
    candidatesCount: 19,
  },
  {
    id: 'elec-oyo-lg-saki-east-2027',
    name: 'Saki East Local Government Election',
    type: 'LOCAL_GOVERNMENT_CHAIRMANSHIP',
    scope: 'Saki East LGA',
    constituencyCode: '30/31',
    date: 'Tuesday, 29 December 2026',
    isoDate: '2026-12-29T08:00:00Z',
    status: 'ACTIVE',
    isLive: true,
    totalEligiblePUs: 105,
    pusReporting: 0,
    coveragePercentage: 0,
    organisationVerifiedResults: 0,
    underReviewCount: 0,
    openDiscrepancies: 0,
    lastUpdated: 'Awaiting returns',
    description: 'Local Government Council Chairmanship & Councillorship election in Saki East LGA.',
    candidatesCount: 19,
  },
];

/**
 * Reduces any stored or remote election list to the three official elections.
 * Identity, date and polling unit scope come from the catalog above; only the
 * editable and declaration fields are taken from the stored record.
 */
export function normalizeElections(
  stored: PublicElectionEvent[] | null | undefined
): PublicElectionEvent[] {
  return PUBLIC_ELECTIONS.map((official) => {
    const record = Array.isArray(stored) ? stored.find((e) => e?.id === official.id) : undefined;
    if (!record) return official;
    return {
      ...official,
      name: record.name || official.name,
      description: record.description || official.description,
      status: record.status || official.status,
      isLive: record.isLive ?? official.isLive,
      pusReporting: record.pusReporting ?? official.pusReporting,
      coveragePercentage: record.coveragePercentage ?? official.coveragePercentage,
      isDeclared: record.isDeclared,
      declaredAt: record.declaredAt,
      declaredWinnerName: record.declaredWinnerName,
    };
  });
}

// ============================================================
// 8. CANDIDATE STANDINGS DATA (NEUTRAL, UNBIASED)
// ============================================================

export type { CandidateStanding } from './authoritative-candidates';
export {
  AUTHORITATIVE_PARTIES,
  GUBERNATORIAL_CANDIDATES,
  LGA_PARTY_STANDINGS,
  ELECTION_CANDIDATES_MAP,
  getCandidatesForElectionType,
  resolvePartyAndCandidate,
  normalizePartyAcronym,
} from './authoritative-candidates';

// ============================================================
// 9. VERIFICATION METHODOLOGY STAGES
// ============================================================

export interface VerificationStage {
  step: number;
  name: string;
  shortTitle: string;
  leadIcon: string;
  actor: string;
  description: string;
  technicalRule: string;
  transparencyArtifact: string;
}

export const VERIFICATION_STAGES: VerificationStage[] = [
  {
    step: 1,
    name: 'Field Observation & Submission',
    shortTitle: 'Field Reporting',
    leadIcon: 'IconUsers',
    actor: 'Accredited Field Observers',
    description: 'Biometrically accredited civil society observers stationed at designated Oyo State polling units submit arrival confirmation, voting opening, accreditation data, and final vote counts.',
    technicalRule: 'Submissions require cryptographic device binding, latitude/longitude boundary checks against INEC GIS boundaries, and immutable local timestamps.',
    transparencyArtifact: 'Observer check-in audit token and initial polling unit status.',
  },
  {
    step: 2,
    name: 'Evidence Capture & Document Ingestion',
    shortTitle: 'Evidence Capture',
    leadIcon: 'IconFileText',
    actor: 'High-Resolution Optical Ingestion',
    description: 'Observers upload clear, full-frame photographs of the official INEC Form EC8A (Polling Unit Result Sheet) alongside photos of the BVAS accreditation screen before vacating the unit.',
    technicalRule: 'Image integrity checks verify minimum resolution, correct document orientation, INEC official stamp clarity, and presiding officer signature presence.',
    transparencyArtifact: 'Redacted high-resolution Form EC8A image for public ledger view.',
  },
  {
    step: 3,
    name: 'Automated Arithmetic & OCR Audit',
    shortTitle: 'System Audit',
    leadIcon: 'IconShield',
    actor: 'Automated Verification Engine',
    description: 'The platform independently computes whether the mathematical formula holds true across every submitted entry.',
    technicalRule: 'Formula rule: Valid Votes + Rejected Votes = Total Votes Cast <= Accredited Voters <= Registered Voters. Any violation flags an automatic discrepancy.',
    transparencyArtifact: 'Automated arithmetic pass/fail check log attached to record.',
  },
  {
    step: 4,
    name: 'Double-Blind Review & Reconciliation',
    shortTitle: 'Human Review',
    leadIcon: 'IconEye',
    actor: 'Situation Room Legal & Verification Desk',
    description: 'Independent reviewers in the Situation Room cross-examine submissions against multi-agent records and parallel observers. Conflicting submissions are never averaged.',
    technicalRule: 'Discrepancy protocol requires dual reviewer sign-off. Conflicting agent figures are placed in public quarantine with an explicit review notice.',
    transparencyArtifact: 'Reviewer identification token, review rationale, and revision history.',
  },
  {
    step: 5,
    name: 'Public Ledger Publication & Verification Status',
    shortTitle: 'Public Release',
    leadIcon: 'IconCheckCircle',
    actor: 'Public Information Feed',
    description: 'Approved records are published to the open results portal with clear verification badges. Official declarations are clearly sourced when formally certified by INEC.',
    technicalRule: 'Zero results are classified as official declarations without certified Collation Officer documentation and exact statutory citations.',
    transparencyArtifact: 'Open public result sheet viewable with audit trail.',
  },
];

// ============================================================
// 10. FREQUENTLY ASKED QUESTIONS (FAQS)
// ============================================================

export interface FaqItem {
  id: string;
  question: string;
  category: 'general' | 'methodology' | 'data';
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-1',
    category: 'general',
    question: 'What is the Oyo State Independent Election Monitoring Platform?',
    answer: 'It is a non-partisan, evidence-first digital election observation and verification infrastructure established by accredited civil society organisations. Its sole objective is to provide citizens, media, and civil society with transparent, verifiable election monitoring data across Oyo State.',
  },
  {
    id: 'faq-2',
    category: 'general',
    question: 'Is this an official INEC platform?',
    answer: 'No. This platform is operated independently by accredited civil society observers. The Independent National Electoral Commission (INEC) is the sole statutory constitutional body empowered to administer Nigerian elections and declare official winners. Our platform provides independent verification, observation coverage, and public scrutiny of published polling unit returns.',
  },
  {
    id: 'faq-3',
    category: 'methodology',
    question: 'How are field reports and vote figures collected?',
    answer: 'Accredited observers deployed across polling units in Oyo State record observations in real time using a secure, offline-first mobile application. Once counting concludes at the polling unit, observers capture the officially signed Form EC8A and enter the transcribed figures on-site.',
  },
  {
    id: 'faq-4',
    category: 'methodology',
    question: 'How are reported figures verified for mathematical accuracy?',
    answer: 'Every submitted report is checked by an automated validation engine that tests whether Valid Votes + Rejected Votes = Total Votes Cast, and whether Total Votes Cast does not exceed Accredited Voters recorded on the BVAS. If an arithmetic error or document inconsistency is detected, the submission is immediately routed to the review queue with an automated discrepancy flag.',
  },
  {
    id: 'faq-5',
    category: 'methodology',
    question: 'What does "Organisation-Verified" mean on a result card?',
    answer: '"Organisation-Verified" indicates that an accredited observer\'s report has undergone two-tier verification: automated mathematical cross-validation and scrutiny by the Situation Room review desk against the photographed Form EC8A sheet. It reflects civil society verification, distinct from an official INEC declaration.',
  },
  {
    id: 'faq-6',
    category: 'methodology',
    question: 'Why might a polling unit result be marked "Under Review"?',
    answer: 'A result is marked "Under Review" if the uploaded Form EC8A image is partially illegible, if mathematical totals do not balance, or if multiple field observers submitted differing tallies. Disputed records are quarantined and investigated by senior supervisors rather than silently averaged.',
  },
  {
    id: 'faq-7',
    category: 'data',
    question: 'What does "Reporting Coverage" mean?',
    answer: 'Reporting Coverage represents the exact ratio of distinct eligible polling units with at least one qualifying report received, divided by the total number of eligible polling units in that election scope (e.g. 4,032 reporting units out of 6,390 total units = 84.3% coverage). The numerator never exceeds the denominator.',
  },
  {
    id: 'faq-8',
    category: 'data',
    question: 'How can citizens inspect supporting evidence for published results?',
    answer: 'Visitors can click on any polling unit in the Results Explorer to view the digital audit drawer. Where public disclosure is permitted, this drawer displays the high-resolution photo of the official Form EC8A result sheet co-signed by party agents.',
  },
  {
    id: 'faq-9',
    category: 'methodology',
    question: 'How are corrections and revisions handled?',
    answer: 'All changes to a result record create an append-only revision entry. The platform never overwrites historical data silently. Each revision records the exact timestamp, the reason for the correction, the reviewer who authorized it, and links back to the original source evidence.',
  },
  {
    id: 'faq-10',
    category: 'data',
    question: 'How is sensitive personal information protected?',
    answer: 'The public platform displays only public election returns, polling unit codes, and accredited observer organizational IDs. Observers\' personal phone numbers, biometric hashes, private device tokens, and internal security dispatches are strictly redacted and never exposed to the public internet.',
  },
];


