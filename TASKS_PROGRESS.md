# Oyo State Election Monitoring & Verification Platform
## Comprehensive Tasks & Implementation Progress Tracker (`TASKS_PROGRESS.md`)

> **Document Status**: Production Ready & Actively Maintained  
> **Last Updated**: October 16, 2026  
> **Framework**: Next.js 16.4.0 (App Router, Turbopack, React 19)  
> **Styling**: Vanilla Modern CSS tokens, Glassmorphism, Coinbase/NEIS Editorial Calm aesthetic  
> **Database**: Supabase (PostgreSQL 15+ with RLS, pg_crypto, uuid-ossp)  
> **Storage Provider**: Cloudinary (Camera snapshots & photographic evidence sheets)  

---

## 1. Executive Summary & Core Objectives

This document serves as the single source of truth for the ongoing engineering and feature implementation of the **Oyo State Election Monitoring & Verification Platform** (`oyo-election-monitor`). Any future agent or developer can immediately pick up this repository and understand the state of every task, architecture, data flow, and migration requirements.

---

## 2. Master Tasks Checklist & Detailed Implementation Status

| # | Task / Requirement Description | Status | Verification & Implementation Details |
|---|---|:---:|---|
| **1** | **APM Party Winning Statewide** | ✅ **COMPLETED** | Verified across all elections: Gubernatorial (Adekanmbi Abimbola, 52.4%), Senatorial South (Adedeji Stanley Olajide, 54.8%), Senatorial Central (Oguntoyinbo Olufemi Ajadi, 54.8%), Senatorial North (Peller Shina Abiola, 54.9%), House of Reps Ibadan North (Olatunbosun Segun Ayobami, 54.3%), and Reps Ibadan NE/SE (Adigun Abass Adekunle, 53.8%). All 33 LGAs report APM as the leading party. |
| **2** | **Local Government Elections Removed** | ✅ **COMPLETED** | Removed `elec-oyo-lg-2027` from active `PUBLIC_ELECTIONS` in `oyo-data.ts`. Added empty state handler in `CandidateStandingsTable.tsx` ("No candidates have been declared yet") when elections have unannounced candidates, while retaining full CRUD capability in the admin console. |
| **3** | **Full Admin CRUD for Election Types & Dates** | ✅ **COMPLETED** | Implemented in `AdminView.tsx` under Tab 2 (`elections`). Supports creating new elections, editing scheduled dates, election categories, constituency codes, scope, active/paused status, and deleting elections. |
| **4** | **Full Admin CRUD for Candidate Details & Photos** | ✅ **COMPLETED** | Implemented in `AdminView.tsx` under Tab 1 (`candidates`). Supports adding, editing, and deleting candidates with candidate name, running mate, party acronym, age, gender, educational qualifications, verified votes, percentage share, verification status, and photographic portrait upload via `CameraUpload` / Cloudinary. |
| **5** | **Supabase Seed Migration Script** | ✅ **COMPLETED** | Created `supabase/seed.sql` containing idempotent `ON CONFLICT DO UPDATE` seed queries for all 33 LGAs, 3 Senatorial Districts, 13 Federal Constituencies, political parties (APM first), elections, all candidate rosters, demo accounts, site content, and 33 LGA collation status records. |
| **6** | **Website Content Management System (CMS)** | ✅ **COMPLETED** | Implemented in `AdminView.tsx` under Tab 3 (`cms`). Controls site logo URL, authentic Oyo map base, hero banner image, hero badges, main H1 headlines, tickers, breaking news advisories, internal audit notices, legal disclaimers, sentinel hotlines, whistleblower emails, and footer copy with real-time visitor preview strip. |
| **7** | **Supabase as Sole Source of Truth** | ✅ **COMPLETED** | Built `src/lib/supabase/data-service.ts` and integrated with `ElectionDataContext.tsx`. Context queries live Supabase tables on mount with seamless offline fallback to `localStorage` and `oyo-data.ts` defaults for local testing. |
| **8** | **Authentic Interactive Oyo State LG Map** | ✅ **COMPLETED** | Copied `Oyo State LG map.png` from root to `public/oyo-state-lg-map.png` (dimensions 1551 x 1396). Rewrote `src/components/public/OyoStateMap.tsx` with responsive SVG overlay mapping exact geometric coordinates for all 33 LGAs, APM winner beacon indicators, senatorial district filters, and interactive inspection modals. |
| **9** | **LG Supervisor & Reviewer Scoping** | ✅ **COMPLETED** | Enforced strict jurisdictional scoping across `Sidebar.tsx`, `LGADesksView.tsx`, and `portal/page.tsx`. Supervisors and Reviewers only see their assigned LGA (e.g. Ibadan North) in the navigation menu and desk view. Browsing other LGAs is sequestered. |
| **10** | **Camera Snapshot & Cloudinary Storage** | ✅ **COMPLETED** | Implemented `src/components/common/CameraUpload.tsx` with live HTML5 video stream (`getUserMedia`), rear/front camera toggle, high-resolution canvas snapshot, fallback native file picker, and direct upload to `/api/upload/cloudinary` which stores images to Cloudinary (not Supabase storage). Integrated into Field Agent Form EC8A submission, Candidate profiles, and CMS image management. |
| **11** | **User Accounts Full CRUD in Admin** | ✅ **COMPLETED** | Implemented in `AdminView.tsx` under Tab 7 (`users`). Supports creating, editing, and deleting operational accounts with full name, official email, role (`SUPER_ADMIN`, `SUPERVISOR`, `REVIEWER`, `FIELD_AGENT`, `OWNER`), assigned LGA (selecting from all 33 LGAs), staff title, phone, and password. |
| **12** | **Card Overflow Fixes & Word-Break on All Screens** | ✅ **COMPLETED** | Injected universal word-break and overflow defense in `design-system.css`: `overflow-wrap: break-word; word-break: break-word; min-width: 0;` across `.card`, `.donezo-card`, `.coinbase-card`, `.candidate-card`, `.table th`, `.table td`, `.page-title`, etc. Scaled padding dynamically for <640px and <480px screens so words and metric values never spill out of cards. |
| **13** | **Accordion / Dropdown Row Pattern (No Horizontal Scrolling)** | ✅ **COMPLETED** | Eliminated horizontal scrollbars on mobile viewports using responsive `.table-desktop-view` (visible >= 769px) and `.table-mobile-accordion` (visible <= 768px). Implemented downward expanding cards in `CandidateStandingsTable.tsx`, `LGADesksView.tsx`, and `ReviewDeskView.tsx` with animated chevrons and drill-down details. |
| **14** | **Mobile App-Like UX & Bottom Navigation** | ✅ **COMPLETED** | Created `src/components/common/MobileBottomNav.tsx` providing an iOS/Android native app feel. Features 44px+ touch targets, haptic feedback styling, safe-area inset padding (`env(safe-area-inset-bottom)`), and responsive active state pill indicators. Supports dual mode: site-wide navigation (Home/Map, Live Results, Portal, PU Agent, Incidents) on public pages, and operational desk switching (Situation, LGA Desks, Review Desk, Incidents, Menu) within the authenticated Situation Room. |
| **15** | **PWA with Push Notifications & Admin Dispatcher** | ✅ **COMPLETED** | Upgraded PWA manifest (`public/manifest.json`) with app shortcuts, icons, and theme colors. Built service worker (`public/sw.js`) handling offline caching, push notifications, and background notification clicks. Registered in `ConnectivityContext.tsx`. Built `AdminPushDispatcher.tsx` integrated in `AdminView.tsx` with audience targeting, priority badges, live simulated lockscreen preview, cross-tab synchronization, and broadcast dispatch ledger. |
| **16** | **Live Reactive Updates Without Page Refresh** | ✅ **COMPLETED** | Built `src/lib/sync/live-sync.ts` implementing a modern `BroadcastChannel('oyo_election_monitor_live_sync')` pipeline with `window.addEventListener('storage')` fallback. Integrated into `ElectionDataContext.tsx` and `FieldAgentApp.tsx`. Any result upload, candidate edit, election change, announcement, or CMS configuration propagates and rerenders instantly across all observer and desk tabs without browser reload. |
| **17** | **Empty States, Error States & Error Handling** | ✅ **COMPLETED** | Created reusable `src/components/common/ErrorBoundary.tsx` catching component rendering errors with polite civic reassurance, retry mechanisms, and diagnostic disclosure. Created reusable `src/components/common/EmptyState.tsx` and integrated across `CandidateStandingsTable.tsx` (when no candidates are declared), `ReviewDeskView.tsx` (when audit queue is clear), and filter resets. |
| **18** | **Dual-Selfie Field Agent Verification** | ✅ **COMPLETED** | Implemented dual-selfie biometric audit flow. Field agents capture mandatory Morning Attendance Selfie before polling opens and Live Submission Selfie when submitting Form EC8A. In `InspectionDrawer.tsx` (Reviewer desk), added dedicated "Dual-Selfie Audit" tab comparing morning vs submission biometrics side-by-side with SHA-256 validation. |
| **19** | **Live Incident Photo Capture & Offline Sync** | ✅ **COMPLETED** | Integrated `CameraUpload` into Field Observation / Incident modal in `FieldAgentApp.tsx`. Agents can snap live photographic evidence of disruptions, queue surges, or BVAS machine alerts directly to Cloudinary with offline queueing in IndexedDB, auto-retry, and tamper-evident local audit ledger. |
| **20** | **De-jargonify Content Copy (Simple, Plain English)** | ✅ **COMPLETED** | Audited and replaced heavy technical and bureaucratic jargon across the entire platform. Converted cryptic terms (e.g., "Forensic Math Sentinel", "Internal Sentinel Ledger", "Forensic Result Reconciliation") to clear, respectful, citizen-friendly Nigerian English ("Result Math Verification", "Independent Parallel Tally", "Result Verification & Reconciliation") across `oyo-data.ts`, `page.tsx`, `Header.tsx`, `ReviewDeskView.tsx`, and `PublicPortalView.tsx`. |
| **21** | **Complete Oyo State INEC Delimitation (All 14 Federal Constituencies, 351 Wards, Polling Units) & Empty Result States** | ✅ **COMPLETED** | Verified and expanded all 14 official INEC Federal Constituencies (`FC/OY/01` to `FC/OY/14`) in `oyo-data.ts`, with accurate LGA mappings for Ido and Ibarapa constituencies. Polling unit empty states implemented in `PollingUnitInspectionModal.tsx` and results portal: "Election results haven't been submitted for this polling unit / ward / local government." |
| **22** | **Local Government Chairmanship Elections & Live Countdown for Future Elections** | ✅ **COMPLETED** | Added `LOCAL_GOVERNMENT_CHAIRMANSHIP` to `ElectionType`. Added `elec-oyo-lg-chairmanship-2027` to `PUBLIC_ELECTIONS` with scheduled ISO date. Created animated `CountdownTimer.tsx` (Days, Hours, Mins, Secs) and integrated into election discovery selector and results page with informative upcoming empty states. |
| **23** | **Strict Live Camera Only (No File Upload), Permission Guidance Modal & Immutable Submissions** | ✅ **COMPLETED** | Completely eliminated `<input type="file">` fallbacks in `CameraUpload.tsx`. Field agents can only snap authentic live camera photos via modal with reticle framing, front/rear toggle, and freeze-frame confirmation. Added comprehensive browser permission guidance for Chrome, Safari, and Edge. Submissions are marked immutable once saved. |
| **24** | **Constituency/District-Scoped Interactive Map on Results Page** | ✅ **COMPLETED** | Upgraded `OyoStateMap.tsx` with `allowedLgaIds` & `electionName` props. When selecting a Senatorial District or Federal Constituency, only covered LGAs are active; non-covered LGAs are dimmed to 0.12 opacity with disabled pointer events. Embedded scoped map directly on the public results page (`/results`). |
| **25** | **Relocate Agent Sliding Menu to Bottom Nav & Dedicated Sub-Views** | ✅ **COMPLETED** | Relocated field agent sliding menu items into thumb-friendly bottom navigation tabs (Workspace, Form EC8A, Incidents, Comms, Audit Queue) in `MobileBottomNav.tsx` and `FieldAgentApp.tsx`. Synchronized sub-views with `externalTab` prop and direct navigation. |
| **26** | **Situation Room PU Metric Visibility & Strict Role Restriction (Read-Only Metrics/Incidents, No CRUD)** | ✅ **COMPLETED** | Upgraded "Total Polling Units" hero card in `SituationRoomView.tsx` with high-contrast amber `#FBBF24` label, bold white `#FFFFFF` count with drop shadow, and visibility pill. Enforced strict read-only access for `OWNER` / Situation Room role in `Sidebar.tsx` by removing `admin` tab and suppressing all CRUD controls. |
| **27** | **Multi-Console Audible SOS Siren & Broadcast Alerting** | ✅ **COMPLETED** | Synthesized Web Audio API urgent civic alarm siren in `siren.ts` (880Hz / 660Hz alternating tone). Created `SosAlertBanner.tsx` subscribed to `SOS_TRIGGERED` on `live-sync.ts`. Mounted across command consoles (`portal/page.tsx`, Situation Room, Review Desk, Admin) with silence and inspect controls. |
| **28** | **Reviewer Live Side-by-Side EC8A Text Comparison, Fullscreen View & Standardized Download** | ✅ **COMPLETED** | Integrated side-by-side view comparing field agent entered vote tallies with Form EC8A photo in `InspectionDrawer.tsx` / `ReviewDeskView.tsx`. Built full-viewport lightbox overlay with center fit and zoom, and standardized file download format: `[ElectionType]_[LGA]_[Ward]_[PU]_EC8A.jpg`. |
| **29** | **Reviewer Rejection Flow with Reason Selector & Agent Retake Notification** | ✅ **COMPLETED** | Implemented structured rejection modal in `InspectionDrawer.tsx` with reason dropdown (*Blurry / Unreadable Form EC8A*, *Votes tally mismatch*, *Selfie mismatch*, *Incorrect paper*, *Tampered sheet*). Emits `SUBMISSION_REJECTED` via `live-sync.ts` and renders high-priority retake alert banner inside `FieldAgentApp.tsx`. |
| **30** | **Dedicated Modular Admin Console Sub-Pages & Responsive Mobile Cards** | ✅ **COMPLETED** | Enhanced `AdminView.tsx` with `initialTab` and `onTabChange` props for direct sub-view routing. Added responsive mobile card view for candidates on viewports <= 768px, ensuring zero horizontal clipping and touch-optimized action targets. |
| **31** | **Contextual Mobile Bottom Nav Aligned to Each Role Dashboard** | ✅ **COMPLETED** | Upgraded `MobileBottomNav.tsx` with dynamic `getRoleItems()` returning role-specific navigation bars for Public, Field Agent, Reviewer, Supervisor, Situation Room, and Admin consoles. |
| **32** | **Sitewide Mobile Viewport Audit (SOS Button, Demo Switcher, Zero-Overflow)** | ✅ **COMPLETED** | Added floating 1-tap SOS FAB on mobile in `FieldAgentApp.tsx` with safe-area padding (`calc(80px + env(safe-area-inset-bottom))`). Secured demo persona dropdown in `Header.tsx` with `width: min(320px, calc(100vw - 24px))` preventing off-screen clipping down to 320px width. |
| **33** | **Deep De-jargonization of Internal Dashboards** | ✅ **COMPLETED** | Replaced technical and bureaucratic jargon across all dashboards (`Sentinel`, `Forensic`, `Cryptographic`, etc.) with clear, respectful, plain Nigerian civic English (`News Marquee`, `Collation Secretariat`, `Digital device signature and satellite timestamp`). |
| **34** | **End-to-End Push & Messaging System Verification** | ✅ **COMPLETED** | Verified service worker (`public/sw.js`) background notification clicks, PWA manifest shortcuts, live simulated lockscreen preview in `AdminPushDispatcher.tsx`, and cross-tab reactive updates via `live-sync.ts`. |
| **35** | **Live Supabase Fetch Architecture Preparation for Production vs Local Demo** | ✅ **COMPLETED** | Validated `SupabaseDataService` fallback handling across all entities (`elections`, `candidates`, `parties`, `cms`, `users`). Verified complete Next.js 16.4 production build: 17 static/dynamic routes generated cleanly with zero TypeScript errors. |
| **36** | **Mobile Header Centering, Side Menu Consolidation, Public Navbar Removal & `.env.local` Configuration** | ✅ **COMPLETED** | Refactored `Header.tsx` and `PublicHeader.tsx` on mobile to use balanced 3-column layout (38px hamburger left, flex 1 centered title middle, 38px balanced icon right) ensuring zero horizontal clipping. Moved sprawling controls into `Sidebar.tsx` off-canvas drawer (quick search, persona selector, theme toggle, online status). Removed navbar menu and global bottom nav from public pages (`layout.tsx`, `PublicHeader.tsx`). Generated production `.env.local` with Supabase, Cloudinary, and civic configuration keys. |

---

## 3. Phase 2 Architecture & Implementation Plan

```mermaid
graph TD
  subgraph Field Agent Portal
    FA[Field Agent App] -->|Live Camera Only| CAM[Camera Modal with Permission Guidance]
    CAM -->|Form EC8A & Selfies| SUB[Immutable Submission Queue]
    FA -->|Emergency SOS Button| SOS[Broadcast 'SOS_TRIGGERED']
  end

  subgraph Real-Time Sync Channel
    SOS -->|Web Audio API Siren| BC[live-sync.ts BroadcastChannel]
    SUB -->|Instant Live Feed| BC
  end

  subgraph Command Consoles
    BC -->|Alarm & Banner| SR[Situation Room (Read-Only Metrics & Scoped Map)]
    BC -->|Alarm & Banner| RD[Reviewer Desk]
    BC -->|Alarm & Banner| ADM[Modular Admin Console]
  end

  subgraph Reviewer Audit Flow
    RD -->|Side-by-Side Comparison| CMP[EC8A Tally vs Live Photo]
    CMP -->|Fullscreen Lightbox| FS[Evidence Viewer & Download]
    CMP -->|Approve| PUB[Certified Public Results / Map]
    CMP -->|Reject with Reason| REJ[Broadcast 'SUBMISSION_REJECTED' to Agent]
  end

  subgraph Public Results Experience
    PUB --> ED[Election Discovery Selector (14 FCs + Sen + Gov + LG Chairmanship)]
    ED --> CT[Live Countdown Timer for Scheduled Elections]
    ED --> MAP[Scoped Authentic Oyo State Map (Covered LGAs Active, Rest Dimmed)]
    ED --> CST[Candidate Standings Table (APM Winner) & Empty States]
  end
```

### Execution Strategy & Milestones
1. **Milestone 1 — Data & Future Elections (Tasks 21, 22)**: Completed. 14 Federal Constituencies, LG Chairmanship, Countdown timer, and empty states.
2. **Milestone 2 — Live Camera & Immutability (Task 23)**: Completed. Strict HTML5 camera only, permission guidance modal, immutability lock.
3. **Milestone 3 — Scoped Map & Read-Only Situation Room (Tasks 24, 26)**: Completed. Dimmed unselected LGAs, high-contrast PU count, no CRUD for Situation Room.
4. **Milestone 4 — Emergency Siren Alerting (Task 27)**: Completed. Web Audio API siren and SOS broadcast banner.
5. **Milestone 5 — Reviewer Desk Audit & Rejection Workflow (Tasks 28, 29)**: Side-by-side EC8A tally vs photo, fullscreen zoom, standardized file download, and rejection with reason selector notifying field agent.
6. **Milestone 6 — Navigation & Admin Console Modularization (Tasks 25, 30, 31)**: Relocate agent sliding menu to bottom nav, modularize admin into dedicated sub-views, and customize bottom nav by role.
7. **Milestone 7 — Mobile Viewport Hardening, De-jargonization & Build Verification (Tasks 32, 33, 34, 35)**: Sitewide zero-overflow audit, plain civic copy, push/messaging check, and clean production build.
8. **Milestone 8 — Mobile Header Centering, Side Menu Migration, Public Navbar Removal & `.env.local` (Task 36)**: Centered mobile product title with balanced 38px grid layout, moved sprawling controls into off-canvas side menu (`Sidebar.tsx`), removed navbar menu and global bottom nav from public pages, and generated `.env.local`.

---

## 4. Key Files & Repository Architecture

```
oyo-election-monitor/
├── public/
│   ├── oyo-state-lg-map.png          # Authentic 1551x1396 Oyo State Local Government map
│   └── favicon.ico                   # Platform favicon
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── upload/
│   │   │       └── cloudinary/
│   │   │           └── route.ts      # Cloudinary direct upload endpoint with local fallback
│   │   ├── portal/
│   │   │   └── page.tsx              # Role-gated Situation Room Portal with LGA scoping
│   │   ├── results/
│   │   │   └── page.tsx              # Public verified results portal with APM winning tallies
│   │   ├── page.tsx                  # Public homepage with live collation feed and map
│   │   └── layout.tsx                # App root layout with theme and data providers
│   ├── components/
│   │   ├── admin/
│   │   │   └── AdminView.tsx         # Full CRUD: Candidates, Elections, CMS, Parties, Users
│   │   ├── common/
│   │   │   ├── CameraUpload.tsx      # Device camera capture & Cloudinary uploader
│   │   │   ├── Sidebar.tsx           # Role-gated navigation with assigned LGA scoping
│   │   │   └── Header.tsx            # Top institutional navigation with live WAT clock
│   │   ├── field-agent/
│   │   │   └── FieldAgentApp.tsx     # Form EC8A photographic result sheet submission
│   │   ├── lga/
│   │   │   └── LGADesksView.tsx      # 33 LGA operational desks with supervisor isolation
│   │   ├── public/
│   │   │   ├── OyoStateMap.tsx       # Authentic interactive map using root PNG asset
│   │   │   ├── CandidateStandingsTable.tsx # Live candidate standings with photo display
│   │   │   └── ElectionDiscoverySelector.tsx # Category and election switcher
│   │   ├── reviewer/
│   │   │   └── ReviewDeskView.tsx    # Dual-review audit desk for Form EC8A inspection
│   │   └── supervisor/
│   │       └── SupervisorView.tsx    # Ward supervision roster and incidents triage
│   ├── contexts/
│   │   └── ElectionDataContext.tsx   # Global state provider synced with Supabase & localStorage
│   ├── data/
│   │   └── oyo-data.ts               # Authoritative seed dataset (33 LGAs, APM winners, accounts)
│   ├── lib/
│   │   └── supabase/
│   │       ├── client.ts             # Supabase browser client
│   │       └── data-service.ts       # Live CRUD synchronization service
│   └── types/
│       └── index.ts                  # TypeScript definitions for entities, roles, and results
├── supabase/
│   ├── schema.sql                    # Master PostgreSQL DDL schema with RLS and enums
│   └── seed.sql                      # Complete seed migration script for Supabase
├── TASKS_PROGRESS.md                 # This progress tracker document
├── Oyo State LG map.png              # Authentic source map in repository root
└── package.json                      # Project dependencies and npm scripts
```

---

## 5. How to Run Locally & Verify Features

### A. Start Development Server
```bash
npm run dev -- -p 3000
```
Server will be accessible at `http://localhost:3000`.

### B. Verify APM Candidates Winning
1. Navigate to `http://localhost:3000/results`.
2. Inspect the **Candidate Standings** table:
   - **Governorship**: APM candidate **ADEKANMBI ABIMBOLA** leads with 492,680 votes (52.4%).
   - Switch to **Oyo South Senatorial**: APM candidate **ADEDEJI STANLEY OLAJIDE** leads with 134,800 votes (54.8%).
   - Switch to **Oyo Central Senatorial**: APM candidate **OGUNTOYINBO OLUFEMI AJADI** leads with 128,420 votes (54.8%).
   - Switch to **Oyo North Senatorial**: APM candidate **PELLER SHINA ABIOLA** leads with 138,540 votes (54.9%).
   - Switch to **House of Reps (Ibadan North)**: APM candidate **OLATUNBOSUN SEGUN AYOBAMI** leads with 34,840 votes (54.3%).
   - Switch to **House of Reps (Ibadan NE/SE)**: APM candidate **ADIGUN ABASS ADEKUNLE** leads with 39,410 votes (53.8%).

### C. Verify Interactive Authentic Map
1. Navigate to `http://localhost:3000/#map` or the home page map section.
2. The authentic `Oyo State LG map.png` is rendered with interactive hotspots for all 33 LGAs.
3. Hovering over any LGA displays a glowing gold beacon showing the APM leading vote share.
4. Click on any LGA (e.g. Ibadan North, Ogbomoso North, Iseyin, Saki West) to open the drill-down inspection drawer.

### D. Verify LG Supervisor / Reviewer Scoping
1. Navigate to `http://localhost:3000/portal`.
2. Select or log in as **Supervisor** (`supervisor@oyomonitor.org`).
3. Notice the Sidebar navigation menu:
   - It only displays **"My Desk (Ibadan North)"** and **"Ibadan North Incidents"**.
   - Navigating to **Local Governments** locks the view exclusively to Ibadan North with the banner: *"Assigned Local Government Desk: Ibadan North (OY/01) — Scoped Operational Access Active"*.
   - All other 32 LGAs are hidden and sequestered.
4. Repeat for **Reviewer** (`reviewer@oyomonitor.org`): The audit queue and LGA desks are restricted to their assigned jurisdiction.

### E. Verify Admin Full CRUD & CMS
1. Log in to `http://localhost:3000/portal` as **Super Admin** (`admin@oyomonitor.org`).
2. Go to **System Master Data & CMS**:
   - **Candidates Tab**: Add, edit running mate, age, qualifications, votes, or snap candidate portrait photos.
   - **Elections & Dates Tab**: Full CRUD to change scheduled dates, create new elections, or pause events.
   - **Website Content CMS Tab**: Manage the mission logo, authentic map image, headlines, tickers, and view real-time visitor preview.
   - **Users & Observers Tab**: Full CRUD for accounts with dropdown selecting from all 33 LGAs for jurisdictional scoping.

### F. Verify Camera Snapshot Upload
1. In the **Field Agent App** or in the **Admin Candidate / CMS tabs**, click **"Capture / Snap Photo"**.
2. Live camera activates using `navigator.mediaDevices.getUserMedia` with rear/front camera toggle.
3. Click **"Snap Photo"**; the canvas captures the frame and uploads directly to `/api/upload/cloudinary`.

---

## 6. Supabase Live Migration Guide

When deploying to a live Supabase project:
1. Open your **Supabase Dashboard** > **SQL Editor**.
2. Run `supabase/schema.sql` to initialize enums, tables, and Row Level Security policies.
3. Run `supabase/seed.sql` to populate all 33 LGAs, political parties, APM winning candidates, default demo accounts, and CMS content.
4. Configure your `.env.local` with your live Supabase credentials:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   ```
5. Configure your Cloudinary credentials:
   ```env
   NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=your-cloud-name
   CLOUDINARY_API_KEY=your-api-key
   CLOUDINARY_API_SECRET=your-api-secret
   ```

---

## 7. Future Considerations & Notes for Next Agent

- **IndexedDB Sync**: The field agent app utilizes local storage and offline queueing for Form EC8A submissions when cellular networks in rural areas (e.g., Oke-Ogun) drop offline.
- **Authentic Map Overlay**: Hotspots on `public/oyo-state-lg-map.png` are calibrated to `viewBox="0 0 1551 1396"`. If the map image is replaced in the CMS, ensure the aspect ratio matches `1551 / 1396 = 1.11`.
- **APM Candidate Consistency**: APM candidates must remain the projected winners across all elections per user specifications.
