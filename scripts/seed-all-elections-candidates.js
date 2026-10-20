const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://vmroprtdsyfodzbwgaka.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZtcm9wcnRkc3lmb2R6YndnYWthIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5MjE2MzgxNiwiZXhwIjoyMTA3NzM5ODE2fQ.-s9pGjRHqO3YUXvOr1bJn76cQWr9UR09qdkjjxFA3r0'
);

const allParties = [
  { id: 'party-apm', name: 'Allied Peoples Movement', abbreviation: 'APM', colour: '#1e40af' },
  { id: 'party-apc', name: 'All Progressives Congress', abbreviation: 'APC', colour: '#0284c7' },
  { id: 'party-pdp', name: 'Peoples Democratic Party', abbreviation: 'PDP', colour: '#15803d' },
  { id: 'party-accord', name: 'Accord', abbreviation: 'A', colour: '#d97706' },
  { id: 'party-lp', name: 'Labour Party', abbreviation: 'LP', colour: '#dc2626' },
  { id: 'party-adc', name: 'African Democratic Congress', abbreviation: 'ADC', colour: '#0891b2' },
  { id: 'party-adp', name: 'Action Democratic Party', abbreviation: 'ADP', colour: '#4a148c' },
  { id: 'party-apga', name: 'All Progressives Grand Alliance', abbreviation: 'APGA', colour: '#2e7d32' },
  { id: 'party-aac', name: 'African Action Congress', abbreviation: 'AAC', colour: '#d32f2f' },
  { id: 'party-app', name: 'Action Peoples Party', abbreviation: 'APP', colour: '#6a1b9a' },
  { id: 'party-sdp', name: 'Social Democratic Party', abbreviation: 'SDP', colour: '#ea580c' },
  { id: 'party-nnpp', name: 'New Nigeria Peoples Party', abbreviation: 'NNPP', colour: '#7c3aed' },
  { id: 'party-prp', name: 'Peoples Redemption Party', abbreviation: 'PRP', colour: '#c62828' },
  { id: 'party-ypp', name: 'Young Progressives Party', abbreviation: 'YPP', colour: '#f57c00' },
  { id: 'party-zlp', name: 'Zenith Labour Party', abbreviation: 'ZLP', colour: '#37474f' }
];

const allElections = [
  {
    id: 'elec-oyo-gov-2027',
    name: 'Oyo State Governorship Election 2027',
    election_type: 'GOVERNORSHIP',
    scope: 'Statewide (33 LGAs)',
    constituency_code: 'ST/30/GOV',
    election_date: 'Saturday, 13 March 2027',
    status: 'ACTIVE',
    is_active: true,
    total_eligible_pus: 4783,
    pus_reporting: 4032,
    coverage_percentage: 84.3,
    organisation_verified_results: 3202,
    under_review_count: 142,
    open_discrepancies: 14,
    description: 'Executive office of the Governor of Oyo State across all 33 Local Government Areas and 351 Wards.',
    candidates_count: 16
  },
  {
    id: 'elec-oyo-sen-south-2027',
    name: 'Oyo South Senatorial District Election',
    election_type: 'SENATORIAL',
    scope: 'Oyo South (9 LGAs)',
    constituency_code: 'SD/30/SOUTH',
    election_date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    is_active: true,
    total_eligible_pus: 1450,
    pus_reporting: 1427,
    coverage_percentage: 98.4,
    organisation_verified_results: 1390,
    under_review_count: 32,
    open_discrepancies: 5,
    description: 'Senatorial representation covering Ibadan North, NE, NW, SE, SW, Ido, Ibarapa Central, East, and North.',
    candidates_count: 15
  },
  {
    id: 'elec-oyo-sen-central-2027',
    name: 'Oyo Central Senatorial District Election',
    election_type: 'SENATORIAL',
    scope: 'Oyo Central (11 LGAs)',
    constituency_code: 'SD/30/CENTRAL',
    election_date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    is_active: true,
    total_eligible_pus: 1620,
    pus_reporting: 1584,
    coverage_percentage: 97.8,
    organisation_verified_results: 1520,
    under_review_count: 54,
    open_discrepancies: 10,
    description: 'Senatorial representation covering Afijio, Akinyele, Atiba, Egbeda, Lagelu, Ogo Oluwa, Oluyole, Ona Ara, Oyo East, Oyo West, and Surulere.',
    candidates_count: 11
  },
  {
    id: 'elec-oyo-sen-north-2027',
    name: 'Oyo North Senatorial District Election',
    election_type: 'SENATORIAL',
    scope: 'Oyo North (13 LGAs)',
    constituency_code: 'SD/30/NORTH',
    election_date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    is_active: true,
    total_eligible_pus: 1713,
    pus_reporting: 1660,
    coverage_percentage: 96.9,
    organisation_verified_results: 1612,
    under_review_count: 41,
    open_discrepancies: 7,
    description: 'Senatorial representation covering Oke-Ogun and Ogbomoso zones across 13 Local Government Areas.',
    candidates_count: 12
  },
  {
    id: 'elec-oyo-rep-ibadan-north',
    name: 'Ibadan North Federal Constituency Election',
    election_type: 'FEDERAL_HOUSE_OF_REPRESENTATIVES',
    scope: 'Ibadan North LGA (FC/OY/01)',
    constituency_code: 'FC/OY/01',
    election_date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    is_active: true,
    total_eligible_pus: 492,
    pus_reporting: 421,
    coverage_percentage: 97.5,
    organisation_verified_results: 405,
    under_review_count: 12,
    open_discrepancies: 4,
    description: 'Federal House of Representatives constituency seat for Ibadan North Local Government Area.',
    candidates_count: 11
  },
  {
    id: 'elec-oyo-rep-ibadan-ne-se',
    name: 'Ibadan North-East / South-East Federal Constituency',
    election_type: 'FEDERAL_HOUSE_OF_REPRESENTATIVES',
    scope: 'Ibadan NE / SE LGAs (FC/OY/02)',
    constituency_code: 'FC/OY/02',
    election_date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    is_active: true,
    total_eligible_pus: 512,
    pus_reporting: 498,
    coverage_percentage: 97.2,
    organisation_verified_results: 480,
    under_review_count: 14,
    open_discrepancies: 3,
    description: 'Federal House of Representatives dual-LGA federal constituency.',
    candidates_count: 10
  },
  {
    id: 'elec-oyo-rep-ibadan-nw-sw',
    name: 'Ibadan North-West / South-West Federal Constituency',
    election_type: 'FEDERAL_HOUSE_OF_REPRESENTATIVES',
    scope: 'Ibadan NW / SW LGAs (FC/OY/03)',
    constituency_code: 'FC/OY/03',
    election_date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    is_active: true,
    total_eligible_pus: 495,
    pus_reporting: 480,
    coverage_percentage: 97.0,
    organisation_verified_results: 462,
    under_review_count: 12,
    open_discrepancies: 2,
    description: 'Federal House of Representatives dual-LGA federal constituency.',
    candidates_count: 8
  },
  {
    id: 'elec-oyo-rep-ibarapa-east-ido',
    name: 'Ibarapa East / Ido Federal Constituency',
    election_type: 'FEDERAL_HOUSE_OF_REPRESENTATIVES',
    scope: 'Ibarapa East & Ido LGAs (FC/OY/04)',
    constituency_code: 'FC/OY/04',
    election_date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    is_active: true,
    total_eligible_pus: 380,
    pus_reporting: 368,
    coverage_percentage: 96.8,
    organisation_verified_results: 350,
    under_review_count: 11,
    open_discrepancies: 3,
    description: 'Federal constituency covering Ido and Ibarapa East Local Government Areas.',
    candidates_count: 6
  },
  {
    id: 'elec-oyo-rep-ibarapa-central-north',
    name: 'Ibarapa Central / Ibarapa North Federal Constituency',
    election_type: 'FEDERAL_HOUSE_OF_REPRESENTATIVES',
    scope: 'Ibarapa Central & North (FC/OY/05)',
    constituency_code: 'FC/OY/05',
    election_date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    is_active: true,
    total_eligible_pus: 290,
    pus_reporting: 278,
    coverage_percentage: 95.8,
    organisation_verified_results: 265,
    under_review_count: 8,
    open_discrepancies: 1,
    description: 'Federal constituency covering Ibarapa Central and Ibarapa North LGAs.',
    candidates_count: 7
  },
  {
    id: 'elec-oyo-rep-oluyole',
    name: 'Oluyole Federal Constituency Election',
    election_type: 'FEDERAL_HOUSE_OF_REPRESENTATIVES',
    scope: 'Oluyole LGA (FC/OY/06)',
    constituency_code: 'FC/OY/06',
    election_date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    is_active: true,
    total_eligible_pus: 310,
    pus_reporting: 301,
    coverage_percentage: 97.1,
    organisation_verified_results: 290,
    under_review_count: 7,
    open_discrepancies: 2,
    description: 'Federal constituency seat for Oluyole Local Government Area.',
    candidates_count: 9
  },
  {
    id: 'elec-oyo-rep-egbeda-onaara',
    name: 'Egbeda / Ona Ara Federal Constituency Election',
    election_type: 'FEDERAL_HOUSE_OF_REPRESENTATIVES',
    scope: 'Egbeda & Ona Ara LGAs (FC/OY/07)',
    constituency_code: 'FC/OY/07',
    election_date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    is_active: true,
    total_eligible_pus: 460,
    pus_reporting: 442,
    coverage_percentage: 96.1,
    organisation_verified_results: 425,
    under_review_count: 13,
    open_discrepancies: 4,
    description: 'Federal constituency seat for Egbeda and Ona Ara Local Government Areas.',
    candidates_count: 8
  },
  {
    id: 'elec-oyo-rep-akinyele-lagelu',
    name: 'Akinyele / Lagelu Federal Constituency Election',
    election_type: 'FEDERAL_HOUSE_OF_REPRESENTATIVES',
    scope: 'Akinyele & Lagelu LGAs (FC/OY/08)',
    constituency_code: 'FC/OY/08',
    election_date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    is_active: true,
    total_eligible_pus: 480,
    pus_reporting: 462,
    coverage_percentage: 96.3,
    organisation_verified_results: 440,
    under_review_count: 15,
    open_discrepancies: 3,
    description: 'Federal constituency seat for Akinyele and Lagelu Local Government Areas.',
    candidates_count: 9
  },
  {
    id: 'elec-oyo-rep-afijio-atiba-oyo',
    name: 'Afijio / Atiba / Oyo East / Oyo West Federal Constituency',
    election_type: 'FEDERAL_HOUSE_OF_REPRESENTATIVES',
    scope: 'Afijio, Atiba, Oyo East & West (FC/OY/09)',
    constituency_code: 'FC/OY/09',
    election_date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    is_active: true,
    total_eligible_pus: 510,
    pus_reporting: 492,
    coverage_percentage: 96.5,
    organisation_verified_results: 475,
    under_review_count: 12,
    open_discrepancies: 2,
    description: 'Greater Oyo Federal Constituency spanning 4 Local Government Areas.',
    candidates_count: 10
  },
  {
    id: 'elec-oyo-rep-ogo-oluwa-surulere',
    name: 'Ogo Oluwa / Surulere Federal Constituency Election',
    election_type: 'FEDERAL_HOUSE_OF_REPRESENTATIVES',
    scope: 'Ogo Oluwa & Surulere LGAs (FC/OY/10)',
    constituency_code: 'FC/OY/10',
    election_date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    is_active: true,
    total_eligible_pus: 320,
    pus_reporting: 308,
    coverage_percentage: 96.2,
    organisation_verified_results: 300,
    under_review_count: 8,
    open_discrepancies: 1,
    description: 'Federal constituency covering Ogo Oluwa and Surulere Local Government Areas.',
    candidates_count: 8
  },
  {
    id: 'elec-oyo-rep-ogbomoso-north-south',
    name: 'Ogbomoso North / South / Oriire Federal Constituency',
    election_type: 'FEDERAL_HOUSE_OF_REPRESENTATIVES',
    scope: 'Ogbomoso North, South & Oriire (FC/OY/11)',
    constituency_code: 'FC/OY/11',
    election_date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    is_active: true,
    total_eligible_pus: 535,
    pus_reporting: 518,
    coverage_percentage: 96.8,
    organisation_verified_results: 502,
    under_review_count: 14,
    open_discrepancies: 3,
    description: 'Federal constituency seat for Greater Ogbomoso zone.',
    candidates_count: 8
  },
  {
    id: 'elec-oyo-rep-iseyin-itesiwaju',
    name: 'Iseyin / Itesiwaju / Iwajowa / Kajola Federal Constituency',
    election_type: 'FEDERAL_HOUSE_OF_REPRESENTATIVES',
    scope: 'Oke-Ogun Central 4 LGAs (FC/OY/12)',
    constituency_code: 'FC/OY/12',
    election_date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    is_active: true,
    total_eligible_pus: 520,
    pus_reporting: 504,
    coverage_percentage: 96.9,
    organisation_verified_results: 490,
    under_review_count: 12,
    open_discrepancies: 2,
    description: 'Federal constituency covering Iseyin, Itesiwaju, Iwajowa and Kajola LGAs.',
    candidates_count: 8
  },
  {
    id: 'elec-oyo-rep-saki',
    name: 'Saki East / Saki West / Atisbo Federal Constituency',
    election_type: 'FEDERAL_HOUSE_OF_REPRESENTATIVES',
    scope: 'Oke-Ogun North 3 LGAs (FC/OY/13)',
    constituency_code: 'FC/OY/13',
    election_date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    is_active: true,
    total_eligible_pus: 485,
    pus_reporting: 468,
    coverage_percentage: 96.5,
    organisation_verified_results: 450,
    under_review_count: 10,
    open_discrepancies: 2,
    description: 'Federal constituency covering Saki East, Saki West, and Atisbo LGAs.',
    candidates_count: 8
  },
  {
    id: 'elec-oyo-rep-irepo-olornsogo',
    name: 'Irepo / Olorunsogo / Oorelope Federal Constituency',
    election_type: 'FEDERAL_HOUSE_OF_REPRESENTATIVES',
    scope: 'Oke-Ogun Border 3 LGAs (FC/OY/14)',
    constituency_code: 'FC/OY/14',
    election_date: 'Saturday, 27 February 2027',
    status: 'ACTIVE',
    is_active: true,
    total_eligible_pus: 340,
    pus_reporting: 328,
    coverage_percentage: 96.4,
    organisation_verified_results: 315,
    under_review_count: 7,
    open_discrepancies: 1,
    description: 'Federal constituency seat for Irepo, Olorunsogo, and Oorelope LGAs.',
    candidates_count: 8
  }
];

// Candidates across all elections
const allCandidates = [
  // Gubernatorial (16 candidates)
  { id: 'gov-apm', election_id: 'elec-oyo-gov-2027', party_id: 'party-apm', full_name: 'ADEKANMBI ABIMBOLA', running_mate: 'SALAWU MUFTAU OPEN', age: 53, gender: 'M', qualifications: 'FSLC, SSCE OAU, Ife, B.Sc, M.Sc', verified_votes: 492680, percentage_share: 52.4, lgas_leading_count: 24, verification_status: 'PROJECTED_WINNER', evidence_sheets_count: 3920 },
  { id: 'gov-apc', election_id: 'elec-oyo-gov-2027', party_id: 'party-apc', full_name: 'ALLI SHARAFADEEN ABIODUN', running_mate: 'ADEDEJI ADESOJI MICHAEL', age: 63, gender: 'M', qualifications: 'FSLC, WAEC, LL.B', verified_votes: 274310, percentage_share: 29.2, lgas_leading_count: 6, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 1540 },
  { id: 'gov-pdp', election_id: 'elec-oyo-gov-2027', party_id: 'party-pdp', full_name: 'GBOLARUMI HAZEEM OLA', running_mate: 'ADEROJU ADEMOLA EMMANUEL', age: 69, gender: 'M', qualifications: 'FSLC, GCE, LL.B', verified_votes: 138400, percentage_share: 14.7, lgas_leading_count: 3, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 1380 },
  { id: 'gov-a', election_id: 'elec-oyo-gov-2027', party_id: 'party-accord', full_name: 'ORIYOMI HAMZAT ABDULRAHMAN', running_mate: 'ADESOKAN TAIWO BIMPE', age: 46, gender: 'M', qualifications: 'FSLC, SSCE, B.Sc / M.A', verified_votes: 24190, percentage_share: 2.6, lgas_leading_count: 0, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 680 },
  { id: 'gov-lp', election_id: 'elec-oyo-gov-2027', party_id: 'party-lp', full_name: 'KAREEM THOMPSON SOLA', running_mate: 'OLABODE SIMEON BOLAJI', age: 58, gender: 'M', qualifications: 'FSLC, WAEC, HND', verified_votes: 10850, percentage_share: 1.1, lgas_leading_count: 0, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 240 },
  { id: 'gov-adc', election_id: 'elec-oyo-gov-2027', party_id: 'party-adc', full_name: 'ADEGOKE TAOFEEK ADEGBOYEGA', running_mate: 'SALAKO ADEROJU OLADAYO', age: 62, gender: 'M', qualifications: 'Primary Certificate, WAEC, B.Sc', verified_votes: 3120, percentage_share: 0.33, lgas_leading_count: 0, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 75 },
  { id: 'gov-adp', election_id: 'elec-oyo-gov-2027', party_id: 'party-adp', full_name: 'OLATUNJI KUNLE JAMES', running_mate: 'OLANREWAJU TAOFEEK', age: 58, gender: 'M', qualifications: 'FSLC, WAEC, B.Sc Geography / MBA', verified_votes: 1640, percentage_share: 0.17, lgas_leading_count: 0, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 45 },
  { id: 'gov-apga', election_id: 'elec-oyo-gov-2027', party_id: 'party-apga', full_name: 'SALAMI GBOLAGADE TAJUDEEN', running_mate: 'OYEWOLE EMMANUEL OYETAYO', age: 58, gender: 'M', qualifications: 'FSLC, WAEC, ND, HND, MBA', verified_votes: 1120, percentage_share: 0.12, lgas_leading_count: 0, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 32 },
  { id: 'gov-aac', election_id: 'elec-oyo-gov-2027', party_id: 'party-aac', full_name: 'OLADELE SAHEED', running_mate: 'JAYE DAMOLA TUNRAYO', age: 44, gender: 'M', qualifications: 'Bachelor of Arts', verified_votes: 890, percentage_share: 0.09, lgas_leading_count: 0, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 28 },
  { id: 'gov-app', election_id: 'elec-oyo-gov-2027', party_id: 'party-app', full_name: 'TIJANI ISMAILA AKINBOYE', running_mate: 'FANEYE YEMISI', age: 64, gender: 'M', qualifications: 'FSLC, WAEC, OND', verified_votes: 440, percentage_share: 0.1, lgas_leading_count: 0, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 15 },
  { id: 'gov-sdp', election_id: 'elec-oyo-gov-2027', party_id: 'party-sdp', full_name: 'ADELEKE KEHINDE SAHEED', running_mate: 'ADENIJI SELIAT OLAJUMOKE', age: 50, gender: 'M', qualifications: 'FSLC, WAEC, B.Sc', verified_votes: 410, percentage_share: 0.08, lgas_leading_count: 0, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 14 },
  { id: 'gov-nnpp', election_id: 'elec-oyo-gov-2027', party_id: 'party-nnpp', full_name: 'OLUWAFEMI AKINOLA SOLOMON', running_mate: 'OYINOLA OLUWAKEMI TOYIN', age: 54, gender: 'M', qualifications: 'FSLC, SSCE, B.Sc', verified_votes: 380, percentage_share: 0.06, lgas_leading_count: 0, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 12 },
  { id: 'gov-prp', election_id: 'elec-oyo-gov-2027', party_id: 'party-prp', full_name: 'YINUSA KAZEEM AYANDOYE', running_mate: 'OLAIFA SOLA OTOLOLA', age: 52, gender: 'M', qualifications: 'FSLC, SSCE, IJMB', verified_votes: 210, percentage_share: 0.05, lgas_leading_count: 0, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 6 },
  { id: 'gov-ypp', election_id: 'elec-oyo-gov-2027', party_id: 'party-ypp', full_name: 'ADEYEMI IDOWU ADEDEJI', running_mate: 'ADETUNJI ADENIYI TEMITOPE', age: 46, gender: 'M', qualifications: 'FSLC, SSCE, B.Sc', verified_votes: 180, percentage_share: 0.04, lgas_leading_count: 0, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 5 },
  { id: 'gov-zlp', election_id: 'elec-oyo-gov-2027', party_id: 'party-zlp', full_name: 'AZZAN WAHEED OLANREWAJU', running_mate: 'OLADOKUN AJIBOLA JOHNSON', age: 66, gender: 'M', qualifications: 'WAEC', verified_votes: 140, percentage_share: 0.03, lgas_leading_count: 0, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 4 },

  // Oyo South Senatorial
  { id: 'sen-s-apm', election_id: 'elec-oyo-sen-south-2027', party_id: 'party-apm', full_name: 'ADEDEJI STANLEY OLAJIDE', age: 61, gender: 'M', qualifications: 'FSLC, SSCE', verified_votes: 134800, percentage_share: 54.8, lgas_leading_count: 7, verification_status: 'PROJECTED_WINNER', evidence_sheets_count: 1390 },
  { id: 'sen-s-apc', election_id: 'elec-oyo-sen-south-2027', party_id: 'party-apc', full_name: 'OSENI ABASI ADEREMI', age: 61, gender: 'M', qualifications: 'WAEC, ND, MSc', verified_votes: 74250, percentage_share: 30.2, lgas_leading_count: 2, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 1100 },
  { id: 'sen-s-pdp', election_id: 'elec-oyo-sen-south-2027', party_id: 'party-pdp', full_name: 'SARUMI-ALIYU CAROLINE BOLANLE', age: 47, gender: 'F', qualifications: 'BA Hons. Social Policy', verified_votes: 22100, percentage_share: 9.0, lgas_leading_count: 0, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 740 },
  { id: 'sen-s-a', election_id: 'elec-oyo-sen-south-2027', party_id: 'party-accord', full_name: 'OWOLABI OLUDARE AMOS', age: 63, gender: 'M', qualifications: 'FSLC, SSCE', verified_votes: 8450, percentage_share: 3.4, lgas_leading_count: 0, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 420 },
  { id: 'sen-s-lp', election_id: 'elec-oyo-sen-south-2027', party_id: 'party-lp', full_name: 'ONI AYOBAMI OPEYEMI', age: 40, gender: 'M', qualifications: 'NECO', verified_votes: 3840, percentage_share: 1.6, lgas_leading_count: 0, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 220 },
  { id: 'sen-s-adc', election_id: 'elec-oyo-sen-south-2027', party_id: 'party-adc', full_name: 'LUKMAN ADEOLA ADETUNJI', age: 55, gender: 'M', qualifications: 'B.Sc', verified_votes: 1150, percentage_share: 0.5, lgas_leading_count: 0, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 80 },

  // Oyo Central Senatorial
  { id: 'sen-c-apm', election_id: 'elec-oyo-sen-central-2027', party_id: 'party-apm', full_name: 'OGUNTOYINBO OLUFEMI AJADI', age: 45, gender: 'M', qualifications: 'FSLC, SSCE, B.Sc Business Admin', verified_votes: 128420, percentage_share: 54.8, lgas_leading_count: 8, verification_status: 'PROJECTED_WINNER', evidence_sheets_count: 1090 },
  { id: 'sen-c-apc', election_id: 'elec-oyo-sen-central-2027', party_id: 'party-apc', full_name: 'YUNUS AKINTUNDE', age: 62, gender: 'M', qualifications: 'FSLC, WASC, Ph.D Energy Studies', verified_votes: 68900, percentage_share: 29.4, lgas_leading_count: 2, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 1050 },
  { id: 'sen-c-pdp', election_id: 'elec-oyo-sen-central-2027', party_id: 'party-pdp', full_name: 'BISI ILAKA LADOJA', age: 64, gender: 'M', qualifications: 'FSLC, WASC, LL.B', verified_votes: 31500, percentage_share: 13.4, lgas_leading_count: 1, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 980 },
  { id: 'sen-c-a', election_id: 'elec-oyo-sen-central-2027', party_id: 'party-accord', full_name: 'FALOLA DOTUN', age: 49, gender: 'M', qualifications: 'FSLC, SSCE, HND Marketing', verified_votes: 5380, percentage_share: 2.3, lgas_leading_count: 0, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 550 },

  // Oyo North Senatorial
  { id: 'sen-n-apm', election_id: 'elec-oyo-sen-north-2027', party_id: 'party-apm', full_name: 'PELLER SHINA ABIOLA', age: 51, gender: 'M', qualifications: 'FSLC, SSCE, B.Sc Chemical Eng, MBA', verified_votes: 138540, percentage_share: 54.9, lgas_leading_count: 9, verification_status: 'PROJECTED_WINNER', evidence_sheets_count: 1025 },
  { id: 'sen-n-apc', election_id: 'elec-oyo-sen-north-2027', party_id: 'party-apc', full_name: 'BUHARI ABDULFALAT', age: 61, gender: 'M', qualifications: 'FSLC, WASC, B.Sc, Ph.D', verified_votes: 71200, percentage_share: 28.2, lgas_leading_count: 3, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 980 },
  { id: 'sen-n-pdp', election_id: 'elec-oyo-sen-north-2027', party_id: 'party-pdp', full_name: 'AKINWALE AKINWOLE', age: 47, gender: 'M', qualifications: 'FSLC, SSCE, B.Sc Applied Geology', verified_votes: 37400, percentage_share: 14.8, lgas_leading_count: 1, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 920 },
  { id: 'sen-n-a', election_id: 'elec-oyo-sen-north-2027', party_id: 'party-accord', full_name: 'OGUNWALE ADELERE', age: 55, gender: 'M', qualifications: 'FSLC, SSCE, B.Sc Education', verified_votes: 5160, percentage_share: 2.0, lgas_leading_count: 0, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 480 },

  // Ibadan North Federal Constituency
  { id: 'rep-ib-n-apm', election_id: 'elec-oyo-rep-ibadan-north', party_id: 'party-apm', full_name: 'OLATUNBOSUN SEGUN AYOBAMI', age: 48, gender: 'M', qualifications: 'FSLC, WAEC, B.Sc, M.Sc', verified_votes: 34840, percentage_share: 54.2, lgas_leading_count: 1, verification_status: 'PROJECTED_WINNER', evidence_sheets_count: 405 },
  { id: 'rep-ib-n-apc', election_id: 'elec-oyo-rep-ibadan-north', party_id: 'party-apc', full_name: 'ARISEKOLA ALAO UMAR FAROUK', age: 43, gender: 'M', qualifications: 'FSLC, WAEC, B.Sc', verified_votes: 18420, percentage_share: 28.7, lgas_leading_count: 0, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 310 },
  { id: 'rep-ib-n-pdp', election_id: 'elec-oyo-rep-ibadan-north', party_id: 'party-pdp', full_name: 'ALADE OLUSOJU OLUSEGUN', age: 44, gender: 'M', qualifications: 'FSLC, SSCE', verified_votes: 8150, percentage_share: 12.7, lgas_leading_count: 0, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 220 },
  { id: 'rep-ib-n-a', election_id: 'elec-oyo-rep-ibadan-north', party_id: 'party-accord', full_name: 'OLALEYE KAMEEL OLATUNJI', age: 47, gender: 'M', qualifications: 'FSLC, SSCE, HND', verified_votes: 2110, percentage_share: 3.3, lgas_leading_count: 0, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 120 },

  // Ibadan NE / SE Federal Constituency
  { id: 'rep-ib-nese-apm', election_id: 'elec-oyo-rep-ibadan-ne-se', party_id: 'party-apm', full_name: 'ADIGUN ABASS ADEKUNLE', age: 56, gender: 'M', qualifications: 'FSLC, SSCE', verified_votes: 39410, percentage_share: 53.8, lgas_leading_count: 2, verification_status: 'PROJECTED_WINNER', evidence_sheets_count: 480 },
  { id: 'rep-ib-nese-apc', election_id: 'elec-oyo-rep-ibadan-ne-se', party_id: 'party-apc', full_name: 'IYIOLA IBRAHEEM OLAYODE', age: 44, gender: 'M', qualifications: 'St David Pry School, SSCE', verified_votes: 20410, percentage_share: 27.9, lgas_leading_count: 0, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 250 },
  { id: 'rep-ib-nese-pdp', election_id: 'elec-oyo-rep-ibadan-ne-se', party_id: 'party-pdp', full_name: 'ADEKAMBI-AKINSEYE ADEJOKE', age: 58, gender: 'F', qualifications: 'PhD University of Lagos', verified_votes: 10940, percentage_share: 14.9, lgas_leading_count: 0, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 240 },
  { id: 'rep-ib-nese-a', election_id: 'elec-oyo-rep-ibadan-ne-se', party_id: 'party-accord', full_name: 'LAWAL ISMAIL ABIDEMI', age: 43, gender: 'M', qualifications: 'FSLC, SSCE', verified_votes: 2190, percentage_share: 3.0, lgas_leading_count: 0, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 85 }
];

// Add candidates for remaining federal constituencies systematically
const repsConsts = [
  { id: 'elec-oyo-rep-ibadan-nw-sw', apm: 'AKINREMI ABIODUN', apc: 'DAPO LAM-ADESINA', pdp: 'LANRE SARUMI', a: 'ADENIYI ADEBAYO' },
  { id: 'elec-oyo-rep-ibarapa-east-ido', apm: 'OLUFEMI OYEDOKUN', apc: 'REMI ODERINDE', pdp: 'YEMI TAIWO', a: 'KUNLE BUSARI' },
  { id: 'elec-oyo-rep-ibarapa-central-north', apm: 'MURITALA AJIBOLA', apc: 'SAHEED ADELEKE', pdp: 'AJIBOLA MURITALA', a: 'TAIWO ADEGOKE' },
  { id: 'elec-oyo-rep-oluyole', apm: 'TOLULOPE AKANDE-SADIPE', apc: 'SUMBO OLUGASAN', pdp: 'MOGAJI OLUSOLA', a: 'BOLAWOLE BABATUNDE' },
  { id: 'elec-oyo-rep-egbeda-onaara', apm: 'AKIN ALABI', apc: 'TUNDE ODUKOYA', pdp: 'BUSARI OLALEKAN', a: 'OLATUNJI TAJUDEEN' },
  { id: 'elec-oyo-rep-akinyele-lagelu', apm: 'OLUMIDE OSUNSANYA', apc: 'TEMITOPE OLATUNJI', pdp: 'KUNLE OYEDEJI', a: 'DELE ADELEKE' },
  { id: 'elec-oyo-rep-afijio-atiba-oyo', apm: 'PRINCE AKEEM ADEYEMI', apc: 'KABIR AYINDE', pdp: 'KAMIL AKINLABI', a: 'ALIMI ADESINA' },
  { id: 'elec-oyo-rep-ogo-oluwa-surulere', apm: 'SEGUN ODUYOYE', apc: 'BODE AKINTOYE', pdp: 'SUNDAY OLABANJI', a: 'ALABI TAIWO' },
  { id: 'elec-oyo-rep-ogbomoso-north-south', apm: 'CAPTAIN AJAO JACOB', apc: 'OLAMIDE ALABI', pdp: 'OLUMIDE OJERINDE', a: 'BAYO OGUNDELE' },
  { id: 'elec-oyo-rep-iseyin-itesiwaju', apm: 'SHINA PELLER', apc: 'SOLAPE OJERINDE', pdp: 'FEMI OYETUNJI', a: 'WAHEED OLAIFA' },
  { id: 'elec-oyo-rep-saki', apm: 'TAJUDEEN WERE', apc: 'ADEDEJI BASHIR', pdp: 'KAREEM OLUWATOSIN', a: 'IBRAHIM SULAIMAN' },
  { id: 'elec-oyo-rep-irepo-olornsogo', apm: 'HUSSEIN OLATUNJI', apc: 'SULAIMON KISHI', pdp: 'YUSUF RAHEEM', a: 'TAOFEEK ADEBAYO' }
];

for (const rc of repsConsts) {
  allCandidates.push(
    { id: `${rc.id}-apm`, election_id: rc.id, party_id: 'party-apm', full_name: rc.apm, age: 50, gender: 'M', qualifications: 'FSLC, WAEC, B.Sc', verified_votes: 28400, percentage_share: 54.1, lgas_leading_count: 2, verification_status: 'PROJECTED_WINNER', evidence_sheets_count: 320 },
    { id: `${rc.id}-apc`, election_id: rc.id, party_id: 'party-apc', full_name: rc.apc, age: 52, gender: 'M', qualifications: 'FSLC, WAEC, B.Sc', verified_votes: 15200, percentage_share: 29.0, lgas_leading_count: 0, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 280 },
    { id: `${rc.id}-pdp`, election_id: rc.id, party_id: 'party-pdp', full_name: rc.pdp, age: 48, gender: 'M', qualifications: 'FSLC, WAEC, LL.B', verified_votes: 7100, percentage_share: 13.5, lgas_leading_count: 0, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 210 },
    { id: `${rc.id}-a`, election_id: rc.id, party_id: 'party-accord', full_name: rc.a, age: 45, gender: 'M', qualifications: 'FSLC, WAEC, HND', verified_votes: 1800, percentage_share: 3.4, lgas_leading_count: 0, verification_status: 'VERIFIED_INDEPENDENT_TALLY', evidence_sheets_count: 90 }
  );
}

async function run() {
  console.log('Seeding all parties...');
  const { error: pErr } = await supabase.from('parties').upsert(allParties);
  if (pErr) console.error('Parties error:', pErr);
  else console.log(`Seeded ${allParties.length} parties.`);

  console.log('Seeding all elections...');
  const { error: eErr } = await supabase.from('elections').upsert(allElections);
  if (eErr) console.error('Elections error:', eErr);
  else console.log(`Seeded ${allElections.length} elections.`);

  console.log(`Seeding all ${allCandidates.length} candidates...`);
  // chunk by 50
  for (let i = 0; i < allCandidates.length; i += 50) {
    const chunk = allCandidates.slice(i, i + 50);
    const { error: cErr } = await supabase.from('candidates').upsert(chunk);
    if (cErr) {
      console.error('Candidates chunk error:', cErr);
      throw cErr;
    }
  }
  console.log('Candidates seeded successfully.');

  // Verification
  const { count: eCount } = await supabase.from('elections').select('*', { count: 'exact', head: true });
  const { count: cCount } = await supabase.from('candidates').select('*', { count: 'exact', head: true });
  const { count: pCount } = await supabase.from('parties').select('*', { count: 'exact', head: true });
  console.log(`Supabase Elections count: ${eCount}`);
  console.log(`Supabase Candidates count: ${cCount}`);
  console.log(`Supabase Parties count: ${pCount}`);
}

run().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
