# Polling Unit Results API Integration Guide

This document provides the technical specification and ready-to-share message for external election software platforms transmitting Polling Unit results to the **Oyo State Election Monitoring & Statutory Collation System**.

---

## Part 1: Copy-Paste Message for External Technical Teams

Copy and send this text via Email, Slack, or WhatsApp to the developer/team managing the external platform:

***

**Subject:** API Integration Spec — Pushing Polling Unit Results to Oyo Situation Room

Hi [Name / Team],

As discussed, our platform is set up to automatically receive polling unit results whenever they are entered into your system. Once received, our Reviewer Desk audits the tallies, attaches the official Form EC8A photographs, and publishes them into the statutory collation engine (`Form EC8A` ➔ `Form EC8B` ➔ `Form EC8C` ➔ `Form EC8D`).

Below is the API endpoint and the exact JSON data payload to send to us.

---

### 1. Ingestion Endpoint
* **URL:** `POST https://[YOUR-DOMAIN-OR-IP]/api/results/incoming`  
  *(Local testing: `http://localhost:3000/api/results/incoming`)*
* **Method:** `POST`
* **Content-Type:** `application/json`
* **Header (Optional Secret Key):** `x-api-key: [YOUR_AGREED_SECRET_KEY]`

---

### 2. Expected JSON Payload
You can send a **single polling unit result** or an **array of polling unit results** in this format:

```json
{
  "external_id": "PU-30-14-01-002-GOV",
  "election_type": "GOVERNORSHIP",
  "lga_name": "Ibadan North",
  "lga_code": "14",
  "ward_name": "Ward 01 (N1 - Agodi/Secretariat)",
  "ward_code": "01",
  "pu_name": "Court of Appeal Gate",
  "pu_code": "30/14/01/002",
  "registered_voters": 750,
  "accredited_voters": 486,
  "valid_votes": 470,
  "invalid_votes": 16,
  "total_votes_cast": 486,
  "votes": [
    { "party": "APM", "candidate_name": "Adeleke Michael", "votes": 206 },
    { "party": "APC", "candidate_name": "Teslim Folarin", "votes": 154 },
    { "party": "PDP", "candidate_name": "Seyi Makinde", "votes": 72 },
    { "party": "A", "candidate_name": "Waheed Adelabu", "votes": 28 },
    { "party": "LP", "candidate_name": "Tawfiq Akinwale", "votes": 10 }
  ],
  "source_platform": "Partner Field Mobile App",
  "submitted_at": "2027-03-13T16:42:00Z"
}
```

---

### 3. Field Schema & Validation Rules
| Field | Type | Mandatory? | Description & Validation |
| :--- | :--- | :--- | :--- |
| `pu_code` | String | **Yes** | Official INEC delimitation code (e.g. `30/14/01/002`). |
| `pu_name` | String | **Yes** | Official name of the Polling Unit. |
| `ward_name` | String | **Yes** | Ward name (e.g. `Ward 01 (N1 - Agodi/Secretariat)`). |
| `ward_code` | String | Optional | Ward number/code (e.g. `01`). |
| `lga_name` | String | **Yes** | Local Government Area name (e.g. `Ibadan North`, `Ogbomoso North`). |
| `lga_code` | String | Optional | LGA numeric code (e.g. `14`). |
| `election_type` | String | **Yes** | `GOVERNORSHIP`, `SENATORIAL`, `FEDERAL_HOUSE_OF_REPRESENTATIVES`, or `STATE_HOUSE_OF_ASSEMBLY`. |
| `accredited_voters` | Number | **Yes** | Total BVAS accredited voters count. |
| `registered_voters` | Number | Optional | Total registered voters on the register (defaults to estimate if omitted). |
| `votes` | Array | **Yes** | Array of `{ party: string, candidate_name?: string, votes: number }`. |
| `valid_votes` | Number | Optional | Total valid candidate votes (calculated from sum of votes if omitted). |
| `invalid_votes` | Number | Optional | Total rejected ballots count (defaults to 0 if omitted). |
| `total_votes_cast` | Number | Optional | Valid votes + Invalid votes. Checked against accredited voters. |
| `submitted_at` | String | Optional | ISO 8601 timestamp of field entry. |
| `source_platform` | String | Optional | Identifier string of the sending software platform. |

> [!TIP]
> **Party-Only Submissions Supported:** If your platform only captures votes by political party (e.g. `{"party": "APC", "votes": 120}`), the `candidate_name` field is completely optional. Our system automatically resolves and binds the statutory candidate name, photo, and official party colour based on the `election_type` and geographic location.

---

### 4. HTTP Responses
* **HTTP 200 OK (Success):**
  ```json
  {
    "success": true,
    "count": 1,
    "message": "Successfully received 1 polling unit result(s) from external platform. Dispatched to Reviewer's Desk.",
    "results": [...]
  }
  ```
* **HTTP 422 Unprocessable Entity (Missing Mandatory Fields):**
  ```json
  {
    "error": "Missing required fields: pu_code, pu_name, lga_name, ward_name, and votes are mandatory",
    "rejected_item": {...}
  }
  ```
* **HTTP 401 Unauthorized (If API Key is active):**
  ```json
  {
    "error": "Unauthorized: Invalid or missing API key header (x-api-key)"
  }
  ```

Please let us know once you are ready to push a sample test payload so we can confirm receipt on our live Reviewer Desk.

Best regards,  
[Your Name]

***

---

## Part 2: If Their Platform Requires Us to Pull (Polling Architecture)

If the external provider cannot send webhooks/pushes and asks us to fetch results from their server instead, request the following 4 parameters from their team:

1. **API Base URL & Swagger/Documentation**:
   - URL to their development or production API gateway.
2. **Authentication Method**:
   - API Key, Bearer Token, OAuth2 Client ID/Secret, or Basic Auth.
3. **Endpoint for Polling Units**:
   - The path returning submitted polling units (e.g. `GET /api/v1/polling-units/results?since={timestamp}`).
4. **Sample JSON Response**:
   - An exported sample payload of one completed polling unit so we can map their schema directly into our internal collation engine.

---

## Part 3: Live Real-Time Zero-Refresh Architecture

The system is equipped with **Server-Sent Events (SSE)** and high-frequency reactive synchronization (`/api/results/live-feed`):
1. **Zero-Refresh Ingestion**: The instant your platform `POST`s a polling unit result to `/api/results/incoming`, the server broadcasts an immediate SSE event to all connected browsers.
2. **Reviewer Desk Instant Notification**: Reviewers on `/verification` see the new incoming polling unit pop onto their screen immediately without reloading.
3. **Instant Statutory Collation Roll-Up**: When the Reviewer clicks **Accept & Publish**, every device viewing the Situation Room (`/portal`) or public returns (`/results`) updates in real-time within ~30 milliseconds.
4. **Public Pages Live Stream**: All voter turnout metrics, candidate lead graphs, LGA-by-LGA collation tables, and Form EC8A/EC8B/EC8C/EC8D layers re-render smoothly across all devices.

