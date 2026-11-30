# OYO STATE ELECTION MONITORING & VERIFICATION PLATFORM
## Core Team & Master Trainers — 2-Day Comprehensive Training Note (9:00 AM – 2:00 PM Daily)

```
========================================================================================
  DOCUMENT CONTROL
  Target Audience:   Core Operations Team & Master Trainers (Will Train 6,289 PU Agents)
  Duration:          2 Days — 9:00 AM to 2:00 PM Daily (10 Hours Total)
  Scope:             100% Platform Usage & Functionality + PU Agent Training Playbook
  Jurisdiction:      Oyo State (33 LGAs • 351 Wards • 6,289 Polling Units • 18 Elections)
  Demo Switcher:     Available in /portal header (switches between all 5 operational roles)
========================================================================================
```

---

## 1. Purpose of This 2-Day Core Team Training
The Core Team has **two critical responsibilities**:
1. **Master the Entire Platform:** Understand how every portal connects in real time — from the **Polling Unit Agent's phone** → **Ward Supervisor** → **Review Desk & Discrepancy Workspace** → **Situation Room & Collation Forms (EC8A–EC8D)** → **Public Results Portal**.
2. **Train Polling Unit (PU) Agents Effectively:** Most PU Agents are **impatient and semi-digital-literate**, working on budget Android phones under election-day pressure. Core Team trainers must know how to teach the **3-Step Mobile Result Wizard** in plain, jargon-free language without overwhelming them.

---

## 2. Demo & Training Account Reference Table
Use the **Operational Roles & Capabilities (Demo Account Switcher)** in `/portal` (or direct login) during both days of training:

| Role | Persona | Email | Password | Primary Route / Tab |
| :--- | :--- | :--- | :--- | :--- |
| **`FIELD_AGENT`** | Abayomi Balogun | `agent.ibadan@oyomonitor.org` | `FieldAgent2027!` | `/field-agent` (PU Agent Console) |
| **`SUPERVISOR`** | Mrs. Folake Adesina | `sup.ibadan.north@oyomonitor.org` | `OyoSupervisor2027!` | `/portal` → `supervisor` |
| **`REVIEWER`** | Dr. Kehinde Ojo | `reviewer.desk@oyomonitor.org` | `OyoReviewer2027!` | `/portal` → `reviewer-desk` |
| **`OWNER`** (Situation Room) | Engr. Taiwo Adeleke | `situation.room@oyomonitor.org` | `OyoSituation2027!` | `/portal` → `situation-room` |
| **`SUPER_ADMIN`** | Olufunke Williams | `admin@oyomonitor.org` | `OyoAdmin2027!` | `/portal` → `admin` |

> **Important Training Rule:** The platform is in **Zero-Demo Standby Mode**. All election tallies start at `0` (`Awaiting Polling Unit Returns`). Everything you submit during training persists in **Supabase** and updates every open dashboard **live without refreshing the page** via Server-Sent Events (SSE).

---

# DAY 1: PLATFORM ARCHITECTURE, PUBLIC PORTAL & TRAINING PU AGENTS (9:00 AM – 2:00 PM)

## Day 1 Timetable

| Time | Duration | Session | Format |
| :--- | :--- | :--- | :--- |
| **09:00 – 09:45** | 45 mins | **Session 1.1:** System Architecture, 18 Elections, 6,289 PUs & Real-Time Sync | Presentation + Demo |
| **09:45 – 10:30** | 45 mins | **Session 1.2:** Public Portal (`/`, `/results`, `/coverage`) & 3-Tier Drill-Down | Live Walkthrough |
| **10:30 – 10:45** | 15 mins | **Short Break** | Refreshment |
| **10:45 – 12:30** | 105 mins | **Session 1.3:** Polling Unit Agent Portal (`/field-agent`) & 3-Step Mobile Wizard | Deep-Dive + Phone Demo |
| **12:30 – 02:00** | 90 mins | **Session 1.4:** How to Train Semi-Digital-Literate PU Agents + Live Roleplay Lab | Practice Teaching |

---

## Session 1.1: System Architecture & Real-Time Data Flow (09:00 – 09:45)

### 1.1.1 Authentic Oyo State Scale
- **33 Local Government Areas (LGAs)**
- **351 Registration Areas (Wards)**
- **6,289 Authentic INEC Polling Units** (with exact INEC Delimitation Codes, e.g., `30-01-01-001`)
- **18 Tracked Elections** (with official INEC candidate lists for 18+ political parties):
  - **1** Oyo State Governorship Election
  - **3** Senatorial District Elections (Oyo South, Oyo Central, Oyo North)
  - **14** Federal House of Representatives Elections

### 1.1.2 How Data Travels in Real Time
1. **Field Submission (`/field-agent`):** PU Agent snaps Form EC8A and enters votes → saved to **Supabase** & broadcast via `/api/results/live-feed` (SSE). If offline, saved locally and synced when network returns.
2. **Audit Gate (`/portal` → `reviewer-desk`):** Submission lands immediately in the Reviewer's `PENDING` queue. **Raw agent numbers do NOT count as certified until reviewed** (though incoming coverage tracks reporting PUs).
3. **Adjudication:**
   - **Approved (`PUBLISHED`):** Updates Situation Room, Collation Forms (EC8A–EC8D), LGA Desks, and Public `/results` **instantly without page reload**.
   - **Rejected (`REJECTED`):** Returns to the Field Agent's screen with a red correction banner and Reviewer's instructions.
4. **Escalation:** Flagged math errors or over-voting appear in **Discrepancy Workspace (`/discrepancies`)** and **Supervisor Alerts**.

---

## Session 1.2: Public-Facing Platform (`/`, `/results`, `/coverage`) (09:45 – 10:30)

Core Team members must know how to explain the public site to stakeholders, media, and observers:

1. **Landing Page (`/`):**
   - **Hero Live Collation Simulation:** An animated simulation using **neutral placeholder labels (Party A, Party B, Party C, Party D)** to demonstrate how collation works without showing fake results for real parties.
   - **Operating Scale Strip:** `6,289 Polling Units • 351 Wards • 33 LGAs • 3.27M+ Voters`.
   - **Interactive Oyo State Map:** Shows all 33 LGAs. In Standby Mode (`0` returns), LGAs remain neutral (`Awaiting returns`) until real votes arrive.
2. **Live Results Explorer (`/results`):**
   - **Election Discovery Selector:** Switch between Governorship, any of the 3 Senatorial races, or any of the 14 House of Reps races.
   - **Standby Empty State (`PublicDeclarationBanner`):** When `0` PUs have reported, displays **`STANDBY • AWAITING FIELD RETURNS`** (`0` votes, `—` margin, `0.0%` coverage) instead of misleading placeholder winners.
   - **Candidate Standings Table:** Lists all authentic candidates at `0` votes until verified returns arrive.
   - **3-Tier Geographic Drill-Down:** Click any **LGA** → drill into its **Wards** → drill into individual **Polling Units** → inspect the uploaded **Form EC8A** scan and status (`PUBLISHED`, `UNDER_REVIEW`, or `NO_REPORT_RECEIVED`).
3. **Coverage Page (`/coverage`):**
   - Live breakdown of PU coverage (`covered_pus / total_pus`), verified returns, and turnout across all 33 LGAs.

---

## Session 1.3: Polling Unit Agent Portal (`/field-agent`) — Deep Dive (10:45 – 12:30)

This is the **most important section** for training Polling Unit Agents. Walk through every control on a mobile phone screen:

### 1.3.1 Accessing the Portal & Switching Role
- Direct URL: `/field-agent` (or via `/portal` → Demo Account Switcher → **Abayomi Balogun (`FIELD_AGENT`)**).
- Top Bar shows: Assigned Polling Unit name & Delimitation Code, Online/Offline indicator, and **Sync Queue** count.

### 1.3.2 Morning & Station Setup (6:30 AM – 8:30 AM)
1. **Morning Check-In & GPS Geofence:** Agent taps **Check-In**, takes a selfie with the Polling Unit signpost/banner in the background, and confirms GPS status.
2. **6-Point Station Readiness Checklist:** Toggle switches for:
   - BVAS Machine operational & charged
   - Ballot Box emptied in public & sealed
   - Voter Register displayed
   - INEC Staff present
   - Security (Police/NSCDC) present
   - Form EC8A & voting materials available
3. **Incident Reporting & 2-Second SOS Panic Button:**
   - **Report Incident:** Select category (e.g., *BVAS Issue*, *Late Arrival*, *Security Presence*, *Disruption*), severity, short note, and optional photo.
   - **SOS Panic Button:** Hold for 2 seconds in genuine emergencies (violence, ballot snatching, arrest). Triggers an audible alarm in the Supervisor & Situation Room dashboards immediately.

### 1.3.3 The 3-Step Mobile Result Wizard (`PuMobileResultWizard`)
Designed specifically for **impatient, semi-digital-literate agents** on small screens:

#### **STEP 1 OF 3: Snap Stamped Form EC8A Sheet**
- Tap the large **Camera / Upload Form EC8A** button.
- **5 Golden Photo Rules to Teach Agents:**
  1. Place Form EC8A on a flat surface (table or dry floor) in bright daylight.
  2. Fit **all 4 corners** of the sheet inside the screen.
  3. Hold the phone steady for 2 seconds before tapping the shutter (no blur!).
  4. Avoid harsh sun glare or shadow covering the numbers.
  5. Confirm the **INEC Red Stamp** and **Presiding Officer Signature** at the bottom are visible before tapping **Next: Enter Vote Tallies**.

#### **STEP 2 OF 3: Enter Vote Tallies**
- **Box A — BVAS Accredited Voters:** Enter the exact number from the BVAS machine / top of Form EC8A. *(Remind agents: This is the legal ceiling!)*
- **Box B — Big 4 Priority Parties (Large Colour-Coded Cards):**
  The 4 major parties in Oyo State are highlighted right at the top with large touch-friendly inputs/steppers:
  1. **APM** (Allied Peoples Movement) — Blue
  2. **APC** (All Progressives Congress) — Sky Blue
  3. **PDP** (Peoples Democratic Party) — Green
  4. **Accord (`A`)** (Accord Party) — Amber
- **Box C — Other 14 Parties (Collapsed Accordion):**
  - The remaining 14 minor parties are grouped inside a **collapsed accordion pre-filled with `0`**.
  - **Teach agents:** *"If none of the other 14 parties scored any vote at your polling unit, DO NOT open this box — leave it at 0 and save time! Only tap to open it if a minor party scored 1 or more votes."*
- **Box D — Rejected / Invalid Votes:** Enter the exact number of rejected ballots from Form EC8A.

#### **STEP 3 OF 3: Audit Math & Submit**
- The screen automatically calculates:
  - `Total Valid Votes`
  - `Total Votes Cast = Valid Votes + Rejected Votes`
  - `BVAS Accredited Voters`
- **Colour-Coded Feedback:**
  - **Green (`Balanced / Valid`):** `Total Votes Cast <= BVAS Accredited Voters`. Agent taps the large **Submit Form EC8A** button once.
  - **Red (`Over-Voting Warning`):** `Total Votes Cast > BVAS Accredited Voters`. Teach agents to stop and re-check the paper sheet! If they typed a wrong digit, fix it. If the physical INEC sheet itself has over-voting, submit with a note so the Reviewer can quarantine it under Section 51(2).
- **Handling a Reviewer Rejection:** If a Reviewer rejects a submission, a **red Rejection Notice banner** appears at the top of the wizard showing the exact reason and instructions. The agent simply retakes the photo or fixes the number and taps **Submit** again.

---

## Session 1.4: How to Train PU Agents + Live Roleplay Lab (12:30 – 02:00)

### 1.4.1 Teaching Rules for Semi-Digital-Literate Trainees
1. **Never lecture from slides for more than 10 minutes.** Put phones in their hands within 5 minutes.
2. **Use Local Language / Plain English:** Say *"Snap the paper clearly"*, not *"Capture high-resolution cryptographic evidence"*. Say *"Check that people who voted are not more than BVAS"*, not *"Enforce Section 51(2) arithmetic equilibrium"*.
3. **One Step at a Time:** Make the entire room finish **Step 1 (Photo)** together before anyone taps **Step 2 (Numbers)**.
4. **Drill the "Collapsed 14 Parties" Shortcut:** Repeatedly show them they only need to type 4 party boxes + BVAS + Rejected in 95% of polling units, eliminating 14 unnecessary fields.
5. **Practice the 3 Mistakes:**
   - Mistake 1: Blurry photo taken while standing/moving → make them retake it.
   - Mistake 2: Typing `0` for BVAS Accredited or swapping APC/APM rows → make them read their own screen aloud against a printed sample EC8A.
   - Mistake 3: Tapping Submit twice or closing the browser mid-upload → show them the green confirmation toast.

### 1.4.2 Day 1 Practical Roleplay (45 mins)
- Core Team pairs up: **Trainer** vs **Stubborn/Confused PU Agent** (holding a phone with a sample printed Form EC8A).
- Trainer guides the "agent" from login → Check-In → Step 1 Photo → Step 2 Big 4 entry → Step 3 Submit in **under 3 minutes**.

---

# DAY 2: SUPERVISION, REVIEW DESK, SITUATION ROOM, COLLATION & ADMIN (9:00 AM – 2:00 PM)

## Day 2 Timetable

| Time | Duration | Session | Format |
| :--- | :--- | :--- | :--- |
| **09:00 – 10:15** | 75 mins | **Session 2.1:** Ward & LGA Supervision (`/supervisor`, `/lga-desks`, `/incidents`, `/messages`) | Live Walkthrough |
| **10:15 – 11:15** | 60 mins | **Session 2.2:** Review Desk & Discrepancy Workspace (`/reviewer-desk`, `/discrepancies`) | Live Walkthrough |
| **11:15 – 11:30** | 15 mins | **Short Break** | Refreshment |
| **11:30 – 12:45** | 75 mins | **Session 2.3:** Situation Room, Sidebar Election Channels, Collation (EC8A–EC8D) & Admin | Live Walkthrough |
| **12:45 – 02:00** | 75 mins | **Session 2.4:** Full End-to-End Election Day Stress-Test & Core Team Certification | Live Simulation |

---

## Session 2.1: Ward & LGA Supervision (09:00 – 10:15)

Switch in `/portal` to **`SUPERVISOR`** (*Mrs. Folake Adesina*, `sup.ibadan.north@oyomonitor.org`):

1. **Field Team Roster (`/supervisor`):**
   - View all assigned PU agents in your LGA/Ward, their check-in status, GPS geofence status, and battery/connectivity telemetry.
   - Identify silent/unreported polling units early (before 9:00 AM) and call or message the agent directly.
2. **Agent Direct Comms (`/messages`):**
   - Send one-to-one messages or ward-wide operational bulletins.
   - Receive `[URGENT CLARIFICATION]` alerts automatically when Reviewers flag discrepancies.
3. **My Desk / LGA Desks (`/lga-desks`):**
   - Live table (and mobile accordion cards) of all **33 LGAs** computed dynamically from submitted returns:
     - `PU Coverage %` (`covered_pus / total_pus`)
     - `Active Field Agents`
     - `Verified Results` (`of received`)
     - `Turnout Est.`
     - `Status` badge (`Operational`, `Review`, `SOS Alert`)
   - Click any LGA row to open the **LGA Operational Profile** drawer.
4. **Incidents & SOS Stream (`/incidents`):**
   - Triage incoming field incidents by severity (`CRITICAL`, `MEDIUM`, `LOW`).
   - **60-Second SOS Protocol:** When an agent holds the SOS button, an alarm triggers. Supervisor must acknowledge immediately, contact the agent/security desk, and escalate to Situation Room if unresolved.

---

## Session 2.2: Review Desk & Discrepancy Workspace (10:15 – 11:15)

Switch in `/portal` to **`REVIEWER`** (*Dr. Kehinde Ojo*, `reviewer.desk@oyomonitor.org`):

1. **Review Desk (`/reviewer-desk`):**
   - Filter tabs: `ALL`, `PENDING`, `DISCREPANCY`, `REJECTED`, `CERTIFIED`.
   - Click **Inspect** on any `PENDING` return to zoom into the Form EC8A photograph and compare line-by-line against digital entries.
   - **Approve & Certify:** Publishes the return (`PUBLISHED`) live to Supabase, Situation Room, and `/results`.
   - **Reject / Request Clarification:** Pick from the 5 standard rejection reasons + write clear advice → bounces back to the PU Agent's mobile wizard.
2. **Discrepancy Workspace (`/discrepancies`):**
   - Displays `Zero Discrepancy Audits Pending` when all math balances.
   - When flagged returns exist, displays side-by-side comparison cards with **`Request Supervisor Clarification`** and **`Resolve & Certify Result`**.
3. **Certified Returns (`/evidence`):**
   - Read-only evidence archive of published Form EC8A sheets.

---

## Session 2.3: Situation Room, Election Channels, Collation & Admin (11:30 – 12:45)

### 2.3.1 Situation Room Command Matrix (`OWNER`)
Switch in `/portal` to **`OWNER`** (*Engr. Taiwo Adeleke*, `situation.room@oyomonitor.org`).

Look at the **Left Sidebar — `ELECTION RESULTS CHANNELS`**:
Clicking an Election Channel in the sidebar directly switches the active election view across the Situation Room:
1. **`Gubernatorial Results`** (`EC8D` badge) — Statewide 33 LGAs.
2. **`Senatorial Districts`** (`3 Dist` badge) — Switch between *Oyo South*, *Oyo Central*, *Oyo North*.
3. **`House of Representatives`** (`14 FCs` badge) — Switch between all 14 Federal Constituencies.
4. **`State House of Assembly`** (`32 SCs` badge).
5. **Geographic Results:** `Local Government Desks` (`33 LGAs`) & `Spatial Results Cartography` (`map`).

> **Training Note:** Election switching is done **from the Sidebar Election Channels menu** — not from a duplicate switcher on the main canvas.

### 2.3.2 Statutory Collation Forms (`EC8A` → `EC8B` → `EC8C` → `EC8D`)
Inside the Situation Room, demonstrate how votes roll up automatically from certified returns:
- **Form EC8A View:** Individual Polling Unit returns & party scores.
- **Form EC8B View:** Ward-level collation aggregating all PUs in a Ward.
- **Form EC8C View:** LGA-level collation aggregating all Wards in an LGA.
- **Form EC8D View:** State-level Final Summary across all 33 LGAs with **Candidate Bar Graph** and margin of victory.

### 2.3.3 System Master Data & Admin Controls (`SUPER_ADMIN`)
Switch in `/portal` to **`SUPER_ADMIN`** (*Olufunke Williams*, `admin@oyomonitor.org`) and open **`System Master Data & CMS`** (`/admin`):
- **Elections & Candidate Management:** View the 18 elections and 205+ candidates; manage election dates and active status.
- **Declaration Controls:**
  - Explain the 4 statutory banner states on `/results`:
    1. `Awaiting Polling Unit Returns` (0 returns)
    2. `Leading` / `Race in Progress` (partial returns)
    3. `Projected Winner` (lead margin exceeds remaining unreturned votes)
    4. `Won (Awaiting Declaration)` (100% PUs returned) → Admin clicks **Declare Winner** → `Officially Declared Winner`.
- **CMS & Announcements:** Update live public ticker/announcements when needed (keep strictly neutral).
- **Geography:** Master registry of 33 LGAs, 351 Wards, 6,289 Polling Units.

---

## Session 2.4: End-to-End Election Day Stress-Test & Certification (12:45 – 02:00)

Run a complete 4-browser-tab live exercise across the whole Core Team:
- **Tab 1:** `/field-agent` (PU Agent)
- **Tab 2:** `/portal` (`SUPERVISOR`)
- **Tab 3:** `/portal` (`REVIEWER`)
- **Tab 4:** `/portal` (`OWNER` — Situation Room) + **Tab 5:** `/results` (Public)

### Stress-Test Sequence (45 mins)
1. **Clean Upload:** PU Agent completes Steps 1–3 for a Governorship PU → Reviewer certifies it → Team verifies **zero-refresh live update** on Situation Room (EC8A–EC8D), LGA Desks, and Public `/results`.
2. **Error & Rejection Loop:** PU Agent submits an over-voting sheet → Reviewer rejects it with instructions → PU Agent sees red rejection notice, corrects the typo, and resubmits → Reviewer certifies.
3. **Election Channel Switch:** In Situation Room, use Sidebar **`ELECTION RESULTS CHANNELS`** to switch from Gubernatorial → Senatorial → House of Reps and verify each displays its own constituency scope and candidate list.
4. **Incident & SOS:** PU Agent triggers a critical incident / SOS → Supervisor triages in `/incidents` and messages agent in `/messages`.

### Core Team Readiness Sign-Off (30 mins)
Every Core Team member must pass all 6 checks before leading PU Agent trainings:
- [ ] Can switch cleanly between all 5 roles in the `/portal` Demo Account Switcher.
- [ ] Can coach a first-time smartphone user through the **3-Step Mobile Wizard** (`Photo` → `Big 4 + Collapsed 14` → `Math Audit & Send`) in under 3 minutes.
- [ ] Can switch **Election Channels** from the Sidebar and explain **EC8A → EC8B → EC8C → EC8D** collation.
- [ ] Can demonstrate the **Reviewer Approval & Rejection loop** live without refreshing the browser.
- [ ] Can triage an **SOS / Critical Incident** as Supervisor and view live **LGA Desk** metrics.
- [ ] Understands the **Zero-Demo Standby State** and can explain why `0` returns show `Standby Mode` instead of fake numbers.
