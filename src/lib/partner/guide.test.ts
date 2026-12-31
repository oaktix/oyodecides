import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ELECTION_CANDIDATES_MAP, contestingParties } from '@/data/authoritative-candidates';
import { GOVERNORSHIP_ELECTION_ID, PRESIDENTIAL_ELECTION_ID, type ElectionModes } from '@/lib/results/active-election';
import { isOverVoted, readSubmission, totalVotes, type Figures } from './contract';

// The guide is what the partner builds from, so its examples must work. It is not in Git, so this
// is skipped where the file is missing.

const GUIDE = 'docs/partner-integration/PARTNER_GUIDE.md';
const guide = existsSync(GUIDE) ? readFileSync(GUIDE, 'utf8').replace(/\r\n/g, '\n') : '';
const examples = [...guide.matchAll(/```json\n([\s\S]*?)```/g)].map((m) => JSON.parse(m[1]) as Record<string, unknown>);
const modesFor = (id: unknown): ElectionModes =>
  id === PRESIDENTIAL_ELECTION_ID ? { president: 'live', governorship: 'training' } : { president: 'closed', governorship: 'live' };

describe.skipIf(!guide)('partner guide', () => {
  it('has submissions that our API accepts, for both elections', () => {
    const sent = examples.filter((e) => e.votes && e.submission_id);
    for (const e of sent) expect(() => readSubmission(e, modesFor(e.election_id), new Date('2027-02-07T10:00:00Z'))).not.toThrow();
    expect(new Set(sent.map((e) => e.election_id))).toEqual(new Set([PRESIDENTIAL_ELECTION_ID, GOVERNORSHIP_ELECTION_ID]));
  });

  it('has messages with every party and correct totals', () => {
    const received = examples.filter((e) => e.event === 'result.updated');
    expect(received.length).toBeGreaterThan(1);
    for (const e of received) {
      expect(Object.keys(e.votes as object).sort()).toEqual([...contestingParties(e.election_id as string)].sort());
      expect(e.total_votes_cast).toBe(totalVotes(e as unknown as Figures));
      expect(e.math_error).toBe(isOverVoted(e as unknown as Figures));
    }
  });

  it('names every party, no candidates, and never mentions our training mode', () => {
    for (const id of [PRESIDENTIAL_ELECTION_ID, GOVERNORSHIP_ELECTION_ID]) {
      for (const c of ELECTION_CANDIDATES_MAP[id]) {
        expect(guide).toContain(`| \`${c.partyAcronym}\` | ${c.partyName} |\n`);
        expect(guide).not.toContain(c.candidateName);
      }
    }
    expect(guide).not.toMatch(/training/i);
  });
});
