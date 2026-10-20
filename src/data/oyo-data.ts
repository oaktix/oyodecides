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
  { id: 'lga-ibadan-north', state_id: 'oyo', senatorial_district_id: 'sd-south', federal_constituency_id: 'fc-ibadan-north', name: 'Ibadan North', code: 'OY/01', created_at: '2026-01-01' },
  { id: 'lga-ibadan-ne', state_id: 'oyo', senatorial_district_id: 'sd-south', federal_constituency_id: 'fc-ibadan-ne-se', name: 'Ibadan North-East', code: 'OY/02', created_at: '2026-01-01' },
  { id: 'lga-ibadan-nw', state_id: 'oyo', senatorial_district_id: 'sd-south', federal_constituency_id: 'fc-ibadan-nw-sw', name: 'Ibadan North-West', code: 'OY/03', created_at: '2026-01-01' },
  { id: 'lga-ibadan-se', state_id: 'oyo', senatorial_district_id: 'sd-south', federal_constituency_id: 'fc-ibadan-ne-se', name: 'Ibadan South-East', code: 'OY/04', created_at: '2026-01-01' },
  { id: 'lga-ibadan-sw', state_id: 'oyo', senatorial_district_id: 'sd-south', federal_constituency_id: 'fc-ibadan-nw-sw', name: 'Ibadan South-West', code: 'OY/05', created_at: '2026-01-01' },
  { id: 'lga-ido', state_id: 'oyo', senatorial_district_id: 'sd-south', federal_constituency_id: 'fc-ibarapa-east-ido', name: 'Ido', code: 'OY/06', created_at: '2026-01-01' },
  { id: 'lga-ibarapa-central', state_id: 'oyo', senatorial_district_id: 'sd-south', federal_constituency_id: 'fc-ibarapa-central-north', name: 'Ibarapa Central', code: 'OY/07', created_at: '2026-01-01' },
  { id: 'lga-ibarapa-east', state_id: 'oyo', senatorial_district_id: 'sd-south', federal_constituency_id: 'fc-ibarapa-east-ido', name: 'Ibarapa East', code: 'OY/08', created_at: '2026-01-01' },
  { id: 'lga-ibarapa-north', state_id: 'oyo', senatorial_district_id: 'sd-south', federal_constituency_id: 'fc-ibarapa-central-north', name: 'Ibarapa North', code: 'OY/09', created_at: '2026-01-01' },

  // --- Oyo Central (11 LGAs) ---
  { id: 'lga-afijio', state_id: 'oyo', senatorial_district_id: 'sd-central', federal_constituency_id: 'fc-afijio-atiba-oyo', name: 'Afijio', code: 'OY/10', created_at: '2026-01-01' },
  { id: 'lga-akinyele', state_id: 'oyo', senatorial_district_id: 'sd-central', federal_constituency_id: 'fc-akinyele-lagelu', name: 'Akinyele', code: 'OY/11', created_at: '2026-01-01' },
  { id: 'lga-atiba', state_id: 'oyo', senatorial_district_id: 'sd-central', federal_constituency_id: 'fc-afijio-atiba-oyo', name: 'Atiba', code: 'OY/12', created_at: '2026-01-01' },
  { id: 'lga-egbeda', state_id: 'oyo', senatorial_district_id: 'sd-central', federal_constituency_id: 'fc-egbeda-onaara', name: 'Egbeda', code: 'OY/13', created_at: '2026-01-01' },
  { id: 'lga-lagelu', state_id: 'oyo', senatorial_district_id: 'sd-central', federal_constituency_id: 'fc-akinyele-lagelu', name: 'Lagelu', code: 'OY/14', created_at: '2026-01-01' },
  { id: 'lga-ogo-oluwa', state_id: 'oyo', senatorial_district_id: 'sd-central', federal_constituency_id: 'fc-ogbomoso-surulere', name: 'Ogo Oluwa', code: 'OY/15', created_at: '2026-01-01' },
  { id: 'lga-oluyole', state_id: 'oyo', senatorial_district_id: 'sd-central', federal_constituency_id: 'fc-oluyole', name: 'Oluyole', code: 'OY/16', created_at: '2026-01-01' },
  { id: 'lga-ona-ara', state_id: 'oyo', senatorial_district_id: 'sd-central', federal_constituency_id: 'fc-egbeda-onaara', name: 'Ona Ara', code: 'OY/17', created_at: '2026-01-01' },
  { id: 'lga-oyo-east', state_id: 'oyo', senatorial_district_id: 'sd-central', federal_constituency_id: 'fc-afijio-atiba-oyo', name: 'Oyo East', code: 'OY/18', created_at: '2026-01-01' },
  { id: 'lga-oyo-west', state_id: 'oyo', senatorial_district_id: 'sd-central', federal_constituency_id: 'fc-afijio-atiba-oyo', name: 'Oyo West', code: 'OY/19', created_at: '2026-01-01' },
  { id: 'lga-surulere', state_id: 'oyo', senatorial_district_id: 'sd-central', federal_constituency_id: 'fc-ogbomoso-surulere', name: 'Surulere', code: 'OY/20', created_at: '2026-01-01' },

  // --- Oyo North (13 LGAs) ---
  { id: 'lga-atisbo', state_id: 'oyo', senatorial_district_id: 'sd-north', federal_constituency_id: 'fc-saki', name: 'Atisbo', code: 'OY/21', created_at: '2026-01-01' },
  { id: 'lga-irepo', state_id: 'oyo', senatorial_district_id: 'sd-north', federal_constituency_id: 'fc-irepo-olornsogo', name: 'Irepo', code: 'OY/22', created_at: '2026-01-01' },
  { id: 'lga-iseyin', state_id: 'oyo', senatorial_district_id: 'sd-north', federal_constituency_id: 'fc-iseyin-itesiwaju', name: 'Iseyin', code: 'OY/23', created_at: '2026-01-01' },
  { id: 'lga-itesiwaju', state_id: 'oyo', senatorial_district_id: 'sd-north', federal_constituency_id: 'fc-iseyin-itesiwaju', name: 'Itesiwaju', code: 'OY/24', created_at: '2026-01-01' },
  { id: 'lga-iwajowa', state_id: 'oyo', senatorial_district_id: 'sd-north', federal_constituency_id: 'fc-iseyin-itesiwaju', name: 'Iwajowa', code: 'OY/25', created_at: '2026-01-01' },
  { id: 'lga-kajola', state_id: 'oyo', senatorial_district_id: 'sd-north', federal_constituency_id: 'fc-iseyin-itesiwaju', name: 'Kajola', code: 'OY/26', created_at: '2026-01-01' },
  { id: 'lga-ogbomoso-north', state_id: 'oyo', senatorial_district_id: 'sd-north', federal_constituency_id: 'fc-ogbomoso-north-south', name: 'Ogbomoso North', code: 'OY/27', created_at: '2026-01-01' },
  { id: 'lga-ogbomoso-south', state_id: 'oyo', senatorial_district_id: 'sd-north', federal_constituency_id: 'fc-ogbomoso-north-south', name: 'Ogbomoso South', code: 'OY/28', created_at: '2026-01-01' },
  { id: 'lga-olorunsogo', state_id: 'oyo', senatorial_district_id: 'sd-north', federal_constituency_id: 'fc-irepo-olornsogo', name: 'Olorunsogo', code: 'OY/29', created_at: '2026-01-01' },
  { id: 'lga-oorelope', state_id: 'oyo', senatorial_district_id: 'sd-north', federal_constituency_id: 'fc-irepo-olornsogo', name: 'Oorelope', code: 'OY/30', created_at: '2026-01-01' },
  { id: 'lga-oriire', state_id: 'oyo', senatorial_district_id: 'sd-north', federal_constituency_id: 'fc-ogbomoso-north-south', name: 'Oriire', code: 'OY/31', created_at: '2026-01-01' },
  { id: 'lga-saki-east', state_id: 'oyo', senatorial_district_id: 'sd-north', federal_constituency_id: 'fc-saki', name: 'Saki East', code: 'OY/32', created_at: '2026-01-01' },
  { id: 'lga-saki-west', state_id: 'oyo', senatorial_district_id: 'sd-north', federal_constituency_id: 'fc-saki', name: 'Saki West', code: 'OY/33', created_at: '2026-01-01' },
];

// Complete Authoritative INEC Wards across all 33 Oyo State LGAs (351 Wards)
// and Polling Units (4,783 Polling Units) sourced from Supabase & oyo-hierarchy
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

export const MOCK_CANDIDATES: Candidate[] = [
  { id: 'cand-apm', election_id: 'elec-oyo-gov-2027', party_id: 'party-apm', full_name: 'ADEKANMBI ABIMBOLA', position: 'Governor', photo_url: null, is_active: true, created_at: '2026-01-01', party: MOCK_PARTIES[0] },
  { id: 'cand-apc', election_id: 'elec-oyo-gov-2027', party_id: 'party-apc', full_name: 'ALLI SHARAFADEEN ABIODUN', position: 'Governor', photo_url: null, is_active: true, created_at: '2026-01-01', party: MOCK_PARTIES[1] },
  { id: 'cand-pdp', election_id: 'elec-oyo-gov-2027', party_id: 'party-pdp', full_name: 'GBOLARUMI HAZEEM OLA', position: 'Governor', photo_url: null, is_active: true, created_at: '2026-01-01', party: MOCK_PARTIES[2] },
  { id: 'cand-a', election_id: 'elec-oyo-gov-2027', party_id: 'party-a', full_name: 'ORIYOMI HAMZAT ABDULRAHMAN', position: 'Governor', photo_url: null, is_active: true, created_at: '2026-01-01', party: MOCK_PARTIES[3] },
  { id: 'cand-lp', election_id: 'elec-oyo-gov-2027', party_id: 'party-lp', full_name: 'KAREEM THOMPSON SOLA', position: 'Governor', photo_url: null, is_active: true, created_at: '2026-01-01', party: MOCK_PARTIES[5] },
  { id: 'cand-adc', election_id: 'elec-oyo-gov-2027', party_id: 'party-adc', full_name: 'ADEGOKE TAOFEEK ADEGBOYEGA', position: 'Governor', photo_url: null, is_active: true, created_at: '2026-01-01', party: MOCK_PARTIES[6] },
  { id: 'cand-adp', election_id: 'elec-oyo-gov-2027', party_id: 'party-adp', full_name: 'OLATUNJI KUNLE JAMES', position: 'Governor', photo_url: null, is_active: true, created_at: '2026-01-01', party: MOCK_PARTIES[7] },
  { id: 'cand-apga', election_id: 'elec-oyo-gov-2027', party_id: 'party-apga', full_name: 'SALAMI GBOLAGADE TAJUDEEN', position: 'Governor', photo_url: null, is_active: true, created_at: '2026-01-01', party: MOCK_PARTIES[8] },
  { id: 'cand-aac', election_id: 'elec-oyo-gov-2027', party_id: 'party-aac', full_name: 'OLADELE SAHEED', position: 'Governor', photo_url: null, is_active: true, created_at: '2026-01-01', party: MOCK_PARTIES[9] },
  { id: 'cand-app', election_id: 'elec-oyo-gov-2027', party_id: 'party-app', full_name: 'TIJANI ISMAILA AKINBOYE', position: 'Governor', photo_url: null, is_active: true, created_at: '2026-01-01', party: MOCK_PARTIES[10] },
  { id: 'cand-sdp', election_id: 'elec-oyo-gov-2027', party_id: 'party-sdp', full_name: 'ADELEKE KEHINDE SAHEED', position: 'Governor', photo_url: null, is_active: true, created_at: '2026-01-01', party: MOCK_PARTIES[11] },
  { id: 'cand-prp', election_id: 'elec-oyo-gov-2027', party_id: 'party-prp', full_name: 'YINUSA KAZEEM AYANDOYE', position: 'Governor', photo_url: null, is_active: true, created_at: '2026-01-01', party: MOCK_PARTIES[13] },
  { id: 'cand-ypp', election_id: 'elec-oyo-gov-2027', party_id: 'party-ypp', full_name: 'ADEYEMI IDOWU ADEDEJI', position: 'Governor', photo_url: null, is_active: true, created_at: '2026-01-01', party: MOCK_PARTIES[14] },
  { id: 'cand-zlp', election_id: 'elec-oyo-gov-2027', party_id: 'party-zlp', full_name: 'AZZAN WAHEED OLANREWAJU', position: 'Governor', photo_url: null, is_active: true, created_at: '2026-01-01', party: MOCK_PARTIES[15] },
  { id: 'cand-ndc', election_id: 'elec-oyo-gov-2027', party_id: 'party-ndc', full_name: 'YUSUF AKIM ADEBOLA', position: 'Governor', photo_url: null, is_active: true, created_at: '2026-01-01', party: MOCK_PARTIES[17] },
  { id: 'cand-ndp', election_id: 'elec-oyo-gov-2027', party_id: 'party-ndp', full_name: 'TAIWO IBIYEMI OTEGBEYE', position: 'Governor', photo_url: null, is_active: true, created_at: '2026-01-01', party: MOCK_PARTIES[18] },
  { id: 'cand-nrm', election_id: 'elec-oyo-gov-2027', party_id: 'party-nrm', full_name: 'AFOLABI TAOFEEK ADEMOLA', position: 'Governor', photo_url: null, is_active: true, created_at: '2026-01-01', party: MOCK_PARTIES[19] },
];

// ============================================================
// 3. PROFILES & PERSONAS FOR DEMO / SWITCHER
// ============================================================

export const MOCK_USERS: Profile[] = [
  {
    id: 'user-field-agent-1',
    organisation_id: 'org-oyo-lead',
    email: 'agent.ibadan@oyomonitor.org',
    password: 'OyoField2027!',
    phone: '+234 803 111 2233',
    full_name: 'Abayomi Balogun (Field Agent)',
    role: 'FIELD_AGENT',
    account_status: 'ACTIVE',
    avatar_url: null,
    last_login_at: '2026-10-07T08:15:00Z',
    last_active_at: '2026-10-07T09:50:00Z',
    is_online: true,
    assigned_lga_id: 'lga-ibadan-north',
    assigned_ward_id: 'ward-ib-n-01',
    assigned_polling_unit_id: 'pu-ib-n-001',
    assigned_federal_constituency_id: 'fc-ibadan-north',
    assigned_senatorial_district_id: 'sd-south',
    current_device_info: { model: 'Tecno Spark 10 Pro', os: 'Android 13', battery: '82%' },
    created_at: '2026-01-10',
    updated_at: '2026-10-07',
  },
  {
    id: 'user-supervisor-1',
    organisation_id: 'org-oyo-lead',
    email: 'sup.ibadan.north@oyomonitor.org',
    password: 'OyoSupervisor2027!',
    phone: '+234 802 444 5566',
    full_name: 'Mrs. Folake Adesina (LGA Supervisor)',
    role: 'SUPERVISOR',
    account_status: 'ACTIVE',
    avatar_url: null,
    last_login_at: '2026-10-07T07:30:00Z',
    last_active_at: '2026-10-07T09:52:00Z',
    is_online: true,
    assigned_lga_id: 'lga-ibadan-north',
    assigned_federal_constituency_id: 'fc-ibadan-north',
    assigned_senatorial_district_id: 'sd-south',
    current_device_info: { model: 'Samsung Galaxy A54', os: 'Android 14', battery: '95%' },
    created_at: '2026-01-10',
    updated_at: '2026-10-07',
  },
  {
    id: 'user-reviewer-1',
    organisation_id: 'org-oyo-lead',
    email: 'reviewer.desk@oyomonitor.org',
    password: 'OyoReviewer2027!',
    phone: '+234 809 777 8899',
    full_name: 'Dr. Kehinde Ojo (Verification Lead)',
    role: 'REVIEWER',
    account_status: 'ACTIVE',
    avatar_url: null,
    last_login_at: '2026-10-07T07:00:00Z',
    last_active_at: '2026-10-07T09:54:00Z',
    is_online: true,
    assigned_lga_id: 'lga-ibadan-north',
    current_device_info: { model: 'Dell Precision 5570', os: 'Windows 11 Pro' },
    created_at: '2026-01-10',
    updated_at: '2026-10-07',
  },
  {
    id: 'user-situation-room-1',
    organisation_id: 'org-oyo-lead',
    email: 'situation.room@oyomonitor.org',
    password: 'OyoSituation2027!',
    phone: '+234 805 333 4455',
    full_name: 'Engr. Taiwo Adeleke (Situation Room Director)',
    role: 'OWNER',
    account_status: 'ACTIVE',
    avatar_url: null,
    last_login_at: '2026-10-07T06:00:00Z',
    last_active_at: '2026-10-07T09:54:00Z',
    is_online: true,
    current_device_info: { model: 'Situation Room Central Wall 01' },
    created_at: '2026-01-10',
    updated_at: '2026-10-07',
  },
  {
    id: 'user-admin-1',
    organisation_id: 'org-oyo-lead',
    email: 'admin@oyomonitor.org',
    password: 'OyoAdmin2027!',
    phone: '+234 800 000 1111',
    full_name: 'Olufunke Williams (System Super Admin)',
    role: 'SUPER_ADMIN',
    account_status: 'ACTIVE',
    avatar_url: null,
    last_login_at: '2026-10-07T06:00:00Z',
    last_active_at: '2026-10-07T09:54:00Z',
    is_online: true,
    current_device_info: { model: 'MacBook Pro M3 Max' },
    created_at: '2026-01-10',
    updated_at: '2026-10-07',
  },
];

// ============================================================
// 4. DISTINCT DEMO ACCOUNTS & EXPLICIT CAPABILITY PROFILES
// ============================================================

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    id: 'user-field-agent-1',
    role: 'FIELD_AGENT',
    name: 'Abayomi Balogun',
    title: 'Field Agent Observer',
    email: 'agent.ibadan@oyomonitor.org',
    password: 'OyoField2027!',
    phone: '+234 803 111 2233',
    jurisdiction: 'PU 001 (Agodi Post Office) • Ward 01 • Ibadan North',
    avatarInitials: 'AB',
    deviceInfo: 'Tecno Spark 10 Pro (Android 13, 82% Batt)',
    allowedCapabilities: [
      'PU check-in with GPS proximity validation and ID confirmation',
      'Submit Setup, Readiness and hourly Accreditation checkpoint reports',
      'Photograph and upload Form EC8A Result Sheet with offline queueing',
      'Enter party vote figures (PDP, APC, LP, NNPP, ADC, SDP) with auto-tally check',
      'Trigger 1-tap SOS emergency alert with live coordinates to supervisor',
      'Two-way operational messaging with assigned LGA supervisor',
    ],
    restrictedCapabilities: [
      'Cannot view Situation Room statewide telemetry or other 32 LGAs',
      'Cannot certify results as Organisation Reviewed',
      'Cannot resolve discrepancies or modify submitted ballots',
      'Cannot access platform settings, election setup, or system audit logs',
    ],
    primaryTab: 'field-agent',
    accessibleTabs: ['field-agent'],
  },
  {
    id: 'user-supervisor-1',
    role: 'SUPERVISOR',
    name: 'Mrs. Folake Adesina',
    title: 'On-Site LGA Supervisor',
    email: 'sup.ibadan.north@oyomonitor.org',
    password: 'OyoSupervisor2027!',
    phone: '+234 802 444 5566',
    jurisdiction: 'Ibadan North LGA Desk (12 Wards, 24 Agents Assigned)',
    avatarInitials: 'FA',
    deviceInfo: 'Samsung Galaxy A54 (Android 14, 95% Batt)',
    allowedCapabilities: [
      'Monitor live check-in, presence and battery levels of assigned agents',
      'Receive, triage and acknowledge field incidents & emergency SOS alerts',
      'Direct messaging and broadcast operational bulletins to field agents',
      'Request clarification, re-tallies, or re-taken Form EC8A photographs',
      'Track PU return rates across assigned wards in Ibadan North',
      'Escalate unresolved incidents to Situation Room central desk',
    ],
    restrictedCapabilities: [
      'Cannot certify results as Organisation Reviewed (Reviewer role only)',
      'Cannot edit or tamper with field agent raw submissions',
      'Cannot modify election configurations or manage platform users',
    ],
    primaryTab: 'supervisor',
    accessibleTabs: ['supervisor', 'incidents', 'lga-desks'],
  },
  {
    id: 'user-reviewer-1',
    role: 'REVIEWER',
    name: 'Dr. Kehinde Ojo',
    title: 'Results Verification Lead',
    email: 'reviewer.desk@oyomonitor.org',
    password: 'OyoReviewer2027!',
    phone: '+234 809 777 8899',
    jurisdiction: 'Central Verification Desk • Result Certification',
    avatarInitials: 'KO',
    deviceInfo: 'Dell Precision 5570 (Windows 11 Pro)',
    allowedCapabilities: [
      'Side-by-side comparison: Form EC8A photograph vs. entered tallies',
      'Automated arithmetic checks (Valid + Invalid = Total; Total <= Accredited)',
      'Certify verified PU returns as "Organisation Reviewed"',
      'Flag arithmetic mismatches and over-voting directly to Discrepancies workspace',
      'Send formal clarification requests back to field agents via supervisors',
      'Inspect tamper-evident audit trails on all returns',
    ],
    restrictedCapabilities: [
      'Cannot reassign field agents or dispatch supervisors',
      'Cannot declare official election winners or bypass verification stages',
      'Cannot modify election calendar or candidate registries',
    ],
    primaryTab: 'reviewer-desk',
    accessibleTabs: ['reviewer-desk', 'discrepancies', 'results'],
  },
  {
    id: 'user-situation-room-1',
    role: 'OWNER',
    name: 'Engr. Taiwo Adeleke',
    title: 'Situation Room Director',
    email: 'situation.room@oyomonitor.org',
    password: 'OyoSituation2027!',
    phone: '+234 805 333 4455',
    jurisdiction: 'Statewide Central Command • All 33 Oyo LGAs',
    avatarInitials: 'TA',
    deviceInfo: 'Situation Room Central Wall 01 (Display Console)',
    allowedCapabilities: [
      'Statewide executive oversight across all 33 LGAs and 3 Senatorial Districts',
      'Real-time voter turnout velocity, accreditation rate and reporting coverage',
      'Live triage and emergency response oversight for critical incidents',
      'Drill down into any LGA desk, ward collation, and polling unit returns',
      'Monitor discrepancy resolution workflows and organization-wide analytics',
      'Internal operational intelligence and post-election reporting exports',
    ],
    restrictedCapabilities: [
      'Cannot alter raw polling unit returns submitted by field agents',
      'Cannot modify system code, database structure, or delete audit records',
    ],
    primaryTab: 'situation-room',
    accessibleTabs: ['situation-room', 'lga-desks', 'incidents', 'discrepancies', 'reviewer-desk', 'supervisor', 'results'],
  },
  {
    id: 'user-admin-1',
    role: 'SUPER_ADMIN',
    name: 'Olufunke Williams',
    title: 'System Super Admin',
    email: 'admin@oyomonitor.org',
    password: 'OyoAdmin2027!',
    phone: '+234 800 000 1111',
    jurisdiction: 'System Governance, Security & Electoral Configuration',
    avatarInitials: 'OW',
    deviceInfo: 'MacBook Pro M3 Max (macOS Sequoia)',
    allowedCapabilities: [
      'Manage election cycles, dates, reporting windows, and candidate rosters',
      'Configure electoral geography: 33 LGAs, 351 Wards, 6,390 Polling Units',
      'Provision, suspend, or update accounts across all operational roles',
      'Inspect immutable cryptographic audit logs and security telemetry',
      'Configure AI anomaly detection thresholds and notification routing',
      'Full administrative oversight across all desks and operational surfaces',
    ],
    restrictedCapabilities: [
      'Cannot delete historical submissions or overwrite field audit records',
      'Must conduct all administrative actions through logged audit transactions',
    ],
    primaryTab: 'admin',
    accessibleTabs: ['admin', 'situation-room', 'lga-desks', 'incidents', 'reviewer-desk', 'discrepancies', 'supervisor', 'results'],
  },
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

export function getLgasForSenatorialDistrict(districtId: string): LGA[] {
  return OYO_LGAS.filter((lga) => lga.senatorial_district_id === districtId);
}

export function getLgasForFederalConstituency(constituencyId: string): LGA[] {
  const fc = OYO_FEDERAL_CONSTITUENCIES.find((c) => c.id === constituencyId);
  if (!fc) return [];
  return OYO_LGAS.filter((lga) => fc.lga_ids.includes(lga.id));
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
export const DEMO_AGENT_ASSIGNMENT = {
  id: 'assign-001',
  agent_id: 'user-field-agent-1',
  election_id: 'elec-oyo-2027',
  polling_unit_id: 'pu-ib-n-001',
  ward_id: 'ward-ib-n-01',
  lga_id: 'lga-ibadan-north',
  federal_constituency_id: 'fc-ibadan-north',
  senatorial_district_id: 'sd-south',
  supervisor_id: 'user-supervisor-1',
  is_active: true,
  assigned_at: '2026-10-05T10:00:00Z',
  deactivated_at: null,
  created_at: '2026-10-05T10:00:00Z',
  updated_at: '2026-10-05T10:00:00Z',
  polling_unit: OYO_POLLING_UNITS[0],
  ward: OYO_WARDS[0],
  lga: OYO_LGAS[0],
  supervisor: MOCK_USERS[1],
};

// ============================================================
// 4. MOCK REPORTS, INCIDENTS & EMERGENCIES
// ============================================================

export const MOCK_REPORTS: Report[] = [
  {
    id: 'rep-001',
    idempotency_key: 'idem-rep-001',
    agent_id: 'user-field-agent-1',
    election_id: 'elec-oyo-2027',
    polling_unit_id: 'pu-ib-n-001',
    assignment_id: 'assign-001',
    report_type: 'ARRIVAL',
    status: 'SYSTEM_VERIFIED',
    verification_level: 'SYSTEM_VERIFIED',
    retention_status: 'ACTIVE',
    title: 'Agent Arrival & Check-In at PU 001',
    content: {
      arrival_time: '07:22 AM',
      security_personnel_present: '2 Police Officers (Unarmed)',
      inec_staff_present: '4 Ad-hoc Officials (APO 1, APO 2, APO 3, PO)',
      crowd_status: 'Orderly queue forming, approx 45 voters present',
      weather: 'Clear, dry morning',
    },
    selfie_url: 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487655/oyo_election_monitor/field_agent_observer_female.jpg',
    selfie_cloudinary_id: 'selfie_arr_001',
    latitude: 7.4112,
    longitude: 3.9059,
    location_available: true,
    device_info: { battery: '92%', model: 'Tecno Spark 10 Pro' },
    device_timestamp: '2026-10-07T07:22:10Z',
    server_received_at: '2026-10-07T07:22:15Z',
    submitted_outside_window: false,
    reporting_window: 'PRE_ELECTION',
    sync_status: 'SYNCED',
    ai_analysis: { face_match_score: 0.98, liveness_confirmed: true, geo_fence_passed: true, distance_meters: 14 },
    reviewer_notes: 'Arrival on time. Geo-fence and live selfie passed automated validation.',
    reviewed_by: 'system',
    reviewed_at: '2026-10-07T07:22:16Z',
    published_at: null,
    published_by: null,
    created_at: '2026-10-07T07:22:10Z',
    updated_at: '2026-10-07T07:22:16Z',
    agent: MOCK_USERS[0],
    polling_unit: OYO_POLLING_UNITS[0],
  },
  {
    id: 'rep-002',
    idempotency_key: 'idem-rep-002',
    agent_id: 'user-field-agent-1',
    election_id: 'elec-oyo-2027',
    polling_unit_id: 'pu-ib-n-001',
    assignment_id: 'assign-001',
    report_type: 'MATERIALS_CHECK',
    status: 'SYSTEM_VERIFIED',
    verification_level: 'SYSTEM_VERIFIED',
    retention_status: 'ACTIVE',
    title: 'Materials Check & BVAS Status',
    content: {
      bvas_present: true,
      bvas_serial_number: 'BVAS/OY/IBN/00142',
      bvas_battery_percentage: '100%',
      ballot_box_status: 'Empty and sealed in presence of party agents',
      ballot_papers_received: 750,
      ink_and_stamps_present: true,
      result_sheets_ec8a_present: true,
      voting_cubicle_confidential: true,
    },
    selfie_url: 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487655/oyo_election_monitor/field_agent_observer_female.jpg',
    selfie_cloudinary_id: 'selfie_mat_001',
    latitude: 7.4112,
    longitude: 3.9059,
    location_available: true,
    device_info: { battery: '89%', model: 'Tecno Spark 10 Pro' },
    device_timestamp: '2026-10-07T07:55:00Z',
    server_received_at: '2026-10-07T07:55:05Z',
    submitted_outside_window: false,
    reporting_window: 'OPENING',
    sync_status: 'SYNCED',
    ai_analysis: { bvas_screen_legible: true, stamp_verified: true },
    reviewer_notes: 'All sensitive materials accounted for before poll commencement.',
    reviewed_by: 'system',
    reviewed_at: '2026-10-07T07:55:06Z',
    published_at: null,
    published_by: null,
    created_at: '2026-10-07T07:55:00Z',
    updated_at: '2026-10-07T07:55:06Z',
    agent: MOCK_USERS[0],
    polling_unit: OYO_POLLING_UNITS[0],
  },
  {
    id: 'rep-003',
    idempotency_key: 'idem-rep-003',
    agent_id: 'user-field-agent-1',
    election_id: 'elec-oyo-2027',
    polling_unit_id: 'pu-ib-n-001',
    assignment_id: 'assign-001',
    report_type: 'OPENING',
    status: 'ORGANISATION_REVIEWED',
    verification_level: 'ORGANISATION_REVIEWED',
    retention_status: 'ACTIVE',
    title: 'Polls Officially Opened at 08:30 AM',
    content: {
      commencement_time: '08:30 AM',
      first_voter_accredited: '08:34 AM',
      priority_queuing: 'Elderly, pregnant women, and PWD prioritized',
      security_presence: '2 Nigerian Police Force, 1 NSCDC Officer',
      atmosphere: 'Calm and orderly',
    },
    selfie_url: 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487655/oyo_election_monitor/field_agent_observer_female.jpg',
    selfie_cloudinary_id: 'selfie_open_001',
    latitude: 7.4113,
    longitude: 3.9058,
    location_available: true,
    device_info: { battery: '85%', model: 'Tecno Spark 10 Pro' },
    device_timestamp: '2026-10-07T08:35:00Z',
    server_received_at: '2026-10-07T08:35:04Z',
    submitted_outside_window: false,
    reporting_window: 'OPENING',
    sync_status: 'SYNCED',
    ai_analysis: { crowd_estimate: 80, no_weapons_detected: true },
    reviewer_notes: 'Reviewed by Dr. Kehinde Ojo. Poll opening confirmed on schedule.',
    reviewed_by: 'user-reviewer-1',
    reviewed_at: '2026-10-07T08:42:00Z',
    published_at: null,
    published_by: null,
    created_at: '2026-10-07T08:35:00Z',
    updated_at: '2026-10-07T08:42:00Z',
    agent: MOCK_USERS[0],
    polling_unit: OYO_POLLING_UNITS[0],
  },
];

export const MOCK_INCIDENTS: Incident[] = [
  {
    id: 'inc-001',
    idempotency_key: 'idem-inc-001',
    report_id: null,
    agent_id: 'user-field-agent-1',
    election_id: 'elec-oyo-2027',
    polling_unit_id: 'pu-ib-n-002',
    category: 'BVAS_ISSUE',
    severity: 'MEDIUM',
    status: 'RESOLVED',
    title: 'BVAS Fingerprint Sensor Lag for Elderly Voters',
    description: 'The BVAS machine had difficulty capturing biometric fingerprints for 6 elderly voters. Presiding Officer switched to facial recognition mode which successfully verified all 6 voters.',
    selfie_url: 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487655/oyo_election_monitor/field_agent_observer_female.jpg',
    selfie_cloudinary_id: null,
    latitude: 7.4045,
    longitude: 3.8872,
    location_available: true,
    device_timestamp: '2026-10-07T10:15:00Z',
    server_received_at: '2026-10-07T10:15:04Z',
    is_emergency: false,
    ai_analysis: { category_match: 'BVAS_AUTHENTICATION_SECONDARY_FALLBACK', severity_score: 0.35 },
    acknowledged_by: 'user-supervisor-1',
    acknowledged_at: '2026-10-07T10:18:00Z',
    resolved_by: 'user-supervisor-1',
    resolved_at: '2026-10-07T10:30:00Z',
    closed_by: 'user-reviewer-1',
    closed_at: '2026-10-07T10:35:00Z',
    created_at: '2026-10-07T10:15:00Z',
    updated_at: '2026-10-07T10:35:00Z',
    agent: MOCK_USERS[0],
    polling_unit: OYO_POLLING_UNITS[1],
  },
  {
    id: 'inc-002',
    idempotency_key: 'idem-inc-002',
    report_id: null,
    agent_id: 'user-field-agent-1',
    election_id: 'elec-oyo-2027',
    polling_unit_id: 'pu-ogb-n-001',
    category: 'QUEUE_ISSUE',
    severity: 'LOW',
    status: 'INVESTIGATING',
    title: 'Surge in queue length due to afternoon rush',
    description: 'Voter queue grew to approximately 140 people after rain cleared. APO 2 has organized separate express line for nursing mothers.',
    selfie_url: null,
    selfie_cloudinary_id: null,
    latitude: 8.1342,
    longitude: 4.2451,
    location_available: true,
    device_timestamp: '2026-10-07T12:45:00Z',
    server_received_at: '2026-10-07T12:45:10Z',
    is_emergency: false,
    ai_analysis: null,
    acknowledged_by: 'user-situation-room-1',
    acknowledged_at: '2026-10-07T12:50:00Z',
    resolved_by: null,
    resolved_at: null,
    closed_by: null,
    closed_at: null,
    created_at: '2026-10-07T12:45:00Z',
    updated_at: '2026-10-07T12:50:00Z',
    agent: MOCK_USERS[0],
    polling_unit: OYO_POLLING_UNITS[3],
  },
];

export const MOCK_EMERGENCIES: Emergency[] = [
  {
    id: 'emg-001',
    idempotency_key: 'idem-emg-001',
    incident_id: null,
    agent_id: 'user-field-agent-1',
    election_id: 'elec-oyo-2027',
    polling_unit_id: 'pu-ib-n-003',
    description: 'Sudden rainstorm causing canopy collapse near voting perimeter. Ballots and BVAS moved safely inside primary school corridor.',
    selfie_url: 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487655/oyo_election_monitor/field_agent_observer_female.jpg',
    selfie_cloudinary_id: null,
    latitude: 7.4328,
    longitude: 3.9142,
    location_available: true,
    device_timestamp: '2026-10-07T13:10:00Z',
    server_received_at: '2026-10-07T13:10:03Z',
    is_active: false,
    acknowledged_by: 'user-situation-room-1',
    acknowledged_at: '2026-10-07T13:11:15Z',
    resolved_by: 'user-supervisor-1',
    resolved_at: '2026-10-07T13:40:00Z',
    resolution_notes: 'Canopy secured, voting resumed inside corridor with all party agents present.',
    created_at: '2026-10-07T13:10:00Z',
    updated_at: '2026-10-07T13:40:00Z',
  },
];

// ============================================================
// 5. MOCK RESULTS (WITH FULL AUDIT TRAIL & VERIFICATION LADDER)
// ============================================================

export const MOCK_RESULTS: Result[] = [
  {
    id: 'res-001',
    idempotency_key: 'idem-res-001',
    agent_id: 'user-field-agent-1',
    election_id: 'elec-oyo-2027',
    polling_unit_id: 'pu-ib-n-001',
    assignment_id: 'assign-001',
    accredited_voters: 486,
    total_votes_cast: 486,
    valid_votes: 474,
    invalid_votes: 12,
    selfie_url: 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487655/oyo_election_monitor/field_agent_observer_female.jpg',
    selfie_cloudinary_id: 'selfie_res_001',
    result_sheet_url: 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487654/oyo_election_monitor/ec8a_result_sheet_certified.jpg',
    result_sheet_cloudinary_id: 'ec8a_ib_001',
    latitude: 7.4112,
    longitude: 3.9059,
    location_available: true,
    device_timestamp: '2026-10-07T16:15:00Z',
    server_received_at: '2026-10-07T16:15:10Z',
    status: 'PUBLISHED',
    verification_level: 'PUBLISHED',
    has_mathematical_discrepancy: false,
    discrepancy_explanation: null,
    is_consistent_with_other_agents: true,
    ai_analysis: {
      ocr_match: true,
      bvas_accredited_check: 'PASS (486 <= 742 registered)',
      math_audit: 'PASS: 474 valid + 12 rejected = 486 total cast',
      signature_count: 5,
      inec_stamp_detected: true,
    },
    reviewer_notes: 'Form EC8A is sharp and legible. Numbers reconcile with BVAS accreditation report. All party agents co-signed.',
    reviewed_by: 'user-reviewer-1',
    reviewed_at: '2026-10-07T16:45:00Z',
    published_at: '2026-10-07T16:50:00Z',
    published_by: 'user-situation-room-1',
    revision_number: 1,
    is_latest_revision: true,
    previous_revision_id: null,
    sync_status: 'SYNCED',
    created_at: '2026-10-07T16:15:00Z',
    updated_at: '2026-10-07T16:50:00Z',
    agent: MOCK_USERS[0],
    polling_unit: OYO_POLLING_UNITS[0],
    entries: [
      { id: 're-1', result_id: 'res-001', candidate_id: 'cand-apm', party_id: 'party-apm', votes: 206, created_at: '2026-10-07T16:15:00Z', candidate: MOCK_CANDIDATES[0], party: MOCK_PARTIES[0] },
      { id: 're-2', result_id: 'res-001', candidate_id: 'cand-1', party_id: 'party-apc', votes: 154, created_at: '2026-10-07T16:15:00Z', candidate: MOCK_CANDIDATES[1], party: MOCK_PARTIES[1] },
      { id: 're-3', result_id: 'res-001', candidate_id: 'cand-2', party_id: 'party-pdp', votes: 72, created_at: '2026-10-07T16:15:00Z', candidate: MOCK_CANDIDATES[2], party: MOCK_PARTIES[2] },
      { id: 're-4', result_id: 'res-001', candidate_id: 'cand-3', party_id: 'party-a', votes: 28, created_at: '2026-10-07T16:15:00Z', candidate: MOCK_CANDIDATES[3], party: MOCK_PARTIES[3] },
      { id: 're-5', result_id: 'res-001', candidate_id: 'cand-4', party_id: 'party-lp', votes: 10, created_at: '2026-10-07T16:15:00Z', candidate: MOCK_CANDIDATES[4], party: MOCK_PARTIES[4] },
      { id: 're-6', result_id: 'res-001', candidate_id: 'cand-6', party_id: 'party-adp', votes: 4, created_at: '2026-10-07T16:15:00Z', candidate: MOCK_CANDIDATES[6], party: MOCK_PARTIES[6] },
    ],
  },
  {
    id: 'res-002',
    idempotency_key: 'idem-res-002',
    agent_id: 'user-field-agent-1',
    election_id: 'elec-oyo-2027',
    polling_unit_id: 'pu-ib-n-002',
    assignment_id: 'assign-001',
    accredited_voters: 395,
    total_votes_cast: 395,
    valid_votes: 388,
    invalid_votes: 7,
    selfie_url: 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487655/oyo_election_monitor/field_agent_observer_female.jpg',
    selfie_cloudinary_id: 'selfie_res_002',
    result_sheet_url: 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487656/oyo_election_monitor/ec8a_result_sheet_audit_2.jpg',
    result_sheet_cloudinary_id: 'ec8a_ib_002',
    latitude: 7.4045,
    longitude: 3.8872,
    location_available: true,
    device_timestamp: '2026-10-07T16:40:00Z',
    server_received_at: '2026-10-07T16:40:08Z',
    status: 'ORGANISATION_REVIEWED',
    verification_level: 'ORGANISATION_REVIEWED',
    has_mathematical_discrepancy: false,
    discrepancy_explanation: null,
    is_consistent_with_other_agents: true,
    ai_analysis: {
      ocr_match: true,
      bvas_accredited_check: 'PASS (395 <= 615 registered)',
      math_audit: 'PASS: 388 valid + 7 rejected = 395 total cast',
      signature_count: 4,
    },
    reviewer_notes: 'Reviewed and certified by Dr. Kehinde Ojo. Awaiting final publish release.',
    reviewed_by: 'user-reviewer-1',
    reviewed_at: '2026-10-07T16:55:00Z',
    published_at: null,
    published_by: null,
    revision_number: 1,
    is_latest_revision: true,
    previous_revision_id: null,
    sync_status: 'SYNCED',
    created_at: '2026-10-07T16:40:00Z',
    updated_at: '2026-10-07T16:55:00Z',
    agent: MOCK_USERS[0],
    polling_unit: OYO_POLLING_UNITS[1],
    entries: [
      { id: 're-21', result_id: 'res-002', candidate_id: 'cand-apm', party_id: 'party-apm', votes: 180, created_at: '2026-10-07T16:40:00Z', candidate: MOCK_CANDIDATES[0], party: MOCK_PARTIES[0] },
      { id: 're-22', result_id: 'res-002', candidate_id: 'cand-1', party_id: 'party-apc', votes: 130, created_at: '2026-10-07T16:40:00Z', candidate: MOCK_CANDIDATES[1], party: MOCK_PARTIES[1] },
      { id: 're-23', result_id: 'res-002', candidate_id: 'cand-2', party_id: 'party-pdp', votes: 56, created_at: '2026-10-07T16:40:00Z', candidate: MOCK_CANDIDATES[2], party: MOCK_PARTIES[2] },
      { id: 're-24', result_id: 'res-002', candidate_id: 'cand-3', party_id: 'party-a', votes: 14, created_at: '2026-10-07T16:40:00Z', candidate: MOCK_CANDIDATES[3], party: MOCK_PARTIES[3] },
      { id: 're-25', result_id: 'res-002', candidate_id: 'cand-4', party_id: 'party-lp', votes: 6, created_at: '2026-10-07T16:40:00Z', candidate: MOCK_CANDIDATES[4], party: MOCK_PARTIES[4] },
      { id: 're-26', result_id: 'res-002', candidate_id: 'cand-6', party_id: 'party-adp', votes: 2, created_at: '2026-10-07T16:40:00Z', candidate: MOCK_CANDIDATES[6], party: MOCK_PARTIES[6] },
    ],
  },
  {
    id: 'res-003',
    idempotency_key: 'idem-res-003',
    agent_id: 'user-field-agent-1',
    election_id: 'elec-oyo-2027',
    polling_unit_id: 'pu-ib-n-003',
    assignment_id: 'assign-001',
    accredited_voters: 512,
    total_votes_cast: 512,
    valid_votes: 501,
    invalid_votes: 11,
    selfie_url: 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487655/oyo_election_monitor/field_agent_observer_female.jpg',
    selfie_cloudinary_id: 'selfie_res_003',
    result_sheet_url: 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487654/oyo_election_monitor/ec8a_result_sheet_certified.jpg',
    result_sheet_cloudinary_id: 'ec8a_ib_003',
    latitude: 7.4328,
    longitude: 3.9142,
    location_available: true,
    device_timestamp: '2026-10-07T17:05:00Z',
    server_received_at: '2026-10-07T17:05:12Z',
    status: 'SYSTEM_VERIFIED',
    verification_level: 'SYSTEM_VERIFIED',
    has_mathematical_discrepancy: false,
    discrepancy_explanation: null,
    is_consistent_with_other_agents: true,
    ai_analysis: {
      ocr_match: true,
      bvas_accredited_check: 'PASS (512 <= 850 registered)',
      math_audit: 'PASS: 501 + 11 = 512',
    },
    reviewer_notes: null,
    reviewed_by: null,
    reviewed_at: null,
    published_at: null,
    published_by: null,
    revision_number: 1,
    is_latest_revision: true,
    previous_revision_id: null,
    sync_status: 'SYNCED',
    created_at: '2026-10-07T17:05:00Z',
    updated_at: '2026-10-07T17:05:12Z',
    agent: MOCK_USERS[0],
    polling_unit: OYO_POLLING_UNITS[2],
    entries: [
      { id: 're-31', result_id: 'res-003', candidate_id: 'cand-apm', party_id: 'party-apm', votes: 232, created_at: '2026-10-07T17:05:00Z', candidate: MOCK_CANDIDATES[0], party: MOCK_PARTIES[0] },
      { id: 're-32', result_id: 'res-003', candidate_id: 'cand-1', party_id: 'party-apc', votes: 180, created_at: '2026-10-07T17:05:00Z', candidate: MOCK_CANDIDATES[1], party: MOCK_PARTIES[1] },
      { id: 're-33', result_id: 'res-003', candidate_id: 'cand-2', party_id: 'party-pdp', votes: 64, created_at: '2026-10-07T17:05:00Z', candidate: MOCK_CANDIDATES[2], party: MOCK_PARTIES[2] },
      { id: 're-34', result_id: 'res-003', candidate_id: 'cand-3', party_id: 'party-a', votes: 16, created_at: '2026-10-07T17:05:00Z', candidate: MOCK_CANDIDATES[3], party: MOCK_PARTIES[3] },
      { id: 're-35', result_id: 'res-003', candidate_id: 'cand-4', party_id: 'party-lp', votes: 7, created_at: '2026-10-07T17:05:00Z', candidate: MOCK_CANDIDATES[4], party: MOCK_PARTIES[4] },
      { id: 're-36', result_id: 'res-003', candidate_id: 'cand-6', party_id: 'party-adp', votes: 2, created_at: '2026-10-07T17:05:00Z', candidate: MOCK_CANDIDATES[6], party: MOCK_PARTIES[6] },
    ],
  },
  {
    id: 'res-004',
    idempotency_key: 'idem-res-004',
    agent_id: 'user-field-agent-1',
    election_id: 'elec-oyo-2027',
    polling_unit_id: 'pu-ogb-n-001',
    assignment_id: 'assign-001',
    accredited_voters: 360,
    total_votes_cast: 360,
    valid_votes: 352,
    invalid_votes: 8,
    selfie_url: 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487655/oyo_election_monitor/field_agent_observer_female.jpg',
    selfie_cloudinary_id: 'selfie_res_004',
    result_sheet_url: 'https://res.cloudinary.com/skd2fhuz/image/upload/v1792487656/oyo_election_monitor/ec8a_result_sheet_audit_2.jpg',
    result_sheet_cloudinary_id: 'ec8a_ogb_001',
    latitude: 8.1342,
    longitude: 4.2451,
    location_available: true,
    device_timestamp: '2026-10-07T17:20:00Z',
    server_received_at: '2026-10-07T17:20:05Z',
    status: 'SUBMITTED',
    verification_level: 'AGENT_REPORTED',
    has_mathematical_discrepancy: false,
    discrepancy_explanation: null,
    is_consistent_with_other_agents: true,
    ai_analysis: null,
    reviewer_notes: null,
    reviewed_by: null,
    reviewed_at: null,
    published_at: null,
    published_by: null,
    revision_number: 1,
    is_latest_revision: true,
    previous_revision_id: null,
    sync_status: 'SYNCED',
    created_at: '2026-10-07T17:20:00Z',
    updated_at: '2026-10-07T17:20:05Z',
    agent: MOCK_USERS[0],
    polling_unit: OYO_POLLING_UNITS[3],
    entries: [
      { id: 're-41', result_id: 'res-004', candidate_id: 'cand-apm', party_id: 'party-apm', votes: 186, created_at: '2026-10-07T17:20:00Z', candidate: MOCK_CANDIDATES[0], party: MOCK_PARTIES[0] },
      { id: 're-42', result_id: 'res-004', candidate_id: 'cand-1', party_id: 'party-apc', votes: 120, created_at: '2026-10-07T17:20:00Z', candidate: MOCK_CANDIDATES[1], party: MOCK_PARTIES[1] },
      { id: 're-43', result_id: 'res-004', candidate_id: 'cand-2', party_id: 'party-pdp', votes: 34, created_at: '2026-10-07T17:20:00Z', candidate: MOCK_CANDIDATES[2], party: MOCK_PARTIES[2] },
      { id: 're-44', result_id: 'res-004', candidate_id: 'cand-3', party_id: 'party-a', votes: 8, created_at: '2026-10-07T17:20:00Z', candidate: MOCK_CANDIDATES[3], party: MOCK_PARTIES[3] },
      { id: 're-45', result_id: 'res-004', candidate_id: 'cand-4', party_id: 'party-lp', votes: 3, created_at: '2026-10-07T17:20:00Z', candidate: MOCK_CANDIDATES[4], party: MOCK_PARTIES[4] },
      { id: 're-46', result_id: 'res-004', candidate_id: 'cand-6', party_id: 'party-adp', votes: 1, created_at: '2026-10-07T17:20:00Z', candidate: MOCK_CANDIDATES[6], party: MOCK_PARTIES[6] },
    ],
  },
];

// ============================================================
// 6. MOCK CHAT CONVERSATIONS
// ============================================================

export const MOCK_CONVERSATIONS: Conversation[] = [
  {
    id: 'conv-001',
    election_id: 'elec-oyo-2027',
    agent_id: 'user-field-agent-1',
    supervisor_id: 'user-supervisor-1',
    is_active: true,
    last_message_at: '2026-10-07T16:22:00Z',
    created_at: '2026-10-07T07:00:00Z',
    updated_at: '2026-10-07T16:22:00Z',
    agent: MOCK_USERS[0],
    supervisor: MOCK_USERS[1],
    unread_count: 0,
    title: 'Mrs. Folake Adesina (Active Supervisor)',
    subtitle: 'Ibadan North LGA Field Command • Online',
    conversation_type: 'SUPERVISOR_ACTIVE',
    participant_name: 'Mrs. Folake Adesina',
    participant_role: 'LGA Field Supervisor',
    participant_phone: '+234 802 444 5566',
    participant_pu: 'Ibadan North Central Desk',
  },
  {
    id: 'conv-archived-001',
    election_id: 'elec-oyo-2027',
    agent_id: 'user-field-agent-1',
    supervisor_id: 'user-supervisor-past-1',
    is_active: false,
    last_message_at: '2026-10-07T06:30:00Z',
    created_at: '2026-10-07T05:30:00Z',
    updated_at: '2026-10-07T06:30:00Z',
    agent: MOCK_USERS[0],
    unread_count: 0,
    title: 'Dr. Olumide Adeleke (Previous Supervisor)',
    subtitle: 'Reassigned 06:30 AM WAT • Archived Audit Trail',
    conversation_type: 'SUPERVISOR_ARCHIVED',
    reassigned_from_supervisor_name: 'Dr. Olumide Adeleke',
    reassigned_at: '2026-10-07T06:30:00Z',
    reassigned_reason: 'Rotated to Oyo Central Zonal Collation Hub by State Command Directive #044',
    participant_name: 'Dr. Olumide Adeleke',
    participant_role: 'Former LGA Supervisor (Reassigned)',
    participant_phone: '+234 803 999 1122',
    participant_pu: 'Ibadan North Zonal Command',
  },
  {
    id: 'conv-situation-room',
    election_id: 'elec-oyo-2027',
    agent_id: 'user-field-agent-1',
    supervisor_id: 'user-situation-room-1',
    is_active: true,
    last_message_at: '2026-10-07T14:30:00Z',
    created_at: '2026-10-07T06:00:00Z',
    updated_at: '2026-10-07T14:30:00Z',
    unread_count: 1,
    title: 'State Collation Situation Room',
    subtitle: 'Oyo State Command Center Direct Desk',
    conversation_type: 'SITUATION_ROOM',
    participant_name: 'State Collation Situation Room',
    participant_role: 'Central Command Center',
    participant_phone: '+234 805 333 4455',
    participant_pu: 'State Secretariat, Agodi, Ibadan',
  },
  {
    id: 'conv-lga-response',
    election_id: 'elec-oyo-2027',
    agent_id: 'user-field-agent-1',
    supervisor_id: 'user-supervisor-1',
    is_active: true,
    last_message_at: '2026-10-07T08:05:00Z',
    created_at: '2026-10-07T07:45:00Z',
    updated_at: '2026-10-07T08:05:00Z',
    unread_count: 0,
    title: 'Ibadan North Rapid Response Desk',
    subtitle: 'Security Logistics & Escort Dispatch',
    conversation_type: 'LGA_DESK',
    participant_name: 'Ibadan North QRT Desk',
    participant_role: 'Security & Logistics Escort',
    participant_phone: '+234 800 112 2334',
    participant_pu: 'Agodi Police Area Command',
  },
  {
    id: 'conv-agent-chioma',
    election_id: 'elec-oyo-2027',
    agent_id: 'user-field-agent-2',
    supervisor_id: 'user-supervisor-1',
    is_active: true,
    last_message_at: '2026-10-07T16:10:00Z',
    created_at: '2026-10-07T07:15:00Z',
    updated_at: '2026-10-07T16:10:00Z',
    unread_count: 0,
    title: 'Chioma Okonkwo (PU 002 Observer)',
    subtitle: 'Court of Appeal Gate • Ward 01',
    conversation_type: 'FIELD_AGENT',
    participant_name: 'Chioma Okonkwo',
    participant_role: 'PU Field Agent',
    participant_phone: '+234 803 222 3344',
    participant_pu: 'PU 002 (Court of Appeal Gate)',
  },
  {
    id: 'conv-agent-tunde',
    election_id: 'elec-oyo-2027',
    agent_id: 'user-field-agent-3',
    supervisor_id: 'user-supervisor-1',
    is_active: true,
    last_message_at: '2026-10-07T15:45:00Z',
    created_at: '2026-10-07T07:20:00Z',
    updated_at: '2026-10-07T15:45:00Z',
    unread_count: 0,
    title: 'Tunde Bakare (PU 003 Observer)',
    subtitle: 'Total Garden Junction • Ward 02',
    conversation_type: 'FIELD_AGENT',
    participant_name: 'Tunde Bakare',
    participant_role: 'PU Field Agent',
    participant_phone: '+234 803 333 4455',
    participant_pu: 'PU 003 (Total Garden Junction)',
  },
  {
    id: 'conv-agent-rasheed',
    election_id: 'elec-oyo-2027',
    agent_id: 'user-field-agent-4',
    supervisor_id: 'user-supervisor-1',
    is_active: true,
    last_message_at: '2026-10-07T14:15:00Z',
    created_at: '2026-10-07T07:30:00Z',
    updated_at: '2026-10-07T14:15:00Z',
    unread_count: 0,
    title: 'Rasheed Alabi (PU 004 Observer)',
    subtitle: 'Bodija Market Square • Ward 03',
    conversation_type: 'FIELD_AGENT',
    participant_name: 'Rasheed Alabi',
    participant_role: 'PU Field Agent',
    participant_phone: '+234 803 444 5566',
    participant_pu: 'PU 004 (Bodija Market Square)',
  },
];

export const MOCK_MESSAGES: Message[] = [
  // Conversation 1: Active Supervisor Mrs. Folake Adesina
  {
    id: 'msg-001',
    conversation_id: 'conv-001',
    sender_id: 'user-supervisor-1',
    content: 'Good morning Abayomi. Please ensure you take your arrival selfie in clear daylight once you reach PU 001.',
    message_status: 'READ',
    idempotency_key: 'idem-msg-001',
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
    created_at: '2026-10-07T07:10:00Z',
    sender: MOCK_USERS[1],
  },
  {
    id: 'msg-002',
    conversation_id: 'conv-001',
    sender_id: 'user-field-agent-1',
    content: 'Good morning ma. Checked in and verified at PU 001. All INEC staff are on ground and queue is orderly.',
    message_status: 'READ',
    idempotency_key: 'idem-msg-002',
    is_edited: false,
    original_content: null,
    edited_at: null,
    is_escalated: false,
    escalated_to: null,
    escalated_at: null,
    referenced_report_id: 'rep-001',
    referenced_incident_id: null,
    referenced_result_id: null,
    reply_to_message_id: null,
    is_deleted: false,
    deleted_at: null,
    deleted_by: null,
    created_at: '2026-10-07T07:25:00Z',
    sender: MOCK_USERS[0],
  },
  {
    id: 'msg-003',
    conversation_id: 'conv-001',
    sender_id: 'user-field-agent-1',
    content: 'Counting has finished. Submitting the Form EC8A result sheet now with photo evidence.',
    message_status: 'READ',
    idempotency_key: 'idem-msg-003',
    is_edited: false,
    original_content: null,
    edited_at: null,
    is_escalated: false,
    escalated_to: null,
    escalated_at: null,
    referenced_report_id: null,
    referenced_incident_id: null,
    referenced_result_id: 'res-001',
    reply_to_message_id: null,
    is_deleted: false,
    deleted_at: null,
    deleted_by: null,
    created_at: '2026-10-07T16:16:00Z',
    sender: MOCK_USERS[0],
  },
  {
    id: 'msg-004',
    conversation_id: 'conv-001',
    sender_id: 'user-supervisor-1',
    content: 'Received. Review desk is currently auditing the sheet against BVAS accreditation numbers. Great work!',
    message_status: 'READ',
    idempotency_key: 'idem-msg-004',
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
    created_at: '2026-10-07T16:22:00Z',
    sender: MOCK_USERS[1],
  },

  // Conversation 2: Archived Reassigned Supervisor Dr. Olumide Adeleke
  {
    id: 'msg-arch-001',
    conversation_id: 'conv-archived-001',
    sender_id: 'user-supervisor-past-1',
    content: 'Good morning Abayomi. This is Dr. Adeleke. Please confirm you have your polling unit accreditation tag and power bank fully charged.',
    message_status: 'READ',
    idempotency_key: 'idem-arch-001',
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
    created_at: '2026-10-07T05:45:00Z',
  },
  {
    id: 'msg-arch-002',
    conversation_id: 'conv-archived-001',
    sender_id: 'user-field-agent-1',
    content: 'Good morning sir. Yes sir, all materials ready, moving towards Agodi Post Office PU 001 now.',
    message_status: 'READ',
    idempotency_key: 'idem-arch-002',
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
    created_at: '2026-10-07T05:52:00Z',
  },
  {
    id: 'msg-arch-003',
    conversation_id: 'conv-archived-001',
    sender_id: 'user-supervisor-past-1',
    content: 'ATTENTION ABAYOMI: By directive of State Election Command, I am handing over Ibadan North field supervision to Mrs. Folake Adesina (+234 802 444 5566). Your terminal and station updates will now report directly to her console. All our morning instructions remain valid. Best of luck today!',
    message_status: 'READ',
    idempotency_key: 'idem-arch-003',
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
    created_at: '2026-10-07T06:28:00Z',
  },
  {
    id: 'msg-arch-004',
    conversation_id: 'conv-archived-001',
    sender_id: 'user-field-agent-1',
    content: 'Noted sir. Thank you for the morning handover briefing. Transitioning to Mrs. Adesina now.',
    message_status: 'READ',
    idempotency_key: 'idem-arch-004',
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
    created_at: '2026-10-07T06:30:00Z',
  },

  // Conversation 3: Situation Room Direct Desk
  {
    id: 'msg-sit-001',
    conversation_id: 'conv-situation-room',
    sender_id: 'user-situation-room-1',
    content: 'COMMUNICATION ADVISORY: All polling units in Ibadan North, Ibadan South-West, and Akinyele are instructed to log hourly voter queue estimates.',
    message_status: 'READ',
    idempotency_key: 'idem-sit-001',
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
    created_at: '2026-10-07T07:00:00Z',
  },
  {
    id: 'msg-sit-002',
    conversation_id: 'conv-situation-room',
    sender_id: 'user-situation-room-1',
    content: 'LEGAL STATUTORY REMINDER: Official poll closing time is 14:30. Any registered voter on the queue prior to 14:30 MUST be accredited and permitted to vote according to INEC Electoral Act 2022 §50.',
    message_status: 'DELIVERED',
    idempotency_key: 'idem-sit-002',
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
    created_at: '2026-10-07T14:30:00Z',
  },

  // Conversation 4: Rapid Response Desk
  {
    id: 'msg-lga-001',
    conversation_id: 'conv-lga-response',
    sender_id: 'user-qrt-1',
    content: 'Quick Response Escort Unit 3 is on patrol across Agodi and Bodija wards. Report any logistics shortages or security threats immediately.',
    message_status: 'READ',
    idempotency_key: 'idem-lga-001',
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
    created_at: '2026-10-07T08:00:00Z',
  },
  {
    id: 'msg-lga-002',
    conversation_id: 'conv-lga-response',
    sender_id: 'user-field-agent-1',
    content: 'PU 001 is peaceful and well secured by Nigeria Police and Civil Defence personnel.',
    message_status: 'READ',
    idempotency_key: 'idem-lga-002',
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
    created_at: '2026-10-07T08:05:00Z',
  },

  // Agent conversations for supervisors
  {
    id: 'msg-chioma-001',
    conversation_id: 'conv-agent-chioma',
    sender_id: 'user-field-agent-2',
    content: 'Good day ma. Form EC8A results uploaded for PU 002 (Court of Appeal Gate). Ready for reviewer inspection.',
    message_status: 'READ',
    idempotency_key: 'idem-chioma-001',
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
    created_at: '2026-10-07T16:10:00Z',
  },
  {
    id: 'msg-tunde-001',
    conversation_id: 'conv-agent-tunde',
    sender_id: 'user-field-agent-3',
    content: 'Accreditation concluded peacefully at Total Garden Junction PU 003. Sorting ballots now.',
    message_status: 'READ',
    idempotency_key: 'idem-tunde-001',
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
    created_at: '2026-10-07T15:45:00Z',
  },
  {
    id: 'msg-rasheed-001',
    conversation_id: 'conv-agent-rasheed',
    sender_id: 'user-field-agent-4',
    content: 'Voting on schedule at PU 004 Bodija. Minor queue congestion resolved by additional ad-hoc officer.',
    message_status: 'READ',
    idempotency_key: 'idem-rasheed-001',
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
    created_at: '2026-10-07T14:15:00Z',
  },
];

// ============================================================
// 7. SITUATION ROOM AGGREGATE METRICS
// ============================================================

export const MOCK_METRICS: SituationRoomMetrics = {
  total_polling_units: 4783,
  assigned_polling_units: 4692,
  unassigned_polling_units: 91,
  agents_assigned: 4692,
  agents_online: 4428,
  agents_offline: 264,
  agents_checked_in: 4580,
  agents_not_checked_in: 112,
  reports_received: 18450,
  reports_pending: 142,
  reports_under_review: 310,
  verified_reports: 17998,
  active_incidents: 14,
  emergencies: 0,
  result_submissions: 3412,
  verified_results: 3180,
  discrepancies: 8,
  coverage_percentage: 98.1,
};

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

export const MOCK_LGA_STATUS_ROWS: LGAStatusRow[] = OYO_LGAS.map((lga, idx) => {
  const basePUs = 120 + (idx * 7) % 65;
  const covered = Math.floor(basePUs * (0.94 + ((idx % 5) * 0.012)));
  const incidents = (idx % 6 === 0) ? 2 : (idx % 4 === 0 ? 1 : 0);
  const emergencies = 0;
  const results = Math.floor(covered * (0.75 + (idx % 4) * 0.06));
  const verified = Math.floor(results * 0.94);
  const turnout = (51.5 + ((idx * 2.9) % 14)).toFixed(1) + '%';
  const status = incidents > 1 ? 'ATTENTION' : 'OPTIMAL';

  const registered = basePUs * 680;
  const accredited = Math.floor(registered * (parseFloat(turnout) / 100));

  // APM Winner across all 33 LGAs
  const leading_party: 'APM' | 'APC' | 'PDP' | 'A' = 'APM';
  const leading_candidate = 'ADEKANMBI ABIMBOLA (APM)';
  const apm_votes = Math.floor(accredited * (0.53 + ((idx % 4) * 0.015)));
  const apc_votes = Math.floor(accredited * (0.26 - ((idx % 3) * 0.012)));
  const pdp_votes = Math.floor(accredited * 0.14);
  const accord_votes = Math.floor(accredited * 0.05);
  const lp_votes = Math.floor(accredited * 0.02);

  const total_valid_votes = apm_votes + apc_votes + pdp_votes + accord_votes + lp_votes;
  const rejected_votes = Math.max(12, Math.floor(accredited - total_valid_votes));

  return {
    lga,
    total_pus: basePUs,
    covered_pus: covered,
    active_agents: covered - Math.floor(idx % 2),
    checked_in: covered,
    incidents_count: incidents,
    emergencies_count: emergencies,
    results_received: results,
    verified_results: verified,
    turnout_rate: turnout,
    status,
    leading_party,
    leading_candidate,
    apm_votes,
    apc_votes,
    pdp_votes,
    accord_votes,
    lp_votes,
    total_valid_votes,
    rejected_votes,
    registered_voters: registered,
    accredited_voters: accredited,
    collation_status: '100% COLLATED & CERTIFIED',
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
  heroStatusTicker: '33 LGAs Reporting • 4,783 Polling Units Monitored Live',
  heroMarqueeAlert: 'Certified Live Returns: Form EC8A Photographic Result Sheets Certified by Dual-Review Desk. APM candidates leading across all elections in Oyo State.',

  breakingNewsEnabled: true,
  breakingNewsText: 'ELECTION DAY ADVISORY: Collation is proceeding peacefully across all 33 Oyo State LGAs. Arithmetic checks and photo audits are active on all incoming Form EC8A uploads. APM maintains verified leads.',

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
}

export const PUBLIC_ELECTIONS: PublicElectionEvent[] = [
  {
    id: 'elec-oyo-gov-2027',
    name: 'Oyo State Governorship Election 2027',
    type: 'GOVERNORSHIP',
    scope: 'Statewide (33 LGAs)',
    constituencyCode: 'ST/30/GOV',
    date: 'Saturday, 13 March 2027',
    status: 'ACTIVE',
    isLive: true,
    totalEligiblePUs: 4783,
    pusReporting: 4032,
    coveragePercentage: 84.3,
    organisationVerifiedResults: 3202,
    underReviewCount: 142,
    openDiscrepancies: 14,
    lastUpdated: '10 mins ago',
    description: 'Executive office of the Governor of Oyo State across all 33 Local Government Areas and 351 Wards.',
    candidatesCount: 16,
  },
  {
    id: 'elec-oyo-sen-south-2027',
    name: 'Oyo South Senatorial District Election',
    type: 'SENATORIAL',
    scope: 'Oyo South (9 LGAs)',
    constituencyCode: 'SD/30/SOUTH',
    date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    isLive: true,
    totalEligiblePUs: 1450,
    pusReporting: 1427,
    coveragePercentage: 98.4,
    organisationVerifiedResults: 1390,
    underReviewCount: 32,
    openDiscrepancies: 5,
    lastUpdated: '14 mins ago',
    description: 'Senatorial representation covering Ibadan North, NE, NW, SE, SW, Ido, Ibarapa Central, East, and North.',
    candidatesCount: 15,
  },
  {
    id: 'elec-oyo-sen-central-2027',
    name: 'Oyo Central Senatorial District Election',
    type: 'SENATORIAL',
    scope: 'Oyo Central (11 LGAs)',
    constituencyCode: 'SD/30/CENTRAL',
    date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    isLive: true,
    totalEligiblePUs: 1620,
    pusReporting: 1584,
    coveragePercentage: 97.8,
    organisationVerifiedResults: 1520,
    underReviewCount: 54,
    openDiscrepancies: 10,
    lastUpdated: '18 mins ago',
    description: 'Senatorial representation covering Afijio, Akinyele, Atiba, Egbeda, Lagelu, Ogo Oluwa, Oluyole, Ona Ara, Oyo East, Oyo West, and Surulere.',
    candidatesCount: 11,
  },
  {
    id: 'elec-oyo-sen-north-2027',
    name: 'Oyo North Senatorial District Election',
    type: 'SENATORIAL',
    scope: 'Oyo North (13 LGAs)',
    constituencyCode: 'SD/30/NORTH',
    date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    isLive: true,
    totalEligiblePUs: 1713,
    pusReporting: 1660,
    coveragePercentage: 96.9,
    organisationVerifiedResults: 1612,
    underReviewCount: 41,
    openDiscrepancies: 7,
    lastUpdated: '22 mins ago',
    description: 'Senatorial representation covering Oke-Ogun and Ogbomoso zones across 13 Local Government Areas.',
    candidatesCount: 12,
  },
  {
    id: 'elec-oyo-rep-ibadan-north',
    name: 'Ibadan North Federal Constituency Election',
    type: 'FEDERAL_HOUSE_OF_REPRESENTATIVES',
    scope: 'Ibadan North LGA (FC/OY/01)',
    constituencyCode: 'FC/OY/01',
    date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    isLive: true,
    totalEligiblePUs: 432,
    pusReporting: 421,
    coveragePercentage: 97.5,
    organisationVerifiedResults: 405,
    underReviewCount: 12,
    openDiscrepancies: 4,
    lastUpdated: '25 mins ago',
    description: 'Federal House of Representatives constituency seat for Ibadan North Local Government Area.',
    candidatesCount: 11,
  },
  {
    id: 'elec-oyo-rep-ibadan-ne-se',
    name: 'Ibadan North-East / South-East Federal Constituency',
    type: 'FEDERAL_HOUSE_OF_REPRESENTATIVES',
    scope: 'Ibadan NE / SE LGAs (FC/OY/02)',
    constituencyCode: 'FC/OY/02',
    date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    isLive: true,
    totalEligiblePUs: 512,
    pusReporting: 498,
    coveragePercentage: 97.2,
    organisationVerifiedResults: 480,
    underReviewCount: 14,
    openDiscrepancies: 3,
    lastUpdated: '25 mins ago',
    description: 'Federal House of Representatives dual-LGA federal constituency.',
    candidatesCount: 10,
  },
  {
    id: 'elec-oyo-rep-ibadan-nw-sw',
    name: 'Ibadan North-West / South-West Federal Constituency',
    type: 'FEDERAL_HOUSE_OF_REPRESENTATIVES',
    scope: 'Ibadan NW / SW LGAs (FC/OY/03)',
    constituencyCode: 'FC/OY/03',
    date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    isLive: true,
    totalEligiblePUs: 495,
    pusReporting: 480,
    coveragePercentage: 97.0,
    organisationVerifiedResults: 462,
    underReviewCount: 12,
    openDiscrepancies: 2,
    lastUpdated: '28 mins ago',
    description: 'Federal House of Representatives dual-LGA federal constituency.',
    candidatesCount: 8,
  },
  {
    id: 'elec-oyo-rep-ibarapa-east-ido',
    name: 'Ibarapa East / Ido Federal Constituency',
    type: 'FEDERAL_HOUSE_OF_REPRESENTATIVES',
    scope: 'Ibarapa East & Ido LGAs (FC/OY/04)',
    constituencyCode: 'FC/OY/04',
    date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    isLive: true,
    totalEligiblePUs: 380,
    pusReporting: 368,
    coveragePercentage: 96.8,
    organisationVerifiedResults: 350,
    underReviewCount: 11,
    openDiscrepancies: 3,
    lastUpdated: '30 mins ago',
    description: 'Federal constituency covering Ido and Ibarapa East Local Government Areas.',
    candidatesCount: 6,
  },
  {
    id: 'elec-oyo-rep-ibarapa-central-north',
    name: 'Ibarapa Central / Ibarapa North Federal Constituency',
    type: 'FEDERAL_HOUSE_OF_REPRESENTATIVES',
    scope: 'Ibarapa Central & North (FC/OY/05)',
    constituencyCode: 'FC/OY/05',
    date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    isLive: true,
    totalEligiblePUs: 290,
    pusReporting: 278,
    coveragePercentage: 95.8,
    organisationVerifiedResults: 265,
    underReviewCount: 8,
    openDiscrepancies: 1,
    lastUpdated: '32 mins ago',
    description: 'Federal constituency covering Ibarapa Central and Ibarapa North LGAs.',
    candidatesCount: 7,
  },
  {
    id: 'elec-oyo-rep-oluyole',
    name: 'Oluyole Federal Constituency Election',
    type: 'FEDERAL_HOUSE_OF_REPRESENTATIVES',
    scope: 'Oluyole LGA (FC/OY/06)',
    constituencyCode: 'FC/OY/06',
    date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    isLive: true,
    totalEligiblePUs: 310,
    pusReporting: 301,
    coveragePercentage: 97.1,
    organisationVerifiedResults: 290,
    underReviewCount: 7,
    openDiscrepancies: 2,
    lastUpdated: '35 mins ago',
    description: 'Federal constituency seat for Oluyole Local Government Area.',
    candidatesCount: 9,
  },
  {
    id: 'elec-oyo-rep-egbeda-onaara',
    name: 'Egbeda / Ona Ara Federal Constituency Election',
    type: 'FEDERAL_HOUSE_OF_REPRESENTATIVES',
    scope: 'Egbeda & Ona Ara LGAs (FC/OY/07)',
    constituencyCode: 'FC/OY/07',
    date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    isLive: true,
    totalEligiblePUs: 460,
    pusReporting: 442,
    coveragePercentage: 96.1,
    organisationVerifiedResults: 425,
    underReviewCount: 13,
    openDiscrepancies: 4,
    lastUpdated: '35 mins ago',
    description: 'Federal constituency seat for Egbeda and Ona Ara Local Government Areas.',
    candidatesCount: 8,
  },
  {
    id: 'elec-oyo-rep-akinyele-lagelu',
    name: 'Akinyele / Lagelu Federal Constituency Election',
    type: 'FEDERAL_HOUSE_OF_REPRESENTATIVES',
    scope: 'Akinyele & Lagelu LGAs (FC/OY/08)',
    constituencyCode: 'FC/OY/08',
    date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    isLive: true,
    totalEligiblePUs: 480,
    pusReporting: 462,
    coveragePercentage: 96.3,
    organisationVerifiedResults: 440,
    underReviewCount: 15,
    openDiscrepancies: 3,
    lastUpdated: '38 mins ago',
    description: 'Federal constituency seat for Akinyele and Lagelu Local Government Areas.',
    candidatesCount: 9,
  },
  {
    id: 'elec-oyo-rep-afijio-atiba-oyo',
    name: 'Afijio / Atiba / Oyo East / Oyo West Federal Constituency',
    type: 'FEDERAL_HOUSE_OF_REPRESENTATIVES',
    scope: 'Afijio, Atiba, Oyo East & West (FC/OY/09)',
    constituencyCode: 'FC/OY/09',
    date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    isLive: true,
    totalEligiblePUs: 510,
    pusReporting: 492,
    coveragePercentage: 96.5,
    organisationVerifiedResults: 475,
    underReviewCount: 12,
    openDiscrepancies: 2,
    lastUpdated: '40 mins ago',
    description: 'Greater Oyo Federal Constituency spanning 4 Local Government Areas.',
    candidatesCount: 10,
  },
  {
    id: 'elec-oyo-rep-ogo-oluwa-surulere',
    name: 'Ogo Oluwa / Surulere Federal Constituency Election',
    type: 'FEDERAL_HOUSE_OF_REPRESENTATIVES',
    scope: 'Ogo Oluwa & Surulere LGAs (FC/OY/10)',
    constituencyCode: 'FC/OY/10',
    date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    isLive: true,
    totalEligiblePUs: 320,
    pusReporting: 308,
    coveragePercentage: 96.2,
    organisationVerifiedResults: 295,
    underReviewCount: 9,
    openDiscrepancies: 1,
    lastUpdated: '42 mins ago',
    description: 'Federal constituency seat for Ogo Oluwa and Surulere Local Government Areas.',
    candidatesCount: 6,
  },
  {
    id: 'elec-oyo-rep-ogbomoso-north-south',
    name: 'Ogbomoso North / South / Oriire Federal Constituency',
    type: 'FEDERAL_HOUSE_OF_REPRESENTATIVES',
    scope: 'Ogbomoso North, South & Oriire (FC/OY/11)',
    constituencyCode: 'FC/OY/11',
    date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    isLive: true,
    totalEligiblePUs: 530,
    pusReporting: 512,
    coveragePercentage: 96.6,
    organisationVerifiedResults: 495,
    underReviewCount: 14,
    openDiscrepancies: 3,
    lastUpdated: '45 mins ago',
    description: 'Federal constituency covering Ogbomoso North, Ogbomoso South, and Oriire LGAs.',
    candidatesCount: 8,
  },
  {
    id: 'elec-oyo-rep-iseyin-itesiwaju',
    name: 'Iseyin / Itesiwaju / Iwajowa / Kajola Federal Constituency',
    type: 'FEDERAL_HOUSE_OF_REPRESENTATIVES',
    scope: 'Iseyin, Itesiwaju, Iwajowa & Kajola (FC/OY/12)',
    constituencyCode: 'FC/OY/12',
    date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    isLive: true,
    totalEligiblePUs: 560,
    pusReporting: 541,
    coveragePercentage: 96.6,
    organisationVerifiedResults: 520,
    underReviewCount: 16,
    openDiscrepancies: 4,
    lastUpdated: '48 mins ago',
    description: 'Oke-Ogun South Federal Constituency covering 4 Local Government Areas.',
    candidatesCount: 9,
  },
  {
    id: 'elec-oyo-rep-saki',
    name: 'Saki East / Saki West / Atisbo Federal Constituency',
    type: 'FEDERAL_HOUSE_OF_REPRESENTATIVES',
    scope: 'Saki East, Saki West & Atisbo (FC/OY/13)',
    constituencyCode: 'FC/OY/13',
    date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    isLive: true,
    totalEligiblePUs: 490,
    pusReporting: 472,
    coveragePercentage: 96.3,
    organisationVerifiedResults: 455,
    underReviewCount: 12,
    openDiscrepancies: 3,
    lastUpdated: '50 mins ago',
    description: 'Oke-Ogun North Central Federal Constituency.',
    candidatesCount: 7,
  },
  {
    id: 'elec-oyo-rep-irepo-olornsogo',
    name: 'Irepo / Olorunsogo / Oorelope Federal Constituency',
    type: 'FEDERAL_HOUSE_OF_REPRESENTATIVES',
    scope: 'Irepo, Olorunsogo & Oorelope (FC/OY/14)',
    constituencyCode: 'FC/OY/14',
    date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    isLive: true,
    totalEligiblePUs: 360,
    pusReporting: 345,
    coveragePercentage: 95.8,
    organisationVerifiedResults: 330,
    underReviewCount: 10,
    openDiscrepancies: 2,
    lastUpdated: '52 mins ago',
    description: 'Oke-Ogun Far North Federal Constituency.',
    candidatesCount: 6,
  },
  {
    id: 'elec-oyo-lg-chairmanship-2027',
    name: 'Oyo State Local Government Chairmanship Elections 2027',
    type: 'LOCAL_GOVERNMENT_CHAIRMANSHIP',
    scope: 'Statewide (33 LGAs)',
    constituencyCode: 'LG/30/CHAIR',
    date: 'Saturday, 15 May 2027',
    isoDate: '2027-05-15T08:00:00Z',
    status: 'CONFIGURED',
    isLive: false,
    totalEligiblePUs: 4783,
    pusReporting: 0,
    coveragePercentage: 0,
    organisationVerifiedResults: 0,
    underReviewCount: 0,
    openDiscrepancies: 0,
    lastUpdated: 'Scheduled Event',
    description: 'Executive Local Government Council Chairmanship elections across all 33 Local Government Areas of Oyo State.',
    candidatesCount: 0,
  },
  {
    id: 'elec-oyo-assembly-ib-north-1',
    name: 'Ibadan North I State Constituency Assembly Election',
    type: 'STATE_HOUSE_OF_ASSEMBLY',
    scope: 'Ibadan North Constituency I',
    constituencyCode: 'SC/OY/01',
    date: 'Saturday, 13 March 2027',
    status: 'ACTIVE',
    isLive: true,
    totalEligiblePUs: 215,
    pusReporting: 198,
    coveragePercentage: 92.1,
    organisationVerifiedResults: 186,
    underReviewCount: 10,
    openDiscrepancies: 2,
    lastUpdated: '30 mins ago',
    description: 'Oyo State House of Assembly seat for Ibadan North Constituency I.',
    candidatesCount: 4,
  },
];

// ============================================================
// 8. CANDIDATE STANDINGS DATA (NEUTRAL, UNBIASED)
// ============================================================

export type { CandidateStanding } from './authoritative-candidates';
export {
  AUTHORITATIVE_PARTIES,
  GUBERNATORIAL_CANDIDATES,
  SENATORIAL_SOUTH_CANDIDATES,
  SENATORIAL_CENTRAL_CANDIDATES,
  SENATORIAL_NORTH_CANDIDATES,
  REP_AFIJIO_ATIBA_OYO_CANDIDATES,
  REP_AKINYELE_LAGELU_CANDIDATES,
  REP_EGBEDA_ONAARA_CANDIDATES,
  REP_IBARAPA_CENTRAL_NORTH_CANDIDATES,
  REP_IBARAPA_EAST_IDO_CANDIDATES,
  REP_SAKI_CANDIDATES,
  REP_IREPO_OLORNSOGO_CANDIDATES,
  REP_ISEYIN_ITESIWAJU_CANDIDATES,
  REP_OGBOMOSO_NORTH_SOUTH_CANDIDATES,
  REP_OGO_OLUWA_SURULERE_CANDIDATES,
  REP_OLUYOLE_CANDIDATES,
  REP_IBADAN_NE_SE_CANDIDATES,
  REP_IBADAN_NW_SW_CANDIDATES,
  REP_IBADAN_NORTH_CANDIDATES,
  ELECTION_CANDIDATES_MAP,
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
    answer: 'Reporting Coverage represents the exact ratio of distinct eligible polling units with at least one qualifying report received, divided by the total number of eligible polling units in that election scope (e.g. 4,032 reporting units out of 4,783 total units = 84.3% coverage). The numerator never exceeds the denominator.',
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

// ============================================================
// 11. RECENT VERIFICATION ACTIVITY (PUBLIC AUDIT LOG)
// ============================================================

export interface PublicAuditEntry {
  id: string;
  timeAgo: string;
  timestamp: string;
  pollingUnitCode: string;
  pollingUnitName: string;
  lgaName: string;
  actionType: 'FORM_PUBLISHED' | 'VERIFICATION_CONFIRMED' | 'DISCREPANCY_FLAGGED' | 'METHODOLOGY_UPDATE';
  status: 'ORGANISATION_VERIFIED' | 'UNDER_REVIEW' | 'PUBLISHED';
  summary: string;
}

export const PUBLIC_AUDIT_LOG: PublicAuditEntry[] = [
  {
    id: 'audit-001',
    timeAgo: '4 mins ago',
    timestamp: '2026-10-07T16:50:00Z',
    pollingUnitCode: '30/01/01/001',
    pollingUnitName: 'Agodi Post Office Open Space',
    lgaName: 'Ibadan North',
    actionType: 'FORM_PUBLISHED',
    status: 'PUBLISHED',
    summary: 'Form EC8A certified return published with 6 co-signed party agent endorsements.',
  },
  {
    id: 'audit-002',
    timeAgo: '12 mins ago',
    timestamp: '2026-10-07T16:42:00Z',
    pollingUnitCode: '30/01/02/004',
    pollingUnitName: 'Mokola Primary School I',
    lgaName: 'Ibadan North',
    actionType: 'VERIFICATION_CONFIRMED',
    status: 'ORGANISATION_VERIFIED',
    summary: 'Dual reviewer audit completed. BVAS accreditation cross-match passed.',
  },
  {
    id: 'audit-003',
    timeAgo: '19 mins ago',
    timestamp: '2026-10-07T16:35:00Z',
    pollingUnitCode: '30/01/03/012',
    pollingUnitName: 'Bodija Market Square Ground',
    lgaName: 'Ibadan North',
    actionType: 'FORM_PUBLISHED',
    status: 'PUBLISHED',
    summary: 'Form EC8A return published. 501 valid votes, 11 rejected votes.',
  },
  {
    id: 'audit-004',
    timeAgo: '27 mins ago',
    timestamp: '2026-10-07T16:27:00Z',
    pollingUnitCode: '30/02/01/003',
    pollingUnitName: 'Iwo Road Motor Park Gate Space',
    lgaName: 'Ibadan North-East',
    actionType: 'DISCREPANCY_FLAGGED',
    status: 'UNDER_REVIEW',
    summary: 'Arithmetical mismatch flagged (+4 vote deviation vs BVAS count). Transferred to Legal Desk.',
  },
  {
    id: 'audit-005',
    timeAgo: '35 mins ago',
    timestamp: '2026-10-07T16:19:00Z',
    pollingUnitCode: '30/27/01/003',
    pollingUnitName: 'Abogunde Town Hall Open Space',
    lgaName: 'Ogbomoso North',
    actionType: 'VERIFICATION_CONFIRMED',
    status: 'ORGANISATION_VERIFIED',
    summary: 'Review completed. Complete reconciliation with LGA desk tally.',
  },
];

