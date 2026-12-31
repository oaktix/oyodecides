import { describe, expect, it } from 'vitest';
import { contestingParties } from '@/data/authoritative-candidates';
import { GOVERNORSHIP_ELECTION_ID } from './active-election';
import { cleanVotes, compareParties, parseSubmissionText, readCount } from './whatsapp-results';

describe('readCount', () => {
  it('reads whole numbers with or without separators', () => {
    expect(readCount('1200')).toBe(1200);
    expect(readCount('1,200')).toBe(1200);
    expect(readCount('1 200')).toBe(1200);
    expect(readCount(0)).toBe(0);
  });

  it('refuses anything it would have to guess', () => {
    for (const bad of ['', '12O', '1,20', '-5', '3.5', '10 20', null]) expect(readCount(bad)).toBeNull();
  });
});

describe('parseSubmissionText', () => {
  it('reads a result, including WhatsApp bold and full party names', () => {
    const parsed = parseSubmissionText('RESULTS\nPU: 30-01-01-001\nBVAS: 1,500\n*APM*: 1,200\nAccord: 3\nREJECTED: 7');
    expect(parsed).toMatchObject({
      puCode: '30-01-01-001',
      bvas: 1500,
      rejectedVotes: 7,
      votes: [{ party: 'APM', votes: 1200 }, { party: 'A', votes: 3 }],
      problems: [],
    });
  });

  it('reports unreadable, blank and repeated lines', () => {
    const { problems } = parseSubmissionText('RESULTS\nBVAS: 100\nAPM: 1O\nAPC:\nPDP: 4\nPDP: 5');
    expect(problems).toHaveLength(4); // and REJECTED is missing
  });

  it('ignores ordinary text but keeps an unknown party so it can be refused', () => {
    const { votes, problems } = parseSubmissionText('Note: good morning\nXYZ: 10\nREJECTED: 0');
    expect(votes).toEqual([{ party: 'XYZ', votes: 10 }]);
    expect(problems).toEqual([]);
  });

  it('applies the same rules to figures read by the AI', () => {
    expect(cleanVotes([{ party: 'apc', votes: 9 }, { party: 'PDP', votes: null }]).votes).toEqual([{ party: 'APC', votes: 9 }]);
    expect(cleanVotes([{ party: 'PDP', votes: null }]).problems).toHaveLength(1);
  });
});

describe('compareParties', () => {
  it('finds unknown and missing parties', () => {
    const contesting = contestingParties(GOVERNORSHIP_ELECTION_ID);
    expect(contesting).toHaveLength(16);
    const { unknown, missing } = compareParties([{ party: 'APM', votes: 1 }, { party: 'XYZ', votes: 1 }], contesting);
    expect(unknown).toEqual(['XYZ']);
    expect(missing).toHaveLength(15);
  });
});
