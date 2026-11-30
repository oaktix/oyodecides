/**
 * TRAINING DEMO DATA
 * ------------------
 * Pre-seeded realistic result submissions used for agent training.
 * These are injected into the live results view when NEXT_PUBLIC_TRAINING_MODE=true
 * and are stored permanently in Supabase under the prefix "training-res-*".
 *
 * They span 6 LGAs, 25 PUs, and use real INEC candidate IDs from
 * authoritative-candidates.ts so all vote-tally math is internally consistent.
 *
 * Result sheet URL points to a hosted sample Form EC8A image.
 */

import type { Result } from '@/types';

const SAMPLE_EC8A_URL =
  'https://res.cloudinary.com/oyodecides/image/upload/v1/training/sample-form-ec8a.jpg';

const SAMPLE_SELFIE_URL =
  'https://res.cloudinary.com/oyodecides/image/upload/v1/training/sample-agent-selfie.jpg';

const NOW = '2026-11-15T08:30:00.000Z';
const PUBLISHED_AT = '2026-11-15T10:00:00.000Z';

/** Build a fully-valid Result object for a training PU */
function makeResult(
  seq: number,
  puId: string,
  puName: string,
  puCode: string,
  wardId: string,
  lgaId: string,
  tallies: Record<string, number>, // candidateId → votes
  accredited: number,
  bvasAccredited: number,
): Result {
  const totalValid = Object.values(tallies).reduce((s, v) => s + v, 0);
  const invalid = Math.max(0, Math.round(bvasAccredited * 0.012));
  const totalCast = totalValid + invalid;

  return {
    id: `training-res-${String(seq).padStart(3, '0')}`,
    idempotency_key: `training-idem-${puId}`,
    agent_id: `training-agent-${seq}`,
    election_id: 'election-oyo-governorship-2026',
    polling_unit_id: puId,
    assignment_id: `training-assign-${seq}`,
    source: 'WEBAPP',
    agent_phone: null,

    accredited_voters: accredited,
    total_votes_cast: totalCast,
    valid_votes: totalValid,
    invalid_votes: invalid,

    selfie_url: SAMPLE_SELFIE_URL,
    selfie_cloudinary_id: null,
    morning_selfie_url: SAMPLE_SELFIE_URL,
    morning_selfie_cloudinary_id: null,
    result_sheet_url: SAMPLE_EC8A_URL,
    result_sheet_cloudinary_id: null,

    latitude: null,
    longitude: null,
    location_available: false,
    device_timestamp: NOW,
    server_received_at: NOW,

    status: 'PUBLISHED',
    verification_level: 'PUBLISHED',
    has_mathematical_discrepancy: false,
    discrepancy_explanation: null,
    is_consistent_with_other_agents: true,
    ai_analysis: null,
    reviewer_notes: 'Training data — certified for demonstration purposes.',
    reviewed_by: 'training-reviewer',
    reviewed_at: PUBLISHED_AT,
    published_at: PUBLISHED_AT,
    published_by: 'training-reviewer',

    revision_number: 1,
    is_latest_revision: true,
    previous_revision_id: null,
    sync_status: 'SYNCED',
    created_at: NOW,
    updated_at: PUBLISHED_AT,

    // Joined fields
    polling_unit: {
      id: puId,
      ward_id: wardId,
      lga_id: lgaId,
      state_id: 'oyo',
      federal_constituency_id: 'fc-ibadan-north',
      senatorial_district_id: 'sd-south',
      name: puName,
      code: puCode,
      delimitation_code: puCode.replace(/\//g, '-'),
      address: `${puName}, ${lgaId}`,
      latitude: null,
      longitude: null,
      registered_voters: accredited,
      is_active: true,
      created_at: '2026-01-01',
      updated_at: '2026-01-01',
    },

    agent: {
      id: `training-agent-${seq}`,
      organisation_id: null,
      email: `trainingagent${seq}@oyodecides.ng`,
      phone: null,
      full_name: `Training Agent ${seq}`,
      role: 'FIELD_AGENT',
      account_status: 'ACTIVE',
      avatar_url: SAMPLE_SELFIE_URL,
      last_login_at: NOW,
      last_active_at: NOW,
      is_online: false,
      current_device_info: null,
      assigned_lga_id: lgaId,
      assigned_ward_id: wardId,
      assigned_polling_unit_id: puId,
      created_at: NOW,
      updated_at: NOW,
    },

    entries: Object.entries(tallies).map(([candidateId, votes]) => ({
      id: `training-entry-${seq}-${candidateId}`,
      result_id: `training-res-${String(seq).padStart(3, '0')}`,
      candidate_id: candidateId,
      party_id: `party-${candidateId.replace('gov-', '')}`,
      votes,
      created_at: NOW,
    })),
  };
}

// ─── 25 Training Results across 6 LGAs ───────────────────────────────────────
// Candidate IDs from GUBERNATORIAL_CANDIDATES in authoritative-candidates.ts:
// gov-apm, gov-apc, gov-pdp, gov-a, gov-lp, gov-adc, gov-adp, gov-apga

export const TRAINING_RESULTS: Result[] = [
  // ── Ibadan North (lga-ibadan-north) ─────────────────────────────────────────
  makeResult(
    1,
    'pu-01-01-001', 'Agbo Compound', '30/06/01/001',
    'ward-01-01', 'lga-ibadan-north',
    { 'gov-pdp': 312, 'gov-apc': 198, 'gov-a': 87, 'gov-lp': 54, 'gov-apm': 21, 'gov-adc': 14, 'gov-adp': 9, 'gov-apga': 5 },
    730, 700,
  ),
  makeResult(
    2,
    'pu-01-01-002', 'Ayoola Compound I', '30/06/01/002',
    'ward-01-01', 'lga-ibadan-north',
    { 'gov-pdp': 285, 'gov-apc': 221, 'gov-a': 72, 'gov-lp': 61, 'gov-apm': 18, 'gov-adc': 11, 'gov-adp': 7, 'gov-apga': 3 },
    705, 678,
  ),
  makeResult(
    3,
    'pu-01-01-003', 'Ayoola Compound II', '30/06/01/003',
    'ward-01-01', 'lga-ibadan-north',
    { 'gov-pdp': 299, 'gov-apc': 210, 'gov-a': 94, 'gov-lp': 48, 'gov-apm': 25, 'gov-adc': 16, 'gov-adp': 8, 'gov-apga': 6 },
    745, 706,
  ),
  makeResult(
    4,
    'pu-01-02-001', 'Ojeaja Compound I', '30/06/02/001',
    'ward-01-02', 'lga-ibadan-north',
    { 'gov-pdp': 341, 'gov-apc': 189, 'gov-a': 103, 'gov-lp': 67, 'gov-apm': 29, 'gov-adc': 18, 'gov-adp': 11, 'gov-apga': 7 },
    800, 765,
  ),
  makeResult(
    5,
    'pu-01-02-002', 'Ojeaja Compound II', '30/06/02/002',
    'ward-01-02', 'lga-ibadan-north',
    { 'gov-pdp': 258, 'gov-apc': 243, 'gov-a': 81, 'gov-lp': 52, 'gov-apm': 22, 'gov-adc': 10, 'gov-adp': 6, 'gov-apga': 4 },
    695, 676,
  ),

  // ── Ibadan North-East (lga-ibadan-ne) ───────────────────────────────────────
  makeResult(
    6,
    'pu-02-01-001', 'Community Primary School I', '30/02/01/001',
    'ward-02-01', 'lga-ibadan-ne',
    { 'gov-apc': 324, 'gov-pdp': 201, 'gov-a': 88, 'gov-lp': 71, 'gov-apm': 33, 'gov-adc': 19, 'gov-adp': 12, 'gov-apga': 8 },
    820, 756,
  ),
  makeResult(
    7,
    'pu-02-01-002', 'Community Primary School II', '30/02/01/002',
    'ward-02-01', 'lga-ibadan-ne',
    { 'gov-apc': 311, 'gov-pdp': 215, 'gov-a': 93, 'gov-lp': 59, 'gov-apm': 27, 'gov-adc': 15, 'gov-adp': 9, 'gov-apga': 5 },
    790, 734,
  ),
  makeResult(
    8,
    'pu-02-02-001', 'Ward 2 Primary School I', '30/02/02/001',
    'ward-02-02', 'lga-ibadan-ne',
    { 'gov-apc': 278, 'gov-pdp': 234, 'gov-a': 76, 'gov-lp': 63, 'gov-apm': 24, 'gov-adc': 13, 'gov-adp': 8, 'gov-apga': 4 },
    750, 700,
  ),
  makeResult(
    9,
    'pu-02-03-001', 'Ward 3 Central School', '30/02/03/001',
    'ward-02-03', 'lga-ibadan-ne',
    { 'gov-apc': 356, 'gov-pdp': 187, 'gov-a': 112, 'gov-lp': 78, 'gov-apm': 41, 'gov-adc': 22, 'gov-adp': 14, 'gov-apga': 9 },
    875, 819,
  ),

  // ── Oyo East (lga-oyo-east) ─────────────────────────────────────────────────
  makeResult(
    10,
    'pu-07-01-001', 'Atiba Town Hall I', '30/07/01/001',
    'ward-07-01', 'lga-oyo-east',
    { 'gov-pdp': 445, 'gov-apc': 123, 'gov-a': 56, 'gov-lp': 34, 'gov-apm': 15, 'gov-adc': 8, 'gov-adp': 5, 'gov-apga': 3 },
    730, 689,
  ),
  makeResult(
    11,
    'pu-07-01-002', 'Atiba Town Hall II', '30/07/01/002',
    'ward-07-01', 'lga-oyo-east',
    { 'gov-pdp': 412, 'gov-apc': 145, 'gov-a': 67, 'gov-lp': 41, 'gov-apm': 19, 'gov-adc': 10, 'gov-adp': 6, 'gov-apga': 4 },
    760, 704,
  ),
  makeResult(
    12,
    'pu-07-02-001', 'Ward 2 Community Centre', '30/07/02/001',
    'ward-07-02', 'lga-oyo-east',
    { 'gov-pdp': 389, 'gov-apc': 162, 'gov-a': 48, 'gov-lp': 29, 'gov-apm': 13, 'gov-adc': 7, 'gov-adp': 4, 'gov-apga': 2 },
    705, 654,
  ),

  // ── Ibadan South-West (lga-ibadan-sw) ───────────────────────────────────────
  makeResult(
    13,
    'pu-04-01-001', 'Jericho Primary School I', '30/04/01/001',
    'ward-04-01', 'lga-ibadan-sw',
    { 'gov-a': 398, 'gov-pdp': 265, 'gov-apc': 134, 'gov-lp': 77, 'gov-apm': 38, 'gov-adc': 21, 'gov-adp': 13, 'gov-apga': 8 },
    1010, 954,
  ),
  makeResult(
    14,
    'pu-04-01-002', 'Jericho Primary School II', '30/04/01/002',
    'ward-04-01', 'lga-ibadan-sw',
    { 'gov-a': 421, 'gov-pdp': 243, 'gov-apc': 149, 'gov-lp': 83, 'gov-apm': 44, 'gov-adc': 24, 'gov-adp': 15, 'gov-apga': 10 },
    1055, 989,
  ),
  makeResult(
    15,
    'pu-04-02-001', 'Ward 2 Polling Point', '30/04/02/001',
    'ward-04-02', 'lga-ibadan-sw',
    { 'gov-a': 376, 'gov-pdp': 258, 'gov-apc': 127, 'gov-lp': 69, 'gov-apm': 31, 'gov-adc': 17, 'gov-adp': 10, 'gov-apga': 6 },
    945, 894,
  ),

  // ── Egbeda (lga-egbeda) ──────────────────────────────────────────────────────
  makeResult(
    16,
    'pu-10-01-001', 'Egbeda Market Square I', '30/10/01/001',
    'ward-10-01', 'lga-egbeda',
    { 'gov-pdp': 288, 'gov-apc': 234, 'gov-a': 91, 'gov-lp': 57, 'gov-apm': 24, 'gov-adc': 13, 'gov-adp': 8, 'gov-apga': 5 },
    770, 720,
  ),
  makeResult(
    17,
    'pu-10-01-002', 'Egbeda Market Square II', '30/10/01/002',
    'ward-10-01', 'lga-egbeda',
    { 'gov-pdp': 302, 'gov-apc': 219, 'gov-a': 85, 'gov-lp': 61, 'gov-apm': 28, 'gov-adc': 15, 'gov-adp': 9, 'gov-apga': 6 },
    788, 725,
  ),
  makeResult(
    18,
    'pu-10-02-001', 'Ward 2 Egbeda Primary School', '30/10/02/001',
    'ward-10-02', 'lga-egbeda',
    { 'gov-pdp': 341, 'gov-apc': 198, 'gov-a': 78, 'gov-lp': 54, 'gov-apm': 21, 'gov-adc': 11, 'gov-adp': 7, 'gov-apga': 4 },
    760, 714,
  ),

  // ── Ona-Ara (lga-ona-ara) ───────────────────────────────────────────────────
  makeResult(
    19,
    'pu-15-01-001', 'Ona-Ara Community School I', '30/15/01/001',
    'ward-15-01', 'lga-ona-ara',
    { 'gov-apc': 349, 'gov-pdp': 212, 'gov-a': 94, 'gov-lp': 65, 'gov-apm': 29, 'gov-adc': 16, 'gov-adp': 10, 'gov-apga': 6 },
    845, 781,
  ),
  makeResult(
    20,
    'pu-15-01-002', 'Ona-Ara Community School II', '30/15/01/002',
    'ward-15-01', 'lga-ona-ara',
    { 'gov-apc': 328, 'gov-pdp': 229, 'gov-a': 101, 'gov-lp': 72, 'gov-apm': 33, 'gov-adc': 18, 'gov-adp': 11, 'gov-apga': 7 },
    860, 799,
  ),
  makeResult(
    21,
    'pu-15-02-001', 'Ward 2 Polling Station', '30/15/02/001',
    'ward-15-02', 'lga-ona-ara',
    { 'gov-apc': 362, 'gov-pdp': 194, 'gov-a': 88, 'gov-lp': 59, 'gov-apm': 25, 'gov-adc': 13, 'gov-adp': 8, 'gov-apga': 5 },
    810, 754,
  ),

  // ── 4 more spread across LGAs for variety ───────────────────────────────────
  makeResult(
    22,
    'pu-01-03-001', 'Ward III Primary School', '30/06/03/001',
    'ward-01-03', 'lga-ibadan-north',
    { 'gov-pdp': 322, 'gov-apc': 205, 'gov-a': 96, 'gov-lp': 61, 'gov-apm': 27, 'gov-adc': 14, 'gov-adp': 9, 'gov-apga': 6 },
    790, 740,
  ),
  makeResult(
    23,
    'pu-02-04-001', 'E4 Community Hall', '30/02/04/001',
    'ward-02-04', 'lga-ibadan-ne',
    { 'gov-apc': 298, 'gov-pdp': 241, 'gov-a': 85, 'gov-lp': 67, 'gov-apm': 29, 'gov-adc': 15, 'gov-adp': 10, 'gov-apga': 6 },
    810, 751,
  ),
  makeResult(
    24,
    'pu-07-03-001', 'Atiba Ward 3 Central', '30/07/03/001',
    'ward-07-03', 'lga-oyo-east',
    { 'gov-pdp': 467, 'gov-apc': 112, 'gov-a': 48, 'gov-lp': 31, 'gov-apm': 14, 'gov-adc': 7, 'gov-adp': 4, 'gov-apga': 2 },
    740, 685,
  ),
  makeResult(
    25,
    'pu-04-03-001', 'Bodija Primary School', '30/04/03/001',
    'ward-04-03', 'lga-ibadan-sw',
    { 'gov-a': 456, 'gov-pdp': 231, 'gov-apc': 118, 'gov-lp': 72, 'gov-apm': 35, 'gov-adc': 19, 'gov-adp': 12, 'gov-apga': 8 },
    1020, 951,
  ),
];
