# OYO STATE ELECTION MONITORING & VERIFICATION PLATFORM
## Training of Trainers (ToT) Master Curriculum & Facilitator Handbook
**A Complete Step-by-Step "Dummy Guide" for Facilitators Training All Operational Roles (Except Super Admin)**

---

```
========================================================================================
                             DOCUMENT CONTROL & METADATA
========================================================================================
 Document Reference:   OEM-TOT-FACILITATOR-2027-V3.0
 Security Level:       OFFICIAL MASTER INSTRUCTIONAL CURRICULUM
 Effective Date:       March 2027 General Elections
 Jurisdiction:         Oyo State (33 LGAs • 351 Wards • 6,104 Polling Units)
 Target Roles:         Master Trainers, Zonal Facilitators, LGA Lead Instructors
 Accounts Trained:     1. FIELD_AGENT (Polling Unit Agent)
                       2. SUPERVISOR (Ward Supervisor)
                       3. LGA_DESK (LGA Collation Officer)
                       4. REVIEWER (State Verification Desk Officer)
                       5. SITUATION_ROOM & COMMS (Crisis Analysts)
                       6. PUBLIC (Civic Observers & Media)
                       [SUPER ADMIN STRICTLY EXCLUDED FROM OPERATIONAL CURRICULUM]
 Governing Statute:    Electoral Act 2022 (Sections 47, 50, 51, 60, 62 & 64)
                       INEC Regulations and Guidelines for Elections 2023
 Approved By:          State Situation Room Technical Directorate & Master Training Panel
 Version History:      v1.0 (Initial Draft) | v2.1 (Role Outlines) | v3.0 (Exhaustive Dummy Guide)
========================================================================================
```

---

## Document Control & Revision History

| Version | Release Date | Primary Author | Summary of Changes | Sign-Off Authority |
| :--- | :--- | :--- | :--- | :--- |
| **1.0** | Oct 11, 2026 | Training Panel | Initial training syllabus outline | State Lead Facilitator |
| **2.0** | Oct 15, 2026 | Technical Operations | Addition of simulation drills and lab setups | Training Directorate |
| **2.1** | Oct 20, 2026 | UX Team | UI feature maps and pointer references | Systems Lead |
| **3.0** | Oct 20, 2026 | Joint Directorate | Complete beginner-proof dummy guide for naive trainers, button breakdowns & TOC | Joint Master Panel |

---

## Table of Contents

1. **Glossary of Election & Platform Terms for Facilitators**
2. **Module 1: Orientation for New Trainers & The Oyo State Digital Ecosystem**
   - 1.1 Why This Platform Exists: Civilian Verification & Legal Evidence
   - 1.2 The 4-Tier Election Data Flow Architecture
   - 1.3 Pedagogical Model: Explain $\rightarrow$ Demonstrate $\rightarrow$ Simulate $\rightarrow$ Stress-Test
   - 1.4 Two-Day Comprehensive Facilitator Workshop Timetable
3. **Module 2: Role 1 — Polling Unit Field Agent (`FIELD_AGENT`) Step-by-Step Training**
   - 2.1 Visual Screen Anatomy & Feature Breakdown (`/field-agent`)
   - 2.2 Verbatim Trainer Demonstration Script: Morning Check-In & Geofence
   - 2.3 Teaching the 6-Point Station Readiness Checklist
   - 2.4 Teaching the 5 Sacred Rules of Form EC8A Photography
   - 2.5 Teaching Real-Time Mathematical Reconciliation
   - 2.6 The Offline Airplane Mode Synchronization Drill
4. **Module 3: Role 2 — Ward Supervisor (`SUPERVISOR`) Step-by-Step Training**
   - 3.1 Visual Screen Anatomy & Feature Breakdown (`/supervisors`)
   - 3.2 07:30 AM Roster Audit: Green, Amber, Red Status Cards
   - 3.3 Direct Phone & Chat Intervention Controls
   - 3.4 Standby Relief Agent Reassignment Modal
   - 3.5 Comms Broadcast Channel (`/comms`)
5. **Module 4: Role 3 — LGA Collation Desk Officer (`LGA_DESK`) Step-by-Step Training**
   - 4.1 Visual Screen Anatomy & Feature Breakdown (`/lga-desks`)
   - 4.2 Reconciling Form EC8B Declared Ward Totals vs Aggregated Form EC8A Sums
   - 4.3 Triggering the Collation Hold Discrepancy Flag ($>0.5\%$ Variance)
   - 4.4 Formal LGA Audit Statement Submission
6. **Module 5: Role 4 — State Verification Officer / Reviewer (`REVIEWER`) Step-by-Step Training**
   - 5.1 Visual Screen Anatomy & Feature Breakdown (`/verification`)
   - 5.2 Operating the High-Resolution Forensic Drawer Controls (Zoom, Pan, Rotate, Invert)
   - 5.3 Executing the 4-Point Forensic Document Audit
   - 5.4 The "Audit Override" Numerical Correction Workflow
   - 5.5 Statutory Over-Voting Quarantine (Section 51 Protocol)
7. **Module 6: Role 5 — Situation Room Analyst & Comms Officer (`SITUATION_ROOM` / `COMMS`)**
   - 6.1 Visual Screen Anatomy & Feature Breakdown (`/situation-room` & `/comms`)
   - 6.2 Monitoring 33 LGA Heatmap Velocities & Turnout Trajectories
   - 6.3 The 60-Second SOS Emergency Response Dispatch Protocol
   - 6.4 Comms Public Advisory Dispatch Composer
8. **Module 7: Role 6 — Public Civic Observer (`PUBLIC`) Step-by-Step Training**
   - 7.1 Visual Screen Anatomy & Feature Breakdown (`/` & `/results`)
   - 7.2 Guiding Citizens & Media Through the Interactive 33 LGA Map
   - 7.3 Explaining Verification Badges: `ORGANISATION_VERIFIED`, `UNDER_REVIEW`, `DISCREPANCY_FLAGGED`
   - 7.4 Public Inspection of Certified Form EC8A Scans
9. **Module 8: Three Mandatory Hands-On Classroom Simulation Drills**
   - 8.1 Simulation Drill 1: The Blurry Image & Mathematical Discrepancy Roleplay
   - 8.2 Simulation Drill 2: Total Network Blackout & Airplane Mode Sync Drill
   - 8.3 Simulation Drill 3: Critical SOS Armed Thuggery Alert & 60-Second Dispatch
10. **Module 9: Facilitator Troubleshooting & Classroom Management FAQs**
11. **Module 10: Trainee Evaluation Rubric & 10-Point Master Certification Sheet**

---

## 1. Glossary of Election & Platform Terms for Facilitators

* **BVAS:** Bimodal Voter Accreditation System. Biometric handheld device used by INEC to accredit voters. Its recorded accreditation number is the legal ceiling for valid votes.
* **Form EC8A:** The primary polling unit result sheet completed and signed by the Presiding Officer (PO) and endorsed by party agents.
* **Form EC8B:** The ward-level collation result sheet summarizing all polling unit returns within that registration area.
* **PWA (Progressive Web App):** Web software installed directly on mobile browsers (Chrome/Safari) without an app store, retaining full offline data persistence.
* **IndexedDB:** An encrypted, high-capacity local database inside smartphones that stores election returns and images when cellular networks are down.
* **Geofence:** A virtual 250-meter geographic boundary around statutory polling unit coordinates used to authenticate agent presence.
* **Over-Voting:** Under Section 51(2) of the Electoral Act 2022, over-voting occurs whenever Total Votes Cast strictly exceeds Accredited Voters. The polling unit result must be voided.
* **Audit Override:** A forensic review tool enabling verified reviewers to correct clerical transposition typos with mandatory audit justification notes.
* **Quarantine:** The isolation of a disputed or mathematically impossible return from public dashboards.
* **SLA (Service Level Agreement):** The maximum allowable response time for critical actions (e.g., 60 seconds for SOS alerts, 4 minutes for new result audits).

---

## 2. Module 1: Orientation for New Trainers & The Oyo State Digital Ecosystem

![Oyo State LGAs Map](/images/manuals/Oyo State LG map.png)
*Figure 1.0: Geographic deployment grid across Oyo State's 33 Local Government Areas.*

### 1.1 Why This Platform Exists
As a Master Facilitator, you must convey the fundamental purpose of this platform:
* **Civilian Oversight & Transparency:** In past elections, results announced at collation centers sometimes differed from the numbers announced at polling units.
* **Tamper-Proof Evidence Creation:** By photographing Form EC8A immediately after counting and capturing GPS-tagged selfies, field agents create an immutable evidence trail.
* **Statutory Compliance:** Results are cross-examined against Sections 47, 51, 60, and 62 of the Electoral Act 2022 before any public publication.

### 1.2 The 4-Tier Data Flow Architecture

```mermaid
graph TD
    A[Tier 1: Polling Unit Field Agent] -->|Form EC8A Photo & Numbers| B[Tier 2: Ward Supervisor & Comms]
    B -->|Ward Aggregation & Incident Escalation| C[Tier 3: LGA Collation Desk & Verification Reviewers]
    C -->|Math Audit, Forensic Check & SHA-256 Signature| D[Tier 4: State Situation Room & Public Maps]
```

1. **Tier 1 (Field):** 6,104 Polling Unit Agents enter vote tallies, photograph Form EC8A, and record incidents.
2. **Tier 2 (Ward):** 351 Ward Supervisors monitor agent check-ins, intervene on delays, and manage comms.
3. **Tier 3 (Audit):** 33 LGA Desks and Verification Reviewers perform 4-point forensic checks and math balance audits.
4. **Tier 4 (Macro):** Situation Room monitors macro state heatmaps and broadcasts verified results to the public.

---

## 3. Module 2: Role 1 — Polling Unit Field Agent (`FIELD_AGENT`) Step-by-Step Training

**Target Account:** `FIELD_AGENT` (`/field-agent`)  
**Trainer Mandate:** Train first-time agents to operate mobile PWA, input figures accurately, take sharp photos, and manage offline sync.

![Field Agent Mobile Interface](/images/manuals/screen_field_agent.png)
*Figure 2.0: Polling Unit Field Agent Mobile Interface.*

```
AGENT UI WALKTHROUGH FOR TRAINERS:
[Pointer A] Top Connectivity Banner: Show trainees the 'Sync Now' button and pending count.
[Pointer B] Morning Check-In: Teach the selfie capture angle with PU signpost in background.
[Pointer C] Station Readiness: Walk through the 6 checklist items (BVAS, Ballot box, Register, Staff, Police, EC8A).
[Pointer D] Results Tab: Demonstrate arithmetic auto-checking (Total Cast == Valid + Rejected).
[Pointer E] Camera Capture: Train the 4-corner guide frame and angled flashlight method.
[Pointer F] SOS Button: Demonstrate the 2-second hold-down interaction.
```

### 2.1 Verbatim Trainer Demonstration Script: Morning Check-In
> *"Welcome, agents. Today you represent the integrity of Oyo State. Pick up your smartphones. Open Chrome or Safari and enter the web address. Look at the top bar. You see the blue button: 'Capture Morning Check-In Selfie'. When you arrive at 06:30 AM, stand where the school signpost or INEC polling unit banner is behind you. Hold your phone at eye level. Tap the blue button. Capture your face and the banner. Tap 'Confirm & Check In'. Notice the green badge: 'GEOFENCE VERIFIED'. If your badge is red, you are standing more than 250 meters away from your polling station. Move closer and retake."*

### 2.2 Teaching the 6-Point Station Readiness Checklist
Have every trainee open their mobile workspace and toggle each switch:
1. **BVAS Machine:** Powers on, battery $>80\%$, correct PU name displayed.
2. **Ballot Box:** Emptied in public view before voting, properly sealed.
3. **Voter Register:** Official printed register of voters present.
4. **INEC Staff:** Presiding Officer (PO) and 3 Assistant Presiding Officers (APOs) present.
5. **Security Presence:** Police or NSCDC officers stationed.
6. **Form EC8A Sheet:** Blank, unstamped original carbonless sheets confirmed.

### 2.3 Teaching the 5 Sacred Rules of Form EC8A Photography
Trainers must write these 5 rules on the blackboard and demonstrate them:
* **Rule 1 — Clean the Camera Lens:** Clean lens with a cotton cloth.
* **Rule 2 — Four-Corner Alignment:** All 4 corners of Form EC8A must touch the screen guide boundaries.
* **Rule 3 — 45-Degree Anti-Glare Angle:** Angle flashlight slightly from the side to avoid blinding flash reflections.
* **Rule 4 — Steady Breathing:** Hold breath for 1 second when pressing the shutter button.
* **Rule 5 — Instant Quality Preview:** Zoom into photo preview. If the official red INEC stamp or party scores are blurry, retake immediately.

---

## 4. Module 3: Role 2 — Ward Supervisor (`SUPERVISOR`) Step-by-Step Training

**Target Account:** `SUPERVISOR` (`/supervisors`)  
**Trainer Mandate:** Train Ward Supervisors to manage 10–25 Polling Unit Field Agents across their assigned ward.

![Supervisor Console](/images/manuals/screen_supervisors.png)
*Figure 3.0: Ward Supervisor Command Portal.*

```
SUPERVISOR UI WALKTHROUGH FOR TRAINERS:
[Pointer 1] Ward Metrics Ribbon: Total Assigned PUs, Checked-In Count, Missing/Delayed, and Incidents.
[Pointer 2] Check-In Roster: Color-coded cards: Green (Checked In), Amber (Pending), Red (Missing).
[Pointer 3] Quick Action Icons: Direct phone call button and instant direct chat button for each agent.
[Pointer 4] Reassign Polling Unit: Modal to assign a standby relief agent to an offline PU.
[Pointer 5] Comms Broadcast Composer: Broadcast ward-wide notices to all agents in the ward.
```

### 3.1 Supervisor Action Procedures
1. **07:30 AM Roster Audit:**
   - **Green Card:** Agent checked in, GPS $<250$m, selfie verified.
   - **Amber Card:** Agent logged in but selfie pending.
   - **Red Card:** Agent absent / phone offline past 07:30 AM.
2. **Direct Intervention [Pointer 3]:** Click the blue phone icon to initiate direct phone call.
3. **Standby Reassignment Protocol [Pointer 4]:** If an agent is unreachable by 07:45 AM:
   - Click **Reassign Polling Unit**.
   - Select certified relief agent from ward pool.
   - Click **Confirm Reassignment**.
4. **Comms Broadcast [Pointer 5]:** Use `/comms` to broadcast ward-wide updates (e.g. *"Heavy rain in Ward 03. Voting moved to covered school hallway"*).

---

## 5. Module 4: Role 3 — LGA Collation Desk Officer (`LGA_DESK`) Step-by-Step Training

**Target Account:** `LGA_DESK` / `SUPERVISOR` (`/lga-desks`)  
**Trainer Mandate:** Train desk officers to aggregate, audit, and reconcile election returns across all wards in one of Oyo State's 33 LGAs.

![LGA Collation Desks](/images/manuals/screen_lgadesks.png)
*Figure 4.0: LGA Collation Desk Operations Console.*

```
LGA DESK UI WALKTHROUGH FOR TRAINERS:
[Pointer A] LGA Selector & Filter: Dropdown to select assigned LGA (e.g. Ibadan North, Ogbomoso North).
[Pointer B] LGA Summary Progress Bar: Total reporting PUs vs total registered units in LGA.
[Pointer C] Ward Collation Grid: Ward-by-ward breakdown of declared Form EC8B vs sum of Form EC8A.
[Pointer D] Discrepancy Threshold Badge: Red flag triggered if variance exceeds 0.5%.
[Pointer E] Delimitation Map: Interactive boundary map to resolve contiguous ward disputes.
[Pointer F] LGA Sign-off Statement: Formal sign-off transmitting verified LGA total to Situation Room.
```

### 4.1 Reconciling Form EC8B vs Form EC8A
1. Select assigned LGA from the dropdown **[Pointer A]**.
2. When a Ward Collation Officer declares Form EC8B:
   - Compare the declared ward sum against the platform's independent aggregation of verified Form EC8A returns **[Pointer C]**.
   - If variance $> 0.5\%$: click the red **"Collation Hold Flag"** button **[Pointer D]** and request physical cross-check of PU stubs.
3. When all wards report clean totals, click **"Submit LGA Collation Statement"** **[Pointer F]**.

---

## 6. Module 5: Role 4 — State Verification Officer / Reviewer (`REVIEWER`) Step-by-Step Training

**Target Account:** `REVIEWER` (`/verification`)  
**Trainer Mandate:** Train verification analysts to conduct rigorous forensic audits of uploaded Form EC8A sheets.

![Verification Review Desk](/images/manuals/screen_verification.png)
*Figure 5.0: Verification Officer High-Resolution Inspection Drawer.*

```
REVIEWER UI WALKTHROUGH FOR TRAINERS:
[Pointer 1] Review Desk Tabs: ALL | NEW | REVIEW | CLARIFICATION | APPROVED.
[Pointer 2] Inspection Drawer: Document viewer with Zoom (up to 500%), Pan, Rotate, and Invert Contrast.
[Pointer 3] Morning & Evening Selfie Panel: Facial matching and environment verification.
[Pointer 4] Geofence Proximity Badge: Computed distance (<250m = Green, >250m = Amber/Red).
[Pointer 5] Four Statutory Math Formulas: Live auto-checker for over-voting and summation balance.
[Pointer 6] Audit Override Field: Form field to correct clerical typos with mandatory explanation note.
[Pointer 7] Action Buttons: 'Approve & Certify' | 'Request Clarification' | 'Flag Discrepancy & Quarantine'.
```

### 5.1 The 4-Point Forensic Document Audit
1. **Header & Delimitation:** Confirm State 30 (Oyo), correct LGA, Ward, and PU code.
2. **Stamps & Endorsements:** Confirm official INEC red ink stamp with date, PO signature, and $\ge 2$ party agent signatures.
3. **Four Statutory Math Formulas:**
   - Rule 1: $\text{Accredited Voters} \le \text{Registered Voters}$
   - Rule 2: $\text{Total Votes Cast} = \text{Valid Votes} + \text{Rejected Ballots}$
   - Rule 3: $\text{Total Votes Cast} \le \text{Accredited Voters}$ **(Over-Voting Prohibition)**
   - Rule 4: $\sum \text{Party Votes} = \text{Total Valid Votes}$
4. **Audit Override:** If agent typed `145` but Form EC8A clearly reads `154`, enter `154` in Override field, type: *"Clerical typo corrected to match Form EC8A row 3"*, and save.

---

## 7. Module 6: Role 5 — Situation Room Analyst & Comms Officer (`SITUATION_ROOM` / `COMMS`)

**Target Account:** `SITUATION_ROOM` / `COMMS` (`/situation-room` & `/comms`)  
**Trainer Mandate:** Train central situation room staff to monitor macro heatmaps, coordinate emergency response, and broadcast verified advisories.

![Situation Room Command Console](/images/manuals/screen_situation_room.png)
*Figure 6.0: State Situation Room Command & Intelligence Center.*

```
SITUATION ROOM UI WALKTHROUGH FOR TRAINERS:
[Pointer A] State Coverage Heatmap: Live geographic progress across Oyo South, Oyo Central, and Oyo North.
[Pointer B] Macro Metrics Strip: Reporting PUs %, Form EC8A Verified %, Active Incidents, and Quarantined.
[Pointer C] Emergency SOS Banner: Flashing red alert displaying PU name, coordinates, and dispatch timer.
[Pointer D] Turnout Velocity Graph: Voter turnout trajectory plotted against historical voter turnout curves.
[Pointer E] Comms Advisory Broadcaster: Secure channel to release authenticated press and observer briefs.
```

### 6.1 The 60-Second SOS Emergency Response Dispatch Protocol
* When a red flashing SOS alert appears **[Pointer C]**:
  1. The trainee must click **"Acknowledge & Trigger Rapid Response"** within **60 seconds**.
  2. The system automatically relays the polling unit coordinates, agent phone number, and incident type to Police and NSCDC command liaisons stationed in the Situation Room.
  3. Trainee monitors dispatch timer and records security intervention unit arrival.

---

## 8. Module 7: Role 6 — Public Civic Observer (`PUBLIC`) Step-by-Step Training

**Target Account:** `PUBLIC` (`/` & `/results`)  
**Trainer Mandate:** Teach facilitators how citizens, media, and foreign observers interact with public election transparency portals.

![Public Transparency Portal](/images/manuals/screen_discrepancies.png)
*Figure 7.0: Public Transparency & Discrepancy Observation Interface.*

```
PUBLIC PORTAL UI WALKTHROUGH FOR TRAINERS:
[Pointer 1] Interactive 33 LGA Map: Hover to inspect reporting percentage and candidate leader per LGA.
[Pointer 2] Certified Results Explorer: Drill down from LGA -> Ward -> Polling Unit.
[Pointer 3] High-Resolution Form EC8A Viewer: Public can inspect the original scanned result sheet.
[Pointer 4] Cryptographic Verification Badges: ORGANISATION_VERIFIED | UNDER_REVIEW | DISCREPANCY_FLAGGED.
[Pointer 5] Methodology & Audit Trail: Public transparency explaining cryptographic hash ledger.
```

### 7.1 Demonstrating Verification Badges to the Public
* **Green Badge (`ORGANISATION_VERIFIED`):** Passed 4-point forensic check and all 4 arithmetic equations.
* **Amber Badge (`UNDER_REVIEW`):** Image received; undergoing secondary review or clarification.
* **Red Badge (`DISCREPANCY_FLAGGED`):** Quarantined due to arithmetic mismatch or over-voting.

---

## 9. Module 8: Three Mandatory Hands-On Classroom Simulation Drills

Facilitators must execute these three live practical simulation drills during the workshop:

### 8.1 Simulation Drill 1: The Blurry Image & Mathematical Discrepancy Roleplay
* **Scenario:** Field Agent trainee submits an unreadable Form EC8A photo where APC has `210` votes, PDP has `180` votes, but Valid Votes is recorded as `350` ($210 + 180 = 390$!).
* **Execution:**
  1. Field Agent trainee observes the red math alert banner on mobile.
  2. Reviewer trainee identifies DISC-02, rejects the submission, and dispatches a **"Request Clarification"** note.
  3. Field Agent trainee receives notification, corrects the typed numbers, and re-submits a crisp photo.

### 8.2 Simulation Drill 2: Total Network Blackout & Airplane Mode Sync Drill
* **Scenario:** Trainees simulate a complete telecommunications failure at 05:00 PM.
* **Execution:**
  1. Trainees enable **Airplane Mode** on their smartphones.
  2. Trainees enter mock election figures and tap **"Submit Verified Results"**.
  3. Trainees verify that data is saved safely in IndexedDB with a yellow **"QUEUED OFFLINE"** badge.
  4. Trainees disable Airplane Mode and observe automatic background upload to green **"SYNCED"**.

### 8.3 Simulation Drill 3: Critical SOS Armed Thuggery Alert & 60-Second Dispatch
* **Scenario:** Field Agent triggers mock SOS button at 11:30 AM in Afijio LGA.
* **Execution:**
  1. Situation Room trainee observes the flashing red emergency banner with exact GPS coordinates.
  2. Trainee clicks **"Acknowledge & Trigger Rapid Response"** within 60 seconds.
  3. Ward Supervisor receives dispatch notification and reroutes a relief agent to cover the station.

---

## 10. Module 9: Facilitator Troubleshooting & Classroom Management FAQs

* **Q: What if trainees accidentally deny Camera or GPS permissions on their phones?**  
  *A:* Guide them to Phone Settings $\rightarrow$ Apps $\rightarrow$ Chrome/Safari $\rightarrow$ Permissions $\rightarrow$ Enable Camera and Location (High Accuracy).
* **Q: What if the training venue Wi-Fi becomes sluggish?**  
  *A:* Remind trainees that the app is a PWA designed to work offline. Have them test the Airplane Mode offline submission feature.
* **Q: What if a trainee fails the arithmetic balance test?**  
  *A:* Seat them with an assistant trainer for 15 minutes of one-on-one reconciliation practice using sample paper Form EC8A sheets.

---

## 11. Module 10: Trainee Evaluation Rubric & 10-Point Master Certification Sheet

Every participant must achieve **10 out of 10 PASS ratings** to receive their official election accreditation credential:

| # | Competency Item | Standard for Certification | Pass / Fail |
| :---: | :--- | :--- | :---: |
| **1** | **PWA Installation & Permissions** | Successfully installs app on home screen; grants Camera and GPS | [ ] PASS |
| **2** | **Morning Check-In & Geofence** | Captures check-in selfie meeting $<250$m geofence compliance | [ ] PASS |
| **3** | **Station Readiness Audit** | Correctly audits and toggles all 6 polling station readiness items | [ ] PASS |
| **4** | **Arithmetic Reconciliation** | Demonstrates $\text{Valid} + \text{Rejected} = \text{Total Cast} \le \text{Accredited}$ | [ ] PASS |
| **5** | **Form EC8A Photography** | Captures Form EC8A adhering to all 5 sacred photography rules | [ ] PASS |
| **6** | **Offline Queue Persistence** | Successfully executes Airplane Mode offline queue and background sync | [ ] PASS |
| **7** | **Emergency SOS Protocol** | Demonstrates 2-second hold-down trigger and 60-second dispatch response | [ ] PASS |
| **8** | **Forensic Document Audit** | Reviewer identifies unendorsed alterations and over-voting under Section 51 | [ ] PASS |
| **9** | **Supervisor Roster Tracking** | Supervisor identifies delayed/missing units and executes relief reassignment | [ ] PASS |
| **10**| **Non-Partisan Code of Conduct** | Signs the Oyo Civil Society Observer Impartiality & Confidentiality Pledge | [ ] PASS |

---
*End of Training of Trainers Master Facilitator Manual OEM-TOT-FACILITATOR-2027-V3.0*
