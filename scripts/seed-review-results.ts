/**
 * SEED SCRIPT: Populate 3 polling units per LGA with results for reviewer review.
 * 1 of 3 per LGA has overvoting (total_votes_cast > accredited_voters).
 * Outputs src/data/review-results.ts — importable Result[] for the Reviewer Desk.
 *
 * Run: node scripts/seed-review-results.js
 */

import { OYO_LGAS } from '@/data/oyo-data';
import { ALL_OYO_POLLING_UNITS } from '@/data/oyo-hierarchy';
import type { Result } from '@/types';

import * as fs from 'fs';

// ── Governorship candidate IDs (16 parties) ─────────────────────────────────
const GOV_CANDIDATE_IDS = [
  'gov-apm', 'gov-apc', 'gov-pdp', 'gov-a', 'gov-lp', 'gov-adc',
  'gov-adp', 'gov-apga', 'gov-aac', 'gov-app', 'gov-sdp', 'gov-prp',
  'gov-ypp', 'gov-zlp', 'gov-ndc', 'gov-ndp',
];

const PARTY_IDS = [
  'party-apm', 'party-apc', 'party-pdp', 'party-a', 'party-lp', 'party-adc',
  'party-adp', 'party-apga', 'party-aac', 'party-app', 'party-sdp', 'party-prp',
  'party-ypp', 'party-zlp', 'party-ndc', 'party-ndp',
];

const ELECTION_ID = 'elec-oyo-gov-2027';
const SAMPLE_EC8A_URL =
  'https://res.cloudinary.com/oyodecides/image/upload/v1/review/sample-form-ec8a.jpg';
const SAMPLE_SELFIE_URL =
  'https://res.cloudinary.com/oyodecides/image/upload/v1/review/sample-agent-selfie.jpg';

const NOW = '2026-12-01T09:00:00.000Z';
const PUBLISHED_AT = '2026-12-01T11:00:00.000Z';

/** Deterministic pseudo-random number generator (seed-based) */
let seedCounter = 0;
function seededRandom(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
  }
  seedCounter += 1;
  const x = Math.sin(seedCounter + hash) * 10000;
  return x - Math.floor(x);
}
function seededRange(str: string, min: number, max: number): number {
  return Math.floor(seededRandom(str) * (max - min + 1)) + min;
}

/** Pick 3 polling units per LGA, preferably from 3 different wards */
function pickThreePUs(lgaId: string, allPUs: any[]): any[] {
  const lgaPUs = allPUs.filter((pu: any) => pu.lga_id === lgaId);
  if (lgaPUs.length === 0) return [];

  // Group by ward to pick diverse wards
  const byWard: Record<string, any[]> = {};
  lgaPUs.forEach((pu: any) => {
    if (!byWard[pu.ward_id]) byWard[pu.ward_id] = [];
    byWard[pu.ward_id].push(pu);
  });

  const wardIds = Object.keys(byWard);
  const picked: any[] = [];

  // Try to pick from 3 different wards
  let wardIdx = 0;
  while (picked.length < 3 && wardIdx < wardIds.length) {
    const wardPUs = byWard[wardIds[wardIdx]];
    const pu = wardPUs[seededRange(lgaId + wardIds[wardIdx], 0, wardPUs.length - 1)];
    picked.push(pu);
    wardIdx++;
  }

  // If fewer than 3 wards, fill from any remaining PUs
  if (picked.length < 3) {
    const usedIds = new Set(picked.map((p: any) => p.id));
    const remaining = lgaPUs.filter((p: any) => !usedIds.has(p.id));
    while (picked.length < 3 && remaining.length > 0) {
      const pu = remaining[seededRange(lgaId + 'extra', 0, remaining.length - 1)];
      picked.push(pu);
      const idx = remaining.indexOf(pu);
      remaining.splice(idx, 1);
    }
  }

  return picked.slice(0, 3);
}

/** Generate a clean (no overvoting) result for a PU */
function makeCleanResult(
  seq: number,
  pu: any,
  tallies: Record<string, number>,
  accredited: number,
): Result {
  const totalValid = Object.values(tallies).reduce((s, v) => s + v, 0);
  const invalid = Math.max(1, Math.round(accredited * 0.015));
  const totalCast = totalValid + invalid;
  // Ensure total_cast <= accredited (no overvoting)
  const finalTotalCast = Math.min(totalCast, accredited);
  const finalValid = Math.max(0, finalTotalCast - invalid);

  return buildResult(seq, pu, tallies, accredited, finalValid, invalid, finalTotalCast, false);
}

/** Generate an overvoting result for a PU (total_votes_cast > accredited_voters) */
function makeOvervotingResult(
  seq: number,
  pu: any,
  tallies: Record<string, number>,
  accredited: number,
): Result {
  const totalValid = Object.values(tallies).reduce((s, v) => s + v, 0);
  const totalCast = accredited + seededRange(pu.id + '-over', 50, 200); // exceed accredited
  const invalidVotes = Math.max(0, totalCast - totalValid); // ensure valid + invalid = total

  return buildResult(seq, pu, tallies, accredited, totalValid, invalidVotes, totalCast, true);
}

function buildResult(
  seq: number,
  pu: any,
  tallies: Record<string, number>,
  accredited: number,
  validVotes: number,
  invalidVotes: number,
  totalCast: number,
  isOvervoting: boolean,
): Result {
  const totalValidCheck = Object.values(tallies).reduce((s, v) => s + v, 0);
  // If overvoting, scale tallies proportionally to match valid_votes (or keep as-is to show discrepancy)
  const entries = GOV_CANDIDATE_IDS.map((candId, idx) => {
    const partyId = PARTY_IDS[idx];
    const votes = tallies[candId] ?? 0;
    return {
      id: `review-entry-${seq}-${idx}`,
      result_id: `review-res-${String(seq).padStart(4, '0')}`,
      candidate_id: candId,
      party_id: partyId,
      votes,
      created_at: NOW,
    };
  });

  const discrepancyExplanation = isOvervoting
    ? `Over-voting: Total votes cast (${totalCast}) exceeds BVAS accredited voters (${accredited}).`
    : null;

  return {
    id: `review-res-${String(seq).padStart(4, '0')}`,
    idempotency_key: `review-idem-${pu.id}`,
    agent_id: `review-agent-${seq}`,
    election_id: ELECTION_ID,
    polling_unit_id: pu.id,
    assignment_id: `review-assign-${seq}`,
    source: 'WEBAPP',
    agent_phone: null,

    accredited_voters: accredited,
    total_votes_cast: totalCast,
    valid_votes: validVotes,
    invalid_votes: invalidVotes,

    selfie_url: SAMPLE_SELFIE_URL,
    selfie_cloudinary_id: null,
    morning_selfie_url: SAMPLE_SELFIE_URL,
    morning_selfie_cloudinary_id: null,
    result_sheet_url: SAMPLE_EC8A_URL,
    result_sheet_cloudinary_id: null,

    latitude: pu.latitude ?? null,
    longitude: pu.longitude ?? null,
    location_available: pu.latitude != null && pu.longitude != null,
    device_timestamp: NOW,
    server_received_at: NOW,

    status: isOvervoting ? 'UNDER_REVIEW' : 'SUBMITTED',
    verification_level: 'AGENT_REPORTED',
    has_mathematical_discrepancy: isOvervoting,
    discrepancy_explanation: discrepancyExplanation,
    is_consistent_with_other_agents: !isOvervoting,
    ai_analysis: {
      ocr_match: true,
      math_audit: `${validVotes} valid + ${invalidVotes} rejected = ${totalCast} total cast`,
      bvas_accredited_check: isOvervoting
        ? `FAIL (${totalCast} cast > ${accredited} accredited)`
        : `PASS (${totalCast} cast <= ${accredited} accredited)`,
    },
    entries,
    reviewer_notes: null,
    reviewed_by: null,
    reviewed_at: null,
    published_at: null,
    published_by: null,
    revision_number: 1,
    is_latest_revision: true,
    previous_revision_id: null,
    sync_status: 'SYNCED',
    created_at: NOW,
    updated_at: NOW,

    polling_unit: {
      id: pu.id,
      ward_id: pu.ward_id,
      lga_id: pu.lga_id,
      state_id: pu.state_id || 'oyo',
      federal_constituency_id: pu.federal_constituency_id || null,
      senatorial_district_id: pu.senatorial_district_id || null,
      name: pu.name,
      code: pu.code,
      delimitation_code: pu.delimitation_code || pu.code,
      address: pu.address || pu.name,
      latitude: pu.latitude ?? null,
      longitude: pu.longitude ?? null,
      registered_voters: pu.registered_voters ?? accredited,
      is_active: pu.is_active ?? true,
      created_at: pu.created_at || '2026-01-01',
      updated_at: pu.updated_at || '2026-01-01',
    },

    agent: {
      id: `review-agent-${seq}`,
      organisation_id: null,
      email: `reviewagent${seq}@oyomonitor.org`,
      phone: null,
      full_name: `Review Agent ${seq}`,
      role: 'FIELD_AGENT',
      account_status: 'ACTIVE',
      avatar_url: SAMPLE_SELFIE_URL,
      last_login_at: NOW,
      last_active_at: NOW,
      is_online: false,
      current_device_info: null,
      assigned_lga_id: pu.lga_id,
      assigned_ward_id: pu.ward_id,
      assigned_polling_unit_id: pu.id,
      created_at: NOW,
      updated_at: NOW,
    },
  };
}

/** Generate realistic tallies across 16 governorship candidates */
function generateTallies(pu: any, accredited: number, leadingPartyIdx: number): Record<string, number> {
  const tallies: Record<string, number> = {};
  let remaining = accredited;

  // Pre-compute share for each non-last party, ensuring remaining never goes negative
  const shares: number[] = new Array(GOV_CANDIDATE_IDS.length).fill(0);

  for (let i = 0; i < GOV_CANDIDATE_IDS.length - 1; i++) {
    if (remaining <= 0) {
      shares[i] = 0;
      continue;
    }

    let share: number;
    if (i === leadingPartyIdx) {
      // Leading party gets a substantial share, clamped to remaining
      const minShare = Math.round(accredited * 0.15);
      const maxShare = Math.round(accredited * 0.40);
      share = seededRange(pu.id + '-' + i, minShare, maxShare);
      share = Math.min(share, remaining);
    } else {
      // Other parties get a smaller share
      const fairShare = Math.max(1, Math.round(remaining / (GOV_CANDIDATE_IDS.length - i)));
      const maxShare = Math.max(1, fairShare * 2);
      share = seededRange(pu.id + '-' + i, 0, Math.min(maxShare, remaining));
      share = Math.min(share, remaining);
    }

    shares[i] = share;
    remaining -= share;
  }

  // Last party gets whatever is left (never negative)
  shares[GOV_CANDIDATE_IDS.length - 1] = Math.max(0, remaining);

  for (let i = 0; i < GOV_CANDIDATE_IDS.length; i++) {
    tallies[GOV_CANDIDATE_IDS[i]] = shares[i];
  }

  return tallies;
}

function main() {
  const allPUs: any[] = ALL_OYO_POLLING_UNITS;
  const results: Result[] = [];
  let seq = 1;

  console.log(`Seeding results for ${OYO_LGAS.length} LGAs (3 PUs each = ${OYO_LGAS.length * 3} results)...`);

  OYO_LGAS.forEach((lga) => {
    const threePUs = pickThreePUs(lga.id, allPUs);
    if (threePUs.length < 3) {
      console.warn(`  ⚠ ${lga.name}: only ${threePUs.length} PUs available`);
    }

    threePUs.forEach((pu, idx) => {
      const accredited = pu.registered_voters || seededRange(lga.id + pu.id, 500, 900);
      const isOvervoting = idx === 2; // 3rd PU per LGA has overvoting

      // Rotate leading party for variety
      const leadingPartyIdx = (seq + idx) % GOV_CANDIDATE_IDS.length;
      const tallies = generateTallies(pu, accredited, leadingPartyIdx);

      const result = isOvervoting
        ? makeOvervotingResult(seq, pu, tallies, accredited)
        : makeCleanResult(seq, pu, tallies, accredited);

      results.push(result);
      seq++;
    });
  });

  // ── Emit TypeScript data file ─────────────────────────────────────────────
  const cleanCount = results.filter((r) => !r.has_mathematical_discrepancy).length;
  const overCount = results.filter((r) => r.has_mathematical_discrepancy).length;

  const header = `/**
 * REVIEW SEED DATA
 * ----------------
 * Auto-generated: 3 polling units per LGA across all ${OYO_LGAS.length} LGAs
 * (${results.length} total results: ${cleanCount} clean, ${overCount} overvoting).
 * 1 of every 3 per LGA has over-voting (total_votes_cast > accredited_voters)
 * and is flagged UNDER_REVIEW for the Reviewer Desk.
 *
 * Import into the app and load into the results store so reviewers can
 * perform side-by-side Form EC8A vs vote-tally review at /verification.
 */

import type { Result } from '@/types';

export const REVIEW_SEED_RESULTS: Result[] = [`;

  const footer = `];
`;

  const resultStrings = results.map((r) => {
    const lines = [
      `  {`,
      `    id: '${r.id}',`,
      `    idempotency_key: '${r.idempotency_key}',`,
      `    agent_id: '${r.agent_id}',`,
      `    election_id: '${r.election_id}',`,
      `    polling_unit_id: '${r.polling_unit_id}',`,
      `    assignment_id: '${r.assignment_id}',`,
      `    source: '${r.source}',`,
      `    agent_phone: ${r.agent_phone ?? 'null'},`,
      ``,
      `    accredited_voters: ${r.accredited_voters},`,
      `    total_votes_cast: ${r.total_votes_cast},`,
      `    valid_votes: ${r.valid_votes},`,
      `    invalid_votes: ${r.invalid_votes},`,
      ``,
      `    selfie_url: '${r.selfie_url}',`,
      `    selfie_cloudinary_id: ${r.selfie_cloudinary_id ?? 'null'},`,
      `    morning_selfie_url: '${r.morning_selfie_url}',`,
      `    morning_selfie_cloudinary_id: ${r.morning_selfie_cloudinary_id ?? 'null'},`,
      `    result_sheet_url: '${r.result_sheet_url}',`,
      `    result_sheet_cloudinary_id: ${r.result_sheet_cloudinary_id ?? 'null'},`,
      ``,
      `    latitude: ${r.latitude ?? 'null'},`,
      `    longitude: ${r.longitude ?? 'null'},`,
      `    location_available: ${r.location_available},`,
      `    device_timestamp: '${r.device_timestamp}',`,
      `    server_received_at: '${r.server_received_at}',`,
      ``,
      `    status: '${r.status}',`,
      `    verification_level: '${r.verification_level}',`,
      `    has_mathematical_discrepancy: ${r.has_mathematical_discrepancy},`,
      `    discrepancy_explanation: ${r.discrepancy_explanation ? `'${r.discrepancy_explanation}'` : 'null'},`,
      `    is_consistent_with_other_agents: ${r.is_consistent_with_other_agents},`,
      `    ai_analysis: ${JSON.stringify(r.ai_analysis)},`,
      ``,
      `    entries: [` + r.entries.map((e) => `      { id: '${e.id}', result_id: '${e.result_id}', candidate_id: '${e.candidate_id}', party_id: '${e.party_id}', votes: ${e.votes}, created_at: '${e.created_at}' }`).join(',\n') + `    ],`,
      ``,
      `    reviewer_notes: ${r.reviewer_notes ? `'${r.reviewer_notes}'` : 'null'},`,
      `    reviewed_by: ${r.reviewed_by ? `'${r.reviewed_by}'` : 'null'},`,
      `    reviewed_at: ${r.reviewed_at ? `'${r.reviewed_at}'` : 'null'},`,
      `    published_at: ${r.published_at ? `'${r.published_at}'` : 'null'},`,
      `    published_by: ${r.published_by ? `'${r.published_by}'` : 'null'},`,
      `    revision_number: ${r.revision_number},`,
      `    is_latest_revision: ${r.is_latest_revision},`,
      `    previous_revision_id: ${r.previous_revision_id ? `'${r.previous_revision_id}'` : 'null'},`,
      `    sync_status: '${r.sync_status}',`,
      `    created_at: '${r.created_at}',`,
      `    updated_at: '${r.updated_at}',`,
      ``,
      `    polling_unit: {`,
      `      id: '${r.polling_unit.id}',`,
      `      ward_id: '${r.polling_unit.ward_id}',`,
      `      lga_id: '${r.polling_unit.lga_id}',`,
      `      state_id: '${r.polling_unit.state_id}',`,
      `      federal_constituency_id: ${r.polling_unit.federal_constituency_id ? `'${r.polling_unit.federal_constituency_id}'` : 'null'},`,
      `      senatorial_district_id: ${r.polling_unit.senatorial_district_id ? `'${r.polling_unit.senatorial_district_id}'` : 'null'},`,
      `      name: '${r.polling_unit.name}',`,
      `      code: '${r.polling_unit.code}',`,
      `      delimitation_code: '${r.polling_unit.delimitation_code}',`,
      `      address: '${r.polling_unit.address}',`,
      `      latitude: ${r.polling_unit.latitude ?? 'null'},`,
      `      longitude: ${r.polling_unit.longitude ?? 'null'},`,
      `      registered_voters: ${r.polling_unit.registered_voters},`,
      `      is_active: ${r.polling_unit.is_active},`,
      `      created_at: '${r.polling_unit.created_at}',`,
      `      updated_at: '${r.polling_unit.updated_at}',`,
      `    },`,
      ``,
      `    agent: {`,
      `      id: '${r.agent.id}',`,
      `      organisation_id: ${r.agent.organisation_id ? `'${r.agent.organisation_id}'` : 'null'},`,
      `      email: '${r.agent.email}',`,
      `      phone: ${r.agent.phone ?? 'null'},`,
      `      full_name: '${r.agent.full_name}',`,
      `      role: '${r.agent.role}',`,
      `      account_status: '${r.agent.account_status}',`,
      `      avatar_url: '${r.agent.avatar_url}',`,
      `      last_login_at: '${r.agent.last_login_at}',`,
      `      last_active_at: '${r.agent.last_active_at}',`,
      `      is_online: ${r.agent.is_online},`,
      `      current_device_info: ${r.agent.current_device_info ?? 'null'},`,
      `      assigned_lga_id: '${r.agent.assigned_lga_id}',`,
      `      assigned_ward_id: '${r.agent.assigned_ward_id}',`,
      `      assigned_polling_unit_id: '${r.agent.assigned_polling_unit_id}',`,
      `      created_at: '${r.agent.created_at}',`,
      `      updated_at: '${r.agent.updated_at}',`,
      `    },`,
      `  },`,
    ];
    return lines.join('\n');
  });

  const output = header + resultStrings.join('\n') + '\n' + footer;

  const outPath = 'src/data/review-results.ts';
  fs.writeFileSync(outPath, output);
  console.log(`\n✓ Wrote ${results.length} results to ${outPath}`);
  console.log(`  Clean results: ${cleanCount}`);
  console.log(`  Overvoting results: ${overCount}`);
  console.log(`\nTo load into the app, import REVIEW_SEED_RESULTS and push into the results store:`);
  console.log(`  import { REVIEW_SEED_RESULTS } from '@/data/review-results';`);
  console.log(`  // Then submit each via SupabaseDataService.submitResult() or save to localStorage`);
}

main();
