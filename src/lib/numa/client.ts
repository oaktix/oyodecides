/**
 * Numa WhatsApp API Client
 * Docs: https://numaconnect.vercel.app/docs
 * Base URL: https://numaconnect.vercel.app (or NUMA_BASE_URL)
 * Auth: Authorization: Bearer $NUMA_API_KEY
 *
 * Used to:
 * 1. Send conversational replies & acknowledgements back to PU agents during WhatsApp submission.
 * 2. Send rejection/clarification notices when a Reviewer rejects a submission.
 */

const DEFAULT_NUMA_BASE_URL = 'https://numaconnect.vercel.app';

interface NumaMessagePayload {
  sender_id: string;
  to: string; // E.164 format, e.g. "+2348012345678"
  type: 'text';
  text: string;
  idempotency_key?: string;
  metadata?: Record<string, unknown>;
}

interface NumaSendResult {
  success: boolean;
  message_id?: string;
  error?: string;
}

let cachedSenderId: string | null = null;

function getNumaBaseUrl(): string {
  return (process.env.NUMA_BASE_URL || DEFAULT_NUMA_BASE_URL).replace(/\/+$/, '');
}

function getNumaKey(): string | null {
  const key = process.env.NUMA_API_KEY?.trim();
  if (!key || key === 'your_numa_api_key_here') return null;
  return key;
}

async function resolveSenderId(apiKey: string, baseUrl: string): Promise<string | null> {
  const envSenderId = process.env.NUMA_SENDER_ID?.trim();
  if (envSenderId && envSenderId !== 'your_numa_sender_id_here') {
    return envSenderId;
  }

  if (cachedSenderId) return cachedSenderId;

  // Fallback: fetch permitted connected senders from GET /api/v1/senders
  try {
    const res = await fetch(`${baseUrl}/api/v1/senders`, {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (res.ok) {
      const data = await res.json();
      const list = Array.isArray(data) ? data : Array.isArray(data?.senders) ? data.senders : Array.isArray(data?.data) ? data.data : [];
      const connected = list.find((s: { id?: string; status?: string }) => s?.status === 'connected') || list[0];
      if (connected?.id) {
        cachedSenderId = connected.id;
        return cachedSenderId;
      }
    }
  } catch (err) {
    console.warn('[Numa] Could not auto-resolve sender_id from /api/v1/senders:', err);
  }

  return null;
}

/**
 * Send a WhatsApp text message via Numa (POST /api/v1/messages).
 * Never throws — always returns { success, message_id?, error? }.
 */
export async function sendWhatsApp(
  to: string,
  text: string,
  options?: { reference?: string; metadata?: Record<string, unknown> }
): Promise<NumaSendResult> {
  const apiKey = getNumaKey();
  if (!apiKey) {
    console.warn('[Numa] NUMA_API_KEY is not set — skipping WhatsApp reply.');
    return { success: false, error: 'NUMA_API_KEY not configured' };
  }

  const baseUrl = getNumaBaseUrl();
  const senderId = await resolveSenderId(apiKey, baseUrl);
  if (!senderId) {
    console.warn('[Numa] NUMA_SENDER_ID is not set and no connected sender found.');
    return { success: false, error: 'NUMA_SENDER_ID not configured' };
  }

  const truncatedText = text.length > 4096 ? text.slice(0, 4093) + '...' : text;

  const payload: NumaMessagePayload = {
    sender_id: senderId,
    to,
    type: 'text',
    text: truncatedText,
    ...(options?.reference && { idempotency_key: options.reference }),
    ...(options?.metadata && { metadata: options.metadata }),
  };

  try {
    const response = await fetch(`${baseUrl}/api/v1/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      console.error('[Numa] Failed to send WhatsApp:', response.status, errText);
      return { success: false, error: `HTTP ${response.status}: ${errText}` };
    }

    const data = await response.json().catch(() => ({}));
    return { success: true, message_id: data?.message_id ?? data?.id };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('[Numa] Network error sending WhatsApp:', msg);
    return { success: false, error: msg };
  }
}

/**
 * Send an acknowledgement message to a PU agent after their WhatsApp submission is received.
 */
export async function sendSubmissionAck(
  to: string,
  puName: string,
  resultId: string,
  hasDiscrepancy: boolean
): Promise<void> {
  const statusLine = hasDiscrepancy
    ? '⚠️ *Note: A mathematical discrepancy was detected.* A Reviewer will contact you.'
    : '✅ No arithmetic issues detected. Awaiting Reviewer certification.';

  const text =
    `📋 *OYO DECIDES — Result Submission Received*\n\n` +
    `Polling Unit: *${puName}*\n` +
    `Reference: \`${resultId.slice(0, 8).toUpperCase()}\`\n\n` +
    `${statusLine}\n\n` +
    `Thank you. Your submission is now in the Reviewer's queue.\n` +
    `_Oyo State Governorship Election_`;

  await sendWhatsApp(to, text, { reference: `ack-${resultId}` });
}

/**
 * Notify a PU agent that their WhatsApp submission was rejected / needs clarification.
 */
export async function sendRejectionNotice(
  to: string,
  puName: string,
  reason: string,
  reviewerNotes?: string | null
): Promise<void> {
  const notesPart = reviewerNotes ? `\n📝 Reviewer note: ${reviewerNotes}` : '';

  const text =
    `❌ *OYO DECIDES — Clarification Required*\n\n` +
    `Polling Unit: *${puName}*\n\n` +
    `Reason: ${reason}${notesPart}\n\n` +
    `Please contact your LGA coordinator or re-submit corrected figures with a clearer Form EC8A photograph.\n` +
    `_Oyo State Governorship Election_`;

  await sendWhatsApp(to, text);
}
