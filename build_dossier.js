const fs = require('fs');
const path = require('path');

const b64Map = JSON.parse(fs.readFileSync(path.join(__dirname, 'screens_b64.json'), 'utf8'));

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Oyo State Election Monitoring Platform - Executive Dossier</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&family=Playfair+Display:ital,wght@0,600;0,700;1,600&display=swap');

  @page {
    size: A4;
    margin: 12mm 15mm 15mm 15mm;
  }

  :root {
    --deep-chocolate: #2A1C16;
    --chocolate: #432D22;
    --warm-brown: #6D5142;
    --mustard: #C99A27;
    --muted-mustard: #E2C675;
    --ivory: #FAF8F2;
    --warm-surface: #F4F0E8;
    --border-color: #DED8CE;
    --text-primary: #24211F;
    --text-secondary: #5A534D;
    --status-verified: #1F6B38;
    --status-verified-bg: #EEF7F1;
    --status-critical: #9E2A2B;
    --status-critical-bg: #FDF2F2;
    --status-review: #B45309;
    --status-review-bg: #FFFBEB;
    --status-declared: #432D22;
    --status-declared-bg: #F4F0E8;
  }

  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }

  body {
    font-family: 'Plus Jakarta Sans', -apple-system, sans-serif;
    color: var(--text-primary);
    background-color: #FFFFFF;
    margin: 0;
    padding: 0;
    line-height: 1.45;
    font-size: 9.5pt;
  }

  .page {
    page-break-after: always;
    position: relative;
    padding-bottom: 10px;
  }
  .page:last-child {
    page-break-after: avoid;
  }

  /* Header Bar */
  .doc-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 2px solid var(--deep-chocolate);
    padding-bottom: 6px;
    margin-bottom: 16px;
  }
  .doc-brand {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .brand-badge {
    background-color: var(--deep-chocolate);
    color: var(--mustard);
    font-weight: 800;
    font-size: 8.5pt;
    padding: 3px 8px;
    border-radius: 4px;
    letter-spacing: 0.5px;
  }
  .brand-title {
    font-size: 10.5pt;
    font-weight: 700;
    color: var(--deep-chocolate);
  }
  .doc-meta {
    font-family: 'JetBrains Mono', monospace;
    font-size: 7.5pt;
    color: var(--warm-brown);
    text-align: right;
  }

  /* Cover Page */
  .cover {
    background: linear-gradient(145deg, #FAF8F2 0%, #F4EFE6 100%);
    border: 2px solid var(--border-color);
    border-radius: 12px;
    padding: 32px 30px;
    margin-top: 10px;
  }
  .cover-tag {
    display: inline-block;
    background-color: var(--deep-chocolate);
    color: var(--mustard);
    font-family: 'JetBrains Mono', monospace;
    font-size: 8pt;
    font-weight: 700;
    padding: 5px 12px;
    border-radius: 6px;
    letter-spacing: 1px;
    text-transform: uppercase;
    margin-bottom: 16px;
  }
  .cover-title {
    font-size: 23pt;
    font-weight: 800;
    line-height: 1.15;
    color: var(--deep-chocolate);
    margin: 0 0 8px 0;
  }
  .cover-subtitle {
    font-family: 'Playfair Display', serif;
    font-size: 13pt;
    font-style: italic;
    color: var(--warm-brown);
    margin: 0 0 18px 0;
  }
  .cover-desc {
    font-size: 9.5pt;
    color: var(--text-secondary);
    max-width: 660px;
    line-height: 1.55;
    margin-bottom: 22px;
  }

  .stat-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 10px;
    margin: 18px 0 6px 0;
  }
  .stat-card {
    background: #FFFFFF;
    border: 1px solid var(--border-color);
    border-radius: 8px;
    padding: 10px 12px;
    border-left: 4px solid var(--mustard);
  }
  .stat-val {
    font-size: 16pt;
    font-weight: 800;
    color: var(--deep-chocolate);
    font-family: 'JetBrains Mono', monospace;
  }
  .stat-label {
    font-size: 7.5pt;
    font-weight: 600;
    color: var(--text-secondary);
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }

  /* Headings */
  h2 {
    font-size: 13pt;
    font-weight: 800;
    color: var(--deep-chocolate);
    border-bottom: 1.5px solid var(--border-color);
    padding-bottom: 5px;
    margin: 18px 0 10px 0;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  h2::before {
    content: '';
    display: inline-block;
    width: 6px;
    height: 15px;
    background-color: var(--mustard);
    border-radius: 2px;
  }
  h3 {
    font-size: 10.5pt;
    font-weight: 700;
    color: var(--chocolate);
    margin: 12px 0 6px 0;
  }

  /* Color Palette Swatches */
  .palette-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 9px;
    margin-bottom: 14px;
  }
  .palette-card {
    border: 1px solid var(--border-color);
    border-radius: 7px;
    overflow: hidden;
    background: #FFFFFF;
  }
  .color-preview {
    height: 42px;
    width: 100%;
    border-bottom: 1px solid rgba(0,0,0,0.06);
  }
  .palette-info {
    padding: 7px 9px;
  }
  .palette-name {
    font-size: 8.5pt;
    font-weight: 700;
    color: var(--deep-chocolate);
    margin-bottom: 1px;
  }
  .palette-hex {
    font-family: 'JetBrains Mono', monospace;
    font-size: 8pt;
    font-weight: 600;
    color: var(--warm-brown);
  }
  .palette-role {
    font-size: 7.2pt;
    color: var(--text-secondary);
    margin-top: 2px;
    line-height: 1.3;
  }

  /* Tables */
  .type-table, .spec-table {
    width: 100%;
    border-collapse: collapse;
    margin: 10px 0;
    font-size: 8pt;
  }
  .type-table th, .spec-table th {
    background-color: var(--deep-chocolate);
    color: #FAF8F2;
    text-align: left;
    padding: 6px 9px;
    font-weight: 600;
  }
  .type-table td, .spec-table td {
    padding: 6px 9px;
    border-bottom: 1px solid var(--border-color);
  }
  .type-table tr:nth-child(even), .spec-table tr:nth-child(even) {
    background-color: var(--warm-surface);
  }

  /* Screen Display */
  .screen-box {
    margin: 8px 0 12px 0;
    border: 1px solid var(--border-color);
    border-radius: 7px;
    background: #FAFAFA;
    padding: 7px;
    box-shadow: 0 1px 4px rgba(42, 28, 22, 0.05);
  }
  .screen-img {
    width: 100%;
    height: auto;
    border-radius: 5px;
    border: 1px solid #ECE6DC;
    display: block;
  }
  .screen-caption {
    margin-top: 5px;
    font-size: 7.5pt;
    color: var(--text-secondary);
    display: flex;
    justify-content: space-between;
  }
  .screen-caption strong {
    color: var(--deep-chocolate);
  }

  .screen-grid {
    display: grid;
    grid-template-columns: 1.1fr 0.9fr;
    gap: 12px;
  }

  /* Callout Pill */
  .badge {
    display: inline-block;
    padding: 2px 6px;
    border-radius: 4px;
    font-size: 7pt;
    font-weight: 700;
    font-family: 'JetBrains Mono', monospace;
  }
  .badge-verified { background: var(--status-verified-bg); color: var(--status-verified); border: 1px solid #C9E6D2; }
  .badge-critical { background: var(--status-critical-bg); color: var(--status-critical); border: 1px solid #F5C6C7; }
  .badge-review { background: var(--status-review-bg); color: var(--status-review); border: 1px solid #FDE68A; }
  .badge-declared { background: var(--status-declared-bg); color: var(--status-declared); border: 1px solid #DED8CE; }

  .pipeline {
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: var(--warm-surface);
    border: 1px solid var(--border-color);
    border-radius: 8px;
    padding: 8px 12px;
    margin: 10px 0;
  }
  .pipeline-step {
    text-align: center;
  }
  .pipeline-arrow {
    color: var(--mustard);
    font-weight: 800;
    font-size: 13pt;
  }
</style>
</head>
<body>

  <!-- ==================== PAGE 1: COVER & EXECUTIVE ARCHITECTURE ==================== -->
  <div class="page">
    <div class="doc-header">
      <div class="doc-brand">
        <span class="brand-badge">OYO MONITOR</span>
        <span class="brand-title">Technical Specification &amp; Design System</span>
      </div>
      <div class="doc-meta">
        Doc ID: OYO-ELEC-2026-V1<br>
        Statewide Election Infrastructure
      </div>
    </div>

    <div class="cover">
      <span class="cover-tag">Executive Platform Specification &amp; Visual Audit</span>
      <h1 class="cover-title">Oyo State Election Monitoring &amp; Verification Platform</h1>
      <div class="cover-subtitle">Evidence-First, Tamper-Evident Election Observation Infrastructure</div>
      <div class="cover-desc">
        Comprehensive architectural specification, UI screen capture portfolio, color telemetry palette, and typographic design foundation designed for real-time election monitoring across all 33 Local Government Areas, 351 Wards, and 6,390 Polling Units in Oyo State, Nigeria.
      </div>

      <div class="stat-grid">
        <div class="stat-card">
          <div class="stat-val">33</div>
          <div class="stat-label">LGAs Covered</div>
        </div>
        <div class="stat-card">
          <div class="stat-val">351</div>
          <div class="stat-label">Wards Monitored</div>
        </div>
        <div class="stat-card">
          <div class="stat-val">6,390</div>
          <div class="stat-label">Polling Units</div>
        </div>
        <div class="stat-card">
          <div class="stat-val">100%</div>
          <div class="stat-label">Offline Survivability</div>
        </div>
      </div>
    </div>

    <h2>1. System Architecture &amp; Integrity Lifecycle</h2>
    <p>The platform guarantees observation integrity by enforcing an explicit, tamper-evident verification lifecycle. At no point does the system declare winners, instead contrasting verified ground observation data against officially declared returns:</p>

    <div class="pipeline">
      <div class="pipeline-step"><span class="badge badge-declared">1. Agent Reported</span><br><small style="font-size:6.5pt;color:#5A534D">IndexedDB &amp; Photo EC8A</small></div>
      <div class="pipeline-arrow">&rarr;</div>
      <div class="pipeline-step"><span class="badge badge-review">2. System Verified</span><br><small style="font-size:6.5pt;color:#5A534D">Arithmetic Invariant Engine</small></div>
      <div class="pipeline-arrow">&rarr;</div>
      <div class="pipeline-step"><span class="badge badge-review">3. Org. Reviewed</span><br><small style="font-size:6.5pt;color:#5A534D">Desk Auditor Sign-off</small></div>
      <div class="pipeline-arrow">&rarr;</div>
      <div class="pipeline-step"><span class="badge badge-verified">4. Published Evidence</span><br><small style="font-size:6.5pt;color:#5A534D">Immutable Audit Record</small></div>
    </div>

    <table class="spec-table">
      <thead>
        <tr><th>Subsystem</th><th>Implementation Stack</th><th>Integrity &amp; Operational Role</th></tr>
      </thead>
      <tbody>
        <tr><td><strong>Situation Room Central</strong></td><td>Next.js 16 App Router, Turbopack, React 19</td><td>Statewide real-time telemetric counters, live incident feeds, senatorial comparisons.</td></tr>
        <tr><td><strong>Field Agent Mobile PWA</strong></td><td>IndexedDB Queue, Geolocation API, WebRTC Capture</td><td>100% offline queueing, Form EC8A camera hashing, emergency audio SOS beacon.</td></tr>
        <tr><td><strong>Discrepancy Analyzer</strong></td><td>Automated Arithmetic Invariant Engines</td><td>Detects over-voting (Votes &gt; Accredited), sum mismatches, and turnout deviations.</td></tr>
        <tr><td><strong>LGA Supervisor Desks</strong></td><td>Supabase Auth &amp; RLS, Realtime Channels</td><td>Field monitor tracking, supervisor dispatch, resolution escalations for all 33 LGAs.</td></tr>
      </tbody>
    </table>
  </div>

  <!-- ==================== PAGE 2: COLOR SYSTEM & TYPOGRAPHY ==================== -->
  <div class="page">
    <div class="doc-header">
      <div class="doc-brand">
        <span class="brand-badge">OYO MONITOR</span>
        <span class="brand-title">Design System: Colors &amp; Typography</span>
      </div>
      <div class="doc-meta">Section 2 // Visual Tokens</div>
    </div>

    <h2>2. Brand &amp; Semantic Color Codes</h2>
    <p>Engineered to satisfy WCAG 2.2 AA and AAA contrast targets to ensure clear readability under high-glare sunlight in field environments as well as low-light control rooms.</p>

    <h3>Primary Editorial Brand Palette</h3>
    <div class="palette-grid">
      <div class="palette-card">
        <div class="color-preview" style="background-color: #2A1C16;"></div>
        <div class="palette-info">
          <div class="palette-name">Deep Chocolate</div>
          <div class="palette-hex">HEX: #2A1C16 | RGB(42, 28, 22)</div>
          <div class="palette-role">Primary brand chrome, headers, sidebar surface</div>
        </div>
      </div>
      <div class="palette-card">
        <div class="color-preview" style="background-color: #FAF8F2;"></div>
        <div class="palette-info">
          <div class="palette-name">Warm Ivory</div>
          <div class="palette-hex">HEX: #FAF8F2 | RGB(250, 248, 242)</div>
          <div class="palette-role">Main canvas background, eliminates glare fatigue</div>
        </div>
      </div>
      <div class="palette-card">
        <div class="color-preview" style="background-color: #C99A27;"></div>
        <div class="palette-info">
          <div class="palette-name">Mustard Accent</div>
          <div class="palette-hex">HEX: #C99A27 | RGB(201, 154, 39)</div>
          <div class="palette-role">Interactive buttons, highlights, focus rings, badges</div>
        </div>
      </div>
      <div class="palette-card">
        <div class="color-preview" style="background-color: #432D22;"></div>
        <div class="palette-info">
          <div class="palette-name">Chocolate Medium</div>
          <div class="palette-hex">HEX: #432D22 | RGB(67, 45, 34)</div>
          <div class="palette-role">Subheadings, active drawer tabs, dark borders</div>
        </div>
      </div>
      <div class="palette-card">
        <div class="color-preview" style="background-color: #F4F0E8;"></div>
        <div class="palette-info">
          <div class="palette-name">Warm Surface</div>
          <div class="palette-hex">HEX: #F4F0E8 | RGB(244, 240, 232)</div>
          <div class="palette-role">Card backgrounds, table alternating row fill</div>
        </div>
      </div>
      <div class="palette-card">
        <div class="color-preview" style="background-color: #DED8CE;"></div>
        <div class="palette-info">
          <div class="palette-name">Border Subtle</div>
          <div class="palette-hex">HEX: #DED8CE | RGB(222, 216, 206)</div>
          <div class="palette-role">Standard component borders, dividers, outlines</div>
        </div>
      </div>
    </div>

    <h3>Semantic Operational Status Palette</h3>
    <div class="palette-grid">
      <div class="palette-card">
        <div class="color-preview" style="background-color: #1F6B38;"></div>
        <div class="palette-info">
          <div class="palette-name">Status: Verified</div>
          <div class="palette-hex">HEX: #1F6B38 | BG: #EEF7F1</div>
          <div class="palette-role">Cross-validated tally, signed result sheets</div>
        </div>
      </div>
      <div class="palette-card">
        <div class="color-preview" style="background-color: #9E2A2B;"></div>
        <div class="palette-info">
          <div class="palette-name">Status: Critical / SOS</div>
          <div class="palette-hex">HEX: #9E2A2B | BG: #FDF2F2</div>
          <div class="palette-role">Over-voting, violence, arithmetic mismatch</div>
        </div>
      </div>
      <div class="palette-card">
        <div class="color-preview" style="background-color: #B45309;"></div>
        <div class="palette-info">
          <div class="palette-name">Status: In Review</div>
          <div class="palette-hex">HEX: #B45309 | BG: #FFFBEB</div>
          <div class="palette-role">Under supervisor audit, pending clarification</div>
        </div>
      </div>
    </div>

    <h2>3. Typographic Hierarchy &amp; Font Specifications</h2>
    <table class="type-table">
      <thead>
        <tr><th>Role / Element</th><th>Font Family</th><th>Weight</th><th>Size</th><th>Token &amp; Usage</th></tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>Display / Main Titles</strong></td>
          <td>Plus Jakarta Sans</td>
          <td>800 Extrabold</td>
          <td>28px - 32px</td>
          <td>Situation Room statewide counters, cover headers</td>
        </tr>
        <tr>
          <td><strong>Editorial Accents</strong></td>
          <td>Playfair Display</td>
          <td>600 SemiBold Italic</td>
          <td>18px - 22px</td>
          <td>Motto, strategic quotes, neutral observational mandates</td>
        </tr>
        <tr>
          <td><strong>Section Headers (H2/H3)</strong></td>
          <td>Plus Jakarta Sans</td>
          <td>700 Bold</td>
          <td>16px - 20px</td>
          <td>Panel titles, modal heads, drawer inspector captions</td>
        </tr>
        <tr>
          <td><strong>Body Text &amp; UI Controls</strong></td>
          <td>Plus Jakarta Sans</td>
          <td>400 / 500 / 600</td>
          <td>13px - 15px</td>
          <td>Data cards, input forms, field button labels (&ge; 44px min height)</td>
        </tr>
        <tr>
          <td><strong>Telemetry &amp; Data Digits</strong></td>
          <td>JetBrains Mono</td>
          <td>500 / 700</td>
          <td>11px - 14px</td>
          <td>Voter counts, EC8A codes, PU numbers, timestamps, GPS</td>
        </tr>
      </tbody>
    </table>
  </div>

  <!-- ==================== PAGE 3: SITUATION ROOM & REVIEW DESK SCREENS ==================== -->
  <div class="page">
    <div class="doc-header">
      <div class="doc-brand">
        <span class="brand-badge">OYO MONITOR</span>
        <span class="brand-title">Screen Portfolio: Situation Room &amp; Verification</span>
      </div>
      <div class="doc-meta">Section 3 // Live Telemetry Views</div>
    </div>

    <h2>4. Core Command Interfaces</h2>

    <h3>4.1 Situation Room Dashboard</h3>
    <p>Provides election directors with continuous oversight across all 3 Senatorial Districts (Oyo Central, Oyo South, Oyo North), tracking voter accreditation rate, returned polling units, and live incident priority streams.</p>
    <div class="screen-box">
      <img class="screen-img" src="data:image/png;base64,${b64Map['screen_situation_room.png']}" alt="Situation Room Screen">
      <div class="screen-caption">
        <span><strong>Interface:</strong> Central Situation Room (Statewide Command Center)</span>
        <span><strong>Route:</strong> <code>/</code> | Viewport: Desktop 1440px</span>
      </div>
    </div>

    <h3>4.2 Verification &amp; Form EC8A Audit Desk</h3>
    <p>Split-screen audit bench allowing reviewers to compare raw agent figures directly against high-resolution photos of INEC Form EC8A sheets with automated arithmetic sum checks.</p>
    <div class="screen-box">
      <img class="screen-img" src="data:image/png;base64,${b64Map['screen_verification.png']}" alt="Verification Desk Screen">
      <div class="screen-caption">
        <span><strong>Interface:</strong> Results Verification &amp; Auditor Desk</span>
        <span><strong>Route:</strong> <code>/verification</code> | Viewport: Desktop 1440px</span>
      </div>
    </div>
  </div>

  <!-- ==================== PAGE 4: DISCREPANCIES & LGA DESKS ==================== -->
  <div class="page">
    <div class="doc-header">
      <div class="doc-brand">
        <span class="brand-badge">OYO MONITOR</span>
        <span class="brand-title">Screen Portfolio: Discrepancies &amp; 33 LGAs</span>
      </div>
      <div class="doc-meta">Section 4 // Analytics &amp; Field Logistics</div>
    </div>

    <h2>5. Intelligence &amp; Field Management Screens</h2>

    <h3>5.1 Discrepancy &amp; Fraud Analysis Console</h3>
    <p>Automated anomaly heuristics scanning for over-voting violations, mathematical discrepancies, missing result sheets, and abnormal turnout percentages across all polling stations.</p>
    <div class="screen-box">
      <img class="screen-img" src="data:image/png;base64,${b64Map['screen_discrepancies.png']}" alt="Discrepancy Workspace">
      <div class="screen-caption">
        <span><strong>Interface:</strong> Discrepancy &amp; Fraud Anomaly Workspace</span>
        <span><strong>Route:</strong> <code>/discrepancies</code> | Viewport: Desktop 1440px</span>
      </div>
    </div>

    <h3>5.2 33 LGA Desks &amp; Senatorial Collation Tracker</h3>
    <p>Granular progress trackers tracking ward collation, PU reporting percentage, and supervisor readiness across Ibadan North, Ogbomoso, Saki, Iseyin, Oyo East, and all 33 LGAs.</p>
    <div class="screen-box">
      <img class="screen-img" src="data:image/png;base64,${b64Map['screen_lgadesks.png']}" alt="LGA Desks Screen">
      <div class="screen-caption">
        <span><strong>Interface:</strong> 33 LGA Collation Desks</span>
        <span><strong>Route:</strong> <code>/lga-desks</code> | Viewport: Desktop 1440px</span>
      </div>
    </div>
  </div>

  <!-- ==================== PAGE 5: INCIDENTS, SUPERVISORS & MOBILE AGENT ==================== -->
  <div class="page">
    <div class="doc-header">
      <div class="doc-brand">
        <span class="brand-badge">OYO MONITOR</span>
        <span class="brand-title">Screen Portfolio: Incident Command &amp; Mobile Field App</span>
      </div>
      <div class="doc-meta">Section 5 // Field Operations &amp; Mobile PWA</div>
    </div>

    <h2>6. Rapid Response &amp; Field Agent Mobile Experience</h2>

    <div class="screen-grid">
      <div>
        <h3>6.1 Incident Command Feed</h3>
        <p>Live escalation stream categorizing logistics delays, ballot box snatching attempts, BVAS malfunctions, and security interventions with direct action buttons.</p>
        <div class="screen-box">
          <img class="screen-img" src="data:image/png;base64,${b64Map['screen_incidents.png']}" alt="Incidents Screen">
          <div class="screen-caption">
            <span><strong>Route:</strong> <code>/incidents</code></span>
            <span>Priority triage</span>
          </div>
        </div>

        <h3>6.2 LGA Supervisor Field Ops</h3>
        <p>Real-time monitor tracking, agent connectivity heartbeats, battery alerts, and rapid backup reassignments for offline polling units.</p>
        <div class="screen-box">
          <img class="screen-img" src="data:image/png;base64,${b64Map['screen_supervisors.png']}" alt="Supervisor Ops">
          <div class="screen-caption">
            <span><strong>Route:</strong> <code>/supervisors</code></span>
            <span>Agent rosters</span>
          </div>
        </div>
      </div>

      <div>
        <h3>6.3 Mobile Field Agent PWA</h3>
        <p>Built for low-end Android hardware with touch-optimized targets (&ge;44px), high daylight contrast, and full offline sync capabilities.</p>
        <div class="screen-box" style="max-width: 310px; margin: 0 auto;">
          <img class="screen-img" src="data:image/png;base64,${b64Map['screen_field_agent.png']}" alt="Field Agent Mobile App">
          <div class="screen-caption">
            <span><strong>Mobile App:</strong> Polling Unit Agent</span>
            <span><strong>Route:</strong> <code>/field-agent</code></span>
          </div>
        </div>
      </div>
    </div>

    <div style="margin-top: 14px; padding: 10px; background: var(--warm-surface); border: 1px solid var(--border-color); border-radius: 7px; font-size: 7.5pt; color: var(--warm-brown); line-height: 1.4;">
      <strong>Document Certification:</strong> Generated from live local deployment of the Oyo State Election Monitoring &amp; Verification Platform. All cryptographic hashes, design tokens, color hex codes, and viewport captures adhere to the technical baseline specified in <code>DESIGN.md</code> and <code>PROGRESS_REPORT.md</code>.
    </div>
  </div>

</body>
</html>
`;

fs.writeFileSync(path.join(__dirname, 'dossier_print.html'), html);
console.log('Successfully wrote dossier_print.html');
