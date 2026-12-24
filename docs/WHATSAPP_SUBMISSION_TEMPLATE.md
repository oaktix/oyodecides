# WhatsApp Result Submission Template (PU Agents)

This guide is for Polling Unit (PU) agents who are submitting election results via **WhatsApp** instead of the web/mobile portal.

## 1. Platform WhatsApp Number
Save the official **Oyo Decides Situation Room** WhatsApp number provided by your LGA Coordinator.

## 2. How to Submit Results
Send **one WhatsApp message** with **both**:
1. Your **Form EC8A photograph** attached as an image (clear, well-lit, all 4 corners visible).
2. The **structured text** below in the image caption (or immediately in the same message):

```text
RESULTS
PU: 30-01-01-001
BVAS: 300
APM: 120
APC: 95
PDP: 60
A: 15
LP: 10
REJECTED: 10
```

### Field Rules
- **Line 1 (`RESULTS`)**: Must start with `RESULTS`.
- **`PU:`**: Your exact INEC Polling Unit delimitation code (e.g., `30-01-01-001` or `30/01/01/001`).
- **`BVAS:`**: Total accredited voters shown on the BVAS machine.
- **`<PARTY>:`**: One line per party using the official party abbreviation (`APM`, `APC`, `PDP`, `A`, `LP`, `NNPP`, `SDP`, `ADC`, etc.) followed by a colon and the vote count.
- **`REJECTED:`**: Total rejected/invalid ballots.

## 3. What Happens Next
1. You will receive an **automated WhatsApp confirmation** with your reference code.
2. If total votes cast exceed your BVAS accredited count, the system flags it for **Reviewer audit**.
3. Your submission appears immediately on the **Reviewer's Desk** with a `WHATSAPP` badge and your Form EC8A photo attached.
4. If a Reviewer requests clarification, you will receive a **WhatsApp notice** explaining what needs to be corrected.

---

## 4. Environment & Webhook Setup (Technical / Admin)

Add these variables to `.env.local` (and Vercel Environment Variables):

```env
NUMA_BASE_URL=https://numaconnect.vercel.app
NUMA_API_KEY=numa_live_your_api_key
NUMA_SENDER_ID=your_sender_uuid
NUMA_WEBHOOK_SECRET=your_numa_webhook_secret
```

In your Numa Console (**Webhooks**), configure the inbound webhook URL to point to:

```text
https://<your-deployment-domain>/api/whatsapp/webhook
```

> **Note:** No database schema migration is required. Live submitted results (including `source: "WHATSAPP"` and `agent_phone`) are stored in the `system_settings` table under `key = 'live_submitted_results'` as JSONB.
