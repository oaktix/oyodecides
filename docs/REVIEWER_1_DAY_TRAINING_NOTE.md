# OYO STATE ELECTION MONITORING & VERIFICATION PLATFORM
## Reviewers & Verification Officers — 1-Day Intensive Training Note (9:00 AM – 2:00 PM)

```
========================================================================================
  DOCUMENT CONTROL
  Target Audience:   Reviewers / Verification Desk Officers (REVIEWER Role)
  Duration:          1 Day — 9:00 AM to 2:00 PM (5 Hours Total)
  Jurisdiction:      Oyo State (33 LGAs • 351 Wards • 6,289 Polling Units • 18 Elections)
  Platform Access:   /portal  →  Select "Dr. Kehinde Ojo (Results Verification Lead)"
  Demo Credentials:  reviewer.desk@oyomonitor.org  |  Password: OyoReviewer2027!
========================================================================================
```

---

## 1. Training Objectives
By 2:00 PM today, every Reviewer must be able to:
1. Sign in to the Reviewer Portal (`/portal`) and navigate the **Audit Queue**, **Discrepancy Workspace**, **Assigned LGA Desk**, **Certified Returns**, **Comms Hub**, and **Command Matrix**.
2. Inspect incoming **Form EC8A** photographs submitted by Polling Unit (PU) Field Agents using zoom/pan controls.
3. Apply the **4 Statutory Mathematical & Forensic Checks** (Electoral Act 2022 Sections 47, 51, 60, 62).
4. Execute the three adjudication actions accurately: **Approve & Certify (`PUBLISHED`)**, **Reject / Request Clarification (`REJECTED`)**, and **Discrepancy Resolution**.
5. Verify that certified results propagate in **real time** (no page refresh) to the Situation Room and Public Results Portal (`/results`).

---

## 2. Full Day Timetable (9:00 AM – 2:00 PM)

| Time | Duration | Session | Format |
| :--- | :--- | :--- | :--- |
| **09:00 – 09:30** | 30 mins | **Module 1:** Mandate, Neutrality Doctrine & Electoral Act Rules | Briefing + Q&A |
| **09:30 – 10:15** | 45 mins | **Module 2:** Portal Access, Role Switcher & Reviewer Workspace Anatomy | Live Walkthrough |
| **10:15 – 11:15** | 60 mins | **Module 3:** The 4-Point Forensic Audit & Mathematical Validation | Step-by-Step Demo |
| **11:15 – 11:30** | 15 mins | **Short Break** | Refreshment |
| **11:30 – 12:30** | 60 mins | **Module 4:** Adjudication Workflows (Certify, Reject with Notes, Discrepancy Workspace) | Live Walkthrough |
| **12:30 – 01:30** | 60 mins | **Module 5:** Hands-On Live Simulation Lab (Clean, Over-Voting & Blurry EC8A Drills) | Practical Lab |
| **01:30 – 02:00** | 30 mins | **Module 6:** Shift SLAs, Escalation Protocol & Competency Sign-Off | Assessment & Wrap-Up |

---

## 3. Module 1: Mandate, Neutrality & Statutory Rules (09:00 – 09:30)

### 3.1 Your Role as a Reviewer
You are the **quality and mathematical firewall** between raw Polling Unit uploads and the public/Situation Room totals. No Form EC8A return becomes an official certified (`PUBLISHED`) figure until a Reviewer inspects the photo, checks the arithmetic, and clicks **Approve & Certify**.

### 3.2 Four Non-Negotiable Rules
1. **Evidence-First Doctrine:** Never trust a phone call, WhatsApp rumour, or unverified text. Only a legible, stamped, signed physical **Form EC8A** photograph paired with matching figures is valid.
2. **Strict Political Neutrality:** You are auditing numbers for accuracy, not supporting any party. Never alter or favour figures for APM, APC, PDP, Accord, or any other party.
3. **Zero-Tolerance for Over-Voting (Electoral Act 2022, Section 51(2)):** If `Total Votes Cast > BVAS Accredited Voters`, the return **must not be certified**. It must be flagged/rejected immediately.
4. **Every Action is Logged:** Every approval, rejection, and clarification note is saved to Supabase with your identity and timestamp.

### 3.3 The Two Mandatory Math Formulas
Every Form EC8A you inspect must satisfy both formulas:

$$\text{Total Valid Votes} = \sum \text{All Party Votes (APM + APC + PDP + A + 14 Other Parties)}$$

$$\text{Total Votes Cast} = \text{Total Valid Votes} + \text{Rejected / Invalid Votes} \le \text{BVAS Accredited Voters} \le \text{Registered Voters}$$

* **Pass:** `Total Votes Cast <= BVAS Accredited Voters` AND `Sum of Party Votes == Valid Votes`.
* **Fail (Over-Voting):** `Total Votes Cast > BVAS Accredited Voters` → **Reject / Flag Discrepancy**.
* **Fail (Arithmetic Mismatch):** Party scores do not add up to the Total Valid Votes written on the sheet → **Reject / Request Clarification**.

---

## 4. Module 2: Portal Access & Workspace Anatomy (09:30 – 10:15)

### 4.1 How to Sign In (Step-by-Step)
1. Open Google Chrome or Microsoft Edge and go to `/portal`.
2. Click the **Role / Account Switcher** button in the top header (or sign in on the login screen):
   - **Persona:** *Dr. Kehinde Ojo — Results Verification Lead*
   - **Email:** `reviewer.desk@oyomonitor.org`
   - **Password:** `OyoReviewer2027!`
3. Once signed in as `REVIEWER`, your **Left Sidebar** displays 6 operational tabs scoped to your jurisdiction:
   - **`Audit Queue`** (`/reviewer-desk`) — Your primary workspace where incoming Form EC8A submissions land.
   - **`Comms Hub`** (`/messages`) — Direct messaging with Ward/LGA Supervisors and Situation Room.
   - **`Discrepancy Workspace`** (`/discrepancies`) — Side-by-side audit screen for flagged or mathematically broken returns.
   - **`Assigned LGA Desk`** (`/lga-desks`) — Live PU coverage, active agents, verified returns, and turnout rate for your LGA.
   - **`Certified Returns`** (`/evidence`) — Archive of all certified and published Form EC8A evidence.
   - **`Command Matrix`** (`/situation-room`) — Read-only view of the live Situation Room aggregation.

### 4.2 Inside the Audit Queue (`ReviewDeskView`)
At the top of the Audit Queue, you will see **5 Filter Tabs**:
1. **`ALL`** — Every submission in your scope.
2. **`PENDING`** — Newly submitted returns (`AGENT_REPORTED` / `SUBMITTED` / `UNDER_REVIEW`) waiting for your audit. **Start here!**
3. **`DISCREPANCY`** — Submissions flagged by the system for math errors or over-voting.
4. **`REJECTED`** — Submissions you or another reviewer returned to the Field Agent for correction.
5. **`CERTIFIED`** — Approved submissions (`PUBLISHED`) that are now live on the Public Results page and Situation Room.

**Search & Filter Controls:**
- Use the **Search Box** to find a Polling Unit by **PU Name** (e.g., *Agodi*), **Delimitation Code** (e.g., `30-01-01-001`), or **Ward**.
- Use the **LGA Dropdown** to isolate a specific Local Government Area.
- Notice: Before any results are submitted, the platform starts in **Standby Mode** (`0` returns, clean empty state — no fake demo numbers). As soon as a Field Agent submits a result, it appears in **`PENDING` in real time without refreshing your browser**.

---

## 5. Module 3: The 4-Point Forensic Audit (10:15 – 11:15)

Click **Inspect** / expand a Polling Unit card in the `PENDING` tab to open the **Form EC8A Photo & Tally Inspection View**. Perform these 4 checks in exact order:

### Check 1: Image Legibility & Completeness
- Click the Form EC8A photo to open the **Zoomable Photo Viewer**.
- Use the zoom control to inspect all four corners of the sheet.
- **Ask:** Can I clearly read the Polling Unit name, Delimitation Code, BVAS Accredited number, every party score, and Rejected Votes?
- *If blurry, cropped, dark, or unreadable → Do NOT guess numbers. Reject with reason `"Form EC8A photograph is blurry or illegible"`.*

### Check 2: Authenticity & Statutory Endorsements (Section 60)
- Verify the **Polling Unit Code / Name** on the physical paper matches the PU card header in the app.
- Check for the **INEC Presiding Officer (PO) Stamp & Signature** at the bottom of Form EC8A.
- Check for **Party Agent Signatures** (where present).
- *If the sheet belongs to a different PU or lacks an INEC stamp/signature → Reject with `"Physical Form EC8A sheet lacks required INEC stamp or signature"` or `"Mismatched polling unit delimitation code on physical sheet"`.*

### Check 3: Transposition Check (Photo vs Digital Numbers)
Compare the handwritten figures on the Form EC8A photograph line-by-line against the digital numbers entered by the Field Agent:
- **BVAS Accredited Voters**
- **APM** score
- **APC** score
- **PDP** score
- **Accord (A)** score
- **Other 14 Parties** (check if any minor party actually got votes on the paper that the agent left as `0`)
- **Invalid / Rejected Votes**

### Check 4: Arithmetic & Over-Voting Check
- Verify `Sum of all party votes + Rejected Votes = Total Votes Cast`.
- Verify `Total Votes Cast <= BVAS Accredited Voters`.
- *If `Total Votes Cast > BVAS Accredited Voters` → Reject with `"Total votes cast exceeds BVAS accredited voters count (Over-voting)"`.*

---

## 6. Module 4: Adjudication Workflows (11:30 – 12:30)

### 6.1 Workflow A: Approve & Certify (`PUBLISHED`)
Use this **only** when all 4 checks pass 100%:
1. Click the green **`Approve & Certify`** button on the submission card or inside the Inspection Drawer.
2. **What happens immediately:**
   - Status updates to **`PUBLISHED`** (`CERTIFIED` tab).
   - Toast confirmation appears: `✓ Certified & Published: [PU Name]`.
   - The result is saved to **Supabase** (`system_settings` / `results`) and broadcast via **SSE Live Feed**.
   - Within 1–2 seconds, without anyone refreshing their page, the **Situation Room**, **Collation Forms (EC8A–EC8D)**, **LGA Desks**, and **Public Results Page (`/results`)** update their vote totals and coverage percentages.

### 6.2 Workflow B: Reject & Request Clarification (`REJECTED`)
Use this whenever a photo is blurry, figures don't match the paper, stamp is missing, or math fails:
1. Click **`Reject / Request Clarification`**.
2. In the **Rejection Modal**, select one of the **5 Standard Rejection Reasons**:
   - `Form EC8A photograph is blurry or illegible`
   - `Total votes cast exceeds BVAS accredited voters count (Over-voting)`
   - `Candidate tally arithmetic does not sum to valid votes`
   - `Physical Form EC8A sheet lacks required INEC stamp or signature`
   - `Mismatched polling unit delimitation code on physical sheet`
3. In **Reviewer Advice & Correction Instructions**, type a clear, specific instruction for the PU Agent (example: *"You typed 154 for APC, but the Form EC8A photo clearly shows 145. Also retake the photo in brighter light so the bottom stamp is visible."*).
4. Click **`Confirm Rejection & Alert Agent`**.
5. **What happens immediately:**
   - The submission moves to **`REJECTED`** and is quarantined from public totals.
   - A red **Rejection Notice** with your exact reason and instructions appears on the Field Agent's mobile wizard so they can fix and resubmit.

### 6.3 Workflow C: Using the Discrepancy Workspace (`/discrepancies`)
1. Open **`Discrepancy Workspace`** from the left sidebar.
2. When no flagged discrepancies exist, you will see the clean empty state: **`Zero Discrepancy Audits Pending`**.
3. When a submission has `has_mathematical_discrepancy` or `REJECTED` / `CLARIFICATION_REQUIRED`, it appears in the left **Discrepancy Queue**.
4. Click an item to inspect the **Primary Stream** vs **Parallel Audit Desk** breakdown, **BVAS Accredited**, **Total Votes Cast**, and **Inspect Form EC8A**.
5. Choose one of two actions at the bottom right:
   - **`Request Supervisor Clarification`** — Dispatches an urgent `[URGENT CLARIFICATION]` alert into the Comms Hub for the LGA Supervisor.
   - **`Resolve & Certify Result`** — Clears the discrepancy flag and certifies (`PUBLISHED`) the return once verified.

---

## 7. Module 5: Hands-On Live Simulation Lab (12:30 – 01:30)

*Facilitator pairs trainees (or uses two browser tabs side-by-side: Tab 1 = Field Agent `/field-agent`, Tab 2 = Reviewer `/portal` as `REVIEWER`, Tab 3 = Public Results `/results`).*

### Drill 1: Clean Submission → Real-Time Certification (20 mins)
1. **Tab 1 (Field Agent):** Submit a Governorship Form EC8A for a sample PU: `Accredited = 300`, `APM = 120`, `APC = 95`, `PDP = 60`, `Accord = 15`, `Rejected = 10` (`Total Cast = 300 <= 300`).
2. **Tab 2 (Reviewer):** Without refreshing, watch the submission appear in **`PENDING`**. Open it, verify the math (`120+95+60+15+10 = 300`), inspect the photo, and click **`Approve & Certify`**.
3. **Tab 3 (Public `/results`):** Without refreshing, confirm the PU count changes from `0 / 6,289` to `1 / 6,289` and the candidate standings update live.

### Drill 2: Typo & Blurry Photo → Rejection Loop (20 mins)
1. **Tab 1 (Field Agent):** Submit a return where `Total Cast = 310` against `Accredited = 280` (Over-voting!).
2. **Tab 2 (Reviewer):** Observe the discrepancy flag. Open the **Rejection Modal**, select `Total votes cast exceeds BVAS accredited voters count (Over-voting)`, write a clear correction note, and click **`Confirm Rejection & Alert Agent`**.
3. **Tab 1 (Field Agent):** Verify the red rejection banner appears on the agent's screen. Correct the figures and resubmit.
4. **Tab 2 (Reviewer):** Audit the resubmission and certify or escalate.

### Drill 3: Discrepancy Workspace Escalation (20 mins)
1. Open **`Discrepancy Workspace`** (`/discrepancies`).
2. Select a flagged PU, inspect the Form EC8A, click **`Request Supervisor Clarification`**, and verify the urgent message lands in **Comms Hub** (`/messages`).

---

## 8. Module 6: Operational SLAs & Competency Sign-Off (01:30 – 02:00)

### 8.1 Reviewer Service Level Agreements (SLAs)
| Metric | Target |
| :--- | :--- |
| **Time to Audit New `PENDING` Return** | **≤ 4 minutes** from submission |
| **Time to Audit Resubmitted (`CLARIFICATION`) Return** | **≤ 3 minutes** |
| **Over-Voting Escalation** | **Immediate** (never approve over-voting) |
| **Shift Handover** | Clear `PENDING` queue or brief incoming Reviewer on open `DISCREPANCY` items |

### 8.2 Competency Sign-Off Checklist (Pass = 5/5)
- [ ] Can sign into `/portal` as `REVIEWER` and switch between `PENDING`, `DISCREPANCY`, `REJECTED`, and `CERTIFIED`.
- [ ] Can zoom and inspect Form EC8A for PU code, INEC stamp, PO signature, and party scores.
- [ ] Correctly identifies Over-Voting (`Total Cast > BVAS Accredited`) and arithmetic mismatches.
- [ ] Successfully executes **Approve & Certify** and confirms live update on `/results`.
- [ ] Successfully executes **Reject / Request Clarification** with clear agent instructions and tests **Discrepancy Workspace**.
