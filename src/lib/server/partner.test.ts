import { NextRequest } from 'next/server';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { contestingParties } from '@/data/authoritative-candidates';
import { readSubmission } from '@/lib/partner/contract';
import { GOVERNORSHIP_ELECTION_ID, type ElectionModes } from '@/lib/results/active-election';
import { isApprovedResult } from '@/lib/results/status';
import { pg, setUpDatabase } from '@/test/fake-supabase';
import type { Result } from '@/types';

vi.mock('@supabase/supabase-js', async () => {
  const { fakeSupabase } = await import('@/test/fake-supabase');
  return { createClient: () => fakeSupabase };
});
vi.mock('next/server', async (original) => ({ ...(await original<object>()), after: () => {} }));
const upload = vi.hoisted(() => vi.fn(async () => ({ url: 'https://photos.test/ec8a.jpg', public_id: 'x' })));
vi.mock('./cloudinary', () => ({ uploadToCloudinary: upload }));

const { receiveSubmission, pendingReviews, decideReview, dropTrainingReviews } = await import('./partner-submissions');
const { deliverWaiting, resendElection } = await import('./partner-sync');
const { POST } = await import('@/app/api/partner/v1/results/route');
const { deleteStoredResult, getStoredResult, saveResult } = await import('./results-repo');

const TRAINING: ElectionModes = { president: 'training', governorship: 'training' };
const PU = '30-01-01-001';
const photo = { bytes: Buffer.from('photo'), type: 'image/jpeg' };
const reviewer = { id: 'rev-1', name: 'Reviewer' };

const message = (over: Record<string, unknown> = {}, votes: Record<string, number> = {}) => ({
  submission_id: 'sub-1',
  election_id: GOVERNORSHIP_ELECTION_ID,
  pu_code: PU,
  submitted_at: '2027-01-02T10:00:00+01:00',
  base_version: 0,
  bvas: 300,
  rejected: 5,
  votes: { ...Object.fromEntries(contestingParties(GOVERNORSHIP_ELECTION_ID).map((p) => [p, 0])), APM: 120, APC: 90, ...votes },
  ...over,
});
const read = (over?: Record<string, unknown>, votes?: Record<string, number>) => readSubmission(message(over, votes), TRAINING, new Date());
const send = (over?: Record<string, unknown>, votes?: Record<string, number>) => receiveSubmission(read(over, votes), photo);
const unit = read().pu.id;
const stored = () => getStoredResult(GOVERNORSHIP_ELECTION_ID, unit, true);
const sync = async () => (await pg.query<Record<string, number>>('SELECT * FROM partner_sync')).rows[0];

const agentResult = (over: Partial<Result> = {}): Result =>
  ({
    id: 'agent-result', idempotency_key: 'agent-key', is_training: true, agent_id: 'agent-1', agent_phone: '+2348000000001',
    election_id: GOVERNORSHIP_ELECTION_ID, polling_unit_id: unit, source: 'WHATSAPP', accredited_voters: 300, invalid_votes: 5,
    valid_votes: 210, total_votes_cast: 215, status: 'SUBMITTED', verification_level: 'AGENT_REPORTED', result_sheet_url: 'https://photos.test/a.jpg',
    selfie_url: 'https://photos.test/selfie.jpg', revision_number: 1, updated_at: '2027-01-01T10:00:00Z',
    entries: [{ id: 'e1', party_id: 'party-apm', votes: 120 }, { id: 'e2', party_id: 'party-apc', votes: 90 }],
    ...over,
  }) as Result;

beforeAll(setUpDatabase);
beforeEach(async () => {
  await pg.exec('DELETE FROM system_settings; DELETE FROM partner_sync; DELETE FROM partner_submissions; DELETE FROM partner_transmissions;');
  upload.mockClear();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('reading a submission', () => {
  it('refuses missing or unknown parties and bad numbers', () => {
    const withoutZlp = Object.fromEntries(Object.entries(message().votes).filter(([party]) => party !== 'ZLP'));
    expect(() => read({ votes: withoutZlp })).toThrow(/Missing parties: ZLP/);
    expect(() => read({}, { SDP: 1 })).toThrow(/SDP is not a party/);
    expect(() => read({ bvas: '300' })).toThrow(/bvas/);
    expect(() => read({ rejected: -1 })).toThrow(/rejected/);
    expect(() => read({ pu_code: '30-99-01-001' })).toThrow(/Unknown pu_code/);
    expect(() => read({ election_id: 'elec-oyo-lg-ibadan-north-2027' })).toThrow(/Unknown election_id/);
  });

  it('keeps tests and official results apart', () => {
    expect(read().training).toBe(true);
    const at = (governorship: ElectionModes['governorship'], president: ElectionModes['president'], over = {}) =>
      readSubmission(message(over), { president, governorship }, new Date('2027-02-06T12:00:00Z'));
    expect(() => at('training', 'live')).toThrow(/not accepting results/);
    expect(() => at('live', 'closed')).toThrow(/before this election opened/); // a test retried late
    expect(at('live', 'closed', { submitted_at: '2027-02-06T12:30:00+01:00' }).training).toBe(false);
    expect(() => read({ submitted_at: '2027-01-02T10:00:00' })).toThrow(/time zone/);
  });
});

describe('receiving', () => {
  it('stores a new result once, however often it is sent', async () => {
    const first = await send();
    expect(first.outcome).toBe('RECEIVED');
    expect(await send()).toEqual(first);
    expect(upload).toHaveBeenCalledTimes(1);
    expect(await stored()).toMatchObject({ source: 'PARTNER', total_votes_cast: 215, status: 'SUBMITTED' });
    await expect(send({ bvas: 299 })).rejects.toThrow(/already used/);
  });

  it('accepts over-voting and flags it', async () => {
    await send({ bvas: 100 });
    expect(await stored()).toMatchObject({ status: 'UNDER_REVIEW', has_mathematical_discrepancy: true });
  });

  it('carries on after a photo upload fails', async () => {
    upload.mockRejectedValueOnce(new Error('down'));
    await expect(send()).rejects.toThrow('down');
    expect((await send()).outcome).toBe('RECEIVED');
  });

  it('ignores figures that match ours', async () => {
    await saveResult(agentResult());
    expect((await send()).outcome).toBe('UNCHANGED');
    expect(await pendingReviews()).toHaveLength(0);
  });

  it('keeps a new photo with the same figures when a correction was asked for', async () => {
    await saveResult(agentResult({ status: 'CLARIFICATION_REQUIRED' }));
    expect((await send()).outcome).toBe('INPUTTER_REVIEW');
  });

  it('takes figures without a form, then attaches the form when it comes', async () => {
    expect((await receiveSubmission(read(), null)).outcome).toBe('RECEIVED');
    expect((await stored())!.result_sheet_url).toBeNull();
    expect((await receiveSubmission(read({ submission_id: 'no-form-again' }), null)).outcome).toBe('UNCHANGED');

    const before = (await sync()).version;
    await expect(send()).rejects.toThrow(/already used/); // the form needs a new submission_id
    expect((await send({ submission_id: 'form' })).outcome).toBe('UNCHANGED');
    expect((await stored())!.result_sheet_url).toBe('https://photos.test/ec8a.jpg');
    expect((await sync()).version).toBe(before + 1);
    expect(await pendingReviews()).toHaveLength(0);
  });

  it('has a reviewer check a form sent for an approved result', async () => {
    await saveResult(agentResult({ status: 'PUBLISHED', verification_level: 'PUBLISHED', result_sheet_url: null }));
    expect((await send()).outcome).toBe('INPUTTER_REVIEW');
    expect((await stored())!.result_sheet_url).toBeNull();
    await decideReview((await pendingReviews())[0], true, 'Reviewer', null, reviewer);
    expect(await stored()).toMatchObject({ status: 'PUBLISHED', result_sheet_url: 'https://photos.test/ec8a.jpg' });
  });

  it('keeps the current form when a correction comes without one', async () => {
    await saveResult(agentResult());
    await receiveSubmission(read({}, { APM: 100 }), null);
    await decideReview((await pendingReviews())[0], true, 'Reviewer', null, reviewer);
    expect((await stored())!.result_sheet_url).toBe('https://photos.test/a.jpg');
  });

  it('stops an agent replacing it, even in training', async () => {
    await send();
    const outcome = await saveResult(agentResult(), { overwrite: true, fromAgent: true });
    expect(outcome.conflict?.source).toBe('PARTNER');
  });
});

describe('the request itself', () => {
  const post = async (ec8a?: File) => {
    vi.stubEnv('PARTNER_INBOUND_API_KEY', 'our-key');
    const form = new FormData();
    form.append('data', JSON.stringify(message()));
    if (ec8a) form.append('ec8a', ec8a);
    const res = await POST(new NextRequest('https://test/api', { method: 'POST', headers: { 'x-api-key': 'our-key' }, body: form }));
    return { status: res.status, body: await res.json() };
  };

  it('works without the ec8a part', async () => {
    expect(await post()).toMatchObject({ status: 200, body: { outcome: 'RECEIVED', pu_code: PU } });
  });

  it('refuses an empty file or one that is not a photo', async () => {
    expect(await post(new File([], 'form.jpg'))).toMatchObject({ status: 422, body: { error: expect.stringMatching(/Leave it out/) } });
    expect(await post(new File(['%PDF-1.7 not a photo'], 'form.jpg'))).toMatchObject({ status: 422, body: { error: expect.stringMatching(/JPEG/) } });
    expect(await post(new File([Buffer.from('ffd8ffe000104a464946', 'hex')], 'form.jpg'))).toMatchObject({ status: 200 });
  });
});

describe('inputter review', () => {
  it('leaves approved figures alone until the change is accepted', async () => {
    await saveResult(agentResult({ status: 'PUBLISHED', verification_level: 'PUBLISHED' }));
    expect((await send({}, { APM: 100 })).outcome).toBe('INPUTTER_REVIEW');
    expect((await stored())!.entries![0].votes).toBe(120);
    expect(isApprovedResult((await stored())!)).toBe(true);

    // Only the newest change waits
    await send({ submission_id: 'sub-2' }, { APM: 110 });
    const waiting = await pendingReviews();
    expect(waiting.map((r) => r.submission_id)).toEqual(['sub-2']);

    const before = (await sync()).version;
    await decideReview(waiting[0], true, 'Reviewer', null, reviewer);
    const after = (await stored())!;
    expect(after.entries!.find((e) => e.party_id === 'party-apm')!.votes).toBe(110);
    expect(after).toMatchObject({ source: 'PARTNER', status: 'PUBLISHED', published_by: 'Reviewer' });
    expect((await sync()).version).toBe(before + 1);
    await expect(decideReview(waiting[0], true, 'Reviewer', null, reviewer)).rejects.toThrow(/already decided/);
  });

  it('drops waiting changes when practice data is cleared', async () => {
    await saveResult(agentResult());
    await send({}, { APM: 100 });
    await dropTrainingReviews();
    expect(await pendingReviews()).toHaveLength(0);
  });

  it('sends our figures back when declined', async () => {
    await saveResult(agentResult());
    await send({}, { APM: 100 });
    const before = (await sync()).version;
    await decideReview((await pendingReviews())[0], false, 'Reviewer', null, reviewer);
    expect((await stored())!.entries![0].votes).toBe(120);
    expect((await sync()).version).toBe(before + 1);
    expect(await pendingReviews()).toHaveLength(0);
  });
});

describe('sending', () => {
  const connect = (...replies: Array<number | Error>) => {
    vi.stubEnv('PARTNER_API_URL', 'https://partner.test/results');
    vi.stubEnv('PARTNER_API_KEY', 'their-key');
    const calls: Array<{ body: Record<string, unknown>; headers: Record<string, string> }> = [];
    vi.stubGlobal('fetch', async (_url: string, init: { body: string; headers: Record<string, string> }) => {
      calls.push({ body: JSON.parse(init.body), headers: init.headers });
      const reply = replies.shift() ?? 200;
      if (reply instanceof Error) throw reply;
      return new Response('', { status: reply });
    });
    return calls;
  };

  it('sends every party and nothing about the agent', async () => {
    const calls = connect();
    await saveResult(agentResult());
    expect(await deliverWaiting()).toEqual({ sent: 1, failed: 0 });
    expect(calls[0].headers['x-api-key']).toBe('their-key');
    expect(calls[0].body).toMatchObject({
      event: 'result.updated', pu_code: PU, version: expect.any(Number), channel: 'AUTOMATED_AGENT',
      math_error: false, bvas: 300, rejected: 5, total_votes_cast: 215,
    });
    expect(Object.keys(calls[0].body.votes as object)).toHaveLength(16);
    expect(JSON.stringify(calls[0].body)).not.toMatch(/agent-1|2348000000001|selfie|training|result:T/);
    expect(await deliverWaiting()).toEqual({ sent: 0, failed: 0 });
  });

  it('keeps a failed delivery and sends the latest version later', async () => {
    const calls = connect(500, new Error('offline'));
    await saveResult(agentResult());
    expect(await deliverWaiting()).toEqual({ sent: 0, failed: 1 });
    expect(await sync()).toMatchObject({ attempts: 1, delivered_version: 0, last_error: 'HTTP 500: ' });
    expect(await deliverWaiting()).toEqual({ sent: 0, failed: 0 }); // waits before retrying

    await pg.exec("UPDATE partner_sync SET next_attempt_at = now() - interval '1 second'");
    expect(await deliverWaiting()).toEqual({ sent: 0, failed: 1 });
    expect((await sync()).attempts).toBe(2);

    await saveResult(agentResult({ id: 'second', idempotency_key: 'second', invalid_votes: 6 }), { overwrite: true });
    expect(await deliverWaiting()).toEqual({ sent: 1, failed: 0 });
    expect(calls.at(-1)!.body).toMatchObject({ rejected: 6 });
  });

  it('reports a deletion, and never reuses a version', async () => {
    const calls = connect();
    await saveResult(agentResult());
    await deleteStoredResult((await stored())!, reviewer);
    await deliverWaiting();
    expect(calls.at(-1)!.body).toMatchObject({ event: 'result.deleted' });
    const deletedAt = calls.at(-1)!.body.version as number;
    await saveResult(agentResult());
    await deliverWaiting();
    expect(calls.at(-1)!.body).toMatchObject({ event: 'result.updated' });
    expect(calls.at(-1)!.body.version).toBeGreaterThan(deletedAt);
  });

  it('clears tests from the partner when the election goes live', async () => {
    const calls = connect();
    const setModes = (governorship: string) =>
      pg.query("INSERT INTO system_settings (key, value) VALUES ('election_modes', $1) ON CONFLICT (key) DO UPDATE SET value = excluded.value", [JSON.stringify({ president: 'closed', governorship })]);
    await saveResult(agentResult());
    await deliverWaiting();

    await setModes('live');
    await resendElection(GOVERNORSHIP_ELECTION_ID);
    await deliverWaiting();
    expect(calls.at(-1)!.body).toMatchObject({ event: 'result.deleted', pu_code: PU });

    await saveResult(agentResult({ id: 'real', idempotency_key: 'real', is_training: false, invalid_votes: 7 }));
    await deliverWaiting();
    expect(calls.at(-1)!.body).toMatchObject({ event: 'result.updated', rejected: 7 });
    expect(calls.map((c) => c.body.version as number)).toEqual([...calls.map((c) => c.body.version as number)].sort((a, b) => a - b));

    // Clearing old tests must not delete the official result on the partner's side
    const sent = calls.length;
    await pg.exec("DELETE FROM system_settings WHERE key LIKE 'result:T:%'");
    await deliverWaiting();
    expect(calls).toHaveLength(sent);
  });

  it('does not queue changes the partner cannot see, or other elections', async () => {
    await saveResult(agentResult());
    await saveResult(agentResult({ idempotency_key: 'b', reviewer_notes: 'note only' }), { overwrite: true });
    await saveResult(agentResult({ election_id: 'elec-oyo-lg-ibadan-north-2027' }));
    expect((await pg.query('SELECT * FROM partner_sync')).rows).toHaveLength(1);
    expect((await sync()).version).toBe(1);
  });
});
