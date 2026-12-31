import { NextRequest, NextResponse } from 'next/server';
import { ELECTION_CANDIDATES_MAP } from '@/data/authoritative-candidates';
import { OYO_LGAS, OYO_POLLING_UNITS, OYO_WARDS } from '@/data/oyo-data';
import { puCode } from '@/lib/partner/contract';
import { ELECTION_SCOPES, getElectionId, getElectionTitle, getEntryBlock, getSubmissionWindow } from '@/lib/results/active-election';
import { electionNow, getElectionModes } from '@/lib/server/election-modes';
import { hasPartnerKey } from '@/lib/server/partner-sync';
import { NO_STORE } from '@/lib/server/session';

export const dynamic = 'force-dynamic';

/** Elections with their parties and whether results are accepted now, and every polling unit code. */
export async function GET(req: NextRequest) {
  if (!hasPartnerKey(req)) return NextResponse.json({ error: 'Missing or wrong x-api-key.' }, { status: 401, headers: NO_STORE });
  try {
    const modes = await getElectionModes();
    const lgas = new Map(OYO_LGAS.map((l) => [l.id, l.name]));
    const wards = new Map(OYO_WARDS.map((w) => [w.id, w.name]));
    return NextResponse.json(
      {
        elections: ELECTION_SCOPES.map((scope) => ({
          election_id: getElectionId(scope),
          name: getElectionTitle(scope),
          opens_at: getSubmissionWindow(scope).opensAt.toISOString(),
          accepting_results: !getEntryBlock(getElectionId(scope), modes, electionNow()),
          parties: ELECTION_CANDIDATES_MAP[getElectionId(scope)].map((c) => ({
            code: c.partyAcronym,
            name: c.partyName,
          })),
        })),
        polling_units: OYO_POLLING_UNITS.map((pu) => ({
          pu_code: puCode(pu),
          name: pu.name,
          ward: wards.get(pu.ward_id) ?? null,
          lga: lgas.get(pu.lga_id) ?? null,
        })),
      },
      { headers: NO_STORE },
    );
  } catch (err) {
    console.error('[api/partner/v1/reference] error:', err);
    return NextResponse.json({ error: 'Reference data is temporarily unavailable.' }, { status: 500, headers: NO_STORE });
  }
}
