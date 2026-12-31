import { describe, expect, it } from 'vitest';
import { contestingParties } from '@/data/authoritative-candidates';
import {
  GOVERNORSHIP_ELECTION_ID,
  PRESIDENTIAL_ELECTION_ID,
  getCurrentScope,
  getElectionMode,
  getEntryBlock,
  getSubmissionStatus,
  type ElectionModes,
} from './active-election';

const at = (iso: string) => new Date(`${iso}+01:00`);
const modes = (president: ElectionModes['president'], governorship: ElectionModes['governorship']): ElectionModes => ({ president, governorship });

describe('what agents can submit', () => {
  it('practises the next election while both are in training', () => {
    expect(getSubmissionStatus(modes('training', 'training'), false, at('2027-01-05T10:00'))).toMatchObject({
      open: true, training: true, electionId: PRESIDENTIAL_ELECTION_ID,
    });
  });

  it('opens a live election only on its day and only to registered agents', () => {
    const live = modes('live', 'training');
    expect(getSubmissionStatus(live, true, at('2027-01-15T23:59'))).toMatchObject({ open: false, reason: 'NOT_OPEN_YET' });
    expect(getSubmissionStatus(live, true, at('2027-01-16T00:00'))).toMatchObject({ open: true, training: false });
    expect(getSubmissionStatus(live, false, at('2027-01-16T12:00'))).toMatchObject({ open: false, reason: 'NOT_REGISTERED' });
    expect(getSubmissionStatus(live, true, at('2027-01-18T00:00'))).toMatchObject({ open: false, reason: 'CLOSED' });
  });

  it('lets agents practise for governor once the presidential election is closed', () => {
    expect(getSubmissionStatus(modes('closed', 'training'), true, at('2027-01-20T10:00'))).toMatchObject({
      open: true, training: true, electionId: GOVERNORSHIP_ELECTION_ID,
    });
  });
});

describe('what staff and the partner can enter', () => {
  it('refuses tests for one election while another is live', () => {
    expect(getEntryBlock(GOVERNORSHIP_ELECTION_ID, modes('live', 'training'), at('2027-01-16T12:00'))).toMatch(/Presidential election is live/);
    expect(getEntryBlock(PRESIDENTIAL_ELECTION_ID, modes('live', 'training'), at('2027-01-16T12:00'))).toBeNull();
  });

  it('accepts late official results after closing, but nothing for the old LGA elections', () => {
    expect(getEntryBlock(PRESIDENTIAL_ELECTION_ID, modes('closed', 'training'), at('2027-01-20T12:00'))).toBeNull();
    expect(getEntryBlock('elec-oyo-lg-ibadan-north-2027', modes('training', 'training'))).not.toBeNull();
    expect(getElectionMode('elec-oyo-lg-ibadan-north-2027', modes('training', 'training'))).toBe('closed');
  });
});

it('shows the live election first, then the next one', () => {
  expect(getCurrentScope(modes('closed', 'training'), at('2027-01-17T12:00'))).toBe('governorship');
  expect(getCurrentScope(modes('live', 'training'), at('2027-01-30T12:00'))).toBe('president');
});

it('has every party from the INEC lists', () => {
  expect([...contestingParties(PRESIDENTIAL_ELECTION_ID)].sort()).toEqual(
    ['A', 'AA', 'AAC', 'ADC', 'ADP', 'APC', 'APM', 'APP', 'BP', 'DLA', 'LP', 'NDC', 'NDP', 'NRM', 'PDP', 'PRP', 'SDP', 'YPP', 'ZLP'],
  );
  expect([...contestingParties(GOVERNORSHIP_ELECTION_ID)].sort()).toEqual(
    ['A', 'AAC', 'ADC', 'ADP', 'APC', 'APGA', 'APM', 'APP', 'LP', 'NDC', 'NDP', 'NRM', 'PDP', 'PRP', 'YPP', 'ZLP'],
  );
});
