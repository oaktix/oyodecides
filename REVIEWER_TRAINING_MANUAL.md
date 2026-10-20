# OYO STATE ELECTION MONITORING & VERIFICATION PLATFORM
## Verification Officer & Review Desk Master Operational Manual
**A Complete Step-by-Step "Dummy Guide" for Forensic Result Auditing & Discrepancy Adjudication**

---

```
========================================================================================
                             DOCUMENT CONTROL & METADATA
========================================================================================
 Document Reference:   OEM-SOP-REV-2027-V3.0
 Security Level:       CONFIDENTIAL • SITUATION ROOM & REVIEW DESK ONLY
 Effective Date:       March 2027 General Elections
 Jurisdiction:         Oyo State (33 LGAs • 351 Wards • 6,104 Polling Units)
 Target Roles:         Verification Officers, Review Desk Analysts, Legal Audit Officers
 Governing Statute:    Electoral Act 2022 (Sections 47, 51, 60, 62 & 64)
                       INEC Regulations and Guidelines for Elections 2023
 Approved By:          State Situation Room Technical Directorate & Legal Advisory Desk
 Version History:      v1.0 (Initial Draft) | v2.1 (Feature Maps) | v3.0 (Exhaustive Dummy Guide)
========================================================================================
```

---

## Document Control & Revision History

| Version | Release Date | Primary Author | Summary of Changes | Sign-Off Authority |
| :--- | :--- | :--- | :--- | :--- |
| **1.0** | Oct 11, 2026 | Technical Operations | Initial operational requirements | Director of Operations |
| **2.0** | Oct 15, 2026 | Legal Audit Team | Integration of Electoral Act 2022 clauses | Lead Legal Counsel |
| **2.1** | Oct 20, 2026 | Systems Architecture | Visual UI feature mappings added | Systems Lead |
| **3.0** | Oct 20, 2026 | Training Directorate | Complete beginner-proof dummy guide, button breakdowns & TOC | Joint Directorate |

---

## Table of Contents

1. **Glossary of Election & Platform Terms**
2. **Module 1: Orientation, Mandate & The Neutrality Doctrine**
   - 1.1 Who is a Verification Officer?
   - 1.2 The Evidence-First Doctrine & Impartiality Oath
   - 1.3 Legal Framework: Electoral Act 2022 Sections 47, 51, 60, 62 & 64
3. **Module 2: System Access, Authentication & Navigation Anatomy**
   - 2.1 Accessing the Reviewer Portal (`/portal` & `/verification`)
   - 2.2 Dashboard Visual Anatomy & Component Breakdown
   - 2.3 Queue Filter Tabs Explained (`ALL`, `NEW`, `REVIEW`, `CLARIFICATION`, `APPROVED`)
   - 2.4 Search, LGA Dropdowns & Delimitation Filtering
   - 2.5 Understanding the Polling Unit Return Card
4. **Module 3: The Side-by-Side Forensic Inspection Drawer**
   - 3.1 Triggering the Inspection Drawer
   - 3.2 High-Resolution Document Canvas Controls (Zoom, Pan, Rotate, Contrast)
   - 3.3 Dual-Selfie Verification (Morning Arrival vs Evening Result Selfie)
   - 3.4 GPS Geofence Proximity Meter (Green, Amber, Red Thresholds)
   - 3.5 The Four Statutory Mathematical Validation Formulas
   - 3.6 Party Candidate Score Table vs Handwritten Form EC8A Rows
   - 3.7 The "Audit Override" Numerical Inputs & Mandatory Justification Logs
   - 3.8 Adjudication Action Buttons: Approve, Clarification, Quarantine
5. **Module 4: Step-by-Step Standard Audit Operating Procedures**
   - 4.1 Procedure 1: Conducting a 4-Point Forensic Document Audit
   - 4.2 Procedure 2: Approving & Cryptographically Signing a Verified Return
   - 4.3 Procedure 3: Requesting Clarification & Dispatching Push Tasks to Agents
   - 4.4 Procedure 4: Flagging Irreconcilable Discrepancies & Quarantine Routing
6. **Module 5: The Automated Discrepancy Matrix (`/discrepancies`)**
   - 5.1 Discrepancy Dashboard Visual Anatomy
   - 5.2 Discrepancy Codes & Resolution Protocols (DISC-01 to DISC-04)
   - 5.3 Over-Voting Prohibition Protocol (Section 51 Statutory Quarantine)
   - 5.4 Cross-Referencing Parallel Observer & INEC IReV Data
7. **Module 6: Live Incident Triage & Emergency Response (`/incidents`)**
   - 6.1 Incident Feed Visual Anatomy
   - 6.2 Severity Hierarchy: EMERGENCY, CRITICAL, MEDIUM, LOW
   - 6.3 The 60-Second SOS Rapid Response Protocol
8. **Module 7: Troubleshooting, Failure Modes & "What-If" FAQs**
   - 7.1 What if the Form EC8A photograph is blurry or illegible?
   - 7.2 What if the official INEC red stamp is missing?
   - 7.3 What if party agent signatures are absent?
   - 7.4 What if the Presiding Officer's figures do not balance?
   - 7.5 What if the agent's GPS indicates $>500$ meters from statutory coordinates?
   - 7.6 What if internet connectivity drops during an audit?
9. **Module 8: Operational Shift Standards & Handover Protocol**
10. **Module 9: Trainee Competency Rubric & Reviewer Certification Sheet**

---

## 1. Glossary of Election & Platform Terms

To ensure seamless comprehension, every verification officer must master this vocabulary:

* **BVAS (Bimodal Voter Accreditation System):** The electronic handheld device mandated by INEC under Section 47 of the Electoral Act 2022 to verify fingerprints and facial biometrics of registered voters. The accreditation figure stored on this device represents the legal ceiling for total votes cast.
* **Form EC8A:** The statutory Primary Polling Unit Result Sheet. Handwritten and signed by the INEC Presiding Officer (PO) and endorsed by accredited polling agents. It is the legal foundation of all election litigation and tabulation.
* **Form EC8B:** The Ward Collation Result Sheet, which aggregates all Form EC8A returns from all polling units within a registration area (Ward).
* **Delimitation Code:** The unique 11-digit statutory identifier assigned to every polling unit in Nigeria, formatted as `State (2) - LGA (2) - Ward (2) - PU (3)`. Example: `30-01-03-014` designates Oyo State (30), Ibadan North LGA (01), Ward 03 (03), Polling Unit 014.
* **Over-Voting:** Under Section 51(2) of the Electoral Act 2022, over-voting occurs whenever Total Votes Cast strictly exceeds the number of Accredited Voters recorded on the BVAS. Over-voting results in automatic statutory nullification of the election at that unit.
* **Geofence:** A virtual geographic boundary defined by GPS latitude and longitude coordinates. The platform calculates the Euclidean distance between the field agent’s smartphone and the statutory polling unit coordinates.
* **Audit Override:** A secure administrative feature in the forensic drawer allowing a verified reviewer to correct obvious clerical entry typos made by field agents, accompanied by a mandatory audit reason and cryptographic timestamp.
* **Quarantine:** The isolation of a flagged, contested, or mathematically contradictory result sheet from public dashboard aggregates until formal legal adjudication.
* **IReV (INEC Result Viewing Portal):** The official cloud repository where INEC Presiding Officers upload scanned images of Form EC8A directly from polling units.
* **SHA-256 Cryptographic Hash:** A 64-character mathematical fingerprint attached to every verified result sheet upon approval, ensuring digital immutability.

---

## 2. Module 1: Orientation, Mandate & The Neutrality Doctrine

![Verification Desk Interface](/images/manuals/screen_verification.png)
*Figure 1.0: Central Verification Desk Interface with Visual Annotation Pointers.*

```
ANNOTATED UI FEATURE MAP - VERIFICATION DESK:
[A ➔ Top Navigation Strip] Live West Africa Time (WAT) clock, system connectivity indicator, role profile switcher.
[B ➔ Queue Filter Tabs] ALL (State Total) | NEW (Agent Reported) | REVIEW (Dual Check) | CLARIFICATION (Returned) | APPROVED (Published).
[C ➔ Search & Delimitation Filter] Live search input for PU Name, Delimitation Code, Ward, or LGA dropdown.
[D ➔ Polling Unit Return Card] Display card showing PU Name, Code, reporting Agent Name, and status badge.
[E ➔ Quick Audit Stats] Key numerical indicators: Accredited Voters, Total Votes Cast, and Discrepancy tag.
[F ➔ Action Button: "Inspect & Audit"] Blue primary button opening the Side-by-Side Forensic Inspection Drawer.
```

### 1.1 Who is a Verification Officer?
You are the judicial and mathematical firewall of the Oyo State Election Monitoring Platform. Raw reports arriving from over 6,104 polling units cannot be published directly to citizens, accredited media, or international observers without forensic audit. Your responsibility is to inspect every Form EC8A, verify mathematical integrity, eliminate fraudulent alterations, and certify genuine returns.

### 1.2 The Evidence-First Doctrine & Impartiality Oath
Reviewers operate under four non-negotiable principles:
1. **Absolute Evidence Primacy:** No claim, verbal report, or social media rumor is accepted. Only stamped, signed, legible physical Form EC8A photographs and verified BVAS figures constitute evidence.
2. **Zero-Tolerance for Mathematical Errors:** Election arithmetic cannot be estimated. $Valid + Rejected = Total Cast \le Accredited$. If the math fails, the sheet is flagged.
3. **Immutability of Audit Trails:** Every click, approval, rejection, and override is permanently recorded in the database ledger with your name, timestamp, and explanation.
4. **Strict Political Neutrality:** Reviewers must demonstrate complete impartiality. Showing favoritism toward any party (APM, APC, PDP, LP, etc.) is ground for immediate dismissal and legal referral.

### 1.3 Statutory Legal Citations
* **Electoral Act 2022, Section 47:** Mandates electronic voter accreditation via BVAS.
* **Electoral Act 2022, Section 51:** Strictly voids any polling unit where total votes cast exceed accredited voters.
* **Electoral Act 2022, Section 60:** Requires the Presiding Officer to count votes in public, sign Form EC8A, obtain party agent signatures, stamp the sheet, and announce results aloud.
* **Electoral Act 2022, Section 62:** Establishes the right of accredited observers and candidates to receive copies of Form EC8A.

---

## 3. Module 2: System Access, Authentication & Navigation Anatomy

### 2.1 Accessing the Reviewer Portal
1. Open Google Chrome or modern browser on your desktop workstation.
2. Navigate to: `https://[deployment-domain]/portal`.
3. In the Staff Portal switcher, select or sign in as **Lead Reviewer** (`reviewer@oyodecides.ng` / demo persona: *Aminat Adeleke, Lead Verification Analyst*).
4. Click **Verification Desk** (`/verification`).

### 2.2 Dashboard Visual Anatomy & Queue Tabs

| Queue Tab | Filter Logic | Operational Purpose | Strict Reviewer SLA |
| :--- | :--- | :--- | :--- |
| **ALL** | All records across all 33 LGAs | Complete situational awareness of state coverage | Continuous overview |
| **NEW** | Status = `AGENT_REPORTED` | Fresh submissions awaiting first forensic audit | **$\le$ 4 minutes per sheet** |
| **REVIEW** | Status = `ORGANISATION_REVIEWED` | Second-analyst audit for close races or high-discrepancy areas | **$\le$ 6 minutes per sheet** |
| **CLARIFICATION**| Status = `CLARIFICATION_REQUIRED` | Submissions sent back to field agents for re-photographing | **$\le$ 5 minutes on re-upload** |
| **APPROVED** | Status = `PUBLISHED` | Formally certified returns pushed to public dashboard | Continuous audit |

### 2.3 Search & Filtering Controls
* **Search Input Field [Marker C]:** Click inside and type either:
  - Polling Unit Name (e.g. *St. Cyprian Primary School*)
  - 11-digit Delimitation Code (e.g. `30-01-03-014`)
  - Ward Name or LGA Name
* **LGA Filter Dropdown:** Select any of Oyo State's 33 Local Government Areas (e.g. *Ibadan North, Ogbomoso North, Oyo East, Iseyin, Saki West*) to isolate regional returns.

---

## 4. Module 3: The Side-by-Side Forensic Inspection Drawer

Clicking the blue **"Inspect & Audit"** button **[Marker F]** on any card slides open the **Side-by-Side Forensic Inspection Drawer**:

```
DRAWER ANATOMY & FEATURE ANNOTATION:
[Marker 1 ➔ Image Inspection Canvas] High-resolution Form EC8A scan with pan and multi-touch zoom.
[Marker 2 ➔ Image Control Toolbar] Zoom In (+), Zoom Out (-), Rotate 90°, and Invert Contrast buttons.
[Marker 3 ➔ Dual-Selfie Panel] Morning Check-In Selfie vs Evening Result Selfie.
[Marker 4 ➔ Geofence Distance Meter] GPS distance from statutory Polling Unit coordinates.
[Marker 5 ➔ Mathematical Audit Table] Accredited Voters, Votes Cast, Valid Votes, and Invalid Votes.
[Marker 6 ➔ Candidate Score Column] Typed votes by party compared to physical handwritten rows.
[Marker 7 ➔ Audit Override & Notes] Form field to correct clerical typos with mandatory audit note.
[Marker 8 ➔ Action Buttons] 'Approve & Certify' | 'Request Clarification' | 'Flag & Quarantine'.
```

### 3.1 Document Canvas Controls [Marker 2]
* **Zoom In (`+`) & Zoom Out (`-`):** Increases document magnification up to 500% to inspect faint pencil strokes, handwritten numbers, or scratched out corrections.
* **Rotate 90° Button:** Rotates sideways photographs taken by field agents into true vertical orientation.
* **Invert Contrast Button:** Converts photo into high-contrast grayscale, making faded carbon ink or erased ballpoint pen numbers easily legible.

### 3.2 Dual-Selfie Identification Panel [Marker 3]
* **Panel A: Morning Arrival Selfie:** Captured between 06:30 AM and 08:30 AM showing the agent's face against the official Polling Unit signage.
* **Panel B: Evening Result Selfie:** Captured post-counting showing the agent holding the Form EC8A alongside the INEC Presiding Officer or ballot box.
* **Verification Check:** Confirm the agent in both photos is the accredited individual assigned to that station.

### 3.3 Geofence Proximity Meter [Marker 4]
* **Green Badge ($\le 250$ meters):** Fully compliant. Agent transmitted from within statutory voting perimeter.
* **Amber Badge ($251 - 500$ meters):** Acceptable with cause (e.g. voting relocated to adjacent school hall due to rainstorm).
* **Red Badge ($> 500$ meters):** Suspicious. Possible illegal collation relocation. Trigger immediate Supervisor verification.

### 3.4 The Four Statutory Mathematical Validation Formulas [Marker 5]
Every return must strictly satisfy these four arithmetic equations:

$$\text{Rule 1: } \text{Accredited Voters} \le \text{Registered Voters}$$
$$\text{Rule 2: } \text{Total Votes Cast} = \text{Valid Votes} + \text{Rejected / Invalid Ballots}$$
$$\text{Rule 3: } \text{Total Votes Cast} \le \text{Accredited Voters} \quad \text{\textbf{(Over-Voting Prohibition)}}$$
$$\text{Rule 4: } \sum \text{Candidate Party Votes} = \text{Total Valid Votes}$$

### 3.5 Party Candidate Score Table & "Audit Override" [Markers 6 & 7]
Reviewers inspect the numbers typed by the Field Agent against the physical handwritten cells on Form EC8A:
* **Handling Clerical Typos:** If the field agent accidentally typed `145` for PDP, but the physical Form EC8A clearly shows `154`, and the math balances:
  1. Click the **Audit Override** input field for that party.
  2. Enter the correct value: `154`.
  3. In the mandatory **Reviewer Explanation Field**, type: *"Clerical transposition typo corrected to match legible Form EC8A row 3"*.
  4. Both the original agent submission and your audit override are preserved side-by-side in the permanent audit trail.

---

## 5. Module 4: Step-by-Step Standard Audit Operating Procedures

```mermaid
graph TD
    A[Click 'Inspect & Audit'] --> B[Examine Agent Selfie & Geofence]
    B --> C[Inspect Form EC8A: Stamp, PO Signature, Party Signatures]
    C --> D{Do Figures Balance on All 4 Rules?}
    D -->|Yes| E[Click 'Approve & Certify' -> Status: PUBLISHED]
    D -->|Blurry Image / Minor Clerical Typo| F[Click 'Request Clarification' -> Push Notification to Agent]
    D -->|Over-Voting / Mutilation / Missing Sheet| G[Click 'Flag Discrepancy & Quarantine' -> Status: REJECTED]
```

### 4.1 Procedure 1: Conducting a 4-Point Forensic Document Audit
1. **Audit Point 1: Header & Delimitation Check:** Confirm State is OYO (30), LGA Code, Ward Code, and PU Code match database records.
2. **Audit Point 2: Presiding Officer Signature & Official Red Stamp:** Look at the bottom of Form EC8A. Confirm the official INEC red ink stamp with the election date is clearly stamped. Confirm the signature and printed name of the Presiding Officer.
3. **Audit Point 3: Party Agent Endorsements:** Confirm at least two party agents have signed and dated the sheet.
4. **Audit Point 4: Alteration & Mutilation Scan:** Check for correction fluid, crossed-out figures without initials, or torn paper edges.

### 4.2 Procedure 2: Approving & Certifying a Clean Return
1. Ensure all 4 mathematical equations display green checkmarks.
2. Confirm party scores in the override table match the verified physical Form EC8A cells.
3. Click the green **"Approve & Certify"** button **[Marker 8]**.
4. The system calculates a cryptographic SHA-256 hash, binds your reviewer identity and timestamp, updates status to `PUBLISHED` (`ORGANISATION_VERIFIED`), and incorporates the tally into live public state maps.

### 4.3 Procedure 3: Requesting Clarification from the Field Agent
1. If the photo has glare, low lighting, or a cut-off margin:
2. Click the amber **"Request Clarification"** button **[Marker 8]**.
3. Select clarification reason: `BLURRY_IMAGE`, `MISSING_STAMP`, `INCOMPLETE_PHOTO`, or `PARTY_TALLY_MISMATCH`.
4. Enter precise instructions in the message box: *"Flash glare obscures row 4 (PDP and APC cells). Please retake photo from a 45-degree angle with steady focus."*
5. Click **"Dispatch Request"**. The return moves to the `CLARIFICATION` tab, and an urgent push notification is transmitted to the Field Agent and Ward Supervisor.

### 4.4 Procedure 4: Flagging Irreconcilable Discrepancies & Quarantine
1. If total votes cast strictly exceed accredited voters, or if the sheet is visibly forged or mutilated:
2. Click the red **"Flag Discrepancy & Quarantine"** button **[Marker 8]**.
3. Select quarantine category: `OVER_VOTING`, `MUTILATED_SHEET`, `MISSING_STAMP`, or `FORGERY_SUSPECTED`.
4. Enter formal justification note: *"Statutory over-voting detected. Total votes cast (512) exceeds BVAS accreditation (480) by 32 votes. Quarantined pursuant to Section 51 of Electoral Act 2022."*
5. Click **"Confirm Quarantine"**. The return is locked in quarantine, isolated from state totals, and routed to the Legal Audit Desk.

---

## 6. Module 5: The Automated Discrepancy Matrix (`/discrepancies`)

![Discrepancy Matrix](/images/manuals/screen_discrepancies.png)
*Figure 2.0: Automated Discrepancy Matrix Interface.*

```
DISCREPANCY MATRIX ANNOTATIONS:
[A ➔ Discrepancy Filter Pills] All Flags | Over-Voting | Arithmetic Mismatch | Parallel Divergence.
[B ➔ Severity Tags] CRITICAL (Red) | HIGH (Amber) | MEDIUM (Yellow).
[C ➔ Polling Unit Identifier] PU Code, Name, Ward, and LGA.
[D ➔ Comparative Variance Delta] Delta percentage between OEM report and Parallel Observers.
[E ➔ Resolve Button] Opens Discrepancy Adjudication Modal with INEC IReV comparison.
```

### 5.1 Discrepancy Codes & Resolution Protocols

| Code | Violation Name | Trigger Condition | Mandatory Resolution Action |
| :--- | :--- | :--- | :--- |
| **DISC-01** | **OVER_VOTING** | $\text{Votes Cast} > \text{Accredited}$ | Inspect BVAS photo. If votes cast strictly exceed accreditation, confirm statutory quarantine. Alert Situation Room Director. |
| **DISC-02** | **ARITHMETIC_MISMATCH** | $\sum \text{Parties} \ne \text{Valid}$ | Re-sum handwritten rows using on-screen calculator. If clerical typo, correct via Audit Override. If PO math error, flag for Collation Audit. |
| **DISC-03** | **PARALLEL_DIVERGENCE** | OEM score diverges by $>5\%$ from parallel CSO report | Click **"Compare Parallel Sources"**. Inspect OEM Form EC8A alongside parallel observer photo and official INEC IReV portal upload. |
| **DISC-04** | **TURNOUT_OUTLIER** | Turnout $>95\%$ while LGA average is $38\%$ | Check incident feed for intimidation or ballot stuffing. Flag for physical inspection at LGA Collation Centre. |

---

## 7. Module 6: Live Incident Triage & Emergency Response (`/incidents`)

![Incident Feed](/images/manuals/screen_incidents.png)
*Figure 3.0: Field Incident Feed Interface.*

### 6.1 Severity Hierarchy & Reviewer Response SLAs
* **EMERGENCY (Red Flashing Banner):** Armed thugs, ballot box snatching, shooting, hostage taking, or active threat to life.
  - **SLA:** $\le 60$ seconds.
  - **Reviewer Action:** Immediately click **"Acknowledge & Trigger Rapid Response"**. The platform broadcasts GPS coordinates and polling unit metadata directly to Situation Room Security Desks (Police & NSCDC command liaisons).
* **CRITICAL (Amber-Red):** BVAS hardware crash, polling station locked past 09:00 AM, missing ballot sheets, or presiding officer absent.
  - **SLA:** $\le 3$ minutes.
  - **Reviewer Action:** Contact the assigned Ward Supervisor via `/comms` to dispatch technical relief teams.
* **MEDIUM / LOW (Yellow/Blue):** Long queue congestion, ink pad shortages, or temporary scanning delays.
  - **SLA:** $\le 10$ minutes.
  - **Reviewer Action:** Mark `ACKNOWLEDGED` and monitor for field resolution updates.

---

## 8. Module 7: Troubleshooting, Failure Modes & "What-If" FAQs

* **Q: What if the handwritten digits are ambiguous (e.g. `3` vs `8` or `1` vs `7`)?**  
  *A:* Never guess. Compare the number with the corresponding party row in the word column (e.g. *"One Hundred and Fifty Four"*). If still ambiguous, click **Request Clarification**.
* **Q: What if the official INEC stamp is smudged?**  
  *A:* If the circular red outline and date are partially visible, cross-check against other sheets from the same ward. If completely blank, quarantine under `MISSING_STAMP`.
* **Q: What if only one party agent signed the sheet?**  
  *A:* Under Section 60(5) of the Electoral Act 2022, failure of party agents to sign does not automatically invalidate the result, provided the Presiding Officer signed, stamped, and gave reasons in the remarks section.
* **Q: What if internet connection drops on your workstation during an audit?**  
  *A:* The application retains your draft override notes locally in browser storage. Do not close your browser tab. When connection restores, click **Submit**.

---

## 9. Module 8: Reviewer Shift Checklist & Operational Standards

- [ ] **Shift Start:** Verify system clock is synchronized to West Africa Time (WAT).
- [ ] **Queue Hygiene:** Maintain zero unreviewed items in `NEW` queue older than 6 minutes.
- [ ] **Audit Trail Integrity:** Ensure every audit override has a complete explanatory sentence logged.
- [ ] **Quarantine Rigor:** Ensure no over-voted return is approved under any circumstances.
- [ ] **Shift Handover:** Sign off audit ledger, export quarantine summary, and brief incoming shift lead.

---

## 10. Module 9: Trainee Competency Rubric & Reviewer Certification Sheet

| Competency Item | Standard for Certification | Pass / Fail |
| :--- | :--- | :--- |
| **1. Navigation & Queue Filtering** | Navigates between all 5 queue tabs; applies LGA delimitation filters | [ ] PASS |
| **2. High-Res Canvas Controls** | Uses zoom, rotation, and contrast inversion to decipher faint handwriting | [ ] PASS |
| **3. Dual-Selfie & Geofence Audit** | Matches agent identity; enforces $<250$m geofence rules | [ ] PASS |
| **4. Arithmetic Balancing** | Identifies all 4 statutory balance rules; detects over-voting within 30 seconds | [ ] PASS |
| **5. Audit Override Execution** | Corrects clerical typo with mandatory, professional justification note | [ ] PASS |
| **6. Clarification Workflow** | Formulates actionable, clear clarification requests to field agents | [ ] PASS |
| **7. Quarantine Enforcement** | Correctly quarantines DISC-01 to DISC-04 anomalies under Section 51 | [ ] PASS |
| **8. Emergency Incident Triage** | Triggers Rapid Response on flashing SOS alert within 60 seconds | [ ] PASS |
| **9. Electoral Act Compliance** | Explains Sections 47, 51, 60, and 62 legal implications | [ ] PASS |
| **10. Impartiality Commitment** | Signs non-partisan code of conduct and confidentiality agreement | [ ] PASS |

---
*End of Reviewer Master Operational Manual OEM-SOP-REV-2027-V3.0*
