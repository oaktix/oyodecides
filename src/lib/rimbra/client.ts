/**
 * Rimbra WhatsApp API Client
 * Base URL: https://api.rimbra.app/ntf/v1
 * Auth: Authorization: Bearer $RIMBRA_NOTIFY_KEY
 *
 * Used to:
 * 1. Send acknowledgement messages back to PU agents after WhatsApp submission.
 * 2. Send rejection/clarification notices when a Reviewer rejects a submission.
 */

const RIMBRA_BASE_URL = 'https://api.rimbra.app/ntf/v1';

interface RimbraMessagePayload {
  channel: 'whatsapp';
  to: string;              // E.164 format, e.g. "+2348012345678"
  content: {
    text?: string;
    media_url?: string;    // Public URL for image attachment
    media_type?: 'image' | 'document';
  };
  reference?: string;      // Optional: idempotency / tracking reference
}

interface RimbraSendResult {
  success: boolean;
  message_id?: string;
  error?: string;
}

function getRimbraKey(): string | null {
  return process.env.RIMBRA_NOTIFY_KEY ?? null;
}

function getFromNumber(): string {
  const num = (process.env.RIMBRA_FROM_NUMBER ?? '').trim();
  // Ignore unconfigured placeholder values so Rimbra uses the connected default number
  if (!num || num.includes('XXXX')) return '';
  return num;
}

/**
 * Send a WhatsApp message via Rimbra.
 * Returns { success: true, message_id } on success, or { success: false, error } on failure.
 * Never throws — always returns a result to avoid crashing the webhook handler.
 */
export async function sendWhatsApp(
  to: string,
  text: string,
  options?: { mediaUrl?: string; mediaType?: 'image' | 'document'; reference?: string }
): Promise<RimbraSendResult> {
  const apiKey = getRimbraKey();

  if (!apiKey) {
    console.warn('[Rimbra] RIMBRA_NOTIFY_KEY is not set — skipping WhatsApp reply.');
    return { success: false, error: 'RIMBRA_NOTIFY_KEY not configured' };
  }

  const payload: RimbraMessagePayload = {
    channel: 'whatsapp',
    to,
    content: {
      text,
      ...(options?.mediaUrl && {
        media_url: options.mediaUrl,
        media_type: options.mediaType ?? 'image',
      }),
    },
    ...(options?.reference && { reference: options.reference }),
  };

  // Add from_number if configured
  const fromNumber = getFromNumber();
  const body: Record<string, unknown> = { ...payload };
  if (fromNumber) body.from = fromNumber;

  try {
    const response = await fetch(`${RIMBRA_BASE_URL}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      console.error('[Rimbra] Failed to send WhatsApp:', response.status, errText);
      return { success: false, error: `HTTP ${response.status}: ${errText}` };
    }

    const data = await response.json().catch(() => ({}));
    return { success: true, message_id: data?.id ?? data?.message_id };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('[Rimbra] Network error sending WhatsApp:', msg);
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
    `_Oyo State Governorship Election 2026_`;

  await sendWhatsApp(to, text, { reference: resultId });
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
    `_Oyo State Governorship Election 2026_`;

  await sendWhatsApp(to, text);
}
