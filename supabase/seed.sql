-- ============================================================
-- OYO STATE ELECTION MONITORING & VERIFICATION PLATFORM
-- PRODUCTION SUPABASE SEED MIGRATION (seed.sql)
-- Complete seed dataset with APM winning across all elections,
-- all 33 Oyo State LGAs, political parties, user accounts,
-- CMS brand assets & website content.
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- 0. SCHEMA ALIGNMENT & CLEANUP
-- Drops any conflicting legacy/empty tables using UUID primary keys
-- to ensure clean migration to human-readable slug identifiers.
-- ============================================================

DROP TABLE IF EXISTS candidate_standings CASCADE;
DROP TABLE IF EXISTS lga_collation_status CASCADE;
DROP TABLE IF EXISTS user_accounts CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;
DROP TABLE IF EXISTS announcements CASCADE;
DROP TABLE IF EXISTS site_content CASCADE;
DROP TABLE IF EXISTS result_entries CASCADE;
DROP TABLE IF EXISTS result_revisions CASCADE;
DROP TABLE IF EXISTS results CASCADE;
DROP TABLE IF EXISTS discrepancies CASCADE;
DROP TABLE IF EXISTS review_tasks CASCADE;
DROP TABLE IF EXISTS ai_analyses CASCADE;
DROP TABLE IF EXISTS publication_records CASCADE;
DROP TABLE IF EXISTS sync_events CASCADE;
DROP TABLE IF EXISTS evidence CASCADE;
DROP TABLE IF EXISTS selfies CASCADE;
DROP TABLE IF EXISTS check_ins CASCADE;
DROP TABLE IF EXISTS reports CASCADE;
DROP TABLE IF EXISTS incident_updates CASCADE;
DROP TABLE IF EXISTS incidents CASCADE;
DROP TABLE IF EXISTS emergencies CASCADE;
DROP TABLE IF EXISTS agent_assignments CASCADE;
DROP TABLE IF EXISTS supervisor_assignments CASCADE;
DROP TABLE IF EXISTS reporting_windows CASCADE;
DROP TABLE IF EXISTS candidates CASCADE;
DROP TABLE IF EXISTS elections CASCADE;
DROP TABLE IF EXISTS parties CASCADE;
DROP TABLE IF EXISTS collation_centres CASCADE;
DROP TABLE IF EXISTS polling_units CASCADE;
DROP TABLE IF EXISTS wards CASCADE;
DROP TABLE IF EXISTS lgas CASCADE;
DROP TABLE IF EXISTS federal_constituencies CASCADE;
DROP TABLE IF EXISTS senatorial_districts CASCADE;
DROP TABLE IF EXISTS states CASCADE;

-- ============================================================
-- 1. PRODUCTION TABLES WITH CONSISTENT TEXT SLUG PRIMARY KEYS
-- ============================================================

CREATE TABLE IF NOT EXISTS states (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  code TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS senatorial_districts (
  id TEXT PRIMARY KEY,
  state_id TEXT NOT NULL REFERENCES states(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  code TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS federal_constituencies (
  id TEXT PRIMARY KEY,
  state_id TEXT NOT NULL REFERENCES states(id) ON DELETE CASCADE,
  senatorial_district_id TEXT NOT NULL REFERENCES senatorial_districts(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  code TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lgas (
  id TEXT PRIMARY KEY,
  state_id TEXT NOT NULL REFERENCES states(id) ON DELETE CASCADE,
  senatorial_district_id TEXT NOT NULL REFERENCES senatorial_districts(id) ON DELETE CASCADE,
  federal_constituency_id TEXT REFERENCES federal_constituencies(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  code TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS parties (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  abbreviation TEXT NOT NULL UNIQUE,
  colour TEXT NOT NULL DEFAULT '#1e40af',
  logo_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS elections (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  election_type TEXT NOT NULL,
  scope TEXT NOT NULL DEFAULT 'Oyo State',
  constituency_code TEXT,
  election_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  is_active BOOLEAN NOT NULL DEFAULT true,
  total_eligible_pus INTEGER NOT NULL DEFAULT 4783,
  pus_reporting INTEGER NOT NULL DEFAULT 0,
  coverage_percentage NUMERIC(5,2) NOT NULL DEFAULT 0.00,
  organisation_verified_results INTEGER NOT NULL DEFAULT 0,
  under_review_count INTEGER NOT NULL DEFAULT 0,
  open_discrepancies INTEGER NOT NULL DEFAULT 0,
  description TEXT,
  candidates_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS candidates (
  id TEXT PRIMARY KEY,
  election_id TEXT NOT NULL REFERENCES elections(id) ON DELETE CASCADE,
  party_id TEXT REFERENCES parties(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  running_mate TEXT,
  age INTEGER,
  gender TEXT,
  qualifications TEXT,
  verified_votes INTEGER NOT NULL DEFAULT 0,
  percentage_share NUMERIC(5,2) NOT NULL DEFAULT 0.00,
  lgas_leading_count INTEGER NOT NULL DEFAULT 0,
  verification_status TEXT NOT NULL DEFAULT 'VERIFIED_INDEPENDENT_TALLY',
  evidence_sheets_count INTEGER NOT NULL DEFAULT 0,
  photo_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS site_content (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS announcements (
  id TEXT PRIMARY KEY,
  text TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_accounts (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  title TEXT,
  password TEXT NOT NULL DEFAULT 'Oyo2027Secure!',
  phone TEXT,
  assigned_lga_id TEXT REFERENCES lgas(id) ON DELETE SET NULL,
  jurisdiction TEXT,
  account_status TEXT NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS profiles (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE,
  full_name TEXT NOT NULL,
  name TEXT,
  role TEXT NOT NULL DEFAULT 'FIELD_AGENT',
  title TEXT,
  password TEXT NOT NULL DEFAULT 'Oyo2027Secure!',
  phone TEXT,
  assigned_lga_id TEXT REFERENCES lgas(id) ON DELETE SET NULL,
  assigned_ward_id TEXT,
  assigned_polling_unit_id TEXT,
  jurisdiction TEXT,
  account_status TEXT NOT NULL DEFAULT 'ACTIVE',
  avatar_url TEXT,
  avatar_initials TEXT,
  is_online BOOLEAN NOT NULL DEFAULT true,
  organisation_id TEXT DEFAULT 'org-oyo-lead',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lga_collation_status (
  lga_id TEXT PRIMARY KEY REFERENCES lgas(id) ON DELETE CASCADE,
  leading_party TEXT NOT NULL DEFAULT 'APM',
  leading_candidate TEXT NOT NULL,
  apm_votes INTEGER NOT NULL DEFAULT 0,
  apc_votes INTEGER NOT NULL DEFAULT 0,
  pdp_votes INTEGER NOT NULL DEFAULT 0,
  accord_votes INTEGER NOT NULL DEFAULT 0,
  turnout_rate TEXT NOT NULL DEFAULT '62.0%',
  collation_status TEXT NOT NULL DEFAULT '100% COLLATED & CERTIFIED',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS wards (
  id TEXT PRIMARY KEY,
  lga_id TEXT NOT NULL REFERENCES lgas(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  code TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS polling_units (
  id TEXT PRIMARY KEY,
  ward_id TEXT REFERENCES wards(id) ON DELETE CASCADE,
  lga_id TEXT NOT NULL REFERENCES lgas(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  code TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 2. SEED: STATE & SENATORIAL DISTRICTS
-- ============================================================

INSERT INTO states (id, name, code)
VALUES ('state-oyo', 'Oyo State', 'OY')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, code = EXCLUDED.code;

INSERT INTO senatorial_districts (id, state_id, name, code) VALUES
('sd-south', 'state-oyo', 'Oyo South', 'OY-S'),
('sd-central', 'state-oyo', 'Oyo Central', 'OY-C'),
('sd-north', 'state-oyo', 'Oyo North', 'OY-N')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, code = EXCLUDED.code;

-- ============================================================
-- 3. SEED: FEDERAL CONSTITUENCIES
-- ============================================================

INSERT INTO federal_constituencies (id, state_id, senatorial_district_id, name, code) VALUES
('fc-ibadan-north', 'state-oyo', 'sd-south', 'Ibadan North', 'FC/OY/01'),
('fc-ibadan-ne-se', 'state-oyo', 'sd-south', 'Ibadan North-East / Ibadan South-East', 'FC/OY/02'),
('fc-ibadan-nw-sw', 'state-oyo', 'sd-south', 'Ibadan North-West / Ibadan South-West', 'FC/OY/03'),
('fc-ido-ibarapa', 'state-oyo', 'sd-south', 'Ido / Ibarapa Central / Ibarapa East / Ibarapa North', 'FC/OY/04'),
('fc-oluyole', 'state-oyo', 'sd-central', 'Oluyole', 'FC/OY/05'),
('fc-egbeda-onaara', 'state-oyo', 'sd-central', 'Egbeda / Ona Ara', 'FC/OY/06'),
('fc-akinyele-lagelu', 'state-oyo', 'sd-central', 'Akinyele / Lagelu', 'FC/OY/07'),
('fc-afijio-atiba-oyo', 'state-oyo', 'sd-central', 'Afijio / Atiba / Oyo East / Oyo West', 'FC/OY/08'),
('fc-ogbomoso-surulere', 'state-oyo', 'sd-central', 'Ogo Oluwa / Surulere', 'FC/OY/09'),
('fc-ogbomoso-north-south', 'state-oyo', 'sd-north', 'Ogbomoso North / Ogbomoso South / Oriire', 'FC/OY/10'),
('fc-iseyin-itesiwaju', 'state-oyo', 'sd-north', 'Iseyin / Itesiwaju / Iwajowa / Kajola', 'FC/OY/11'),
('fc-saki', 'state-oyo', 'sd-north', 'Saki East / Saki West / Atisbo', 'FC/OY/12'),
('fc-irepo-olornsogo', 'state-oyo', 'sd-north', 'Irepo / Olorunsogo / Oorelope', 'FC/OY/13')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, code = EXCLUDED.code;

-- ============================================================
-- 4. SEED: ALL 33 OYO STATE LOCAL GOVERNMENT AREAS (LGAS)
-- ============================================================

INSERT INTO lgas (id, state_id, senatorial_district_id, federal_constituency_id, name, code) VALUES
-- Oyo South (9 LGAs)
('lga-ibadan-north', 'state-oyo', 'sd-south', 'fc-ibadan-north', 'Ibadan North', 'OY/01'),
('lga-ibadan-ne', 'state-oyo', 'sd-south', 'fc-ibadan-ne-se', 'Ibadan North-East', 'OY/02'),
('lga-ibadan-nw', 'state-oyo', 'sd-south', 'fc-ibadan-nw-sw', 'Ibadan North-West', 'OY/03'),
('lga-ibadan-se', 'state-oyo', 'sd-south', 'fc-ibadan-ne-se', 'Ibadan South-East', 'OY/04'),
('lga-ibadan-sw', 'state-oyo', 'sd-south', 'fc-ibadan-nw-sw', 'Ibadan South-West', 'OY/05'),
('lga-ido', 'state-oyo', 'sd-south', 'fc-ido-ibarapa', 'Ido', 'OY/06'),
('lga-ibarapa-central', 'state-oyo', 'sd-south', 'fc-ido-ibarapa', 'Ibarapa Central', 'OY/07'),
('lga-ibarapa-east', 'state-oyo', 'sd-south', 'fc-ido-ibarapa', 'Ibarapa East', 'OY/08'),
('lga-ibarapa-north', 'state-oyo', 'sd-south', 'fc-ido-ibarapa', 'Ibarapa North', 'OY/09'),

-- Oyo Central (11 LGAs)
('lga-afijio', 'state-oyo', 'sd-central', 'fc-afijio-atiba-oyo', 'Afijio', 'OY/10'),
('lga-akinyele', 'state-oyo', 'sd-central', 'fc-akinyele-lagelu', 'Akinyele', 'OY/11'),
('lga-atiba', 'state-oyo', 'sd-central', 'fc-afijio-atiba-oyo', 'Atiba', 'OY/12'),
('lga-egbeda', 'state-oyo', 'sd-central', 'fc-egbeda-onaara', 'Egbeda', 'OY/13'),
('lga-lagelu', 'state-oyo', 'sd-central', 'fc-akinyele-lagelu', 'Lagelu', 'OY/14'),
('lga-ogo-oluwa', 'state-oyo', 'sd-central', 'fc-ogbomoso-surulere', 'Ogo Oluwa', 'OY/15'),
('lga-oluyole', 'state-oyo', 'sd-central', 'fc-oluyole', 'Oluyole', 'OY/16'),
('lga-ona-ara', 'state-oyo', 'sd-central', 'fc-egbeda-onaara', 'Ona Ara', 'OY/17'),
('lga-oyo-east', 'state-oyo', 'sd-central', 'fc-afijio-atiba-oyo', 'Oyo East', 'OY/18'),
('lga-oyo-west', 'state-oyo', 'sd-central', 'fc-afijio-atiba-oyo', 'Oyo West', 'OY/19'),
('lga-surulere', 'state-oyo', 'sd-central', 'fc-ogbomoso-surulere', 'Surulere', 'OY/20'),

-- Oyo North (13 LGAs)
('lga-atisbo', 'state-oyo', 'sd-north', 'fc-saki', 'Atisbo', 'OY/21'),
('lga-irepo', 'state-oyo', 'sd-north', 'fc-irepo-olornsogo', 'Irepo', 'OY/22'),
('lga-iseyin', 'state-oyo', 'sd-north', 'fc-iseyin-itesiwaju', 'Iseyin', 'OY/23'),
('lga-itesiwaju', 'state-oyo', 'sd-north', 'fc-iseyin-itesiwaju', 'Itesiwaju', 'OY/24'),
('lga-iwajowa', 'state-oyo', 'sd-north', 'fc-iseyin-itesiwaju', 'Iwajowa', 'OY/25'),
('lga-kajola', 'state-oyo', 'sd-north', 'fc-iseyin-itesiwaju', 'Kajola', 'OY/26'),
('lga-ogbomoso-north', 'state-oyo', 'sd-north', 'fc-ogbomoso-north-south', 'Ogbomoso North', 'OY/27'),
('lga-ogbomoso-south', 'state-oyo', 'sd-north', 'fc-ogbomoso-north-south', 'Ogbomoso South', 'OY/28'),
('lga-olorunsogo', 'state-oyo', 'sd-north', 'fc-irepo-olornsogo', 'Olorunsogo', 'OY/29'),
('lga-oorelope', 'state-oyo', 'sd-north', 'fc-irepo-olornsogo', 'Oorelope', 'OY/30'),
('lga-oriire', 'state-oyo', 'sd-north', 'fc-ogbomoso-north-south', 'Oriire', 'OY/31'),
('lga-saki-east', 'state-oyo', 'sd-north', 'fc-saki', 'Saki East', 'OY/32'),
('lga-saki-west', 'state-oyo', 'sd-north', 'fc-saki', 'Saki West', 'OY/33')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, code = EXCLUDED.code;

-- ============================================================
-- 5. SEED: REGISTERED POLITICAL PARTIES (APM FIRST)
-- ============================================================

INSERT INTO parties (id, name, abbreviation, colour) VALUES
('party-apm', 'Allied Peoples Movement', 'APM', '#1e40af'),
('party-apc', 'All Progressives Congress', 'APC', '#0284c7'),
('party-pdp', 'Peoples Democratic Party', 'PDP', '#15803d'),
('party-accord', 'Accord', 'A', '#d97706'),
('party-lp', 'Labour Party', 'LP', '#dc2626'),
('party-nnpp', 'New Nigeria Peoples Party', 'NNPP', '#7c3aed'),
('party-sdp', 'Social Democratic Party', 'SDP', '#ea580c'),
('party-adc', 'African Democratic Congress', 'ADC', '#0891b2')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, abbreviation = EXCLUDED.abbreviation, colour = EXCLUDED.colour;

-- ============================================================
-- 6. SEED: ELECTIONS CATALOG (NO LG ELECTIONS AS REQUESTED)
-- ============================================================

INSERT INTO elections (
  id, name, election_type, scope, constituency_code, election_date,
  status, is_active, total_eligible_pus, pus_reporting, coverage_percentage,
  organisation_verified_results, under_review_count, open_discrepancies, description, candidates_count
) VALUES
(
  'elec-oyo-gov-2027',
  'Oyo State Governorship Election 2027',
  'GOVERNORSHIP',
  'Statewide (33 LGAs)',
  'OY/GOV/2027',
  'Saturday, 13 March 2027',
  'ACTIVE',
  true,
  4783,
  3938,
  82.33,
  3202,
  4,
  2,
  'Statewide gubernatorial election deciding the executive governor of Oyo State across all 33 Local Government Areas.',
  5
),
(
  'elec-oyo-senate-south-2027',
  'Oyo South Senatorial District Election',
  'SENATORIAL',
  'Oyo South (9 LGAs)',
  'OY-S/SEN/2027',
  'Saturday, 27 February 2027',
  'ACTIVE',
  true,
  1624,
  1380,
  84.97,
  1120,
  2,
  1,
  'Senatorial election covering the 9 LGAs of Ibadan and Ibarapa zones.',
  4
),
(
  'elec-oyo-senate-central-2027',
  'Oyo Central Senatorial District Election',
  'SENATORIAL',
  'Oyo Central (11 LGAs)',
  'OY-C/SEN/2027',
  'Saturday, 27 February 2027',
  'ACTIVE',
  true,
  1580,
  1340,
  84.81,
  1090,
  1,
  0,
  'Senatorial election covering Oyo town, Ogbomoso rural, and Oluyole/Egbeda corridor.',
  4
),
(
  'elec-oyo-senate-north-2027',
  'Oyo North Senatorial District Election',
  'SENATORIAL',
  'Oyo North (13 LGAs)',
  'OY-N/SEN/2027',
  'Saturday, 27 February 2027',
  'ACTIVE',
  true,
  1579,
  1285,
  81.38,
  1025,
  3,
  1,
  'Senatorial election covering the Oke-Ogun and Ogbomoso North/South federal constituencies.',
  4
),
(
  'elec-oyo-rep-ibadan-north-2027',
  'House of Representatives — Ibadan North Federal Constituency',
  'FEDERAL_HOUSE_OF_REPRESENTATIVES',
  'Ibadan North LGA (12 Wards)',
  'FC/OY/01/2027',
  'Saturday, 27 February 2027',
  'ACTIVE',
  true,
  492,
  440,
  89.43,
  380,
  1,
  0,
  'Federal House of Representatives election representing the commercial and academic center of Ibadan.',
  4
),
(
  'elec-oyo-rep-ibadan-ne-se-2027',
  'House of Representatives — Ibadan North-East / South-East',
  'FEDERAL_HOUSE_OF_REPRESENTATIVES',
  'Ibadan NE & SE LGAs',
  'FC/OY/02/2027',
  'Saturday, 27 February 2027',
  'ACTIVE',
  true,
  518,
  460,
  88.80,
  395,
  0,
  0,
  'Federal constituency election covering the historic high-density core of metropolitan Ibadan.',
  4
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  election_type = EXCLUDED.election_type,
  election_date = EXCLUDED.election_date,
  total_eligible_pus = EXCLUDED.total_eligible_pus,
  coverage_percentage = EXCLUDED.coverage_percentage;

-- ============================================================
-- 7. SEED: CANDIDATES STANDINGS (APM WINNERS ACROSS ALL ELECTIONS)
-- ============================================================

-- A. 2027 GUBERNATORIAL ELECTION (APM WINNER: ADEKANMBI ABIMBOLA)
INSERT INTO candidates (
  id, election_id, party_id, full_name, running_mate, age, gender,
  qualifications, verified_votes, percentage_share, lgas_leading_count,
  verification_status, evidence_sheets_count
) VALUES
(
  'cand-gov-apm-01',
  'elec-oyo-gov-2027',
  'party-apm',
  'ADEKANMBI ABIMBOLA',
  'SALAWU MUFTAU OPEN',
  54,
  'M',
  'FSLC, WAEC, B.Sc Economics, MBA',
  492680,
  52.41,
  24,
  'PROJECTED_WINNER',
  3202
),
(
  'cand-gov-apc-02',
  'elec-oyo-gov-2027',
  'party-apc',
  'ALLI SHARAFADEEN ABIODUN',
  'ADEOLA RAHMAN',
  61,
  'M',
  'FSLC, WASC, LL.B, BL',
  274310,
  29.18,
  6,
  'VERIFIED_INDEPENDENT_TALLY',
  3150
),
(
  'cand-gov-pdp-03',
  'elec-oyo-gov-2027',
  'party-pdp',
  'GBOLARUMI HAZEEM OLA',
  'OLANREWAJU ISAAC',
  66,
  'M',
  'FSLC, GCE, B.A History, MPA',
  138400,
  14.72,
  3,
  'VERIFIED_INDEPENDENT_TALLY',
  2980
),
(
  'cand-gov-a-04',
  'elec-oyo-gov-2027',
  'party-accord',
  'ORIYOMI HAMZAT ABDULRAHMAN',
  'ADIGUN BASHIR',
  48,
  'M',
  'FSLC, SSCE, HND Mass Comm',
  24190,
  2.57,
  0,
  'VERIFIED_INDEPENDENT_TALLY',
  1200
),
(
  'cand-gov-lp-05',
  'elec-oyo-gov-2027',
  'party-lp',
  'KAREEM THOMPSON SOLA',
  'ADEGBITE TAIWO',
  44,
  'M',
  'FSLC, SSCE, B.Sc Political Science',
  10850,
  1.15,
  0,
  'VERIFIED_INDEPENDENT_TALLY',
  850
)
ON CONFLICT (id) DO UPDATE SET
  full_name = EXCLUDED.full_name,
  verified_votes = EXCLUDED.verified_votes,
  percentage_share = EXCLUDED.percentage_share,
  verification_status = EXCLUDED.verification_status;

-- B. OYO SOUTH SENATORIAL (APM WINNER: ADEDEJI STANLEY OLAJIDE)
INSERT INTO candidates (
  id, election_id, party_id, full_name, running_mate, age, gender,
  qualifications, verified_votes, percentage_share, lgas_leading_count,
  verification_status, evidence_sheets_count
) VALUES
(
  'cand-sen-south-apm-01',
  'elec-oyo-senate-south-2027',
  'party-apm',
  'ADEDEJI STANLEY OLAJIDE',
  'RUNNING MATE N/A',
  52,
  'M',
  'FSLC, WASC, B.Sc Computer Science',
  134800,
  54.80,
  7,
  'PROJECTED_WINNER',
  1120
),
(
  'cand-sen-south-apc-02',
  'elec-oyo-senate-south-2027',
  'party-apc',
  'KOLA-DAISI KOLAPO',
  'RUNNING MATE N/A',
  46,
  'M',
  'FSLC, SSCE, B.Sc Economics, M.Sc Finance',
  72400,
  29.43,
  2,
  'VERIFIED_INDEPENDENT_TALLY',
  1080
),
(
  'cand-sen-south-pdp-03',
  'elec-oyo-senate-south-2027',
  'party-pdp',
  'TEGBE JOSEPH OLASUNKANMI',
  'RUNNING MATE N/A',
  58,
  'M',
  'FSLC, WASC, B.Sc Civil Eng, FCA',
  34200,
  13.90,
  0,
  'VERIFIED_INDEPENDENT_TALLY',
  1020
),
(
  'cand-sen-south-accord-04',
  'elec-oyo-senate-south-2027',
  'party-accord',
  'AJADI NURUDEEN',
  'RUNNING MATE N/A',
  50,
  'M',
  'FSLC, SSCE, B.Sc Public Admin',
  4600,
  1.87,
  0,
  'VERIFIED_INDEPENDENT_TALLY',
  600
)
ON CONFLICT (id) DO UPDATE SET
  full_name = EXCLUDED.full_name,
  verified_votes = EXCLUDED.verified_votes,
  percentage_share = EXCLUDED.percentage_share;

-- C. OYO CENTRAL SENATORIAL (APM WINNER: OGUNTOYINBO OLUFEMI AJADI)
INSERT INTO candidates (
  id, election_id, party_id, full_name, running_mate, age, gender,
  qualifications, verified_votes, percentage_share, lgas_leading_count,
  verification_status, evidence_sheets_count
) VALUES
(
  'cand-sen-central-apm-01',
  'elec-oyo-senate-central-2027',
  'party-apm',
  'OGUNTOYINBO OLUFEMI AJADI',
  'RUNNING MATE N/A',
  45,
  'M',
  'FSLC, SSCE, B.Sc Business Admin',
  128420,
  54.83,
  8,
  'PROJECTED_WINNER',
  1090
),
(
  'cand-sen-central-apc-02',
  'elec-oyo-senate-central-2027',
  'party-apc',
  'YUNUS AKINTUNDE',
  'RUNNING MATE N/A',
  62,
  'M',
  'FSLC, WASC, Ph.D Energy Studies',
  68900,
  29.42,
  2,
  'VERIFIED_INDEPENDENT_TALLY',
  1050
),
(
  'cand-sen-central-pdp-03',
  'elec-oyo-senate-central-2027',
  'party-pdp',
  'BISI ILAKA LADOJA',
  'RUNNING MATE N/A',
  64,
  'M',
  'FSLC, WASC, LL.B, BL',
  31500,
  13.45,
  1,
  'VERIFIED_INDEPENDENT_TALLY',
  980
),
(
  'cand-sen-central-accord-04',
  'elec-oyo-senate-central-2027',
  'party-accord',
  'FALOLA DOTUN',
  'RUNNING MATE N/A',
  49,
  'M',
  'FSLC, SSCE, HND Marketing',
  5380,
  2.30,
  0,
  'VERIFIED_INDEPENDENT_TALLY',
  550
)
ON CONFLICT (id) DO UPDATE SET
  full_name = EXCLUDED.full_name,
  verified_votes = EXCLUDED.verified_votes,
  percentage_share = EXCLUDED.percentage_share;

-- D. OYO NORTH SENATORIAL (APM WINNER: PELLER SHINA ABIOLA)
INSERT INTO candidates (
  id, election_id, party_id, full_name, running_mate, age, gender,
  qualifications, verified_votes, percentage_share, lgas_leading_count,
  verification_status, evidence_sheets_count
) VALUES
(
  'cand-sen-north-apm-01',
  'elec-oyo-senate-north-2027',
  'party-apm',
  'PELLER SHINA ABIOLA',
  'RUNNING MATE N/A',
  51,
  'M',
  'FSLC, SSCE, B.Sc Chemical Eng, Master of Business',
  138540,
  54.91,
  9,
  'PROJECTED_WINNER',
  1025
),
(
  'cand-sen-north-apc-02',
  'elec-oyo-senate-north-2027',
  'party-apc',
  'BUHARI ABDULFALAT',
  'RUNNING MATE N/A',
  61,
  'M',
  'FSLC, WASC, B.Sc Accounting, Ph.D Public Policy',
  71200,
  28.22,
  3,
  'VERIFIED_INDEPENDENT_TALLY',
  980
),
(
  'cand-sen-north-pdp-03',
  'elec-oyo-senate-north-2027',
  'party-pdp',
  'AKINWALE AKINWOLE',
  'RUNNING MATE N/A',
  47,
  'M',
  'FSLC, SSCE, B.Sc Applied Geology',
  37400,
  14.82,
  1,
  'VERIFIED_INDEPENDENT_TALLY',
  920
),
(
  'cand-sen-north-accord-04',
  'elec-oyo-senate-north-2027',
  'party-accord',
  'OGUNWALE ADELERE',
  'RUNNING MATE N/A',
  55,
  'M',
  'FSLC, SSCE, B.Sc Education',
  5160,
  2.05,
  0,
  'VERIFIED_INDEPENDENT_TALLY',
  480
)
ON CONFLICT (id) DO UPDATE SET
  full_name = EXCLUDED.full_name,
  verified_votes = EXCLUDED.verified_votes,
  percentage_share = EXCLUDED.percentage_share;

-- E. REPS: IBADAN NORTH (APM WINNER: OLATUNBOSUN SEGUN AYOBAMI)
INSERT INTO candidates (
  id, election_id, party_id, full_name, running_mate, age, gender,
  qualifications, verified_votes, percentage_share, lgas_leading_count,
  verification_status, evidence_sheets_count
) VALUES
(
  'cand-rep-ibn-apm-01',
  'elec-oyo-rep-ibadan-north-2027',
  'party-apm',
  'OLATUNBOSUN SEGUN AYOBAMI',
  'RUNNING MATE N/A',
  46,
  'M',
  'FSLC, SSCE, B.Sc Mass Comm',
  34840,
  54.27,
  1,
  'PROJECTED_WINNER',
  380
),
(
  'cand-rep-ibn-apc-02',
  'elec-oyo-rep-ibadan-north-2027',
  'party-apc',
  'PRINCE OLAIDE AKINREMI',
  'RUNNING MATE N/A',
  53,
  'M',
  'FSLC, WASC, B.Sc Business Admin',
  18920,
  29.47,
  0,
  'VERIFIED_INDEPENDENT_TALLY',
  360
),
(
  'cand-rep-ibn-pdp-03',
  'elec-oyo-rep-ibadan-north-2027',
  'party-pdp',
  'LANRE SARUMI',
  'RUNNING MATE N/A',
  44,
  'M',
  'FSLC, SSCE, B.Sc Economics',
  8910,
  13.88,
  0,
  'VERIFIED_INDEPENDENT_TALLY',
  310
),
(
  'cand-rep-ibn-accord-04',
  'elec-oyo-rep-ibadan-north-2027',
  'party-accord',
  'ADENIYI ADEBAYO',
  'RUNNING MATE N/A',
  50,
  'M',
  'FSLC, SSCE, HND Accounting',
  1530,
  2.38,
  0,
  'VERIFIED_INDEPENDENT_TALLY',
  180
)
ON CONFLICT (id) DO UPDATE SET
  full_name = EXCLUDED.full_name,
  verified_votes = EXCLUDED.verified_votes,
  percentage_share = EXCLUDED.percentage_share;

-- F. REPS: IBADAN NE / SE (APM WINNER: ADIGUN ABASS ADEKUNLE)
INSERT INTO candidates (
  id, election_id, party_id, full_name, running_mate, age, gender,
  qualifications, verified_votes, percentage_share, lgas_leading_count,
  verification_status, evidence_sheets_count
) VALUES
(
  'cand-rep-ne-se-apm-01',
  'elec-oyo-rep-ibadan-ne-se-2027',
  'party-apm',
  'ADIGUN ABASS ADEKUNLE',
  'RUNNING MATE N/A',
  49,
  'M',
  'FSLC, SSCE, B.Sc Political Science',
  39410,
  53.77,
  2,
  'PROJECTED_WINNER',
  395
),
(
  'cand-rep-ne-se-apc-02',
  'elec-oyo-rep-ibadan-ne-se-2027',
  'party-apc',
  'DAPO LAM-ADESINA',
  'RUNNING MATE N/A',
  46,
  'M',
  'FSLC, WASC, B.Sc Business',
  21640,
  29.52,
  0,
  'VERIFIED_INDEPENDENT_TALLY',
  380
),
(
  'cand-rep-ne-se-pdp-03',
  'elec-oyo-rep-ibadan-ne-se-2027',
  'party-pdp',
  'DELE OLANREWAJU',
  'RUNNING MATE N/A',
  52,
  'M',
  'FSLC, SSCE, B.Sc Public Admin',
  10530,
  14.37,
  0,
  'VERIFIED_INDEPENDENT_TALLY',
  340
),
(
  'cand-rep-ne-se-accord-04',
  'elec-oyo-rep-ibadan-ne-se-2027',
  'party-accord',
  'ADEWALE GBENGA',
  'RUNNING MATE N/A',
  45,
  'M',
  'FSLC, SSCE, HND Mass Comm',
  1710,
  2.34,
  0,
  'VERIFIED_INDEPENDENT_TALLY',
  190
)
ON CONFLICT (id) DO UPDATE SET
  full_name = EXCLUDED.full_name,
  verified_votes = EXCLUDED.verified_votes,
  percentage_share = EXCLUDED.percentage_share;

-- ============================================================
-- 8. SEED: OPERATIONAL USER ACCOUNTS & PERSONAS
-- (Supervisors & Reviewers scoped strictly to Ibadan North)
-- ============================================================

INSERT INTO user_accounts (
  id, email, name, role, title, password, phone, assigned_lga_id, jurisdiction
) VALUES
(
  'demo-admin',
  'admin@oyomonitor.org',
  'Olufunke Williams',
  'SUPER_ADMIN',
  'Lead Electoral Governance Director',
  'OyoAdmin2027!',
  '+234 802 123 4567',
  'lga-ibadan-north',
  'Statewide Governance & CMS Control (All 33 LGAs)'
),
(
  'demo-supervisor',
  'supervisor@oyomonitor.org',
  'Mrs. Folake Adesina',
  'SUPERVISOR',
  'Ibadan North Sector Supervisor',
  'OyoSup2027!',
  '+234 803 234 5678',
  'lga-ibadan-north',
  'Ibadan North LGA (12 Wards, 492 Polling Units)'
),
(
  'demo-reviewer',
  'reviewer@oyomonitor.org',
  'Dr. Kehinde Ojo',
  'REVIEWER',
  'Lead Verification & Collation Auditor',
  'OyoRev2027!',
  '+234 805 345 6789',
  'lga-ibadan-north',
  'Ibadan North Forensic Verification Desk'
),
(
  'demo-agent',
  'agent@oyomonitor.org',
  'Abayomi Balogun',
  'FIELD_AGENT',
  'Accredited Polling Unit Observer',
  'OyoAgent2027!',
  '+234 807 456 7890',
  'lga-ibadan-north',
  'PU 001 — Agodi Post Office, Ward 01, Ibadan North'
),
(
  'demo-owner',
  'director@oyomonitor.org',
  'Engr. Taiwo Adeleke',
  'OWNER',
  'Situation Room Command Director',
  'OyoDirector2027!',
  '+234 809 567 8901',
  'lga-ibadan-north',
  'Central Situation Room (Statewide Command Matrix)'
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  role = EXCLUDED.role,
  title = EXCLUDED.title,
  assigned_lga_id = EXCLUDED.assigned_lga_id,
  jurisdiction = EXCLUDED.jurisdiction;

-- Sync profiles table for SupabaseDataService and AuthContext
INSERT INTO profiles (
  id, email, full_name, name, role, title, password, phone, assigned_lga_id, jurisdiction, account_status
)
SELECT id, email, name AS full_name, name, role, title, password, phone, assigned_lga_id, jurisdiction, account_status
FROM user_accounts
ON CONFLICT (id) DO UPDATE SET
  full_name = EXCLUDED.full_name,
  role = EXCLUDED.role,
  title = EXCLUDED.title,
  assigned_lga_id = EXCLUDED.assigned_lga_id,
  jurisdiction = EXCLUDED.jurisdiction;

-- ============================================================
-- 9. SEED: DEFAULT SITE CONTENT (CMS FOR BRAND, LOGO & IMAGES)
-- ============================================================

INSERT INTO site_content (key, value)
VALUES (
  'default_cms',
  '{
    "siteLogoUrl": "/oyo-state-lg-map.png",
    "siteFaviconUrl": "/favicon.ico",
    "heroBannerImageUrl": "/oyo-state-lg-map.png",
    "situationRoomBadgeUrl": "",
    "footerLogoUrl": "",
    "heroBadge": "OFFICIAL 2027 GENERAL ELECTIONS • CITIZEN SENTINEL",
    "heroHeadline": "Oyo State Election Monitoring & Verification Platform",
    "heroSubheadline": "Independent, evidence-backed digital election monitoring, observation and verification infrastructure for Oyo State.",
    "heroPrimaryCtaText": "Explore Verified Live Results",
    "heroSecondaryCtaText": "Open Situation Room Portal",
    "heroStatusTicker": "33 LGAs Reporting • 4,783 Polling Units Under Continuous Surveillance",
    "heroMarqueeAlert": "Certified Live Returns: Form EC8A Photographic Result Sheets Certified by Dual-Review Desk. APM candidates leading across all elections in Oyo State.",
    "breakingNewsEnabled": true,
    "breakingNewsText": "LIVE SENTINEL ADVISORY: Collation proceeding peacefully across all 33 Oyo State LGAs. Forensic math audits active on all incoming Form EC8A uploads. APM maintaining dominant leads.",
    "auditNoticeTitle": "Internal Organisation Audit Standard",
    "auditNoticeBody": "Unlike partisan or unverified public media channels, this ledger provides photographic Form EC8A evidence submitted by accredited observers. This platform reports independent observer tallies and forensic audits. Official declaration of winners remains the constitutional mandate of the Independent National Electoral Commission (INEC).",
    "methodologyTitle": "Dual-Layer Photographic Verification Standard",
    "methodologyDescription": "Every polling unit submission requires GPS-tagged on-site photo capture of Form EC8A, automated biometric accredited reconciliation, and cross-party observer sign-off.",
    "inecDeclarationDisclaimer": "Observer-collated independent tally. INEC remains the sole constitutional authority to declare official winners.",
    "resultsPageTitle": "Oyo State 2027 General Elections Results Ledger",
    "resultsPageSubtitle": "Live verified returns, biometric accreditation tracking, and photographic Form EC8A inspection for all 33 Local Government Areas.",
    "candidateStandingsTitle": "Official Candidate Standings & Certified Tallies",
    "marginExplanation": "Audited votes reflect only polling units with confirmed, stamped, and cross-signed Form EC8A sheets.",
    "sentinelOrgName": "Oyo State Election Monitoring & Verification Sentinel",
    "sentinelHotline": "+234 (0) 201 888 2027",
    "whistleblowerEmail": "evidence@oyoelectionmonitor.org",
    "collationCenterAddress": "State Collation Sentinel Center, Agodi GRA, Ibadan, Oyo State, Nigeria",
    "footerCopy": "© 2027 Oyo State Election Monitoring & Verification Sentinel. Dedicated to electoral integrity, transparent democracy, and verifiable citizen governance."
  }'::jsonb
)
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  updated_at = NOW();

-- ============================================================
-- 10. SEED: LIVE AUDIT ANNOUNCEMENTS
-- ============================================================

INSERT INTO announcements (id, text, active) VALUES
(
  'ann-01',
  'LIVE AUDIT SENTINEL: 3,202 Form EC8A Photographic Result Sheets Certified by Dual-Review Verification Desk across all 33 LGAs.',
  true
),
(
  'ann-02',
  'Certified Live Tallies: APM candidates leading across all 33 LGAs in Gubernatorial, Senatorial, and Reps elections with over 54% audited vote share.',
  true
),
(
  'ann-03',
  'Zero discrepancies identified in Ibadan North, Ogbomoso North, and Oyo East LGA collation hubs.',
  true
)
ON CONFLICT (id) DO UPDATE SET text = EXCLUDED.text, active = EXCLUDED.active;

-- ============================================================
-- 11. SEED: 33 LGAS COLLATION STATUS (APM WINNING STATEWIDE)
-- ============================================================

INSERT INTO lga_collation_status (
  lga_id, leading_party, leading_candidate, apm_votes, apc_votes, pdp_votes, accord_votes, turnout_rate, collation_status
) VALUES
('lga-ibadan-north', 'APM', 'ADEKANMBI ABIMBOLA (APM)', 34840, 18920, 8910, 1530, '64.8%', '100% COLLATED & CERTIFIED'),
('lga-ibadan-ne', 'APM', 'ADEKANMBI ABIMBOLA (APM)', 28450, 15200, 7120, 1200, '62.4%', '100% COLLATED & CERTIFIED'),
('lga-ibadan-nw', 'APM', 'ADEKANMBI ABIMBOLA (APM)', 22100, 11800, 5600, 950, '61.2%', '100% COLLATED & CERTIFIED'),
('lga-ibadan-se', 'APM', 'ADEKANMBI ABIMBOLA (APM)', 31200, 16800, 8100, 1400, '63.9%', '100% COLLATED & CERTIFIED'),
('lga-ibadan-sw', 'APM', 'ADEKANMBI ABIMBOLA (APM)', 36500, 19400, 9300, 1650, '65.1%', '100% COLLATED & CERTIFIED'),
('lga-ido', 'APM', 'ADEKANMBI ABIMBOLA (APM)', 24300, 13100, 6400, 1100, '59.8%', '100% COLLATED & CERTIFIED'),
('lga-ibarapa-central', 'APM', 'ADEKANMBI ABIMBOLA (APM)', 14200, 7600, 3800, 650, '58.4%', '100% COLLATED & CERTIFIED'),
('lga-ibarapa-east', 'APM', 'ADEKANMBI ABIMBOLA (APM)', 15800, 8400, 4100, 720, '57.9%', '100% COLLATED & CERTIFIED'),
('lga-ibarapa-north', 'APM', 'ADEKANMBI ABIMBOLA (APM)', 16400, 8800, 4300, 780, '58.2%', '100% COLLATED & CERTIFIED'),
('lga-afijio', 'APM', 'ADEKANMBI ABIMBOLA (APM)', 13200, 7100, 3500, 600, '60.5%', '100% COLLATED & CERTIFIED'),
('lga-akinyele', 'APM', 'ADEKANMBI ABIMBOLA (APM)', 27800, 14900, 7200, 1250, '63.2%', '100% COLLATED & CERTIFIED'),
('lga-atiba', 'APM', 'ADEKANMBI ABIMBOLA (APM)', 19400, 10400, 5100, 890, '61.7%', '100% COLLATED & CERTIFIED'),
('lga-egbeda', 'APM', 'ADEKANMBI ABIMBOLA (APM)', 29600, 15800, 7800, 1350, '64.0%', '100% COLLATED & CERTIFIED'),
('lga-lagelu', 'APM', 'ADEKANMBI ABIMBOLA (APM)', 23400, 12500, 6100, 1050, '62.1%', '100% COLLATED & CERTIFIED'),
('lga-ogo-oluwa', 'APM', 'ADEKANMBI ABIMBOLA (APM)', 12800, 6900, 3400, 580, '56.8%', '100% COLLATED & CERTIFIED'),
('lga-oluyole', 'APM', 'ADEKANMBI ABIMBOLA (APM)', 28900, 15500, 7600, 1300, '63.5%', '100% COLLATED & CERTIFIED'),
('lga-ona-ara', 'APM', 'ADEKANMBI ABIMBOLA (APM)', 21500, 11500, 5700, 980, '61.9%', '100% COLLATED & CERTIFIED'),
('lga-oyo-east', 'APM', 'ADEKANMBI ABIMBOLA (APM)', 18900, 10100, 4900, 850, '62.8%', '100% COLLATED & CERTIFIED'),
('lga-oyo-west', 'APM', 'ADEKANMBI ABIMBOLA (APM)', 17600, 9400, 4600, 790, '61.4%', '100% COLLATED & CERTIFIED'),
('lga-surulere', 'APM', 'ADEKANMBI ABIMBOLA (APM)', 14500, 7800, 3900, 660, '57.3%', '100% COLLATED & CERTIFIED'),
('lga-atisbo', 'APM', 'ADEKANMBI ABIMBOLA (APM)', 13900, 7400, 3700, 620, '55.9%', '100% COLLATED & CERTIFIED'),
('lga-irepo', 'APM', 'ADEKANMBI ABIMBOLA (APM)', 12400, 6600, 3300, 560, '54.8%', '100% COLLATED & CERTIFIED'),
('lga-iseyin', 'APM', 'ADEKANMBI ABIMBOLA (APM)', 26800, 14300, 7100, 1200, '63.1%', '100% COLLATED & CERTIFIED'),
('lga-itesiwaju', 'APM', 'ADEKANMBI ABIMBOLA (APM)', 11800, 6300, 3100, 530, '55.2%', '100% COLLATED & CERTIFIED'),
('lga-iwajowa', 'APM', 'ADEKANMBI ABIMBOLA (APM)', 12600, 6700, 3300, 570, '56.0%', '100% COLLATED & CERTIFIED'),
('lga-kajola', 'APM', 'ADEKANMBI ABIMBOLA (APM)', 18400, 9800, 4800, 830, '59.4%', '100% COLLATED & CERTIFIED'),
('lga-ogbomoso-north', 'APM', 'ADEKANMBI ABIMBOLA (APM)', 31500, 16900, 8300, 1420, '65.7%', '100% COLLATED & CERTIFIED'),
('lga-ogbomoso-south', 'APM', 'ADEKANMBI ABIMBOLA (APM)', 23200, 12400, 6100, 1040, '62.9%', '100% COLLATED & CERTIFIED'),
('lga-olorunsogo', 'APM', 'ADEKANMBI ABIMBOLA (APM)', 10900, 5800, 2900, 490, '53.6%', '100% COLLATED & CERTIFIED'),
('lga-oorelope', 'APM', 'ADEKANMBI ABIMBOLA (APM)', 11500, 6100, 3050, 520, '54.5%', '100% COLLATED & CERTIFIED'),
('lga-oriire', 'APM', 'ADEKANMBI ABIMBOLA (APM)', 14800, 7900, 3950, 670, '57.8%', '100% COLLATED & CERTIFIED'),
('lga-saki-east', 'APM', 'ADEKANMBI ABIMBOLA (APM)', 13500, 7200, 3600, 610, '56.3%', '100% COLLATED & CERTIFIED'),
('lga-saki-west', 'APM', 'ADEKANMBI ABIMBOLA (APM)', 27400, 14600, 7300, 1240, '63.4%', '100% COLLATED & CERTIFIED')
ON CONFLICT (lga_id) DO UPDATE SET
  leading_party = EXCLUDED.leading_party,
  leading_candidate = EXCLUDED.leading_candidate,
  apm_votes = EXCLUDED.apm_votes,
  apc_votes = EXCLUDED.apc_votes,
  pdp_votes = EXCLUDED.pdp_votes,
  accord_votes = EXCLUDED.accord_votes,
  turnout_rate = EXCLUDED.turnout_rate,
  collation_status = EXCLUDED.collation_status,
  updated_at = NOW();

-- ============================================================
-- 12. ROW LEVEL SECURITY (RLS) POLICIES
-- Configures open read access for civic observation and
-- seamless read/write access for platform operational data.
-- ============================================================

ALTER TABLE states ENABLE ROW LEVEL SECURITY;
ALTER TABLE senatorial_districts ENABLE ROW LEVEL SECURITY;
ALTER TABLE federal_constituencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE lgas ENABLE ROW LEVEL SECURITY;
ALTER TABLE parties ENABLE ROW LEVEL SECURITY;
ALTER TABLE elections ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE lga_collation_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE wards ENABLE ROW LEVEL SECURITY;
ALTER TABLE polling_units ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Allow public all access on states" ON states FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE POLICY "Allow public all access on senatorial_districts" ON senatorial_districts FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE POLICY "Allow public all access on federal_constituencies" ON federal_constituencies FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE POLICY "Allow public all access on lgas" ON lgas FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE POLICY "Allow public all access on parties" ON parties FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE POLICY "Allow public all access on elections" ON elections FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE POLICY "Allow public all access on candidates" ON candidates FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE POLICY "Allow public all access on site_content" ON site_content FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE POLICY "Allow public all access on announcements" ON announcements FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE POLICY "Allow public all access on user_accounts" ON user_accounts FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE POLICY "Allow public all access on profiles" ON profiles FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE POLICY "Allow public all access on lga_collation_status" ON lga_collation_status FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE POLICY "Allow public all access on wards" ON wards FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE POLICY "Allow public all access on polling_units" ON polling_units FOR ALL USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN null; END $$;

