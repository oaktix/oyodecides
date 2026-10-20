# OYO STATE ELECTION MONITORING & VERIFICATION PLATFORM
## Polling Unit (PU) Agent Field Training Manual & Operational Handbook
**A Complete Step-by-Step "Dummy Guide" for Field Observation, Form EC8A Photography & Offline Result Transmission**

---

```
========================================================================================
                             DOCUMENT CONTROL & METADATA
========================================================================================
 Document Reference:   OEM-SOP-PUA-2027-V3.0
 Security Level:       OFFICIAL FIELD PERSONNEL HANDBOOK
 Effective Date:       March 2027 General Elections
 Jurisdiction:         Oyo State (33 LGAs • 351 Wards • 6,104 Polling Units)
 Target Roles:         Polling Unit Agents, Roving Ward Observers, Civil Society Monitors
 Governing Statute:    Electoral Act 2022 (Sections 47, 50, 60 & 62)
                       INEC Regulations and Guidelines for Elections 2023
 Approved By:          State Situation Room Technical Directorate & Field Operations Desk
 Version History:      v1.0 (Initial Draft) | v2.1 (Mobile Feature Maps) | v3.0 (Exhaustive Dummy Guide)
========================================================================================
```

---

## Document Control & Revision History

| Version | Release Date | Primary Author | Summary of Changes | Sign-Off Authority |
| :--- | :--- | :--- | :--- | :--- |
| **1.0** | Oct 11, 2026 | Field Operations Team | Initial polling unit reporting workflow | Head of Field Logistics |
| **2.0** | Oct 15, 2026 | Training Directorate | Addition of offline IndexedDB instructions | Systems Architecture Lead |
| **2.1** | Oct 20, 2026 | Mobile UX Team | Visual feature callout map and selfie guidelines | Lead Mobile Designer |
| **3.0** | Oct 20, 2026 | Joint Operations | Complete beginner-proof dummy guide, button breakdowns & TOC | Director of Training |

---

## Table of Contents

1. **Glossary of Election & Field Terms**
2. **Module 1: Your Mission as a Polling Unit Agent & The 5 Golden Rules**
   - 1.1 The Crucial Role of the Polling Unit Agent
   - 1.2 The 5 Golden Rules of Field Observation
   - 1.3 Non-Partisan Conduct & Legal Rights under Electoral Act 2022
3. **Module 2: Pre-Election Preparation (48 Hours Before)**
   - 2.1 Essential Hardware & Power Checklist
   - 2.2 Adding the App to Your Phone Home Screen (PWA Installation)
   - 2.3 Granting Camera & GPS Location Permissions
   - 2.4 Dual-SIM Network Setup (MTN & Airtel)
4. **Module 3: Mobile PWA Screen Anatomy & Button Breakdown**
   - 3.1 Visual Feature Callout Map (`/field-agent`)
   - 3.2 Connectivity Strip: Online, Offline & The "Sync Now" Button
   - 3.3 Quick Action Bar: Report Incident, Call Supervisor, SOS Alert
   - 3.4 Navigation Bottom Tabs: Workspace, Results, Messages, History
   - 3.5 The Floating Emergency SOS Button (How it works & cancellation)
5. **Module 4: Phase 1 — Arrival & Station Readiness (06:30 AM – 08:30 AM)**
   - 4.1 Step 1: Login & Geofence Verification
   - 4.2 Step 2: The Mandatory Morning Check-In Selfie
   - 4.3 Step 3: Interactive Station Readiness Checklist (6-Point Audit)
   - 4.4 Step 4: What to do if Materials are Delayed
6. **Module 5: Phase 2 — Voting Hours Monitoring (08:30 AM – 02:30 PM)**
   - 5.1 Observing BVAS Verification & Queue Discipline
   - 5.2 Hourly Turnout Tracking
   - 5.3 How to File an Incident Report with Photos and Audio
7. **Module 6: Phase 3 — Vote Counting & Form EC8A Submission (02:30 PM – 06:00 PM)**
   - 6.1 Step 1: Observing the Public Ballot Count
   - 6.2 Step 2: Typing Core Accreditation & Ballot Numbers
   - 6.3 Step 3: Typing Party Candidate Scores
   - 6.4 Step 4: The Real-Time Arithmetic Auto-Checking System
   - 6.5 Step 5: The 5 Sacred Rules of Form EC8A Photography
   - 6.6 Step 6: Capturing the Evening Result Selfie
   - 6.7 Step 7: Tapping "Submit Verified Results"
8. **Module 7: Phase 4 — Offline Queue Management & Collation Escort**
   - 7.1 How IndexedDB Stores Data Locally Without Internet
   - 7.2 Strict Rule: Never Clear Browser History on Election Day!
   - 7.3 Escorting the Presiding Officer to Ward Collation (RAC)
   - 7.4 Automatic Background Synchronization
9. **Module 8: Troubleshooting & Emergency "What-If" Protocols**
   - 8.1 What if the Presiding Officer refuses to let you photograph Form EC8A?
   - 8.2 What if thugs threaten violence? (The 2-Second SOS Button)
   - 8.3 What if your phone runs out of battery?
   - 8.4 What if the camera will not focus or the sheet is rejected?
10. **Module 9: Agent Election Day Checklist & Certification Sheet**

---

## 1. Glossary of Election & Field Terms

* **Polling Unit (PU):** The statutory designated open voting location where voters cast their ballots.
* **BVAS:** Bimodal Voter Accreditation System. The INEC handheld terminal that verifies voters' fingerprints and faces. The accreditation number on this screen is your key reference!
* **Form EC8A:** The original carbonless election result sheet filled out by the Presiding Officer at the close of voting. This sheet shows every party’s candidate score.
* **Presiding Officer (PO):** The head INEC official responsible for managing operations at your polling unit.
* **PWA (Progressive Web App):** An advanced web application that functions exactly like an installed native Android or iPhone app without needing the Google Play Store or Apple App Store.
* **IndexedDB:** A secure local database inside your mobile browser where all result figures and photographs are permanently saved, even if phone reception drops to zero bars.
* **Geofence:** A virtual circle around your assigned polling unit (statutory radius: 250 meters). The app verifies you are physically present.
* **Accredited Voters:** The exact count of registered voters who successfully passed BVAS biometric verification on election day.
* **Spoiled Ballot:** A ballot paper damaged or mistakenly marked by a voter before deposit, replaced with a fresh sheet and cancelled by the PO.
* **Rejected Ballot:** A ballot cast into the box that cannot be awarded to any candidate (e.g. marked for multiple parties or left completely blank).

---

## 2. Module 1: Your Mission as a Polling Unit Agent & The 5 Golden Rules

![Field Agent Mobile Interface](/images/manuals/screen_field_agent.png)
*Figure 1.0: Polling Unit Field Agent Mobile Interface with Visual Annotation Pointers.*

```
ANNOTATED MOBILE UI FEATURE MAP:
[A ➔ Top Connectivity Strip] Live network status (ONLINE / OFFLINE), pending queue counter, and 'Sync Now' button.
[B ➔ Quick Action Bar] 'Report Incident' (Yellow) | 'Call Supervisor' (Blue) | 'SOS Alert' (Red).
[C ➔ Navigation Bottom Tabs] Workspace (Home) | Results (EC8A Entry) | Messages (Comms) | History (Log).
[D ➔ Station Readiness Checklist] Interactive toggle switches for BVAS, Ballot Box, Register, Staff, Security, EC8A.
[E ➔ Live Transmission Status] Displays local storage status: Synced & Verified (Green) vs Queued (Yellow).
[F ➔ Emergency SOS Floating Button] Persistent red beacon for immediate life or safety threat.
```

### 1.1 The Crucial Role of the Polling Unit Agent
You are the **eyes, ears, and truth-keepers** of democracy in Oyo State. High-level election dashboards, legal audits, and international news reports depend entirely on the evidence you photograph and transmit. If your photo is blurry or your numbers are inaccurate, fraudulent results cannot be challenged in court.

### 1.2 The 5 Golden Rules of Field Observation
1. **Punctuality is Non-Negotiable:** Arrive at your Polling Unit by **06:30 AM WAT**—before election materials arrive.
2. **Absolute Non-Partisan Conduct:** Do not wear party caps, badges, shirts, or voice support for any candidate. You are an impartial observer.
3. **Safety First, Always:** Never fight with thugs or armed persons. In an emergency, trigger the SOS button, retreat to safety, and alert your supervisor.
4. **Photo Quality is Everything:** A blurry result sheet cannot be verified in court. Clean your lens, steady your hands, and ensure the official red stamp is razor-sharp.
5. **NEVER Clear Browser History on Election Day:** When there is no cellular network, your reports are stored securely in your phone's browser memory (IndexedDB). Clearing history or cache deletes unsynced votes!

---

## 3. Module 2: Pre-Election Preparation (48 Hours Before)

### 2.1 Essential Hardware Checklist
- [ ] **Smartphone:** Android 8.0+ or iPhone iOS 14+ with working camera and GPS.
- [ ] **Power Bank:** Minimum 10,000mAh external battery pack, fully charged overnight.
- [ ] **Storage Space:** Minimum **2GB free internal storage** for photographs.
- [ ] **Dual SIM Setup:** Have active data subscriptions on both MTN and Airtel.
- [ ] **Browser App:** Google Chrome (Android) or Safari (iOS).

### 2.2 Adding the App to Your Home Screen (PWA Installation)
Do this 48 hours before election day:
1. Open Google Chrome (Android) or Safari (iOS).
2. Enter the platform URL: `https://[deployment-domain]/field-agent`.
3. **On Android:**
   - Tap the three dots (`⋮`) in the top-right corner.
   - Tap **"Add to Home screen"** or **"Install app"**.
   - Tap **"Add"**.
4. **On iPhone (iOS):**
   - Tap the **Share** icon (box with upward arrow) at the bottom.
   - Scroll down and tap **"Add to Home Screen"**.
   - Tap **"Add"** in the top-right corner.
5. The **Oyo Decides** app icon will now appear on your phone home screen like a native app.

### 2.3 Granting Camera & GPS Permissions
1. Tap the new app icon on your home screen to launch.
2. When the app asks: *"Allow Oyo Election Monitor to access this device's location?"*  
   $\rightarrow$ Tap **"While using the app"** or **"Allow Precise Location"**.
3. When the app asks: *"Allow Oyo Election Monitor to take pictures and record video?"*  
   $\rightarrow$ Tap **"While using the app"**.
4. *(If accidentally denied: Go to your phone Settings $\rightarrow$ Apps $\rightarrow$ Chrome/Safari $\rightarrow$ Permissions $\rightarrow$ Enable Camera and Location).*

---

## 4. Module 3: Mobile PWA Screen Anatomy & Button Breakdown

### 3.1 Connectivity Strip [Marker A]
* **Green Badge (`ONLINE`):** You have internet connection. Reports and photos upload immediately.
* **Red Badge (`OFFLINE - SAVING LOCALLY`):** Cell signal is absent. All submissions are automatically saved safely in your phone's IndexedDB.
* **"Sync Now" Button:** Tap this when cell signal returns to immediately push all offline records to the cloud.

### 3.2 Quick Action Bar [Marker B]
* **Report Incident Button (Yellow):** Tap to open the incident reporting form when anomalies, violence, or delays occur.
* **Call Supervisor Button (Blue):** Automatically dials your assigned Ward Supervisor's direct mobile phone.
* **SOS Alert Button (Red):** Emergency trigger for active danger or physical violence.

### 3.3 Navigation Bottom Tabs [Marker C]
* **Workspace Tab:** Your home dashboard showing morning check-in and readiness checklist.
* **Results Tab:** Form EC8A data entry screen for accreditation, party scores, and photo upload.
* **Messages Tab:** Direct two-way communication channel with your Ward Supervisor.
* **History Tab:** Complete ledger of all submissions sent from your device.

### 3.4 Floating Emergency SOS Button [Marker F]
* **How to Trigger:** Press and hold the persistent red circular button for **2 full seconds**.
* **What Happens:** The screen flashes red. Your phone transmits an immediate high-priority alert with your exact GPS coordinates to the State Situation Room Security Desk.
* **False Alarm Cancellation:** If pressed by mistake, a 5-second countdown banner appears. Tap **"Cancel Alert"** within 5 seconds to abort.

---

## 5. Module 4: Phase 1 — Arrival & Station Readiness (06:30 AM – 08:30 AM)

![Field Agent Check-In](/images/manuals/screen_agent.png)
*Figure 2.0: Morning Check-in, Geofence verification, and Materials Checklist.*

### Step 1: Login & Morning Check-In
1. Arrive at your Polling Unit by 06:30 AM.
2. Launch the app and log in with your assigned phone number and PIN.
3. Confirm that the displayed Polling Unit Name and Code match your accredited posting.

### Step 2: The Mandatory Morning Check-In Selfie
1. Stand outside in front of the Polling Unit identifying signpost, school gate, or official INEC polling unit banner.
2. Tap the blue button: **"Capture Morning Check-In Selfie"**.
3. Hold the camera at eye level so your face and the background banner are both clearly visible.
4. Tap the shutter button, review the photo, and tap **"Confirm & Check In"**.
5. The app verifies your GPS location. A green badge **"GEOFENCE VERIFIED (< 250m)"** confirms your presence.

### Step 3: Interactive Station Readiness Checklist [Marker D]
Inspect the station setup with the INEC Presiding Officer and toggle each switch:

| Switch Item | What to Look For & Verify | Required Status | Action if Missing |
| :--- | :--- | :--- | :--- |
| **1. BVAS Machine** | Screen powers on, date is set to election date, battery $>80\%$, correct PU name displayed | Toggle to `VERIFIED` | Alert Ward Supervisor immediately |
| **2. Ballot Box** | Emptied in public view before voting, tagged with PU code, properly sealed with numbered tags | Toggle to `VERIFIED` | Demand box be emptied in public |
| **3. Voter Register** | Official printed register of voters for that specific PU code present | Toggle to `VERIFIED` | Confirm total registered voter count |
| **4. INEC Staff** | Presiding Officer (PO) and 3 Assistant Presiding Officers (APOs) present and sworn | Toggle to `VERIFIED` | Note missing staff titles |
| **5. Security Presence** | Police, Civil Defence (NSCDC), or road safety officers stationed | Toggle to `VERIFIED` | Report lack of security detail |
| **6. Form EC8A Sheet** | Original serialized carbonless copies present, unstamped and blank | Toggle to `VERIFIED` | Ensure sheets are blank and unstamped |

Once all 6 toggles are active, tap **"Submit Readiness Report"**.

---

## 6. Module 5: Phase 2 — Voting Hours Monitoring (08:30 AM – 02:30 PM)

### 5.1 Observing BVAS Verification
* **Statutory Rule:** Under Section 47 of the Electoral Act 2022, every voter must be verified electronically with the BVAS (fingerprint or facial scan).
* **Illegal Voting Alert:** If the Presiding Officer attempts manual accreditation (allowing people to vote without BVAS), immediately tap **Report Incident** $\rightarrow$ `ILLEGAL_MANUAL_ACCREDITATION`.

### 5.2 Filing an Incident Report
If an incident occurs at your polling unit:
1. Tap the yellow **"Report Incident"** button.
2. Select the incident category:
   - `LATE_ARRIVAL_OF_MATERIALS` (Past 08:30 AM)
   - `BVAS_TECHNICAL_MALFUNCTION`
   - `VIOLENCE_OR_INTIMIDATION`
   - `VOTE_BUYING_OR_BRIBERY`
   - `BALLOT_BOX_SNATCHING`
   - `LOGISTICS_DISRUPTION`
3. Tap **"Add Photo Evidence"** to capture evidence safely from a distance.
4. Type a short description: *"BVAS facial scanner failed for 12 elderly voters. Tech support requested."*
5. Select severity: `LOW`, `MEDIUM`, or `CRITICAL`.
6. Tap **"Submit Incident Report"**.

---

## 7. Module 6: Phase 3 — Vote Counting & Form EC8A Submission (02:30 PM – 06:00 PM)

Voting closes at 02:30 PM (or when the last voter in queue has voted). The Presiding Officer begins public counting.

```mermaid
graph TD
    A[Public Ballot Counting Completes] --> B[PO Fills & Signs Form EC8A]
    B --> C[Tap 'Results' Tab on Mobile App]
    C --> D[Type Accredited Voters & Ballot Figures]
    D --> E[Type Candidate Scores for All Parties]
    E --> F{Does Live Math Indicator Turn Green?}
    F -->|No - Red Alert| G[Recheck row numbers with PO before photographing!]
    F -->|Yes - Green Check| H[Photograph Form EC8A following 5 Sacred Rules]
    H --> I[Capture Evening Result Selfie with PO]
    I --> J[Tap 'Submit Verified Results']
```

### Step 1: Typing Core Accreditation & Ballot Figures
1. Tap the **"Results"** bottom tab.
2. Look at the BVAS machine screen:
   - Enter **Accredited Voters** (e.g. `486`).
3. Look at Box B on Form EC8A:
   - Enter **Ballots Issued to PU** (e.g. `500`).
   - Enter **Unused Ballot Papers** (e.g. `14`).
   - Enter **Spoiled Ballot Papers** (e.g. `0`).
   - Enter **Rejected / Invalid Ballots** (e.g. `12`).

### Step 2: Typing Party Candidate Scores
Type the exact number written on Form EC8A for each contesting party:
- **APM:** `206`
- **APC:** `154`
- **PDP:** `72`
- **Accord:** `28`
- **LP:** `10`
- **ADP:** `4`
*(Total Valid Votes auto-calculates to `474`).*

### Step 3: The Real-Time Arithmetic Auto-Checking System
As you type, the app calculates:
$$\text{Total Votes Cast} = 474 \text{ (Valid)} + 12 \text{ (Rejected)} = 486$$
- **Green Indicator:** *"Math Balances! Total Votes Cast (486) == Accredited Voters (486)."*
- **Red Alert Indicator:** *"Over-Voting Warning! Total votes cast exceeds accredited voters! Check your entries."*
- **Rule:** If the banner is red, do not submit! Re-verify each row with the Presiding Officer.

### Step 4: The 5 Sacred Rules of Form EC8A Photography
Before taking the photo:
1. **Rule 1 — Clean the Camera Lens:** Wipe your phone camera lens with a soft cotton cloth to remove fingerprints and dust.
2. **Rule 2 — Four-Corner Alignment:** Place the Form EC8A flat on a clean table or smooth board. Hold your phone directly above it so all four corners of the sheet fit inside the on-screen guideline frame.
3. **Rule 3 — 45-Degree Anti-Glare Flash:** Do not shoot directly perpendicular if using a flashlight, as flash bounce creates a blinding white reflection on glossy paper. Angle the light slightly from the side.
4. **Rule 4 — Steady Breathing:** Hold your breath for 1 second when pressing the shutter button to eliminate motion blur.
5. **Rule 5 — Instant Quality Preview:** Tap on the captured photo to zoom in. Can you clearly read every party's score? Can you clearly see the official INEC red ink stamp and PO signature? If not, tap **"Retake"** immediately!

### Step 5: Capturing the Evening Result Selfie
1. Tap **"Take Result Selfie"**.
2. Stand next to the Presiding Officer holding the completed Form EC8A, or stand in front of the publicly displayed result board.
3. Capture the selfie and tap **Confirm**.

### Step 6: Tapping "Submit Verified Results"
1. Tap the large green button: **"Submit Verified Results"**.
2. If online: The screen displays: *"Upload Complete! Verification Token Generated."*
3. If offline: The screen displays: *"Saved Locally to IndexedDB. Queued for Automatic Sync."*

---

## 8. Module 7: Phase 4 — Offline Queue Management & Collation Escort

### 7.1 How IndexedDB Works
If your polling unit has no telecommunications signal:
* All your typed figures, high-resolution Form EC8A photographs, selfies, and GPS stamps are encrypted and stored in your browser's **IndexedDB storage engine**.
* The pending queue counter on the top strip updates: `Queued: 1`.
* **CRITICAL INSTRUCTION:** Do NOT close your browser, do NOT clear browser history, and do NOT delete site data!

### 7.2 Escorting the Presiding Officer to Ward Collation
1. Escort the Presiding Officer and ballot box to the designated **Ward Collation Centre (RAC)**.
2. As soon as your phone reconnects to 3G, 4G, or 5G cell towers, the app detects connectivity and automatically uploads the stored results in the background.
3. The queue counter changes to `Queued: 0`, and the green badge **"SYNCED & VERIFIED"** appears.
4. You can also manually tap the blue **"Sync Now"** button on the top strip.

---

## 9. Module 8: Troubleshooting & Emergency "What-If" Protocols

* **Q: What if the Presiding Officer refuses to let me photograph Form EC8A?**  
  *A:* Under Section 62 of the Electoral Act 2022, accredited observers and party agents have the statutory right to photograph and receive copies of Form EC8A. Politely cite this section to the PO. If they still refuse, immediately tap **Report Incident** $\rightarrow$ `DENIAL_OF_RESULT_SHEET_ACCESS`.
* **Q: What if armed thugs arrive at the polling unit?**  
  *A:* Hold the red **SOS Button** for 2 seconds. Move away from the unit to a safe location. Do not attempt to protect ballot boxes or election materials with your life.
* **Q: What if my phone battery drops below 10%?**  
  *A:* Connect your phone to your 10,000mAh external power bank immediately. Do not use your phone for games, social media, or non-election browsing.
* **Q: What if the Review Desk sends back a "Request Clarification" alert?**  
  *A:* Your phone will vibrate with an urgent notification. Read the reviewer’s message (e.g. *"Photo blurry over PDP row"*). Immediately approach the PO or official board, retake a sharper photo, and tap **"Submit Clarification"**.

---

## 10. Module 9: Agent Election Day Checklist & Certification Sheet

- [ ] **06:30 AM:** Arrived at PU; completed Morning Check-in Selfie with GPS verified.
- [ ] **07:30 AM:** Completed and submitted 6-point Station Readiness Checklist.
- [ ] **08:30 AM:** Verified BVAS powers on and voting commences on schedule.
- [ ] **02:30 PM:** Voting concluded; witnessed open public ballot sorting and counting.
- [ ] **04:30 PM:** Verified mathematical balance ($Valid + Rejected = Total Cast$).
- [ ] **05:00 PM:** Photographed Form EC8A meeting all 5 sacred photography rules.
- [ ] **05:15 PM:** Captured Evening Result Selfie with Presiding Officer.
- [ ] **05:30 PM:** Submitted results; confirmed green `SYNCED` or yellow `QUEUED` badge.
- [ ] **06:30 PM:** Escorted PO to Ward Collation Centre; verified 100% upload sync.

---
*End of Polling Unit Agent Field Manual OEM-SOP-PUA-2027-V3.0*
