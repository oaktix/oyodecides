/**
 * POST /api/whatsapp/webhook
 *
 * Numa fires this endpoint when an agent sends a WhatsApp message to the
 * platform's linked number (https://numaconnect.vercel.app/docs).
 *
 * Conversational AI Layer (OpenRouter) + Deterministic 5-Step Verification State Machine:
 *   Step 1 — Morning Attendance Selfie (Image): Agent must send live morning selfie first.
 *   Step 2 — Station Readiness Checklist (Text): Agent confirms BVAS, Ballot Box, Voter Register,
 *            INEC Staff, Security, and Form EC8A by replying READY (or natural confirmation).
 *   Step 3 — Results First (Text / Conversational): Agent sends RESULTS (structured or natural language).
 *            System validates PU code and math accuracy; asks agent to resubmit if math fails.
 *   Step 4 — Form EC8A Photo (Image): System prompts for clear Form EC8A photograph.
 *   Step 5 — Dual Selfie Verification (Image): System prompts for closing agent selfie.
 *            Once received, result is persisted with morning_selfie_url + result_sheet_url + selfie_url,
 *            routed to the PU's LGA Reviewer Desk, and the WhatsApp session is LOCKED (line cut).
 */

import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { addIncomingResults } from '@/lib/results/server-store';
import { sendWhatsApp } from '@/lib/numa/client';
import {
  runWhatsAppAssistant,
  type AiChatTurn,
  type WhatsAppAiStep,
} from '@/lib/ai/openrouter';
import { OYO_LGAS, MOCK_PARTIES } from '@/data/oyo-data';
import { AUTHORITATIVE_PARTIES, contestingParties, getCandidatesForElectionType } from '@/data/authoritative-candidates';
import { GOVERNORSHIP_ELECTION_ID, getSubmissionStatus, type ElectionConfig } from '@/lib/results/active-election';
import { isPartnerResult } from '@/lib/results/status';
import { cleanVotes, compareParties, parseSubmissionText, readCount, type ParsedSubmission } from '@/lib/results/whatsapp-results';
import { phoneKey as toPhoneKey } from '@/lib/phone';
import { findAccountByPhone, findPollingUnitByCode, puById } from '@/lib/server/accounts';
import { CHECKLIST_ITEMS, getCheckIn, recordCheckIn } from '@/lib/server/check-ins';
import { electionNow, getElectionModes } from '@/lib/server/election-modes';
import { raiseSos } from '@/lib/server/field-alerts';
import { getStoredResult, needsCorrection, saveResult } from '@/lib/server/results-repo';
import { hasTraining } from '@/lib/server/session';
import { getSetting, setSetting } from '@/lib/server/settings-store';
import { readMedia, storeWhatsAppPhoto } from '@/lib/server/whatsapp-photos';
import type {
  Result,
  ResultEntry,
  PollingUnit,
  ReportStatus,
  VerificationLevel,
  ResultSource,
} from '@/types';

// Photos are downloaded, checked and stored before the reply is sent
export const maxDuration = 60;

const PORTAL_URL = `${process.env.NEXT_PUBLIC_APP_URL || 'https://oyodecides.vercel.app'}/portal`;

type WhatsAppStep = WhatsAppAiStep;

interface WhatsAppSession {
  phone: string;
  step: WhatsAppStep;
  /** Practice session: the result is not counted */
  training: boolean;
  /** The phone number decides the polling unit. Otherwise a trainee types a PU code. */
  puKnown?: boolean;
  startedAt?: string;
  /** ID of the result a reviewer asked to be sent again */
  correctionOf?: string;
  history?: AiChatTurn[];
  morningSelfieUrl?: string;
  checklistConfirmedAt?: string;
  puId?: string;
  puName?: string;
  puCode?: string;
  lgaId?: string;
  lgaName?: string;
  election?: ElectionConfig;
  bvas?: number;
  validVotes?: number;
  invalidVotes?: number;
  totalVotesCast?: number;
  votes?: Array<{ party: string; votes: number }>;
  /** Figures waiting for the agent to confirm that the parties left out got no votes */
  unconfirmed?: ParsedSubmission | null;
  ec8aUrl?: string;
  selfieUrl?: string;
  resultId?: string;
  updatedAt: string;
}

const CHECKLIST_TEXT =
  `📋 *Step 2 — Station Readiness Checklist*\n\n` +
  `Please verify ALL 6 items at your Polling Unit:\n` +
  `1. BVAS Machine (Working & charged)\n` +
  `2. Ballot Box (Sealed & empty before voting)\n` +
  `3. Voter Register (Present & verified)\n` +
  `4. INEC Ad-hoc Staff (On-site & sworn)\n` +
  `5. Security Presence (Stationed)\n` +
  `6. Form EC8A Sheet (Official serialized sheet intact)\n\n` +
  `Reply *READY* once all 6 items are confirmed to unlock result submission.`;

function appendHistory(
  existing: AiChatTurn[] | undefined,
  userText: string,
  assistantReply: string,
): AiChatTurn[] {
  const next: AiChatTurn[] = [...(existing || [])];
  if (userText) next.push({ role: 'user', content: userText });
  if (assistantReply) next.push({ role: 'assistant', content: assistantReply });
  return next.slice(-6);
}

// ─── Webhook Signature Verification ───────────────────────────────────────────

function verifyNumaSignature(req: NextRequest, rawBodyText: string): boolean {
  const secret = process.env.NUMA_WEBHOOK_SECRET;
  if (!secret || secret === 'your_numa_webhook_secret_here') {
    console.warn('[WhatsApp Webhook] NUMA_WEBHOOK_SECRET not set — skipping signature check.');
    return true;
  }

  const timestamp =
    req.headers.get('x-numa-timestamp') ??
    req.headers.get('x-webhook-timestamp') ??
    '';
  const sigHeader =
    req.headers.get('x-numa-signature') ??
    req.headers.get('x-webhook-signature') ??
    '';

  if (!timestamp || !sigHeader) {
    console.warn('[WhatsApp Webhook] Missing webhook timestamp or signature header.');
    return false;
  }

  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) {
    console.warn('[WhatsApp Webhook] Timestamp outside 300s window:', timestamp);
    return false;
  }

  const expectedHeader =
    'sha256=' +
    crypto
      .createHmac('sha256', secret)
      .update(`${timestamp}.${rawBodyText}`)
      .digest('hex');

  if (sigHeader.length !== expectedHeader.length) {
    return false;
  }

  try {
    return crypto.timingSafeEqual(
      Buffer.from(sigHeader, 'utf8'),
      Buffer.from(expectedHeader, 'utf8'),
    );
  } catch {
    return false;
  }
}

// ─── Session Store Helpers (Supabase system_settings) ─────────────────────────

// One row per phone, so agents submitting at the same moment cannot overwrite each other.

const sessionKey = (phone: string) => `wa-session:${phone}`;

async function loadSession(phone: string): Promise<WhatsAppSession | null> {
  return getSetting<WhatsAppSession>(sessionKey(phone));
}

async function saveSession(phone: string, session: WhatsAppSession): Promise<void> {
  await setSetting(sessionKey(phone), session);
}

// Returns true only if the message is election-relevant (media or election keywords).
// Ordinary personal chat is silently ignored — no election reply is sent.
function isElectionMessage(messageText: string, hasMedia: boolean, triggerCodeword: string): boolean {
  if (hasMedia) return true;

  const normalized = messageText.trim();
  const upper = normalized.toUpperCase();

  if (new RegExp(`(?:^|\\s|#)${triggerCodeword}(?:\\b|\\s|$)`, 'i').test(normalized)) return true;
  if (/\bRESULTS?\b/i.test(upper)) return true;
  if (/\bPU\s*:/i.test(upper)) return true;
  if (/\b(READY|CHECKLIST|CONFIRM|CONFIRMED|YES|OK|DONE|VERIFIED)\b/i.test(upper)) return true;
  if (/\b(SKIP|LATER|NO EC8A|NOT READY|DONT HAVE|DON'T HAVE|WITHOUT EC8A)\b/i.test(upper)) return true;
  if (/\bEC8A\b/i.test(upper)) return true;
  if (/\bSELFIE\b/i.test(upper)) return true;
  if (/\b(BVAS|REJECTED|INVALID|VALID|TOTAL)\b/i.test(upper)) return true;

  for (const { abbreviation: code } of AUTHORITATIVE_PARTIES) {
    if (new RegExp(`\\b${code}\\s*:`, 'i').test(upper)) return true;
  }

  return false;
}

/** Lists every party in the election, so votes for smaller parties are not left out. */
const resultsTemplate = (electionId: string, puKnown?: boolean) =>
  [
    'RESULTS',
    ...(puKnown ? [] : ['PU: 30-01-01-001']),
    'BVAS: 0',
    ...contestingParties(electionId).map((party) => `${party}: 0`),
    'REJECTED: 0',
  ].join('\n');

async function sendResultsInstructionsAndTemplate(senderPhone: string, session: WhatsAppSession, electionId: string) {
  const known = session.puKnown;
  await sendWhatsApp(
    senderPhone,
    `✅ *Checklist Confirmed — Ready for Result Submission*\n\n` +
    `When polls close, submit in *3 steps*:\n` +
    `*Step 3:* Copy the template below (or reply conversationally with your ${known ? '' : 'PU code, '}BVAS, party votes & rejected count) — numbers only first.\n` +
    (known ? `📍 Results will be recorded for *${session.puName}* (${session.puCode}), ${session.lgaName}.\n` : '') +
    `*Step 4:* Once math is verified, we will ask for your *Form EC8A photo*.\n` +
    `*Step 5:* Finally, send your *closing verification selfie* to lock and submit.`,
  );
  await sendWhatsApp(senderPhone, resultsTemplate(electionId, known));
}

/** What to tell an agent whose polling unit already has a result, however it was sent. */
function alreadySubmittedNotice(result: Result, agentId: string, puLabel: string): string {
  if (isPartnerResult(result)) {
    return (
      `🔒 *OYO DECIDES — Result Already Submitted*\n\n` +
      `Results have already been submitted for ${puLabel}${result.is_training ? ' (training)' : ''}. You do not need to send anything.`
    );
  }
  const channel =
    result.agent_id !== agentId ? 'your LGA Reviewer' : result.source === 'WHATSAPP' ? 'WhatsApp' : 'the web portal';
  const time = new Date(result.server_received_at).toLocaleString('en-GB', {
    timeZone: 'Africa/Lagos', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  });
  return (
    `🔒 *OYO DECIDES — Result Already Submitted*\n\n` +
    `The result for ${puLabel} was received through *${channel}* on ${time}, so it cannot be sent again.\n\n` +
    `*Total Votes:* ${result.total_votes_cast} (BVAS: ${result.accredited_voters})\n` +
    `*Reference ID:* \`${result.id}\`\n\n` +
    (result.is_training
      ? `This was *training*. Reply *PRACTISE* to practise again.`
      : `You can see it at ${PORTAL_URL}. If it is wrong, contact your LGA Supervisor.`)
  );
}

// WhatsApp can hide a number behind a privacy ID such as "35872338665643@lid". Numa then sends
// `from: null` and the ID in `lid`. Its `sender_id` is our own line, never the agent.

const lidKey = (lid: string) => `wa-lid:${lid}`;

function readLid(data: Record<string, unknown>): string | null {
  const ids = [data.lid, data.from, data.sender, data.chat_id].map((v) => String(v ?? '').trim());
  return ids.find((v) => v.endsWith('@lid')) ?? null;
}

/**
 * The sender's phone number. If it is hidden, the number last seen with the same privacy ID,
 * or else the ID itself, which still works for replies. Empty if there is neither.
 */
async function readSenderPhone(data: Record<string, unknown>, lid: string | null): Promise<string> {
  const ids = [data.from, data.phone_number, data.sender].map((v) => String(v ?? '').trim());
  const phone = ids.find((v) => v && !v.endsWith('@lid'));
  if (phone || !lid) return phone ?? '';
  return (await getSetting<string>(lidKey(lid))) ?? lid;
}

/** Remembers whose privacy ID this is, for messages that arrive without a number. */
async function rememberLid(lid: string, phone: string): Promise<void> {
  try {
    if ((await getSetting<string>(lidKey(lid))) !== phone) await setSetting(lidKey(lid), phone);
  } catch (err) {
    console.error('[WhatsApp Webhook] Could not remember privacy ID:', err);
  }
}

// ─── Main Webhook Handler ──────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  let rawBodyText: string;
  try {
    rawBodyText = await req.text();
  } catch {
    return NextResponse.json({ error: 'Failed to read request body' }, { status: 400 });
  }

  if (!verifyNumaSignature(req, rawBodyText)) {
    console.warn('[WhatsApp Webhook] Invalid signature — request rejected.');
    return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 });
  }

  let event: Record<string, unknown>;
  try {
    event = JSON.parse(rawBodyText);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  if (event.event !== 'message.received') {
    return NextResponse.json({ received: true, skipped: true });
  }

  const data = (event.data ?? {}) as Record<string, unknown>;
  const contentObj = (data.content ?? {}) as Record<string, unknown>;
  const chatIds = [data.from, data.sender, data.chat_id].map((v) => String(v ?? ''));

  // Ignore WhatsApp groups (@g.us) and status broadcasts (@broadcast)
  if (data.is_group === true || chatIds.some((id) => id.includes('@g.us') || id.includes('@broadcast'))) {
    return NextResponse.json({ received: true, skipped: true, reason: 'group_or_broadcast_ignored' });
  }

  const lid = readLid(data);
  const senderPhone = await readSenderPhone(data, lid);
  const numberHidden = senderPhone.endsWith('@lid');
  const rawText = String(data.body ?? data.text ?? contentObj.text ?? contentObj.caption ?? '').trim();
  const media = readMedia(data, rawText);
  // Numa puts a stand-in such as "[Image]" where a photo has no caption
  const messageText = media && /^\[[^\]]*\]$/.test(rawText) ? '' : rawText;
  const messageId = ((data.message_id ?? data.id ?? uuidv4()) as string);
  const receivedAt = ((data.timestamp ?? event.created_at ?? new Date().toISOString()) as string);

  if (!senderPhone) {
    return NextResponse.json({ error: 'Missing sender phone in webhook payload' }, { status: 400 });
  }

  const phoneKey = toPhoneKey(senderPhone) ?? senderPhone;
  const triggerCodeword = (process.env.WHATSAPP_TRIGGER_CODEWORD || 'OYODECIDES').trim();
  const escapedCodeword = triggerCodeword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const hasTriggerCodeword = new RegExp(`(?:^|\\s|#)${escapedCodeword}(?:\\b|\\s|$)`, 'i').test(messageText);

  let existingSession = await loadSession(phoneKey);

  // ── SOS: works at any step, for anyone, with or without a session ──────────
  if (/^\W*s\.?o\.?s\b/i.test(messageText)) {
    const account = await findAccountByPhone(senderPhone);
    const isAgent = account?.role === 'FIELD_AGENT';
    const alert = await raiseSos(
      {
        name: account?.name ?? 'Unregistered number',
        phone: senderPhone,
        registered: isAgent,
        puId: isAgent ? account.assigned_polling_unit_id : existingSession?.puId,
        lgaId: account?.assigned_lga_id,
        source: 'WHATSAPP',
      },
      messageText.replace(/^\W*s\.?o\.?s\b\W*/i, '').slice(0, 1000),
    );
    await sendWhatsApp(
      senderPhone,
      (alert.drill ? `🟡 *SOS DRILL received* (training mode)\n\n` : `🚨 *SOS RECEIVED*\n\n`) +
        (alert.notified > 0
          ? `Your alert is on the Situation Room screens and was sent to ${alert.notified} responder(s).\n\n`
          : `Your alert is on the Situation Room screens.\n\n`) +
        `If you are in danger, move to safety and *call 112* now.` +
        (alert.pu_name ? '' : `\n\nWe do not know where you are. Reply *SOS* with your location.`),
    );
    return NextResponse.json({ received: true, action: 'sos_raised', notified: alert.notified });
  }

  const notStarted = () =>
    NextResponse.json({ received: true, skipped: true, reason: 'no_trigger_codeword' });

  const found = await findAccountByPhone(senderPhone);
  const agent = found?.role === 'FIELD_AGENT' ? found : null;

  // ── GATE: Ignore all unrelated messages unless session is active or codeword is used ──
  // Agents are checked further down, because one asked for a correction can simply reply
  if (!existingSession && !hasTriggerCodeword && !agent) return notStarted();
  if (lid && !numberHidden) await rememberLid(lid, senderPhone);

  // ── WHO IS THIS, AND WHAT CAN THEY SUBMIT TODAY? ───────────────────────────
  // An agent's phone number decides the polling unit. In training, anyone else can practise by PU code.
  const modes = await getElectionModes();
  const now = electionNow();
  const agentPu = agent ? puById.get(agent.assigned_polling_unit_id ?? '') : undefined;
  const status = agentPu
    ? getSubmissionStatus(modes, true, now)
    : hasTraining(modes)
      ? null
      : getSubmissionStatus(modes, false, now);

  if (status && !status.open) {
    if (hasTriggerCodeword) {
      await sendWhatsApp(
        senderPhone,
        `ℹ️ *OYO DECIDES* — ${status.message}` +
          (numberHidden
            ? `\n\nWhatsApp is hiding your phone number, so we cannot tell which agent you are. If you are registered, sign in at ${PORTAL_URL} and submit there.`
            : ''),
      );
    }
    return NextResponse.json({ received: true, action: 'not_open', reason: status.reason });
  }

  const own = status && agent && agentPu ? { status, agent, pu: agentPu } : null;
  const official = Boolean(own && !own.status.training);
  // What a new session starts with
  const context = own
    ? {
        training: own.status.training,
        puKnown: true,
        election: { electionId: own.status.electionId, electionType: own.status.electionType },
        puId: own.pu.id,
        puName: own.pu.name,
        puCode: own.pu.delimitation_code || own.pu.code || own.pu.id,
        lgaId: own.pu.lga_id,
        lgaName: OYO_LGAS.find((l) => l.id === own.pu.lga_id)?.name ?? 'Oyo State',
      }
    : { training: true };
  // The election the template is for. A trainee without a polling unit practises the open one.
  const practiceStatus = own ? own.status : getSubmissionStatus(modes, false, now);
  const templateElection = practiceStatus.open ? practiceStatus.electionId : GOVERNORSHIP_ELECTION_ID;
  const nowIso = new Date().toISOString();
  const practiceWord = own ? 'PRACTISE' : triggerCodeword;

  // What this polling unit has already sent, on WhatsApp or the web portal
  const inStore = own ? await getStoredResult(own.status.electionId, own.pu.id, own.status.training) : null;
  const fromPartner = Boolean(inStore && isPartnerResult(inStore));
  const stored = inStore && (official || fromPartner || inStore.agent_id === own?.agent.id) ? inStore : null;
  const correction = stored && !fromPartner && needsCorrection(stored) ? stored : null;
  const wantsPractice = !official && !correction && !fromPartner && /^\W*practi[sc]e\b/i.test(messageText);
  const canStart = hasTriggerCodeword || Boolean(correction) || Boolean(own && wantsPractice);
  if (!existingSession && !canStart) return notStarted();

  // A session belongs to one election, mode and polling unit. If any of them has changed
  // since (new election day, training switched to live, agent reassigned), start again.
  if (existingSession) {
    const sameContext = own
      ? existingSession.training === own.status.training &&
        existingSession.election?.electionId === own.status.electionId &&
        existingSession.puId === own.pu.id
      : existingSession.training === true && !existingSession.puKnown;
    // Locked, but the result has since been removed or the trainee wants another go
    const reopened = existingSession.step === 'LOCKED' && (own ? !stored : hasTriggerCodeword || wantsPractice);
    if (!sameContext || reopened) existingSession = null;
    if (!existingSession && !canStart) return notStarted();
  }

  // ── ALREADY SUBMITTED: checked on every message, whichever channel was used ──
  if (own && stored && !correction) {
    const practising =
      !official &&
      !fromPartner &&
      (wantsPractice ||
        (existingSession !== null &&
          existingSession.step !== 'LOCKED' &&
          (existingSession.startedAt ?? '') >= stored.server_received_at));
    if (!practising) {
      if (!hasTriggerCodeword && !media && !/\bRESULTS?\b|\bPU\s*:|\bBVAS\b|\bREADY\b/i.test(messageText)) {
        return NextResponse.json({ received: true, skipped: true, reason: 'already_submitted_chat' });
      }
      if (existingSession && existingSession.step !== 'LOCKED') {
        await saveSession(phoneKey, { ...existingSession, step: 'LOCKED', resultId: stored.id, updatedAt: nowIso });
      }
      await sendWhatsApp(senderPhone, alreadySubmittedNotice(stored, own.agent.id, `*${context.puName}* (${context.puCode})`));
      return NextResponse.json({ received: true, action: 'already_submitted' });
    }
    if (wantsPractice) existingSession = null;
  }

  // ── CORRECTION: a reviewer wants the figures, a new Form EC8A photo and a closing selfie ──
  if (own && correction && (existingSession?.correctionOf !== correction.id || existingSession.step === 'LOCKED')) {
    existingSession = {
      phone: senderPhone,
      ...context,
      step: 'AWAITING_RESULTS',
      correctionOf: correction.id,
      startedAt: nowIso,
      morningSelfieUrl: correction.morning_selfie_url ?? undefined,
      updatedAt: nowIso,
    };
    await saveSession(phoneKey, existingSession);
    const sentFigures = /\bRESULTS?\b/i.test(messageText) && /\bBVAS\s*:/i.test(messageText);
    if (!sentFigures) {
      await sendWhatsApp(
        senderPhone,
        `🔁 *OYO DECIDES — Send Your Result Again*${correction.is_training ? ' (training)' : ''}\n\n` +
          `*Polling Unit:* ${context.puName} (${context.puCode})\n` +
          `*Reason:* ${correction.discrepancy_explanation || 'The Review Desk asked for a correction'}\n` +
          (correction.reviewer_notes ? `*Reviewer note:* ${correction.reviewer_notes}\n` : '') +
          `\n*1.* Copy the template below and send the correct figures.\n` +
          `*2.* Send a *new photo of Form EC8A*.\n*3.* Send a closing selfie.`,
      );
      await sendWhatsApp(senderPhone, resultsTemplate(own.status.electionId, true));
      return NextResponse.json({ received: true, action: 'correction_started' });
    }
  }

  // ── ORDINARY MESSAGE FILTER: Ignore personal chat during an active session ──
  if (existingSession && existingSession.step !== 'LOCKED' && !wantsPractice && !isElectionMessage(messageText, Boolean(media), triggerCodeword)) {
    return NextResponse.json({
      received: true,
      skipped: true,
      reason: 'ordinary_message_ignored',
    });
  }

  // ── LOCKED: Bypass AI completely — communication line is cut ───────────────
  if (existingSession?.step === 'LOCKED') {
    const looksElectionRelated =
      hasTriggerCodeword || /\bRESULTS?\b/i.test(messageText) || /\bPU\s*:/i.test(messageText) || Boolean(media);

    if (!looksElectionRelated) {
      return NextResponse.json({ received: true, skipped: true, reason: 'locked_non_election_chat' });
    }

    await sendWhatsApp(
      senderPhone,
      `🔒 *OYO DECIDES — Communication Line Closed*\n\n` +
      `Your submission for *${existingSession.puName}* (${existingSession.puCode}) has already been finalized and locked (Ref: \`${existingSession.resultId}\`).\n\n` +
      (existingSession.training
        ? `This was a *training* submission. Send *${practiceWord}* to practise again.`
        : `You can no longer message this number to change results. Contact your LGA Supervisor if an official audit is required.`),
    );
    return NextResponse.json({ received: true, action: 'locked_rejected' });
  }

  // Stores the attached photo and returns its address. If it is not a photo, or cannot be
  // opened, tells the agent and returns null so the conversation stays on the same step.
  const acceptPhoto = async (what: string, folder: string, alternative = ''): Promise<string | null> => {
    const outcome = await storeWhatsAppPhoto(media!, folder, { logSuccess: !official });
    if ('url' in outcome) return outcome.url;
    await sendWhatsApp(
      senderPhone,
      outcome.problem === 'NOT_A_PHOTO'
        ? `❌ *OYO DECIDES* — That was not a photo. Please send your *${what}* as a photo, not a voice note, video or sticker.`
        : `⚠️ *OYO DECIDES* — Your *${what}* arrived but we could not open it, so it was not saved.\n\n` +
            `Please send it again.${alternative} If it fails again, sign in at ${PORTAL_URL} and submit there.`,
    );
    return null;
  };
  const photoRejected = () => NextResponse.json({ received: true, action: 'photo_rejected' });
  const checkIn = async (update: Parameters<typeof recordCheckIn>[1]) => {
    if (!agent) return null;
    return recordCheckIn(agent.id, update).catch((err) => {
      console.error('[WhatsApp Webhook] Check-in:', err);
      return null;
    });
  };
  const heading =
    (own ? `📍 *${own.agent.name}* — ${context.puName} (${context.puCode}), ${context.lgaName}\n\n` : '') +
    (official ? '' : `🎓 *TRAINING MODE* — practice only, results are not counted.\n\n`);

  // ── CARRY OVER: skip what the agent has already done today on the web portal ──
  const step = existingSession?.step ?? 'AWAITING_MORNING_SELFIE';
  if (own && (step === 'AWAITING_MORNING_SELFIE' || step === 'AWAITING_CHECKLIST')) {
    const today = await getCheckIn(own.agent.id);
    const selfie = existingSession?.morningSelfieUrl ?? today.selfie_url;
    const checklistDone = (today.checklist_done ?? 0) >= CHECKLIST_ITEMS;
    const next: WhatsAppStep = !selfie ? 'AWAITING_MORNING_SELFIE' : checklistDone ? 'AWAITING_RESULTS' : 'AWAITING_CHECKLIST';
    if (next !== step) {
      const session: WhatsAppSession = {
        startedAt: nowIso,
        ...existingSession,
        phone: senderPhone,
        ...context,
        step: next,
        morningSelfieUrl: selfie,
        checklistConfirmedAt: checklistDone ? nowIso : undefined,
        updatedAt: nowIso,
      };
      await saveSession(phoneKey, session);
      if (checklistDone) {
        await sendWhatsApp(senderPhone, `${heading}✅ Your *morning selfie* and *station checklist* are already recorded for today.`);
        await sendResultsInstructionsAndTemplate(senderPhone, session, templateElection);
      } else {
        await sendWhatsApp(senderPhone, `${heading}✅ Your *morning selfie* is already recorded for today.\n\n${CHECKLIST_TEXT}`);
      }
      return NextResponse.json({ received: true, action: 'progress_carried_over', step: next });
    }
  }

  // ── STEP 1: NO SESSION OR AWAITING MORNING ATTENDANCE SELFIE ────────────────
  if (!existingSession || existingSession.step === 'AWAITING_MORNING_SELFIE') {
    if (media) {
      const sentSelfie = await acceptPhoto('morning selfie', 'oyo_agent_selfies');
      if (!sentSelfie) return photoRejected();
      const today = await checkIn({ selfie_url: sentSelfie });
      const checklistDone = (today?.checklist_done ?? 0) >= CHECKLIST_ITEMS;
      const session: WhatsAppSession = {
        phone: senderPhone,
        ...context,
        startedAt: existingSession?.startedAt ?? nowIso,
        step: checklistDone ? 'AWAITING_RESULTS' : 'AWAITING_CHECKLIST',
        morningSelfieUrl: today?.selfie_url ?? sentSelfie,
        history: appendHistory(existingSession?.history, '[Morning Selfie Photo]', 'Morning selfie verified; sent checklist.'),
        updatedAt: new Date().toISOString(),
      };
      await saveSession(phoneKey, session);

      if (checklistDone) await sendResultsInstructionsAndTemplate(senderPhone, session, templateElection);
      else await sendWhatsApp(senderPhone, `✅ *Morning Attendance Selfie Verified*\n\n${CHECKLIST_TEXT}`);
      return NextResponse.json({ received: true, action: 'morning_selfie_verified' });
    }

    const ai = messageText
      ? await runWhatsAppAssistant({
          step: 'AWAITING_MORNING_SELFIE',
          messageText,
          history: existingSession?.history,
        })
      : null;

    const reply =
      heading +
      (ai?.replyText ||
      `👋 *Welcome to OYO DECIDES Field Agent Portal*\n\n` +
        `🤳 *Step 1 — Mandatory Morning Attendance Selfie:*\n` +
        `Before you can check in or submit any results today, please take and send a clear *live morning selfie* at your Polling Unit.`);

    await saveSession(phoneKey, {
      phone: senderPhone,
      ...context,
      startedAt: existingSession?.startedAt ?? nowIso,
      step: 'AWAITING_MORNING_SELFIE',
      history: appendHistory(existingSession?.history, messageText, reply),
      updatedAt: new Date().toISOString(),
    });

    await sendWhatsApp(senderPhone, reply);
    return NextResponse.json({ received: true, action: 'awaiting_morning_selfie', ai: Boolean(ai) });
  }

  // ── STEP 2: AWAITING STATION READINESS CHECKLIST ─────────────────────────────
  if (existingSession.step === 'AWAITING_CHECKLIST') {
    const quickConfirmed = /\b(ready|checklist|ok|yes|done|confirmed|verified)\b/i.test(messageText) && !/\?/.test(messageText);
    const ai =
      !quickConfirmed && messageText
        ? await runWhatsAppAssistant({
            step: 'AWAITING_CHECKLIST',
            messageText,
            history: existingSession.history,
          })
        : null;

    if (quickConfirmed || ai?.intent === 'CONFIRM_CHECKLIST') {
      await saveSession(phoneKey, {
        ...existingSession,
        step: 'AWAITING_RESULTS',
        checklistConfirmedAt: new Date().toISOString(),
        history: appendHistory(existingSession.history, messageText, 'Checklist confirmed. Sent results template.'),
        updatedAt: new Date().toISOString(),
      });

      await checkIn({ checklist_done: CHECKLIST_ITEMS });
      await sendResultsInstructionsAndTemplate(senderPhone, existingSession, templateElection);
      return NextResponse.json({ received: true, action: 'checklist_confirmed_template_sent' });
    }

    const reply = ai?.replyText || CHECKLIST_TEXT;
    await saveSession(phoneKey, {
      ...existingSession,
      history: appendHistory(existingSession.history, messageText, reply),
      updatedAt: new Date().toISOString(),
    });
    await sendWhatsApp(senderPhone, reply);
    return NextResponse.json({ received: true, action: 'awaiting_checklist_reminder', ai: Boolean(ai) });
  }

  // ── STEP 4: AWAITING FORM EC8A PHOTO (Skippable if not ready) ────────────────
  if (existingSession.step === 'AWAITING_EC8A') {
    const mustSendForm = Boolean(existingSession.correctionOf);
    if (!media && mustSendForm) {
      await sendWhatsApp(
        senderPhone,
        `📸 *New Form EC8A Photo Required*\n\nThe Review Desk needs a *new, clear photo of Form EC8A* for *${existingSession.puName}*. This step cannot be skipped in a correction.`,
      );
      return NextResponse.json({ received: true, action: 'correction_needs_ec8a' });
    }
    if (!media) {
      const quickSkip = /\b(skip|later|no ec8a|not ready|dont have|don't have|without ec8a)\b/i.test(messageText);
      const ai =
        !quickSkip && messageText
          ? await runWhatsAppAssistant({
              step: 'AWAITING_EC8A',
              messageText,
              history: existingSession.history,
              puName: existingSession.puName,
              puCode: existingSession.puCode,
              lgaName: existingSession.lgaName,
            })
          : null;

      if (quickSkip || ai?.intent === 'SKIP_EC8A') {
        const skipReply =
          `⏭️ *Form EC8A Skipped for Now* (${existingSession.puName} — ${existingSession.puCode}).\n\n` +
          `Your Reviewer can upload the Form EC8A photo later.\n\n` +
          `🤳 *Step 5 — Dual Selfie Verification:*\n` +
          `Please take and send a clear *closing live selfie* of yourself at the Polling Unit now to complete and lock your submission.`;

        await saveSession(phoneKey, {
          ...existingSession,
          step: 'AWAITING_SELFIE',
          ec8aUrl: undefined,
          history: appendHistory(existingSession.history, messageText, skipReply),
          updatedAt: new Date().toISOString(),
        });
        await sendWhatsApp(senderPhone, skipReply);
        return NextResponse.json({ received: true, action: 'ec8a_skipped_awaiting_selfie' });
      }

      const reply =
        ai?.replyText ||
        `📸 *Step 4 — Form EC8A Photo Required*\n\n` +
          `Your vote tallies for *${existingSession.puName}* (${existingSession.puCode}) are saved.\n` +
          `Please attach and send a clear *photo of your stamped Form EC8A* now (or reply *SKIP* if Form EC8A is not ready yet).`;

      await saveSession(phoneKey, {
        ...existingSession,
        history: appendHistory(existingSession.history, messageText, reply),
        updatedAt: new Date().toISOString(),
      });
      await sendWhatsApp(senderPhone, reply);
      return NextResponse.json({ received: true, action: 'awaiting_ec8a_reminder', ai: Boolean(ai) });
    }

    const ec8aUrl = await acceptPhoto('Form EC8A photo', 'oyo_election_monitor', mustSendForm ? '' : ' Or reply *SKIP* and your Reviewer can add it later.');
    if (!ec8aUrl) return photoRejected();
    await saveSession(phoneKey, {
      ...existingSession,
      step: 'AWAITING_SELFIE',
      ec8aUrl,
      history: appendHistory(existingSession.history, '[Form EC8A Photo]', 'Form EC8A received; requested closing selfie.'),
      updatedAt: new Date().toISOString(),
    });

    await sendWhatsApp(
      senderPhone,
      `✅ *Form EC8A Photo Received* for *${existingSession.puName}* (${existingSession.puCode}).\n\n` +
      `🤳 *Step 5 — Dual Selfie Verification:*\n` +
      `Please take and send a clear *closing live selfie* of yourself at the Polling Unit now to complete and lock your submission.`,
    );

    return NextResponse.json({ received: true, action: 'ec8a_received_awaiting_selfie' });
  }

  // ── STEP 5: AWAITING CLOSING VERIFICATION SELFIE ─────────────────────────────
  if (existingSession.step === 'AWAITING_SELFIE') {
    if (!media) {
      const ai = messageText
        ? await runWhatsAppAssistant({
            step: 'AWAITING_SELFIE',
            messageText,
            history: existingSession.history,
            puName: existingSession.puName,
            puCode: existingSession.puCode,
            lgaName: existingSession.lgaName,
          })
        : null;

      const reply =
        ai?.replyText ||
        `🤳 *Step 5 — Closing Verification Selfie Required*\n\n` +
          `Your Form EC8A photo for *${existingSession.puName}* is saved.\n` +
          `Please take and send a *live selfie* of yourself now to finalize and lock your submission.`;

      await saveSession(phoneKey, {
        ...existingSession,
        history: appendHistory(existingSession.history, messageText, reply),
        updatedAt: new Date().toISOString(),
      });
      await sendWhatsApp(senderPhone, reply);
      return NextResponse.json({ received: true, action: 'awaiting_selfie_reminder', ai: Boolean(ai) });
    }

    const matchedPu = puById.get(existingSession.puId ?? '');
    const activeElection = existingSession.election;

    // A practice session can outlast its election (for example when it is switched to live)
    const practice = existingSession.training
      ? getSubmissionStatus(modes, false, now)
      : null;
    const stillValid =
      matchedPu && activeElection &&
      (!practice || (practice.open && practice.training && practice.electionId === activeElection.electionId));
    if (!stillValid) {
      const reply = `ℹ️ *OYO DECIDES* — This practice session has ended because the election mode changed. It was not submitted.\n\nSend *${triggerCodeword}* to start again.`;
      await saveSession(phoneKey, { phone: senderPhone, ...context, startedAt: nowIso, step: 'AWAITING_MORNING_SELFIE', updatedAt: nowIso });
      await sendWhatsApp(senderPhone, reply);
      return NextResponse.json({ received: true, action: 'mode_changed' });
    }

    const selfieUrl = await acceptPhoto('closing selfie', 'oyo_agent_selfies');
    if (!selfieUrl) return photoRejected();

    const agentId = agent?.id ?? `trainee-${phoneKey}`;
    const agentName = agent?.name ?? null;
    const authoritativeCandidates = getCandidatesForElectionType(activeElection.electionType, {
      electionId: activeElection.electionId,
    });
    const resultId = uuidv4();
    const sessionVotes = existingSession.votes || [];
    const bvas = existingSession.bvas || 0;
    const validVotes = existingSession.validVotes || 0;
    const invalidVotes = existingSession.invalidVotes || 0;
    const totalVotesCast = existingSession.totalVotesCast || 0;

    const entries: ResultEntry[] = sessionVotes.map((v) => {
      const partyAbbr = v.party.toUpperCase();
      const partyMatch = MOCK_PARTIES.find(
        (p) => p.abbreviation?.toUpperCase() === partyAbbr || p.name?.toUpperCase() === partyAbbr,
      );
      const candidateMatch = authoritativeCandidates.find(
        (c) => c.partyAcronym?.toUpperCase() === partyAbbr,
      );

      return {
        id: uuidv4(),
        result_id: resultId,
        candidate_id: candidateMatch?.id ?? `candidate-${partyAbbr.toLowerCase()}`,
        party_id: partyMatch?.id ?? `party-${partyAbbr.toLowerCase()}`,
        votes: v.votes,
        created_at: receivedAt,
        party: partyMatch ?? {
          id: `party-${partyAbbr.toLowerCase()}`,
          name: partyAbbr,
          abbreviation: partyAbbr,
          color: '#888888',
          created_at: receivedAt,
        },
        candidate: candidateMatch
          ? {
              id: candidateMatch.id,
              full_name: candidateMatch.candidateName,
              party_id: partyMatch?.id ?? `party-${partyAbbr.toLowerCase()}`,
              election_id: activeElection.electionId,
              is_running: true,
              created_at: receivedAt,
            }
          : undefined,
      } as ResultEntry;
    });

    const idempotencyKey = `whatsapp-${messageId}`;

    const resultRecord: Result = {
      id: resultId,
      is_training: existingSession.training,
      idempotency_key: idempotencyKey,
      agent_id: agentId,
      election_id: activeElection.electionId,
      polling_unit_id: existingSession.puId || '',
      assignment_id: `whatsapp-assignment-${existingSession.puId}`,
      source: 'WHATSAPP' as ResultSource,
      agent_phone: agent?.phone ?? senderPhone,
      accredited_voters: bvas,
      total_votes_cast: totalVotesCast,
      valid_votes: validVotes,
      invalid_votes: invalidVotes,
      selfie_url: selfieUrl,
      selfie_cloudinary_id: null,
      morning_selfie_url: existingSession.morningSelfieUrl ?? null,
      morning_selfie_cloudinary_id: null,
      result_sheet_url: existingSession.ec8aUrl ?? null,
      result_sheet_cloudinary_id: null,
      latitude: null,
      longitude: null,
      location_available: false,
      device_timestamp: receivedAt,
      server_received_at: new Date().toISOString(),
      status: 'SUBMITTED' as ReportStatus,
      verification_level: 'AGENT_REPORTED' as VerificationLevel,
      has_mathematical_discrepancy: false,
      discrepancy_explanation: null,
      is_consistent_with_other_agents: null,
      ai_analysis: {
        source_platform: 'WhatsApp (via Numa 5-Step + AI)',
        bvas_accredited_check: `PASS: ${bvas} accredited voters`,
        math_audit: `${validVotes} valid + ${invalidVotes} invalid = ${totalVotesCast} total`,
        agent_name: agentName,
        routed_lga: existingSession.lgaName,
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
      created_at: receivedAt,
      updated_at: new Date().toISOString(),
      polling_unit: matchedPu,
      entries,
    };

    let outcome;
    try {
      outcome = await saveResult(resultRecord, {
        overwrite: existingSession.training,
        fromAgent: true,
        correcting: existingSession.correctionOf,
      });
    } catch (dbErr) {
      console.error('[WhatsApp Webhook] Could not save result:', dbErr);
      await sendWhatsApp(
        senderPhone,
        `⚠️ *OYO DECIDES* — We could not save your result just now. Your figures are kept. Please send your *closing selfie* again in a minute to finish.`,
      );
      return NextResponse.json({ received: true, action: 'save_failed' });
    }
    if (outcome.conflict) {
      await saveSession(phoneKey, {
        ...existingSession,
        step: 'LOCKED',
        resultId: outcome.conflict.id,
        updatedAt: new Date().toISOString(),
      });
      await sendWhatsApp(
        senderPhone,
        needsCorrection(outcome.conflict) && !isPartnerResult(outcome.conflict)
          ? `⚠️ *OYO DECIDES* — The Review Desk asked for a correction, so this one was not recorded. Reply *READY* to send it again.`
          : alreadySubmittedNotice(outcome.conflict, agentId, `*${existingSession.puName}* (${existingSession.puCode})`),
      );
      return NextResponse.json({ received: true, action: 'already_submitted' });
    }

    addIncomingResults([outcome.saved]);

    await saveSession(phoneKey, {
      ...existingSession,
      step: 'LOCKED',
      selfieUrl,
      resultId,
      updatedAt: new Date().toISOString(),
    });

    await sendWhatsApp(
      senderPhone,
      (existingSession.training
        ? `🎓 *TRAINING SUBMISSION COMPLETE — OYO DECIDES*\n_This was practice and is not counted._\n\n`
        : `✅ *SUBMISSION COMPLETE & LOCKED — OYO DECIDES*\n\n`) +
      `*Polling Unit:* ${existingSession.puName} (${existingSession.puCode})\n` +
      `*Routed LGA Desk:* ${existingSession.lgaName}\n` +
      `*Reference ID:* \`${resultId}\`\n` +
      `*Total Votes:* ${totalVotesCast} (BVAS: ${bvas})\n\n` +
      `Your Morning Selfie, Checklist, Results, Form EC8A photo, and Closing Verification Selfie have been received and routed to your LGA Reviewer.\n\n` +
      (existingSession.training
        ? `Send *${practiceWord}* to practise again.`
        : `🔒 *This communication line is now closed for this election.* You can no longer message this number to change results.\n\nYou can see this result at ${PORTAL_URL}.`),
    );

    return NextResponse.json({
      received: true,
      action: 'submission_locked',
      result_id: resultId,
      polling_unit: existingSession.puName,
      lga: existingSession.lgaName,
    });
  }

  // ── STEP 3: AWAITING RESULTS FIRST (Structured OR Conversational AI) ─────────
  const isStructuredSubmission =
    /\bRESULTS?\b/i.test(messageText) &&
    (own ? /\bBVAS\s*:/i.test(messageText) : /\bPU\s*:/i.test(messageText));
  // YES to "the parties you left out got no votes"
  const confirmsZeros = Boolean(existingSession.unconfirmed) && /^\W*(yes|confirm|confirmed)\W*$/i.test(messageText);
  let parsed: ParsedSubmission | null = confirmsZeros
    ? existingSession.unconfirmed!
    : isStructuredSubmission
      ? parseSubmissionText(messageText)
      : null;

  if (!parsed) {
    const ai = messageText
      ? await runWhatsAppAssistant({
          step: 'AWAITING_RESULTS',
          messageText,
          history: existingSession.history,
          ...(own ? { puName: context.puName, puCode: context.puCode, lgaName: context.lgaName, puKnown: true } : {}),
        })
      : null;

    if (
      ai?.intent === 'SUBMIT_RESULTS' &&
      ai.extractedSubmission &&
      (own || ai.extractedSubmission.puCode) &&
      Array.isArray(ai.extractedSubmission.votes) &&
      ai.extractedSubmission.votes.length > 0
    ) {
      const rejected = readCount(ai.extractedSubmission.rejectedVotes);
      const { votes, problems } = cleanVotes(ai.extractedSubmission.votes);
      parsed = {
        puCode: ai.extractedSubmission.puCode,
        bvas: readCount(ai.extractedSubmission.bvas) ?? 0,
        declaredValid: null,
        declaredTotal: null,
        votes,
        rejectedVotes: rejected ?? 0,
        problems: rejected === null ? [...problems, 'The number of rejected votes is missing.'] : problems,
      };
    } else if (ai?.replyText) {
      await saveSession(phoneKey, {
        ...existingSession,
        history: appendHistory(existingSession.history, messageText, ai.replyText),
        updatedAt: new Date().toISOString(),
      });
      await sendWhatsApp(senderPhone, ai.replyText);
      return NextResponse.json({ received: true, action: 'ai_replied_awaiting_results' });
    } else {
      await sendResultsInstructionsAndTemplate(senderPhone, existingSession, templateElection);
      return NextResponse.json({ received: true, action: 'template_sent' });
    }
  }

  if (parsed && own) {
    // The phone number already identifies the polling unit; a different code is a mistake
    const typed = parsed.puCode ? findPollingUnitByCode(parsed.puCode) : own.pu;
    if (typed?.id !== own.pu.id) {
      const reply = `❌ *OYO DECIDES* — This phone number is assigned to *${context.puName}* (${context.puCode}), so you can only submit for that polling unit.\n\nPlease re-send your results without the PU line.`;
      await sendWhatsApp(senderPhone, reply);
      return NextResponse.json({ received: true, action: 'wrong_pu' });
    }
    parsed = { ...parsed, puCode: context.puCode ?? own.pu.id };
  }

  if (!parsed || !parsed.puCode) {
    const reply = `❌ *OYO DECIDES* — Missing *PU code*.\n\nPlease include \`PU: <your-polling-unit-code>\` and re-send your results.`;
    await saveSession(phoneKey, {
      ...existingSession,
      history: appendHistory(existingSession.history, messageText, reply),
      updatedAt: new Date().toISOString(),
    });
    await sendWhatsApp(senderPhone, reply);
    return NextResponse.json({ received: true, action: 'missing_pu_code' });
  }

  if (parsed.votes.length === 0 && parsed.problems.length === 0) {
    const reply = `❌ *OYO DECIDES* — No party vote tallies found.\n\nPlease include lines like \`APM: 120\`, \`APC: 95\`, \`PDP: 60\` and re-send.`;
    await saveSession(phoneKey, {
      ...existingSession,
      history: appendHistory(existingSession.history, messageText, reply),
      updatedAt: new Date().toISOString(),
    });
    await sendWhatsApp(senderPhone, reply);
    return NextResponse.json({ received: true, action: 'missing_votes' });
  }

  const matchedPu: PollingUnit | undefined = own?.pu ?? findPollingUnitByCode(parsed.puCode);

  if (!matchedPu) {
    const reply =
      `❌ *OYO DECIDES* — Polling unit code *${parsed.puCode}* was not found.\n\n` +
      `Please verify your delimitation code (e.g. \`30-06-01-001\`) and re-send your results.`;
    await saveSession(phoneKey, {
      ...existingSession,
      history: appendHistory(existingSession.history, messageText, reply),
      updatedAt: new Date().toISOString(),
    });
    await sendWhatsApp(senderPhone, reply);
    return NextResponse.json({ received: true, action: 'unknown_pu' });
  }

  const matchedLga = OYO_LGAS.find((l) => l.id === matchedPu.lga_id);

  // Practice stops while any election is live.
  const current = own?.status ?? getSubmissionStatus(modes, false, now);
  if (!current.open || (!own && !current.training)) {
    await sendWhatsApp(senderPhone, `⛔ *OYO DECIDES* — ${current.message}`);
    return NextResponse.json({ received: true, action: 'practice_not_available', lga: matchedLga?.name });
  }
  const election: ElectionConfig = { electionId: current.electionId, electionType: current.electionType };

  const parties = compareParties(parsed.votes, contestingParties(election.electionId));
  const problems = [
    ...parsed.problems,
    ...parties.unknown.map((party) => `${party} is not a party in this election.`),
  ];
  if (problems.length > 0) {
    await saveSession(phoneKey, { ...existingSession, unconfirmed: null, updatedAt: nowIso });
    await sendWhatsApp(
      senderPhone,
      `❌ *OYO DECIDES* — Some lines could not be read:\n\n${problems.map((p) => `• ${p}`).join('\n')}\n\nPlease correct them and send all your results again.`,
    );
    return NextResponse.json({ received: true, action: 'unreadable_results' });
  }

  // Deterministic math accuracy validation (AI cannot bypass)
  const validVotes = parsed.votes.reduce((s, v) => s + v.votes, 0);
  const invalidVotes = parsed.rejectedVotes;
  const totalVotesCast = validVotes + invalidVotes;
  const bvas = parsed.bvas;

  const mathErrors: string[] = [];
  if (bvas <= 0) {
    mathErrors.push('BVAS accredited voters must be greater than 0.');
  }
  if (totalVotesCast <= 0) {
    mathErrors.push('Total votes cast must be greater than 0.');
  }
  if (bvas > 0 && totalVotesCast > bvas) {
    mathErrors.push(
      `Over-voting detected: Valid (${validVotes}) + Rejected (${invalidVotes}) = ${totalVotesCast}, which exceeds BVAS accredited voters (${bvas}).`,
    );
  }
  if (parsed.declaredValid !== null && parsed.declaredValid !== validVotes) {
    mathErrors.push(
      `Party votes sum to ${validVotes}, which does not match your declared VALID (${parsed.declaredValid}).`,
    );
  }
  if (parsed.declaredTotal !== null && parsed.declaredTotal !== totalVotesCast) {
    mathErrors.push(
      `Valid (${validVotes}) + Rejected (${invalidVotes}) = ${totalVotesCast}, which does not match your declared TOTAL (${parsed.declaredTotal}).`,
    );
  }

  if (mathErrors.length > 0) {
    const reply =
      `❌ *MATH CHECK FAILED — Please Resubmit Results*\n\n` +
      `*Polling Unit:* ${matchedPu.name} (${matchedPu.delimitation_code || matchedPu.code})\n` +
      `${mathErrors.map((e) => `• ${e}`).join('\n')}\n\n` +
      `Please double-check your Form EC8A figures and *re-send the corrected results* before uploading any photos.`;

    await saveSession(phoneKey, {
      ...existingSession,
      unconfirmed: null,
      history: appendHistory(existingSession.history, messageText, reply),
      updatedAt: new Date().toISOString(),
    });
    await sendWhatsApp(senderPhone, reply);
    return NextResponse.json({ received: true, action: 'math_check_failed', errors: mathErrors });
  }

  // Parties left out are never assumed to have no votes
  if (parties.missing.length > 0) {
    if (!confirmsZeros) {
      await saveSession(phoneKey, { ...existingSession, unconfirmed: parsed, updatedAt: nowIso });
      await sendWhatsApp(
        senderPhone,
        `⚠️ *OYO DECIDES* — You did not list: *${parties.missing.join(', ')}*.\n\n` +
          `If they all got *0 votes* on Form EC8A, reply *YES*. If not, send all your results again with them included.`,
      );
      return NextResponse.json({ received: true, action: 'missing_parties', parties: parties.missing });
    }
    parsed = { ...parsed, votes: [...parsed.votes, ...parties.missing.map((party) => ({ party, votes: 0 }))] };
  }

  // Math passed! Save Step 3 results and request Form EC8A photo
  const successReply =
    `✅ *Results Verified (Math Accurate)*\n\n` +
    `*Polling Unit:* ${matchedPu.name} (${matchedPu.delimitation_code || matchedPu.code})\n` +
    `*Routed LGA:* ${matchedLga?.name || 'Oyo State'}\n` +
    `*Valid Votes:* ${validVotes} | *Rejected:* ${invalidVotes}\n` +
    `*Total Cast:* ${totalVotesCast} / *BVAS:* ${bvas}\n\n` +
    `📸 *Step 4 — Send Form EC8A Photo:*\n` +
    `Please reply now with a clear *photo of your stamped Form EC8A* sheet${existingSession.correctionOf ? '. A new photo is required for a correction.' : ' (or reply *SKIP* if it is not ready yet).'}`;

  await saveSession(phoneKey, {
    ...existingSession,
    step: 'AWAITING_EC8A',
    unconfirmed: null,
    puId: matchedPu.id,
    puName: matchedPu.name,
    puCode: matchedPu.delimitation_code || matchedPu.code || matchedPu.id,
    lgaId: matchedLga?.id ?? matchedPu.lga_id,
    lgaName: matchedLga?.name ?? 'Oyo State',
    election,
    bvas,
    validVotes,
    invalidVotes,
    totalVotesCast,
    votes: parsed.votes,
    history: appendHistory(existingSession.history, messageText, successReply),
    updatedAt: new Date().toISOString(),
  });

  await sendWhatsApp(senderPhone, successReply);

  return NextResponse.json({
    received: true,
    action: 'step3_verified_awaiting_ec8a',
    polling_unit: matchedPu.name,
    lga: matchedLga?.name,
  });
}

// ─── GET — Verification / Health ──────────────────────────────────────────────

export async function GET() {
  return NextResponse.json({
    endpoint: '/api/whatsapp/webhook',
    description: 'Numa WhatsApp inbound webhook — codeword-triggered OpenRouter AI + 5-step sequential PU verification.',
    status: 'active',
    trigger_codeword: process.env.WHATSAPP_TRIGGER_CODEWORD || 'OYODECIDES',
    expected_event: 'message.received',
    steps: [
      '1. Send live morning attendance selfie',
      '2. Confirm 6-item Station Readiness Checklist (reply READY or conversationally)',
      '3. Send RESULTS text (structured or natural language) — verified for math accuracy',
      '4. Send Form EC8A photograph',
      '5. Send live closing verification selfie — locks submission and closes WhatsApp line',
    ],
  });
}
