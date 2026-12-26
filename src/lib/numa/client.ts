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
  status?: string;
  error?: string;
}

export interface NumaMessageStatus {
  id: string;
  status: string;
  recipient?: string;
  external_message_id?: string | null;
  error?: string | null;
  created_at?: string;
  updated_at?: string;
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
      const connected =
        list.find((s: { id?: string; connection_status?: string; status?: string }) =>
          s?.connection_status === 'connected' || s?.status === 'connected'
        ) || list[0];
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
    return {
      success: true,
      message_id: data?.message_id ?? data?.id,
      status: data?.status ?? 'queued',
    };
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

/** Tells a PU agent that the Review Desk wants their result sent again. */
export async function sendCorrectionRequest(
  to: string,
  request: {
    election: string;
    pollingUnit: string;
    reason: string;
    notes?: string | null;
    sentOnWhatsApp: boolean;
    portalUrl: string;
    training?: boolean;
  },
): Promise<NumaSendResult> {
  const onPortal = `sign in at ${request.portalUrl} and open *Form EC8A Results*`;
  const text =
    `❌ *OYO DECIDES — Please Send Your Result Again*${request.training ? ' (training)' : ''}\n\n` +
    `*Election:* ${request.election}\n*Polling Unit:* ${request.pollingUnit}\n\n` +
    `*Reason:* ${request.reason}\n` +
    (request.notes ? `*Reviewer note:* ${request.notes}\n` : '') +
    `\nYou need to send the figures, a *new photo of Form EC8A* and a closing selfie.\n\n` +
    (request.sentOnWhatsApp
      ? `👉 Reply *READY* here to start, or ${onPortal}.`
      : `👉 To send it again, ${onPortal}. Or reply *READY* to do it here on WhatsApp.`);
  return sendWhatsApp(to, text);
}

/**
 * Fetch delivery status of a specific outbound Numa message (GET /api/v1/messages/:id).
 */
export async function getMessageStatus(messageId: string): Promise<NumaMessageStatus | null> {
  const apiKey = getNumaKey();
  if (!apiKey || !messageId) return null;

  try {
    const res = await fetch(`${getNumaBaseUrl()}/api/v1/messages/${encodeURIComponent(messageId)}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json();
    return (data?.message ?? data) as NumaMessageStatus;
  } catch {
    return null;
  }
}

/**
 * Fetch Numa sender connection status & recent messages for delivery diagnostics.
 */
export async function getNumaGatewayHealth(): Promise<{
  connected: boolean;
  sender?: Record<string, unknown> | null;
  recentMessages?: NumaMessageStatus[];
}> {
  const apiKey = getNumaKey();
  if (!apiKey) return { connected: false, sender: null, recentMessages: [] };

  const baseUrl = getNumaBaseUrl();
  const senderId = await resolveSenderId(apiKey, baseUrl);

  let sender: Record<string, unknown> | null = null;
  let recentMessages: NumaMessageStatus[] = [];

  try {
    if (senderId) {
      const sRes = await fetch(`${baseUrl}/api/v1/senders/${senderId}`, {
        headers: { Authorization: `Bearer ${apiKey}` },
        cache: 'no-store',
      });
      if (sRes.ok) {
        const sData = await sRes.json();
        sender = sData?.sender ?? sData ?? null;
      }
    }

    const mRes = await fetch(`${baseUrl}/api/v1/messages?limit=10`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: 'no-store',
    });
    if (mRes.ok) {
      const mData = await mRes.json();
      recentMessages = Array.isArray(mData?.messages) ? mData.messages : [];
    }
  } catch {
    // ignore network errors
  }

  const connected = sender?.connection_status === 'connected' || sender?.status === 'connected';
  return { connected, sender, recentMessages };
}
