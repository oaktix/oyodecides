/**
 * OpenRouter Conversational AI Client for WhatsApp PU Agent Assistant
 *
 * Acts as a helpful, concise conversational concierge on top of the
 * deterministic 5-step WhatsApp verification state machine.
 *
 * Guardrails:
 *  - 8,000ms AbortController timeout so Numa webhook never stalls
 *  - Strict JSON mode output (intent, replyText, extractedSubmission)
 *  - Returns null on missing key / error / timeout so webhook falls back
 *    to deterministic prompts seamlessly
 */

export type WhatsAppAiStep =
  | 'AWAITING_MORNING_SELFIE'
  | 'AWAITING_CHECKLIST'
  | 'AWAITING_RESULTS'
  | 'AWAITING_EC8A'
  | 'AWAITING_SELFIE'
  | 'LOCKED';

export interface AiChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface AiExtractedSubmission {
  puCode: string | null;
  bvas: number;
  rejectedVotes: number;
  votes: Array<{ party: string; votes: number }>;
}

export interface AiTurnDecision {
  intent: 'QUESTION' | 'CONFIRM_CHECKLIST' | 'SUBMIT_RESULTS' | 'SKIP_EC8A' | 'UNCLEAR';
  replyText: string;
  extractedSubmission?: AiExtractedSubmission | null;
}

export interface WhatsAppAssistantInput {
  step: WhatsAppAiStep;
  messageText: string;
  history?: AiChatTurn[];
  puName?: string;
  puCode?: string;
  lgaName?: string;
  /** The polling unit is already known from the phone number */
  puKnown?: boolean;
}

const SYSTEM_PROMPT = `You are the official OYO DECIDES Field Agent Assistant on WhatsApp for the Oyo State Election Monitoring Platform.
Your job is to be warm, concise (max 3-5 short lines, WhatsApp markdown *bold* allowed), and helpful while STRICTLY enforcing the 5-step upload sequence:
1. AWAITING_MORNING_SELFIE: Agent must send a live morning attendance selfie photo first.
2. AWAITING_CHECKLIST: Agent must confirm all 6 Station Readiness items (BVAS working/charged, Ballot Box sealed/empty, Voter Register present, INEC Staff on-site, Security present, Form EC8A intact) by replying READY or confirming.
3. AWAITING_RESULTS: Agent must send their Polling Unit results FIRST (PU code, BVAS accredited voters count, votes for every party on Form EC8A, and REJECTED votes). Numbers must balance (Valid + Rejected <= BVAS). Do NOT ask for photos before numbers pass math check.
4. AWAITING_EC8A: Agent should send a clear photo of their stamped Form EC8A sheet. HOWEVER, if the agent says they do not have Form EC8A ready right now or asks to skip/upload it later, set intent="SKIP_EC8A" so they can proceed to the closing selfie and upload Form EC8A later via Reviewer.
5. AWAITING_SELFIE: Agent must send a live closing verification selfie photo to lock the submission.

Rules:
- NEVER skip a step except AWAITING_EC8A when the agent explicitly says Form EC8A is not ready.
- NEVER invent or guess vote numbers or PU codes. Only extract numbers explicitly stated by the user.
- Only include a party or rejectedVotes if the user stated a number for it. Use null for rejectedVotes if it was not stated.
- If the user asks a question (e.g. about PU codes, BVAS, rejected ballots, what step they are on, faulty equipment), answer clearly and gently remind them of the current step's required action.
- On AWAITING_CHECKLIST, if the user confirms all items are ready (e.g. "yes ready", "all 6 checked", "confirmed"), set intent="CONFIRM_CHECKLIST".
- On AWAITING_RESULTS, if the user provides PU code and party vote counts in natural language, set intent="SUBMIT_RESULTS" and populate extractedSubmission.
- Always respond with a valid JSON object matching:
  {
    "intent": "QUESTION" | "CONFIRM_CHECKLIST" | "SUBMIT_RESULTS" | "SKIP_EC8A" | "UNCLEAR",
    "replyText": "concise WhatsApp-formatted reply",
    "extractedSubmission": { "puCode": string | null, "bvas": number, "rejectedVotes": number, "votes": [{ "party": string, "votes": number }] } | null
  }`;

export async function runWhatsAppAssistant(
  input: WhatsAppAssistantInput,
): Promise<AiTurnDecision | null> {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey || apiKey === 'your_openrouter_api_key_here') {
    return null;
  }

  const model = process.env.OPENROUTER_MODEL?.trim() || 'google/gemini-2.5-flash';
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  const contextSummary = [
    `Current Step: ${input.step}`,
    input.puName ? `Polling Unit: ${input.puName} (${input.puCode || ''})` : null,
    input.lgaName ? `LGA: ${input.lgaName}` : null,
    input.puKnown
      ? 'The polling unit is already known from the phone number: NEVER ask for a PU code, and leave puCode null unless the user states one'
      : null,
  ]
    .filter(Boolean)
    .join(' | ');

  const messages = [
    { role: 'system', content: `${SYSTEM_PROMPT}\n\n[SESSION CONTEXT]\n${contextSummary}` },
    ...(input.history || []).slice(-6),
    { role: 'user', content: input.messageText },
  ];

  try {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'https://oyodecides.vercel.app',
        'X-Title': 'OYO DECIDES WhatsApp Assistant',
      },
      body: JSON.stringify({
        model,
        messages,
        max_tokens: 1200,
        temperature: 0.2,
        response_format: { type: 'json_object' },
      }),
    });

    if (!res.ok) {
      console.warn('[OpenRouter] Non-OK response:', res.status);
      return null;
    }

    const data = await res.json();
    const rawContent = data?.choices?.[0]?.message?.content;
    if (!rawContent || typeof rawContent !== 'string') return null;

    const cleaned = rawContent
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    const parsed = JSON.parse(cleaned) as AiTurnDecision;
    if (!parsed || typeof parsed.replyText !== 'string') return null;

    return {
      intent: parsed.intent || 'UNCLEAR',
      replyText: parsed.replyText.trim(),
      extractedSubmission: parsed.extractedSubmission ?? null,
    };
  } catch (err) {
    console.warn('[OpenRouter] Assistant fallback triggered:', err instanceof Error ? err.message : err);
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}
