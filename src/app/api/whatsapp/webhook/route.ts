/**
 * POST /api/whatsapp/webhook
 *
 * Rimbra fires this endpoint when an agent sends a WhatsApp message to the
 * platform's linked number.
 *
 * Expected Rimbra webhook event shape (message.received):
 * {
 *   event: "message.received",
 *   data: {
 *     from: "+2348012345678",   // sender phone in E.164
 *     to:   "+2348099999999",   // platform number
 *     body: "RESULTS\nPU: 30-01-01-001\nBVAS: 300\nAPM: 120\n...",
 *     media_url: "https://...", // set when agent attaches Form EC8A image
 *     media_type: "image",
 *     message_id: "rimbra-msg-id",
 *     timestamp: "2026-11-30T06:00:00Z"
 *   }
 * }
 *
 * Agent Submission Text Format (case-insensitive):
 * RESULTS
 * PU: <delimitation_code>
 * BVAS: <accredited_voters>
 * <PARTY_ABBR>: <votes>   (one per line, repeat for each party)
 * REJECTED: <invalid_votes>
 *
 * Example:
 * RESULTS
 * PU: 30-01-01-001
 * BVAS: 300
 * APM: 120
 * APC: 95
 * PDP: 60
 * A: 15
 * LP: 10
 * REJECTED: 10
 */

import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { createClient } from '@/lib/supabase/server';
import { addIncomingResults } from '@/lib/results/server-store';
import { sendSubmissionAck, sendWhatsApp } from '@/lib/rimbra/client';
import {
  OYO_LGAS,
  OYO_WARDS,
  OYO_POLLING_UNITS,
  MOCK_PARTIES,
} from '@/data/oyo-data';
import { getCandidatesForElectionType } from '@/data/authoritative-candidates';
import type {
  Result,
  ResultEntry,
  PollingUnit,
  ReportStatus,
  VerificationLevel,
  ResultSource,
} from '@/types';

// ─── Webhook Signature Verification ───────────────────────────────────────────

  function verifyRimbraSignature(req: NextRequest, rawBodyText: string): boolean {
    const secret = process.env.RIMBRA_WEBHOOK_SECRET;
      if (!secret || secret === 'your_rimbra_webhook_secret_here') {
        // If no secret configured, skip verification (dev mode)
        console.warn('[WhatsApp Webhook] RIMBRA_WEBHOOK_SECRET not set — skipping signature check.');
        return true;
      }

      const timestamp = req.headers.get('x-rimbra-timestamp') ?? '';
      const sigHeader = req.headers.get('x-rimbra-signature') ?? '';

      if (!timestamp || !sigHeader) {
        console.warn('[WhatsApp Webhook] Missing x-rimbra-timestamp or x-rimbra-signature header.');
        return false;
      }

      // Reject timestamps older/newer than 5 minutes (300s)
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

      // Constant-time comparison to prevent timing attacks
      try {
        return crypto.timingSafeEqual(
          Buffer.from(sigHeader, 'utf8'),
          Buffer.from(expectedHeader, 'utf8')
        );
      } catch {
        return false;
      }
    }

    // ─── Message Text Parser ───────────────────────────────────────────────────────

    interface ParsedSubmission {
      puCode: string | null;
      bvas: number;
      votes: Array<{ party: string; votes: number }>;
      rejectedVotes: number;
    }

    function parseSubmissionText(text: string): ParsedSubmission {
      const lines = text
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);

      let puCode: string | null = null;
      let bvas = 0;
      let rejectedVotes = 0;
      const votes: Array<{ party: string; votes: number }> = [];

      // Reserved keys that should not be treated as party names
      const RESERVED = new Set(['RESULTS', 'PU', 'BVAS', 'REJECTED', 'INVALID', 'TOTAL']);

      for (const line of lines) {
        const colonIdx = line.indexOf(':');
        if (colonIdx === -1) continue;

        const key = line.slice(0, colonIdx).trim().toUpperCase();
        const val = line.slice(colonIdx + 1).trim();

        if (key === 'PU') {
          puCode = val;
        } else if (key === 'BVAS') {
          bvas = parseInt(val, 10) || 0;
        } else if (key === 'REJECTED' || key === 'INVALID') {
          rejectedVotes = parseInt(val, 10) || 0;
        } else if (!RESERVED.has(key) && key.length >= 1 && key.length <= 10) {
          // Treat as party abbreviation → votes
          const v = parseInt(val, 10);
          if (!isNaN(v) && v >= 0) {
            votes.push({ party: key, votes: v });
          }
        }
      }

      return { puCode, bvas, votes, rejectedVotes };
    }

    // ─── Main Webhook Handler ──────────────────────────────────────────────────────

    export async function POST(req: NextRequest) {
      let rawBodyText: string;
      try {
        rawBodyText = await req.text();
      } catch {
        return NextResponse.json({ error: 'Failed to read request body' }, { status: 400 });
      }

        // 1. Verify signature (Rimbra HMAC-SHA256 over "${timestamp}.${rawBody}")
        if (!verifyRimbraSignature(req, rawBodyText)) {
          console.warn('[WhatsApp Webhook] Invalid signature — request rejected.');
          return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 });
        }

        // 2. Parse JSON body
        let event: Record<string, unknown>;
        try {
          event = JSON.parse(rawBodyText);
        } catch {
          return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
        }

        // 3. We only handle message.received events
        if (event.event !== 'message.received') {
          // Acknowledge unknown events gracefully (Rimbra may send status updates, etc.)
          return NextResponse.json({ received: true, skipped: true });
        }

        const data = (event.data ?? {}) as Record<string, unknown>;
        const contentObj = (data.content ?? {}) as Record<string, unknown>;
        const senderPhone = ((data.from ?? data.sender ?? '') as string).trim();
        const messageText = (
          (data.body ?? data.text ?? contentObj.text ?? '') as string
        ).trim();
        const mediaUrl =
          ((data.media_url ?? contentObj.media_url ?? null) as string | null);
        const messageId = ((data.message_id ?? data.id ?? uuidv4()) as string);
        const receivedAt =
          ((data.timestamp ?? event.created_at ?? new Date().toISOString()) as string);

        if (!senderPhone) {
          return NextResponse.json({ error: 'Missing sender phone in webhook payload' }, { status: 400 });
        }

        // 4. Check if the message looks like a result submission
        const isResultSubmission = /\bRESULTS?\b/i.test(messageText) && /\bPU\s*:/i.test(messageText);

        if (!isResultSubmission) {
          // 1. Send instructions first
          await sendWhatsApp(
            senderPhone,
            `👋 *Welcome to OYO DECIDES Result Submission*\n\n` +
            `To submit your Polling Unit result:\n` +
            `1. *Copy* the template message right below this one.\n` +
            `2. *Paste* it into your reply and replace the PU code and vote counts with your actual figures (add or remove party lines as needed).\n` +
            `3. *Attach a clear photo of Form EC8A* to the same message and send.\n\n` +
            `_Oyo State Governorship Election 2026_`
          );

          // 2. Send standalone copy-pasteable template as its own message
          await sendWhatsApp(
            senderPhone,
            `RESULTS\nPU: 30-01-01-001\nBVAS: 0\nAPM: 0\nAPC: 0\nPDP: 0\nA: 0\nLP: 0\nREJECTED: 0`
          );

          return NextResponse.json({ received: true, action: 'template_sent' });
        }

        // 5. Parse structured text
        const parsed = parseSubmissionText(messageText);

        if (!parsed.puCode) {
          await sendWhatsApp(
            senderPhone,
            `❌ *OYO DECIDES* — Your submission is missing the *PU code*.\n\n` +
            `Please include: \`PU: <your-polling-unit-code>\`\n` +
            `and re-send with your Form EC8A attached.`
          );
          return NextResponse.json({ received: true, action: 'missing_pu_code' });
        }

        if (parsed.votes.length === 0) {
          await sendWhatsApp(
            senderPhone,
            `❌ *OYO DECIDES* — No party vote tallies found in your message.\n\n` +
            `Please include lines like:\n\`APM: 120\nAPC: 95\nPDP: 60\`\n` +
            `and re-send with your Form EC8A attached.`
          );
          return NextResponse.json({ received: true, action: 'missing_votes' });
        }

        // 6. Look up Polling Unit
        const normalizedPuCode = parsed.puCode.replace(/[\s_]/g, '-').toLowerCase();

        const matchedPu: PollingUnit | undefined = OYO_POLLING_UNITS.find(
          (p) =>
            p.delimitation_code?.toLowerCase().replace(/[\s_]/g, '-') === normalizedPuCode ||
            p.code?.toLowerCase().replace(/[\s_]/g, '-') === normalizedPuCode
        );

        if (!matchedPu) {
          await sendWhatsApp(
            senderPhone,
            `❌ *OYO DECIDES* — Polling unit code *${parsed.puCode}* was not found in our registry.\n\n` +
            `Please verify your delimitation code (e.g. \`30-01-01-001\`) and re-send.`
          );
          return NextResponse.json({ received: true, action: 'unknown_pu' });
        }

        const matchedWard = OYO_WARDS.find((w) => w.id === matchedPu.ward_id);
        const matchedLga = OYO_LGAS.find((l) => l.id === (matchedWard?.lga_id ?? matchedPu.lga_id));
        void matchedLga;

        // 7. Authenticate agent by phone number (look up in Supabase profiles)
        let agentId = `whatsapp-agent-${senderPhone.replace(/\D/g, '')}`;
        let agentProfile: { id: string; full_name: string } | null = null;

        try {
          const supabase = await createClient();
          if (supabase) {
            const { data: profile } = await supabase
              .from('profiles')
              .select('id, full_name, phone')
              .eq('phone', senderPhone)
              .maybeSingle();

            if (profile) {
              agentId = profile.id;
              agentProfile = profile;
            }
          }
        } catch (lookupErr) {
          console.warn('[WhatsApp Webhook] Could not look up agent by phone:', lookupErr);
        }

        // 8. Compute vote math
        const totalPartyVotes = parsed.votes.reduce((s, v) => s + v.votes, 0);
        const validVotes = totalPartyVotes;
        const invalidVotes = parsed.rejectedVotes;
        const totalVotesCast = validVotes + invalidVotes;
        const accreditedVoters = parsed.bvas || totalVotesCast;

        const mathMismatch = false; // No declared total to mismatch against
        const overAccreditation = accreditedVoters > 0 && totalVotesCast > accreditedVoters;
        const hasDiscrepancy = overAccreditation;

        let discrepancyNotes: string | null = null;
        if (overAccreditation) {
          discrepancyNotes = `Over-accreditation: Total votes cast (${totalVotesCast}) exceeds BVAS accredited voters (${accreditedVoters}).`;
        }

        // 9. Build entries
        const authoritativeCandidates = getCandidatesForElectionType('GOVERNORSHIP');
        const resultId = uuidv4();

        const entries: ResultEntry[] = parsed.votes.map((v) => {
          const partyAbbr = v.party.toUpperCase();
          const partyMatch = MOCK_PARTIES.find(
            (p) => p.abbreviation?.toUpperCase() === partyAbbr || p.name?.toUpperCase() === partyAbbr
          );
          const candidateMatch = authoritativeCandidates.find(
            (c) => c.partyAcronym?.toUpperCase() === partyAbbr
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
                election_id: 'elec-oyo-gov-2027',
                is_running: true,
                created_at: receivedAt,
              }
              : undefined,
          } as ResultEntry;
        });

        // 10. Build Result record
        const idempotencyKey = `whatsapp-${senderPhone}-${matchedPu.id}-${messageId}`;

        const resultRecord: Result = {
          id: resultId,
          idempotency_key: idempotencyKey,
          agent_id: agentId,
          election_id: 'elec-oyo-gov-2027',
          polling_unit_id: matchedPu.id,
          assignment_id: `whatsapp-assignment-${matchedPu.id}`,
          source: 'WHATSAPP' as ResultSource,
          agent_phone: senderPhone,
          accredited_voters: accreditedVoters,
          total_votes_cast: totalVotesCast,
          valid_votes: validVotes,
          invalid_votes: invalidVotes,
          selfie_url: null,
          selfie_cloudinary_id: null,
          result_sheet_url: mediaUrl,          // Form EC8A image from WhatsApp
          result_sheet_cloudinary_id: null,
          latitude: null,
          longitude: null,
          location_available: false,
          device_timestamp: receivedAt,
          server_received_at: new Date().toISOString(),
          status: (hasDiscrepancy ? 'UNDER_REVIEW' : 'SUBMITTED') as ReportStatus,
          verification_level: 'AGENT_REPORTED' as VerificationLevel,
          has_mathematical_discrepancy: hasDiscrepancy,
          discrepancy_explanation: discrepancyNotes,
          is_consistent_with_other_agents: null,
          ai_analysis: {
            source_platform: 'WhatsApp (via Rimbra)',
            message_id: messageId,
            bvas_accredited_check: overAccreditation
              ? `FAIL: ${totalVotesCast} votes cast > ${accreditedVoters} accredited`
              : `PASS: ${accreditedVoters} accredited voters`,
            math_audit: `${validVotes} valid + ${invalidVotes} invalid = ${totalVotesCast} total`,
            agent_name: agentProfile?.full_name ?? null,
            raw_text: messageText,
          },
          reviewer_notes: hasDiscrepancy ? 'WhatsApp submission — arithmetic discrepancy detected. Flagged for Reviewer audit.' : null,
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

        // 11. Persist to Supabase (system_settings -> live_submitted_results, matching data-service.ts)
        try {
          const supabase = await createClient();
          if (supabase) {
            const { data: currentData } = await supabase
              .from('system_settings')
              .select('value')
              .eq('key', 'live_submitted_results')
              .maybeSingle();

            const existing: Result[] = Array.isArray(currentData?.value) ? currentData.value : [];

            if (existing.some((r) => r.idempotency_key === idempotencyKey)) {
              console.info('[WhatsApp Webhook] Duplicate idempotency key — skipping insert:', idempotencyKey);
              return NextResponse.json({ received: true, action: 'duplicate_skipped' });
            }

            const updatedList = [
              resultRecord,
              ...existing.filter((r) => r.polling_unit_id !== matchedPu.id),
            ];

            await supabase.from('system_settings').upsert(
              {
                key: 'live_submitted_results',
                value: updatedList,
                description: 'Live Form EC8A results submitted by Polling Unit Agents',
                updated_at: new Date().toISOString(),
              },
              { onConflict: 'key' }
            );
          }
        } catch (dbErr) {
          console.warn('[WhatsApp Webhook] Supabase persistence error (non-fatal):', dbErr);
        }

        // 12. Broadcast to live SSE clients (Reviewer dashboard)
        addIncomingResults([resultRecord]);

        // 13. Send acknowledgement back to agent
        await sendSubmissionAck(senderPhone, matchedPu.name, resultId, hasDiscrepancy);

        console.info(
          `[WhatsApp Webhook] Processed result from ${senderPhone} for PU "${matchedPu.name}" (${matchedPu.delimitation_code ?? matchedPu.code}). Discrepancy: ${hasDiscrepancy}`
        );

        return NextResponse.json({
          received: true,
          result_id: resultId,
          polling_unit: matchedPu.name,
          has_discrepancy: hasDiscrepancy,
        });
      }

      // ─── GET — Verification / Health ──────────────────────────────────────────────

      export async function GET() {
        return NextResponse.json({
          endpoint: '/api/whatsapp/webhook',
          description: 'Rimbra WhatsApp inbound webhook — receives PU result submissions from WhatsApp agents.',
          status: 'active',
          expected_event: 'message.received',
          submission_format: [
            'RESULTS',
            'PU: <delimitation_code>',
            'BVAS: <accredited_voters>',
            '<PARTY_ABBR>: <votes>  (repeat for each party)',
            'REJECTED: <rejected_votes>',
            '+ Attach Form EC8A photograph as image',
          ].join('\n'),
        });
      }
