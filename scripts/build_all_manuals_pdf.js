const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const rootDir = path.resolve(__dirname, '..');

// Helper to load image as base64
function getImgB64(filename) {
  const p = path.join(rootDir, 'public', 'images', 'manuals', filename);
  if (fs.existsSync(p)) {
    return `data:image/png;base64,${fs.readFileSync(p).toString('base64')}`;
  }
  const rootP = path.join(rootDir, filename);
  if (fs.existsSync(rootP)) {
    return `data:image/png;base64,${fs.readFileSync(rootP).toString('base64')}`;
  }
  return '';
}

// Convert HTML file to PDF using Edge Headless
function convertHtmlToPdf(htmlPath, pdfPath) {
  console.log(`Converting ${path.basename(htmlPath)} to PDF...`);
  const fileUrl = 'file:///' + encodeURI(htmlPath.replace(/\\/g, '/')).replace(/#/g, '%23');
  const res = spawnSync(edgePath, [
    '--headless',
    '--disable-gpu',
    '--no-pdf-header-footer',
    `--print-to-pdf=${pdfPath}`,
    fileUrl
  ], { encoding: 'utf8', timeout: 120000 });

  if (fs.existsSync(pdfPath)) {
    const stats = fs.statSync(pdfPath);
    console.log(`✓ Created: ${path.basename(pdfPath)} (${(stats.size / 1024).toFixed(1)} KB)`);
    return true;
  } else {
    console.error(`✗ Failed to create ${path.basename(pdfPath)}:`, res.stderr);
    return false;
  }
}

// Load high-resolution embedded screenshots
const imgVerification = getImgB64('screen_verification.png');
const imgDiscrepancies = getImgB64('screen_discrepancies.png');
const imgIncidents = getImgB64('screen_incidents.png');
const imgLgadesks = getImgB64('screen_lgadesks.png');
const imgSituationRoom = getImgB64('screen_situation_room.png');
const imgFieldAgent = getImgB64('screen_field_agent.png');
const imgAgent = getImgB64('screen_agent.png');
const imgSupervisors = getImgB64('screen_supervisors.png');
const imgMap = getImgB64('Oyo State LG map.png');

// Shared CSS Styles for all 3 manuals
const sharedStyles = `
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
    --border-color: #D2C8BA;
    --border-subtle: #E8E2D8;
    --text-primary: #1F1916;
    --text-secondary: #4A3E37;
    --text-muted: #6B5E55;
    --status-verified: #1F6B38;
    --status-verified-bg: #EEF7F1;
    --status-verified-border: #C9E6D2;
    --status-critical: #9E2A2B;
    --status-critical-bg: #FDF2F2;
    --status-critical-border: #F5C6C7;
    --status-review: #B45309;
    --status-review-bg: #FFFBEB;
    --status-review-border: #FDE68A;
  }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    color: var(--text-primary);
    background-color: #FFFFFF;
    margin: 0;
    padding: 0;
    line-height: 1.45;
    font-size: 8.5pt;
  }
  .page-break {
    page-break-after: always;
  }
  .page-break-before {
    page-break-before: always;
  }
  .avoid-break {
    page-break-inside: avoid;
  }
  
  /* Running Header & Footer */
  .doc-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 2px solid var(--deep-chocolate);
    padding-bottom: 4px;
    margin-bottom: 10px;
    font-size: 7.5pt;
    font-weight: 700;
    color: var(--warm-brown);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
  .doc-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-top: 1px solid var(--border-color);
    padding-top: 4px;
    margin-top: 14px;
    font-size: 7pt;
    color: var(--text-muted);
  }

  /* Cover Page */
  .cover {
    min-height: 90vh;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 10px 5px;
  }
  .cover-badge {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    background: var(--deep-chocolate);
    color: var(--ivory);
    padding: 5px 12px;
    border-radius: 9999px;
    font-size: 7.5pt;
    font-weight: 700;
    letter-spacing: 0.04em;
    margin-bottom: 14px;
  }
  .cover-badge .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--mustard);
  }
  .cover-title {
    font-size: 22pt;
    font-weight: 800;
    color: var(--deep-chocolate);
    line-height: 1.15;
    margin: 0 0 8px 0;
    letter-spacing: -0.02em;
  }
  .cover-subtitle {
    font-size: 11pt;
    color: var(--mustard);
    font-weight: 700;
    margin: 0 0 12px 0;
    line-height: 1.35;
  }
  .cover-desc {
    font-size: 8.5pt;
    color: var(--text-secondary);
    line-height: 1.5;
    max-width: 620px;
    margin-bottom: 16px;
  }
  .meta-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 8px;
    background: var(--warm-surface);
    border: 1px solid var(--border-color);
    border-radius: 8px;
    padding: 12px 16px;
    margin-bottom: 16px;
  }
  .meta-item {
    font-size: 7.5pt;
  }
  .meta-label {
    color: var(--text-muted);
    font-weight: 600;
    text-transform: uppercase;
    font-size: 6.5pt;
    margin-bottom: 2px;
  }
  .meta-value {
    color: var(--deep-chocolate);
    font-weight: 750;
  }
  .cover-seal {
    border-top: 1px solid var(--border-color);
    padding-top: 10px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 7pt;
    color: var(--text-muted);
  }

  /* Table of Contents */
  .toc-box {
    background: var(--warm-surface);
    border: 1px solid var(--border-color);
    border-radius: 8px;
    padding: 12px 16px;
    margin: 12px 0 16px 0;
  }
  .toc-header {
    font-size: 10pt;
    font-weight: 800;
    color: var(--deep-chocolate);
    margin-bottom: 8px;
    border-bottom: 1.5px solid var(--mustard);
    padding-bottom: 4px;
    text-transform: uppercase;
    letter-spacing: 0.03em;
  }
  .toc-row {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    font-size: 7.5pt;
    margin-bottom: 4px;
    color: var(--text-secondary);
  }
  .toc-row strong {
    color: var(--deep-chocolate);
  }
  .toc-leader {
    flex-grow: 1;
    border-bottom: 1px dotted var(--border-color);
    margin: 0 6px;
  }
  .toc-tag {
    font-weight: 700;
    color: var(--warm-brown);
    font-size: 7pt;
  }

  /* Content Headings */
  h1 {
    font-size: 13pt;
    font-weight: 800;
    color: var(--deep-chocolate);
    border-bottom: 1.5px solid var(--mustard);
    padding-bottom: 4px;
    margin: 14px 0 8px 0;
    letter-spacing: -0.01em;
  }
  h2 {
    font-size: 10.5pt;
    font-weight: 750;
    color: var(--chocolate);
    margin: 12px 0 5px 0;
  }
  h3 {
    font-size: 9pt;
    font-weight: 700;
    color: var(--deep-chocolate);
    margin: 8px 0 4px 0;
  }
  p {
    margin: 0 0 6px 0;
  }
  ul, ol {
    margin: 0 0 8px 14px;
    padding: 0;
  }
  li {
    margin-bottom: 2px;
  }
  code {
    background: #EFEBE4;
    padding: 1px 4px;
    border-radius: 3px;
    font-family: Consolas, monospace;
    font-size: 7.5pt;
    color: #2A1C16;
  }

  /* Alert Callout Boxes */
  .alert {
    padding: 7px 10px;
    border-radius: 6px;
    margin: 8px 0;
    font-size: 7.5pt;
    line-height: 1.4;
  }
  .alert-critical {
    background: var(--status-critical-bg);
    border: 1px solid var(--status-critical-border);
    color: var(--status-critical);
  }
  .alert-warning {
    background: var(--status-review-bg);
    border: 1px solid var(--status-review-border);
    color: var(--status-review);
  }
  .alert-success {
    background: var(--status-verified-bg);
    border: 1px solid var(--status-verified-border);
    color: var(--status-verified);
  }
  .alert-info {
    background: #EFF6FF;
    border: 1px solid #BFDBFE;
    color: #1E40AF;
  }

  /* Screenshots & Visual Highlight Callout Boxes */
  .screen-box {
    margin: 10px 0;
    background: #FFFFFF;
    border: 1.5px solid var(--border-color);
    border-radius: 8px;
    overflow: hidden;
    box-shadow: 0 2px 8px rgba(42, 28, 22, 0.05);
    page-break-inside: avoid;
  }
  .screen-img {
    width: 100%;
    max-height: 260px;
    object-fit: contain;
    display: block;
    background: #FAF8F2;
  }
  .screen-caption {
    padding: 5px 10px;
    background: var(--warm-surface);
    border-top: 1px solid var(--border-color);
    font-size: 7pt;
    color: var(--text-secondary);
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .screen-annotated-legend {
    padding: 7px 10px;
    background: #FFFFFF;
    border-top: 1px solid var(--border-subtle);
    font-size: 7.5pt;
    line-height: 1.4;
    color: var(--text-primary);
  }

  /* Visual Pointers & Callout Arrows */
  .pointer-badge {
    display: inline-block;
    padding: 1px 5px;
    border-radius: 3px;
    font-weight: 800;
    font-size: 6.5pt;
    color: #FFFFFF;
    background: var(--deep-chocolate);
    margin-right: 4px;
  }
  .pointer-badge-gold {
    background: var(--mustard);
    color: #2A1C16;
  }
  .pointer-badge-green {
    background: var(--status-verified);
  }
  .pointer-badge-red {
    background: var(--status-critical);
  }
  .pointer-row {
    margin-bottom: 3px;
  }

  /* Tables */
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 8px 0;
    font-size: 7.5pt;
    page-break-inside: avoid;
  }
  th {
    background: var(--deep-chocolate);
    color: #FAF8F2;
    padding: 5px 7px;
    text-align: left;
    font-weight: 700;
    letter-spacing: 0.02em;
  }
  td {
    padding: 4px 7px;
    border-bottom: 1px solid var(--border-subtle);
    color: var(--text-primary);
  }
  tr:nth-child(even) td {
    background: #FAF8F2;
  }

  /* Step-by-Step Badge Cards */
  .step-card {
    display: flex;
    gap: 8px;
    margin-bottom: 8px;
    padding: 7px 10px;
    background: #FFFFFF;
    border: 1px solid var(--border-color);
    border-radius: 6px;
    page-break-inside: avoid;
  }
  .step-num {
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: var(--deep-chocolate);
    color: var(--ivory);
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 800;
    font-size: 8pt;
    flex-shrink: 0;
    margin-top: 1px;
  }
  .step-content {
    flex: 1;
  }
  .step-title {
    font-weight: 750;
    color: var(--deep-chocolate);
    font-size: 8.5pt;
    margin-bottom: 2px;
  }

  /* Formula Callout Card */
  .formula-card {
    background: var(--warm-surface);
    border-left: 3px solid var(--mustard);
    padding: 6px 10px;
    margin: 6px 0;
    font-family: monospace;
    font-size: 7.5pt;
    color: var(--deep-chocolate);
    font-weight: 700;
    border-radius: 0 5px 5px 0;
  }
`;

// ============================================================
// 1. EXHAUSTIVE REVIEWER MASTER MANUAL HTML (v3.0 DUMMY GUIDE)
// ============================================================
const htmlReviewer = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Oyo State Election Monitoring Platform - Reviewer Operational Manual</title>
<style>${sharedStyles}</style>
</head>
<body>

  <!-- COVER PAGE -->
  <div class="cover page-break">
    <div>
      <div class="cover-badge">
        <span class="dot"></span>
        <span>OYO STATE ELECTION MONITORING &amp; VERIFICATION INFRASTRUCTURE</span>
      </div>
      <div class="cover-title">Verification Officer &amp; Review Desk Master Operational Manual</div>
      <div class="cover-subtitle">A Complete Step-by-Step "Dummy Guide" for Forensic Result Auditing &amp; Discrepancy Adjudication</div>
      <div class="cover-desc">
        Comprehensive, beginner-friendly standard operating procedure (SOP) for State Verification Officers, Legal Audit Analysts, and Review Desk Staff. Covers every button, queue, image control, mathematical reconciliation equation, and statutory over-voting protocol across Oyo State's 33 LGAs.
      </div>

      <div class="meta-grid">
        <div class="meta-item">
          <div class="meta-label">Document Reference</div>
          <div class="meta-value">OEM-SOP-REV-2027-V3.0</div>
        </div>
        <div class="meta-item">
          <div class="meta-label">Target Role</div>
          <div class="meta-value">REVIEWER / Verification Desk Officer</div>
        </div>
        <div class="meta-item">
          <div class="meta-label">Jurisdiction</div>
          <div class="meta-value">Oyo State (33 LGAs &bull; 351 Wards &bull; 6,104 PUs)</div>
        </div>
        <div class="meta-item">
          <div class="meta-label">Statutory Compliance</div>
          <div class="meta-value">Electoral Act 2022 (Sections 47, 51, 60, 62 &amp; 64)</div>
        </div>
      </div>
    </div>

    <div class="screen-box" style="margin-top: 4px;">
      <img class="screen-img" src="${imgVerification}" alt="Verification Desk Preview" style="max-height: 210px;">
      <div class="screen-caption">
        <span><strong>Primary Portal URL:</strong> <code>/verification</code></span>
        <span>Forensic Dual-Review Console</span>
      </div>
    </div>

    <div class="cover-seal">
      <span>Official Publication &bull; Oyo Civil Society Election Observation Mission</span>
      <span>State Code: 30 &bull; 2027 General Elections &bull; Document Version 3.0</span>
    </div>
  </div>

  <!-- TABLE OF CONTENTS & GLOSSARY -->
  <div class="doc-header">
    <span>Oyo Election Monitor &bull; Reviewer Manual</span>
    <span>Contents &amp; Operational Glossary</span>
  </div>

  <div class="toc-box">
    <div class="toc-header">Table of Contents</div>
    <div class="toc-row"><span><strong>1. Operational Mandate, Neutrality &amp; Legal Framework</strong></span><span class="toc-leader"></span><span class="toc-tag">Section 1</span></div>
    <div class="toc-row"><span><strong>2. Dashboard Navigation &amp; Visual Queue Breakdown</strong></span><span class="toc-leader"></span><span class="toc-tag">Section 2</span></div>
    <div class="toc-row"><span><strong>3. Side-by-Side Forensic Inspection Drawer Anatomy</strong></span><span class="toc-leader"></span><span class="toc-tag">Section 3</span></div>
    <div class="toc-row"><span><strong>4. Step-by-Step 4-Point Forensic Audit Procedures</strong></span><span class="toc-leader"></span><span class="toc-tag">Section 4</span></div>
    <div class="toc-row"><span><strong>5. Automated Discrepancy Matrix &amp; Quarantine Workflows</strong></span><span class="toc-leader"></span><span class="toc-tag">Section 5</span></div>
    <div class="toc-row"><span><strong>6. Live Incident Triage &amp; 60-Second SOS Dispatch</strong></span><span class="toc-leader"></span><span class="toc-tag">Section 6</span></div>
    <div class="toc-row"><span><strong>7. Troubleshooting &amp; Disaster "What-If" FAQs</strong></span><span class="toc-leader"></span><span class="toc-tag">Section 7</span></div>
    <div class="toc-row"><span><strong>8. Trainee Evaluation Rubric &amp; Certification Sheet</strong></span><span class="toc-leader"></span><span class="toc-tag">Section 8</span></div>
  </div>

  <h1>Operational Glossary of Election &amp; Platform Terms</h1>
  <table>
    <thead>
      <tr>
        <th style="width: 25%;">Term / Acronym</th>
        <th>Plain-Language Definition &amp; Operational Rule</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>BVAS</strong></td>
        <td>Bimodal Voter Accreditation System. Biometric device used by INEC. The accreditation figure stored in this machine represents the statutory ceiling for valid votes.</td>
      </tr>
      <tr>
        <td><strong>Form EC8A</strong></td>
        <td>The primary polling unit result sheet handwritten and signed by the Presiding Officer and party agents. The foundation of all election audits.</td>
      </tr>
      <tr>
        <td><strong>Delimitation Code</strong></td>
        <td>The 11-digit statutory code for every PU: <code>State-LGA-Ward-PU</code> (e.g. <code>30-01-03-014</code> for Oyo &rarr; Ibadan North &rarr; Ward 3 &rarr; PU 14).</td>
      </tr>
      <tr>
        <td><strong>Over-Voting</strong></td>
        <td>Under Section 51(2) of Electoral Act 2022: Total Votes Cast strictly exceeding BVAS Accredited Voters. Voids the polling unit result automatically.</td>
      </tr>
      <tr>
        <td><strong>Audit Override</strong></td>
        <td>Secure feature enabling verified reviewers to correct clerical typos made by field agents, with mandatory explanation notes logged in audit trail.</td>
      </tr>
      <tr>
        <td><strong>Geofence</strong></td>
        <td>Virtual 250-meter GPS radius around the statutory polling unit coordinates to ensure agent was physically present during polling.</td>
      </tr>
      <tr>
        <td><strong>Quarantine</strong></td>
        <td>Isolating a mathematically flawed or contested result sheet away from public totals pending formal legal dispute review.</td>
      </tr>
    </tbody>
  </table>

  <!-- SECTION 1: MANDATE & DASHBOARD ANATOMY -->
  <div class="page-break-before"></div>
  <div class="doc-header">
    <span>Oyo Election Monitor &bull; Reviewer Manual</span>
    <span>Section 1: Dashboard Anatomy &amp; Queues</span>
  </div>

  <h1>1. Dashboard Visual Anatomy &amp; Queue Management</h1>
  <p>The Review Desk operates as the ultimate institutional integrity checkpoint of the Oyo State Election Monitoring Platform. Every result, photo evidence, and mathematical calculation submitted from polling units must pass through rigorous, evidence-based review before certification.</p>

  <div class="screen-box">
    <img class="screen-img" src="${imgVerification}" alt="Verification Desk Feature Map">
    <div class="screen-caption">
      <span><strong>Figure 1.1:</strong> Review Desk Overview with Visual Annotation Pointers</span>
      <span>Route: <code>/verification</code></span>
    </div>
    <div class="screen-annotated-legend">
      <div class="pointer-row"><span class="pointer-badge">A</span> <strong>Top Navigation Bar:</strong> Shows Live West Africa Time (WAT) clock, online sync indicator, role switcher, and command palette (Search).</div>
      <div class="pointer-row"><span class="pointer-badge">B</span> <strong>Queue Filter Tabs:</strong> Five operational queues: <code>ALL</code> | <code>NEW</code> (Agent Reported) | <code>REVIEW</code> | <code>CLARIFICATION</code> | <code>APPROVED</code>.</div>
      <div class="pointer-row"><span class="pointer-badge">C</span> <strong>Search &amp; LGA Filter:</strong> Live input to search by PU Name, 11-digit Delimitation Code, or 33 LGA dropdown.</div>
      <div class="pointer-row"><span class="pointer-badge">D</span> <strong>PU Return Card:</strong> Displays Polling Unit Name, Delimitation Code (e.g. 30/01/01/001), LGA, reporting agent name, and timestamp.</div>
      <div class="pointer-row"><span class="pointer-badge">E</span> <strong>Quick Audit Metric Badges:</strong> Shows Accredited Voters, Votes Cast, Valid Votes, and Discrepancy indicator.</div>
      <div class="pointer-row"><span class="pointer-badge">F</span> <strong>Inspect &amp; Audit Button:</strong> Triggers the side-by-side Forensic Verification Drawer.</div>
    </div>
  </div>

  <h2>1.1 Queue Filter SLAs &amp; Reviewer Priorities</h2>
  <table>
    <thead>
      <tr>
        <th>Queue Tab</th>
        <th>Target Submissions</th>
        <th>Required Reviewer Action</th>
        <th>Time SLA</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>ALL</strong></td>
        <td>State-wide aggregate</td>
        <td>Continuous monitoring of reporting velocities across all 33 LGAs</td>
        <td>Ongoing</td>
      </tr>
      <tr>
        <td><strong>NEW</strong></td>
        <td>Status = <code>AGENT_REPORTED</code></td>
        <td>Initial forensic audit: check signatures, stamp, selfie match, and math</td>
        <td><strong>&le; 4 mins</strong></td>
      </tr>
      <tr>
        <td><strong>REVIEW</strong></td>
        <td>Status = <code>ORGANISATION_REVIEWED</code></td>
        <td>Secondary sign-off for competitive races or tight vote margins</td>
        <td><strong>&le; 6 mins</strong></td>
      </tr>
      <tr>
        <td><strong>CLARIFICATION</strong></td>
        <td>Status = <code>CLARIFICATION_REQUIRED</code></td>
        <td>Review re-uploaded photos returned by field agents</td>
        <td><strong>&le; 5 mins</strong></td>
      </tr>
      <tr>
        <td><strong>APPROVED</strong></td>
        <td>Status = <code>PUBLISHED</code></td>
        <td>Certified returns published to public maps and broadcast feeds</td>
        <td>Continuous</td>
      </tr>
    </tbody>
  </table>

  <!-- SECTION 2: FORENSIC INSPECTION DRAWER -->
  <div class="page-break-before"></div>
  <div class="doc-header">
    <span>Oyo Election Monitor &bull; Reviewer Manual</span>
    <span>Section 2: Forensic Inspection Drawer</span>
  </div>

  <h1>2. The Forensic Inspection Drawer: Feature-by-Feature Breakdown</h1>
  <p>Clicking <strong>"Inspect &amp; Audit"</strong> on any return card opens the high-resolution inspection drawer. Reviewers must complete the 4-point audit before approving.</p>

  <div class="screen-box">
    <img class="screen-img" src="${imgVerification}" alt="Inspection Drawer Detail">
    <div class="screen-caption">
      <span><strong>Figure 2.1:</strong> Side-by-side Forensic Inspection Drawer</span>
      <span>Side-by-Side Document &amp; Math Audit</span>
    </div>
    <div class="screen-annotated-legend">
      <div class="pointer-row"><span class="pointer-badge pointer-badge-gold">1</span> <strong>High-Res Image Canvas:</strong> Form EC8A document scan with pan and zoom up to 500%.</div>
      <div class="pointer-row"><span class="pointer-badge pointer-badge-gold">2</span> <strong>Image Controls:</strong> Zoom In (+), Zoom Out (-), Rotate 90&deg;, and Invert Contrast (for faint carbon writing).</div>
      <div class="pointer-row"><span class="pointer-badge pointer-badge-gold">3</span> <strong>Dual-Selfie Panel:</strong> Compares Morning Check-In Selfie with Evening Result Selfie holding Form EC8A.</div>
      <div class="pointer-row"><span class="pointer-badge pointer-badge-gold">4</span> <strong>Geofence Meter:</strong> GPS distance from statutory Polling Unit coordinates (&lt;250m = Green, &gt;500m = Quarantine).</div>
      <div class="pointer-row"><span class="pointer-badge pointer-badge-gold">5</span> <strong>Four Statutory Math Checks:</strong> Live validator verifying over-voting and summation consistency.</div>
      <div class="pointer-row"><span class="pointer-badge pointer-badge-gold">6</span> <strong>Party Candidate Score Column:</strong> Typed votes by party compared to physical handwritten rows on Form EC8A.</div>
      <div class="pointer-row"><span class="pointer-badge pointer-badge-gold">7</span> <strong>Audit Override &amp; Justification Field:</strong> Corrects field typos with mandatory audit explanation note.</div>
      <div class="pointer-row"><span class="pointer-badge pointer-badge-green">8</span> <strong>Action Buttons:</strong> Green (Approve &amp; Certify) | Amber (Request Clarification) | Red (Flag &amp; Quarantine).</div>
    </div>
  </div>

  <h2>2.1 The Four Statutory Mathematical Validation Formulas</h2>
  <div class="formula-card">
    Rule 1: Accredited Voters &le; Registered Voters<br>
    Rule 2: Total Votes Cast == Valid Votes + Rejected / Invalid Ballots<br>
    Rule 3: Total Votes Cast &le; Accredited Voters (Section 51 Over-Voting Prohibition)<br>
    Rule 4: Sum of Candidate Party Votes == Total Valid Votes
  </div>

  <div class="alert alert-critical">
    <strong>CRITICAL STATUTORY OVER-VOTING RULE (Section 51, Electoral Act 2022):</strong> If Total Votes Cast strictly exceeds Accredited Voters, the election at that Polling Unit is void. Click <strong>Flag Discrepancy &amp; Quarantine</strong> immediately. Under no circumstances may an over-voted result be published!
  </div>

  <h2>2.2 Step-by-Step Adjudication Decision Workflows</h2>
  <div class="step-card">
    <div class="step-num">1</div>
    <div class="step-content">
      <div class="step-title">APPROVE &amp; CERTIFY (Green Button)</div>
      <p>Click when all 4 arithmetic equations display green checkmarks, the official red INEC stamp is visible with date, and the Presiding Officer and party agents have signed. The system attaches a cryptographic SHA-256 hash and publishes the return to live public maps.</p>
    </div>
  </div>

  <div class="step-card">
    <div class="step-num">2</div>
    <div class="step-content">
      <div class="step-title">REQUEST CLARIFICATION (Amber Button)</div>
      <p>Click when the image is blurry, flash glare obscures rows, or a signature is missing. Select the reason code, type exact instructions (e.g. <em>"Retake photo from 45-degree angle to eliminate flash glare over PDP row"</em>), and dispatch. The agent receives an instant push task.</p>
    </div>
  </div>

  <div class="step-card">
    <div class="step-num">3</div>
    <div class="step-content">
      <div class="step-title">FLAG DISCREPANCY &amp; QUARANTINE (Red Button)</div>
      <p>Click when over-voting occurs, figures are violently crossed out without initials, or the sheet is suspected of forgery. Quarantined returns are isolated from state aggregates and routed directly to the Legal Audit Desk.</p>
    </div>
  </div>

  <!-- SECTION 3: DISCREPANCIES & INCIDENTS -->
  <div class="page-break-before"></div>
  <div class="doc-header">
    <span>Oyo Election Monitor &bull; Reviewer Manual</span>
    <span>Section 3: Discrepancies &amp; Incident Triage</span>
  </div>

  <h1>3. Discrepancy Matrix Resolution &amp; Incident Response</h1>
  <div class="screen-box">
    <img class="screen-img" src="${imgDiscrepancies}" alt="Discrepancy Matrix Interface">
    <div class="screen-caption">
      <span><strong>Figure 3.1:</strong> Automated Discrepancy Matrix Console</span>
      <span>Route: <code>/discrepancies</code></span>
    </div>
    <div class="screen-annotated-legend">
      <div class="pointer-row"><span class="pointer-badge">A</span> <strong>Filter Pills:</strong> All Flags | Over-Voting | Arithmetic Mismatch | Parallel Divergence.</div>
      <div class="pointer-row"><span class="pointer-badge pointer-badge-red">B</span> <strong>Severity Badges:</strong> CRITICAL (Red) | HIGH (Amber) | MEDIUM (Yellow).</div>
      <div class="pointer-row"><span class="pointer-badge">C</span> <strong>Comparative Variance Delta:</strong> Percentage difference between OEM report and Parallel Observers.</div>
      <div class="pointer-row"><span class="pointer-badge pointer-badge-green">D</span> <strong>Resolve Button:</strong> Opens Discrepancy Adjudication Modal with INEC IReV comparison.</div>
    </div>
  </div>

  <h2>3.1 Discrepancy Codes &amp; Mandatory Actions</h2>
  <table>
    <thead>
      <tr>
        <th>Code</th>
        <th>Trigger Condition</th>
        <th>Mandatory Reviewer Action</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>DISC-01</strong></td>
        <td>Total Votes Cast &gt; BVAS Accreditation</td>
        <td>Inspect BVAS screen photo. If votes cast strictly exceed accreditation, confirm statutory quarantine. Alert Situation Room Director.</td>
      </tr>
      <tr>
        <td><strong>DISC-02</strong></td>
        <td>Party Sums &ne; Valid Votes</td>
        <td>Re-sum candidate rows using on-screen calculator. If clerical typo, correct via Audit Override. If PO math error, flag for Collation Audit.</td>
      </tr>
      <tr>
        <td><strong>DISC-03</strong></td>
        <td>Parallel Divergence &gt; 5%</td>
        <td>Click <strong>Compare Parallel Sources</strong>. Compare OEM Form EC8A with parallel CSO photo and official INEC IReV upload.</td>
      </tr>
      <tr>
        <td><strong>DISC-04</strong></td>
        <td>Turnout Outlier (&gt;95%)</td>
        <td>Check incident feed for voter intimidation or ballot stuffing. Flag for physical inspection at LGA Collation Centre.</td>
      </tr>
    </tbody>
  </table>

  <h2>3.2 Incident Triage &amp; 60-Second SOS Dispatch (<code>/incidents</code>)</h2>
  <div class="screen-box">
    <img class="screen-img" src="${imgIncidents}" alt="Incident Feed">
    <div class="screen-caption">
      <span><strong>Figure 3.2:</strong> Real-Time Incident Triage Feed</span>
      <span>Route: <code>/incidents</code></span>
    </div>
  </div>
  <ul>
    <li><strong>EMERGENCY (Red Flashing):</strong> Active armed violence or ballot box snatching. Reviewer must click <strong>"Acknowledge &amp; Trigger Rapid Response"</strong> within <strong>60 seconds</strong>. Relays GPS coordinates to Police and NSCDC command liaisons.</li>
    <li><strong>CRITICAL (Amber-Red):</strong> BVAS failure or missing materials. Contact Ward Supervisor via <code>/comms</code> to dispatch relief team within 3 minutes.</li>
    <li><strong>MEDIUM / LOW:</strong> Queue delays or ink pad shortages. Mark <code>ACKNOWLEDGED</code> and monitor field updates.</li>
  </ul>

  <!-- REVIEWER CERTIFICATION RUBRIC -->
  <h2>3.3 Trainee Evaluation Rubric &amp; Reviewer Certification</h2>
  <table>
    <thead>
      <tr>
        <th>Competency Item</th>
        <th>Pass Standard</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>
      <tr><td>1. Navigation &amp; Filtering</td><td>Navigates all 5 queue tabs; filters by LGA and delimitation code</td><td>[ ] PASS</td></tr>
      <tr><td>2. High-Res Canvas Controls</td><td>Uses zoom, rotation, and contrast to read faint carbon handwriting</td><td>[ ] PASS</td></tr>
      <tr><td>3. Dual-Selfie &amp; Geofence</td><td>Verifies agent facial match; enforces &le;250m geofence rules</td><td>[ ] PASS</td></tr>
      <tr><td>4. Arithmetic Reconciliation</td><td>Identifies all 4 statutory balance rules; spots over-voting in &le;30s</td><td>[ ] PASS</td></tr>
      <tr><td>5. Audit Override Execution</td><td>Corrects clerical typo with mandatory, professional justification note</td><td>[ ] PASS</td></tr>
      <tr><td>6. Clarification Dispatch</td><td>Dispatches actionable re-photograph instructions to field agents</td><td>[ ] PASS</td></tr>
      <tr><td>7. Quarantine Enforcement</td><td>Correctly quarantines DISC-01 to DISC-04 anomalies under Section 51</td><td>[ ] PASS</td></tr>
      <tr><td>8. Emergency SOS Triage</td><td>Acknowledges emergency SOS alert within 60 seconds</td><td>[ ] PASS</td></tr>
      <tr><td>9. Electoral Act Compliance</td><td>Accurately cites Sections 47, 51, 60, and 62 legal standards</td><td>[ ] PASS</td></tr>
      <tr><td>10. Non-Partisan Conduct</td><td>Signs observer neutrality oath and non-disclosure agreement</td><td>[ ] PASS</td></tr>
    </tbody>
  </table>

  <div class="doc-footer">
    <span>Oyo Election Monitor &bull; OEM-SOP-REV-2027-V3.0</span>
    <span>Reviewer Master Manual &bull; Confidential &bull; End of Document</span>
  </div>

</body>
</html>`;

// ============================================================
// 2. EXHAUSTIVE POLLING UNIT AGENT FIELD MANUAL HTML (v3.0 DUMMY GUIDE)
// ============================================================
const htmlPuAgent = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Oyo State Election Monitoring Platform - Polling Unit Agent Handbook</title>
<style>${sharedStyles}</style>
</head>
<body>

  <!-- COVER PAGE -->
  <div class="cover page-break">
    <div>
      <div class="cover-badge">
        <span class="dot"></span>
        <span>OYO STATE ELECTION MONITORING &amp; VERIFICATION INFRASTRUCTURE</span>
      </div>
      <div class="cover-title">Polling Unit (PU) Agent Field Handbook &amp; "Dummy Guide"</div>
      <div class="cover-subtitle">Complete Step-by-Step Instructions for Station Readiness, Form EC8A Photography &amp; Offline Transmission</div>
      <div class="cover-desc">
        A practical, beginner-friendly guide for all accredited Polling Unit Observers, Field Agents, and Civil Society Monitors across Oyo State's 33 LGAs. Covers mobile PWA installation, morning check-in selfies, the 6-point materials audit, the 5 Sacred Rules of Form EC8A Photography, and emergency SOS alerts.
      </div>

      <div class="meta-grid">
        <div class="meta-item">
          <div class="meta-label">Document Reference</div>
          <div class="meta-value">OEM-SOP-PUA-2027-V3.0</div>
        </div>
        <div class="meta-item">
          <div class="meta-label">Target Role</div>
          <div class="meta-value">FIELD_AGENT / Polling Unit Observer</div>
        </div>
        <div class="meta-item">
          <div class="meta-label">Deployment Scope</div>
          <div class="meta-value">6,104 Polling Units across Oyo State's 33 LGAs</div>
        </div>
        <div class="meta-item">
          <div class="meta-label">Statutory Authority</div>
          <div class="meta-value">Electoral Act 2022 (Sections 47, 50, 60 &amp; 62)</div>
        </div>
      </div>
    </div>

    <div class="screen-box" style="margin-top: 4px;">
      <img class="screen-img" src="${imgFieldAgent}" alt="Field Agent Mobile Interface Preview" style="max-height: 210px;">
      <div class="screen-caption">
        <span><strong>Mobile App Route:</strong> <code>/field-agent</code></span>
        <span>Progressive Web App (PWA) with Offline IndexedDB Engine</span>
      </div>
    </div>

    <div class="cover-seal">
      <span>Official Field Personnel Handbook &bull; Oyo Civil Society Election Observation Mission</span>
      <span>State Code: 30 &bull; 2027 General Elections &bull; Document Version 3.0</span>
    </div>
  </div>

  <!-- TABLE OF CONTENTS & GLOSSARY -->
  <div class="doc-header">
    <span>Oyo Election Monitor &bull; Field Agent Manual</span>
    <span>Contents &amp; Field Glossary</span>
  </div>

  <div class="toc-box">
    <div class="toc-header">Table of Contents</div>
    <div class="toc-row"><span><strong>1. Your Mission as a Field Agent &amp; The 5 Golden Rules</strong></span><span class="toc-leader"></span><span class="toc-tag">Section 1</span></div>
    <div class="toc-row"><span><strong>2. Pre-Election Setup &amp; PWA Installation (48 Hours Before)</strong></span><span class="toc-leader"></span><span class="toc-tag">Section 2</span></div>
    <div class="toc-row"><span><strong>3. Mobile PWA Screen Anatomy &amp; Button Breakdown</strong></span><span class="toc-leader"></span><span class="toc-tag">Section 3</span></div>
    <div class="toc-row"><span><strong>4. Phase 1: Arrival &amp; 6-Point Station Readiness (06:30 AM)</strong></span><span class="toc-leader"></span><span class="toc-tag">Section 4</span></div>
    <div class="toc-row"><span><strong>5. Phase 2: Voting Hours Monitoring &amp; Incident Filing</strong></span><span class="toc-leader"></span><span class="toc-tag">Section 5</span></div>
    <div class="toc-row"><span><strong>6. Phase 3: Vote Counting, Math Checks &amp; EC8A Submission</strong></span><span class="toc-leader"></span><span class="toc-tag">Section 6</span></div>
    <div class="toc-row"><span><strong>7. Phase 4: Offline Queue Management &amp; Collation Escort</strong></span><span class="toc-leader"></span><span class="toc-tag">Section 7</span></div>
    <div class="toc-row"><span><strong>8. Emergency "What-If" Protocols &amp; 2-Second SOS Button</strong></span><span class="toc-leader"></span><span class="toc-tag">Section 8</span></div>
  </div>

  <h1>Field Glossary &amp; Essential Terms</h1>
  <table>
    <thead>
      <tr>
        <th style="width: 25%;">Term</th>
        <th>Plain-Language Field Definition</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>BVAS Screen</strong></td>
        <td>The handheld INEC scanner. The accreditation number displayed on its screen is the key reference for your voting report.</td>
      </tr>
      <tr>
        <td><strong>Form EC8A</strong></td>
        <td>The official carbonless result sheet written by the Presiding Officer. You must photograph this sheet with total clarity.</td>
      </tr>
      <tr>
        <td><strong>IndexedDB</strong></td>
        <td>Secure storage inside your phone browser that keeps all your photos and numbers safe when there is zero network signal.</td>
      </tr>
      <tr>
        <td><strong>PWA</strong></td>
        <td>Progressive Web App. Functions like an app installed from an app store, but accessed directly via Chrome or Safari.</td>
      </tr>
      <tr>
        <td><strong>Morning Selfie</strong></td>
        <td>A photo of your face taken in front of the Polling Unit identifying landmark or banner between 06:30 AM and 08:30 AM.</td>
      </tr>
      <tr>
        <td><strong>Result Selfie</strong></td>
        <td>A photo taken post-counting showing you holding the completed Form EC8A alongside the Presiding Officer or result board.</td>
      </tr>
    </tbody>
  </table>

  <!-- SECTION 1: MISSION & PREPARATION -->
  <div class="page-break-before"></div>
  <div class="doc-header">
    <span>Oyo Election Monitor &bull; Field Agent Manual</span>
    <span>Section 1: Mission &amp; Mobile Setup</span>
  </div>

  <h1>1. Your Mission as a Polling Unit Agent &amp; The 5 Golden Rules</h1>
  <p>You are the first line of defense for democracy in Oyo State. The vote counts you enter and the Form EC8A photographs you take will serve as legal proof against election rigging.</p>

  <div class="alert alert-info">
    <strong>THE 5 GOLDEN RULES OF FIELD OBSERVATION:</strong><br>
    1. <strong>Punctuality:</strong> Arrive at your Polling Unit by <strong>06:30 AM WAT</strong>.<br>
    2. <strong>Neutrality:</strong> Never wear party clothes, caps, or voice political opinions.<br>
    3. <strong>Safety First:</strong> Never argue with violent thugs. Use the 2-second SOS button.<br>
    4. <strong>Photo Quality:</strong> A blurry photo cannot be defended in court. Clean your lens!<br>
    5. <strong>Never Clear Browser History:</strong> If offline, clearing cache deletes unsynced votes!
  </div>

  <h2>1.1 Installing the PWA to Your Phone Home Screen (48 Hours Before)</h2>
  <div class="step-card">
    <div class="step-num">1</div>
    <div class="step-content">
      <div class="step-title">Open Chrome (Android) or Safari (iPhone)</div>
      <p>Type the URL: <code>https://[deployment-domain]/field-agent</code>.</p>
    </div>
  </div>
  <div class="step-card">
    <div class="step-num">2</div>
    <div class="step-content">
      <div class="step-title">Tap "Add to Home Screen"</div>
      <p><strong>Android:</strong> Tap the 3 dots in the top-right &rarr; tap <strong>Add to Home screen</strong>.<br>
      <strong>iPhone:</strong> Tap the Share button (square with arrow) at bottom &rarr; tap <strong>Add to Home Screen</strong>.</p>
    </div>
  </div>
  <div class="step-card">
    <div class="step-num">3</div>
    <div class="step-content">
      <div class="step-title">Grant Camera and GPS Location Permissions</div>
      <p>When prompted, tap <strong>"Allow while using app"</strong> for both Camera and Location. Location is mandatory to verify you are inside the 250m polling geofence.</p>
    </div>
  </div>

  <!-- SECTION 2: MOBILE UI ANATOMY -->
  <h2>1.2 Mobile PWA Screen Anatomy &amp; Button Breakdown</h2>
  <div class="screen-box">
    <img class="screen-img" src="${imgFieldAgent}" alt="Mobile App Anatomy">
    <div class="screen-caption">
      <span><strong>Figure 1.1:</strong> Polling Unit Agent Mobile Interface</span>
      <span>Live PWA Console</span>
    </div>
    <div class="screen-annotated-legend">
      <div class="pointer-row"><span class="pointer-badge">A</span> <strong>Top Connectivity Strip:</strong> Green (ONLINE) or Red (OFFLINE - SAVING LOCALLY), pending queue counter, and 'Sync Now' button.</div>
      <div class="pointer-row"><span class="pointer-badge pointer-badge-gold">B</span> <strong>Quick Action Bar:</strong> 'Report Incident' (Yellow) | 'Call Supervisor' (Blue) | 'SOS Alert' (Red).</div>
      <div class="pointer-row"><span class="pointer-badge">C</span> <strong>Navigation Bottom Tabs:</strong> Workspace (Home) | Results (EC8A Entry) | Messages (Comms) | History (Log).</div>
      <div class="pointer-row"><span class="pointer-badge pointer-badge-green">D</span> <strong>Station Readiness Checklist:</strong> 6 interactive toggle switches for BVAS, Ballot Box, Register, Staff, Security, EC8A.</div>
      <div class="pointer-row"><span class="pointer-badge">E</span> <strong>Live Transmission Status:</strong> Shows local IndexedDB status: Synced &amp; Verified vs Queued Offline.</div>
      <div class="pointer-row"><span class="pointer-badge pointer-badge-red">F</span> <strong>Emergency SOS Floating Button:</strong> Persistent red circular button. Press and hold for 2 full seconds in danger.</div>
    </div>
  </div>

  <!-- SECTION 3: ELECTION DAY PHASES -->
  <div class="page-break-before"></div>
  <div class="doc-header">
    <span>Oyo Election Monitor &bull; Field Agent Manual</span>
    <span>Section 2: Election Day Operations</span>
  </div>

  <h1>2. Election Day Step-by-Step Operations</h1>

  <h2>2.1 Phase 1: Arrival &amp; 6-Point Station Readiness (06:30 AM – 08:30 AM)</h2>
  <div class="screen-box">
    <img class="screen-img" src="${imgAgent}" alt="Morning Check-In Screen">
    <div class="screen-caption">
      <span><strong>Figure 2.1:</strong> Morning Check-In &amp; Station Readiness Checklist</span>
    </div>
  </div>

  <div class="step-card">
    <div class="step-num">1</div>
    <div class="step-content">
      <div class="step-title">The Mandatory Morning Check-In Selfie</div>
      <p>Stand in front of the Polling Unit signpost or INEC banner. Tap <strong>"Capture Morning Check-In Selfie"</strong>. Ensure your face and the banner are clearly visible. Tap Confirm. Verify the green badge: <code>GEOFENCE VERIFIED (&lt;250m)</code>.</p>
    </div>
  </div>

  <div class="step-card">
    <div class="step-num">2</div>
    <div class="step-content">
      <div class="step-title">Complete the 6-Point Readiness Audit with the Presiding Officer</div>
      <p>Audit setup materials and toggle each switch to VERIFIED:</p>
      <ul>
        <li><strong>BVAS Machine:</strong> Screen on, battery &gt;80%, correct PU name shown.</li>
        <li><strong>Ballot Box:</strong> Emptied in public view before voting, properly sealed.</li>
        <li><strong>Voter Register:</strong> Official printed register present.</li>
        <li><strong>INEC Staff:</strong> PO and 3 APOs present and sworn.</li>
        <li><strong>Security:</strong> Police or NSCDC officers stationed.</li>
        <li><strong>Form EC8A Sheet:</strong> Original carbonless copies present, blank and unstamped.</li>
      </ul>
      <p>Once all 6 toggles are active, tap <strong>"Submit Readiness Report"</strong>.</p>
    </div>
  </div>

  <h2>2.2 Phase 2: Voting &amp; Incident Reporting (08:30 AM – 02:30 PM)</h2>
  <p>Observe voting process. Ensure every voter undergoes biometric BVAS accreditation. If incidents occur:</p>
  <ul>
    <li>Tap the yellow <strong>"Report Incident"</strong> button.</li>
    <li>Select category: <code>LATE_ARRIVAL</code>, <code>BVAS_MALFUNCTION</code>, <code>VIOLENCE</code>, <code>VOTE_BUYING</code>, <code>BALLOT_SNATCHING</code>.</li>
    <li>Attach photo evidence safely from a distance, type description, select severity, and tap <strong>Submit Incident</strong>.</li>
  </ul>

  <!-- SECTION 4: RESULT SUBMISSION & 5 SACRED RULES -->
  <div class="page-break-before"></div>
  <div class="doc-header">
    <span>Oyo Election Monitor &bull; Field Agent Manual</span>
    <span>Section 3: Result Submission &amp; Photo Rules</span>
  </div>

  <h1>3. Vote Counting &amp; Form EC8A Submission (02:30 PM – 06:00 PM)</h1>

  <h2>3.1 Entering Vote Counts in the "Results" Tab</h2>
  <div class="step-card">
    <div class="step-num">1</div>
    <div class="step-content">
      <div class="step-title">Enter Core Accreditation Figures</div>
      <p>Look at the BVAS screen: enter <strong>Accredited Voters</strong> (e.g. <code>486</code>). From Box B on Form EC8A: enter Ballots Issued, Unused, Spoiled, and Rejected Ballots.</p>
    </div>
  </div>
  <div class="step-card">
    <div class="step-num">2</div>
    <div class="step-content">
      <div class="step-title">Enter Party Candidate Scores</div>
      <p>Enter scores for APM, APC, PDP, LP, NNPP, Accord, etc. The app sums valid votes automatically.</p>
    </div>
  </div>
  <div class="step-card">
    <div class="step-num">3</div>
    <div class="step-content">
      <div class="step-title">Verify Live Arithmetic Auto-Check</div>
      <div class="formula-card">Total Votes Cast = Valid Votes + Rejected Ballots &le; Accredited Voters</div>
      <p>Ensure the banner turns <strong>GREEN</strong>. If red (Over-Voting Warning), re-verify numbers with the Presiding Officer before submitting!</p>
    </div>
  </div>

  <h2>3.2 The 5 Sacred Rules of Form EC8A Photography</h2>
  <div class="alert alert-warning">
    <strong>FOLLOW THESE 5 RULES TO PREVENT PHOTO REJECTION:</strong><br>
    1. <strong>Clean Camera Lens:</strong> Wipe lens with soft cloth to remove grease.<br>
    2. <strong>Four-Corner Alignment:</strong> Form EC8A must lie flat; all 4 corners must touch the on-screen guide frame.<br>
    3. <strong>45-Degree Anti-Glare Flash:</strong> Angle your flashlight from the side to avoid blinding white reflection on glossy paper.<br>
    4. <strong>Steady Breathing:</strong> Hold your breath for 1 second when pressing the shutter to eliminate motion blur.<br>
    5. <strong>Instant Quality Preview:</strong> Zoom into the captured photo preview. If the red INEC stamp or numbers are unreadable, tap <strong>Retake</strong> immediately!
  </div>

  <div class="step-card">
    <div class="step-num">4</div>
    <div class="step-content">
      <div class="step-title">Capture Evening Result Selfie with PO &amp; Submit</div>
      <p>Tap <strong>"Take Result Selfie"</strong>. Stand beside the Presiding Officer holding Form EC8A. Capture selfie, tap confirm, then tap <strong>"Submit Verified Results"</strong>.</p>
    </div>
  </div>

  <h2>3.3 Offline Queue Persistence (IndexedDB) &amp; RAC Escort</h2>
  <ul>
    <li><strong>If Offline:</strong> The screen displays <em>"Saved Locally to IndexedDB. Queued for Automatic Sync."</em></li>
    <li><strong>Escort to RAC:</strong> Escort the Presiding Officer to the Ward Collation Centre (RAC).</li>
    <li><strong>Automatic Upload:</strong> When cell signal resumes, the app detects connection and uploads records in the background. The queue changes to <code>Queued: 0</code> and the green badge <code>SYNCED &amp; VERIFIED</code> appears.</li>
  </ul>

  <h2>3.4 Emergency SOS Protocol (The 2-Second Button)</h2>
  <div class="alert alert-critical">
    <strong>IN CASE OF VIOLENCE OR LIFE THREAT:</strong> Press and hold the floating red SOS button for <strong>2 full seconds</strong>. Your phone transmits your exact GPS location to the Situation Room Police/NSCDC command liaisons. Move away to safety immediately.
  </div>

  <!-- AGENT CHECKLIST -->
  <h2>3.5 Agent Election Day Checklist</h2>
  <table>
    <thead>
      <tr><th>Time</th><th>Operational Task</th><th>Check</th></tr>
    </thead>
    <tbody>
      <tr><td>06:30 AM</td><td>Arrived at PU; completed Morning Check-in Selfie with GPS verified</td><td>[ ]</td></tr>
      <tr><td>07:30 AM</td><td>Completed and submitted 6-point Station Readiness Checklist</td><td>[ ]</td></tr>
      <tr><td>08:30 AM</td><td>Verified BVAS powered on; voting commenced on schedule</td><td>[ ]</td></tr>
      <tr><td>02:30 PM</td><td>Voting closed; observed open public ballot sorting and counting</td><td>[ ]</td></tr>
      <tr><td>04:30 PM</td><td>Verified mathematical balance: Total Cast &le; Accredited Voters</td><td>[ ]</td></tr>
      <tr><td>05:00 PM</td><td>Photographed Form EC8A adhering to all 5 sacred photography rules</td><td>[ ]</td></tr>
      <tr><td>05:15 PM</td><td>Captured Evening Result Selfie with Presiding Officer</td><td>[ ]</td></tr>
      <tr><td>05:30 PM</td><td>Submitted results; verified green SYNCED or yellow QUEUED badge</td><td>[ ]</td></tr>
      <tr><td>06:30 PM</td><td>Escorted PO to Ward Collation Centre; verified 100% upload sync</td><td>[ ]</td></tr>
    </tbody>
  </table>

  <div class="doc-footer">
    <span>Oyo Election Monitor &bull; OEM-SOP-PUA-2027-V3.0</span>
    <span>PU Agent Field Manual &bull; End of Document</span>
  </div>

</body>
</html>`;

// ============================================================
// 3. EXHAUSTIVE TRAINING OF TRAINERS (ToT) MASTER MANUAL HTML (v3.0 DUMMY GUIDE)
// (Excluding Super Admin; covering all operational accounts)
// ============================================================
const htmlTot = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Oyo State Election Monitoring Platform - Training of Trainers Master Curriculum</title>
<style>${sharedStyles}</style>
</head>
<body>

  <!-- COVER PAGE -->
  <div class="cover page-break">
    <div>
      <div class="cover-badge">
        <span class="dot"></span>
        <span>OYO STATE ELECTION MONITORING &amp; VERIFICATION INFRASTRUCTURE</span>
      </div>
      <div class="cover-title">Training of Trainers (ToT) Master Curriculum &amp; Facilitator Handbook</div>
      <div class="cover-subtitle">A Complete Step-by-Step "Dummy Guide" for Facilitators Training All Operational Accounts (Except Super Admin)</div>
      <div class="cover-desc">
        Master instructional curriculum for Zonal Facilitators, LGA Lead Instructors, and Master Trainers. Designed from first principles for facilitators naive to the platform. Covers every operational account: Field Agent, Ward Supervisor, LGA Desk Officer, State Reviewer, Situation Room/Comms Analyst, and Public Observer. Contains verbatim teaching scripts, UI feature maps, 3 classroom simulation drills, and a 10-point certification rubric.
      </div>

      <div class="meta-grid">
        <div class="meta-item">
          <div class="meta-label">Document Reference</div>
          <div class="meta-value">OEM-TOT-FACILITATOR-2027-V3.0</div>
        </div>
        <div class="meta-item">
          <div class="meta-label">Accounts Covered</div>
          <div class="meta-value">FIELD_AGENT, SUPERVISOR, LGA_DESK, REVIEWER, SITUATION_ROOM, PUBLIC</div>
        </div>
        <div class="meta-item">
          <div class="meta-label">Excluded Scope</div>
          <div class="meta-value">SUPER ADMIN ROOT CONTROLS STRICTLY EXCLUDED</div>
        </div>
        <div class="meta-item">
          <div class="meta-label">Pedagogical Model</div>
          <div class="meta-value">Explain &rarr; Demonstrate &rarr; Simulate &rarr; Stress-Test</div>
        </div>
      </div>
    </div>

    <div class="screen-box" style="margin-top: 4px;">
      <img class="screen-img" src="${imgMap}" alt="Oyo State LGA Map" style="max-height: 210px;">
      <div class="screen-caption">
        <span><strong>Geographic Deployment Grid:</strong> 33 Local Government Areas</span>
        <span>Master Training Infrastructure</span>
      </div>
    </div>

    <div class="cover-seal">
      <span>Official Facilitator Curriculum &bull; Oyo Civil Society Election Observation Mission</span>
      <span>State Code: 30 &bull; 2027 General Elections &bull; Document Version 3.0</span>
    </div>
  </div>

  <!-- TABLE OF CONTENTS & GLOSSARY -->
  <div class="doc-header">
    <span>Oyo Election Monitor &bull; ToT Facilitator Manual</span>
    <span>Contents &amp; Facilitator Glossary</span>
  </div>

  <div class="toc-box">
    <div class="toc-header">Table of Contents</div>
    <div class="toc-row"><span><strong>1. Facilitator Orientation &amp; The Oyo State Digital Ecosystem</strong></span><span class="toc-leader"></span><span class="toc-tag">Module 1</span></div>
    <div class="toc-row"><span><strong>2. Role 1: Polling Unit Field Agent (FIELD_AGENT) Step-by-Step Training</strong></span><span class="toc-leader"></span><span class="toc-tag">Module 2</span></div>
    <div class="toc-row"><span><strong>3. Role 2: Ward Supervisor (SUPERVISOR) Step-by-Step Training</strong></span><span class="toc-leader"></span><span class="toc-tag">Module 3</span></div>
    <div class="toc-row"><span><strong>4. Role 3: LGA Collation Desk Officer (LGA_DESK) Step-by-Step Training</strong></span><span class="toc-leader"></span><span class="toc-tag">Module 4</span></div>
    <div class="toc-row"><span><strong>5. Role 4: State Verification Officer / Reviewer (REVIEWER) Training</strong></span><span class="toc-leader"></span><span class="toc-tag">Module 5</span></div>
    <div class="toc-row"><span><strong>6. Role 5: Situation Room Analyst &amp; Comms Officer (SITUATION_ROOM)</strong></span><span class="toc-leader"></span><span class="toc-tag">Module 6</span></div>
    <div class="toc-row"><span><strong>7. Role 6: Public Civic Observer &amp; Transparency Explorer (PUBLIC)</strong></span><span class="toc-leader"></span><span class="toc-tag">Module 7</span></div>
    <div class="toc-row"><span><strong>8. Three Mandatory Hands-On Classroom Simulation Drills</strong></span><span class="toc-leader"></span><span class="toc-tag">Module 8</span></div>
    <div class="toc-row"><span><strong>9. Facilitator Troubleshooting &amp; Classroom Management FAQs</strong></span><span class="toc-leader"></span><span class="toc-tag">Module 9</span></div>
    <div class="toc-row"><span><strong>10. Trainee Evaluation Rubric &amp; 10-Point Master Certification Sheet</strong></span><span class="toc-leader"></span><span class="toc-tag">Module 10</span></div>
  </div>

  <h1>Master Glossary for Facilitators</h1>
  <table>
    <thead>
      <tr>
        <th style="width: 25%;">System Element</th>
        <th>Facilitator Explanation &amp; Teaching Standard</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>4-Tier Data Flow</strong></td>
        <td>Field Agent (PU) &rarr; Ward Supervisor &rarr; LGA Collation &amp; Verification Reviewers &rarr; Situation Room &amp; Public Maps.</td>
      </tr>
      <tr>
        <td><strong>Section 51 Rule</strong></td>
        <td>Total Votes Cast cannot exceed Accredited Voters. Teach trainees this is an absolute legal nullification trigger.</td>
      </tr>
      <tr>
        <td><strong>IndexedDB Engine</strong></td>
        <td>Local browser database storing election results offline on phones. Emphasize: Never clear browser cache!</td>
      </tr>
      <tr>
        <td><strong>60-Second SOS SLA</strong></td>
        <td>Situation room analysts must acknowledge emergency panic alerts and dispatch security liaisons within 60 seconds.</td>
      </tr>
      <tr>
        <td><strong>Collation Hold Flag</strong></td>
        <td>LGA Desk tool triggered whenever Ward EC8B totals diverge from sum of Form EC8A returns by &gt;0.5%.</td>
      </tr>
    </tbody>
  </table>

  <!-- MODULE 1 & 2: ORIENTATION & FIELD AGENT -->
  <div class="page-break-before"></div>
  <div class="doc-header">
    <span>Oyo Election Monitor &bull; ToT Facilitator Manual</span>
    <span>Module 1 &amp; 2: Orientation &amp; Field Agent</span>
  </div>

  <h1>1. Facilitator Orientation &amp; The 4-Tier Ecosystem</h1>
  <p>Trainers must understand the overarching philosophy: this platform prevents election manipulation by creating an unbroken, tamper-proof chain of evidence starting from the Polling Unit all the way to public transparency portals.</p>

  <h2>1.1 Two-Day Facilitator Workshop Timetable</h2>
  <table>
    <thead>
      <tr><th>Session</th><th>Focus Area</th><th>Accounts Involved</th></tr>
    </thead>
    <tbody>
      <tr><td>Day 1: 09:00 - 11:00</td><td>System Architecture, Legal Framework &amp; Impartiality</td><td>All Roles</td></tr>
      <tr><td>Day 1: 11:15 - 01:15</td><td>Role 1: Field Agent Mobile PWA Lab &amp; Photography</td><td>Field Agents, Ward Supervisors</td></tr>
      <tr><td>Day 1: 02:00 - 04:00</td><td>Role 2: Ward Supervisor Oversight &amp; Relief Reassignment</td><td>Ward Supervisors, LGA Officers</td></tr>
      <tr><td>Day 1: 04:15 - 05:30</td><td>Role 3: LGA Collation Desk Operations</td><td>LGA Desk Officers</td></tr>
      <tr><td>Day 2: 09:00 - 11:30</td><td>Role 4: Verification Review Desk &amp; Math Audit</td><td>Reviewers, Legal Analysts</td></tr>
      <tr><td>Day 2: 11:45 - 01:30</td><td>Role 5: Situation Room Macro Command &amp; Crisis Dispatch</td><td>Situation Room, Comms</td></tr>
      <tr><td>Day 2: 02:15 - 03:30</td><td>Role 6: Public Transparency Portal &amp; Evidence Audit</td><td>Observers, Media Liaisons</td></tr>
      <tr><td>Day 2: 03:45 - 05:30</td><td>Capstone Simulation Drills &amp; Certification Rubric</td><td>All Trainees</td></tr>
    </tbody>
  </table>

  <h1>2. Role 1: Polling Unit Field Agent (<code>FIELD_AGENT</code>) Training</h1>
  <div class="screen-box">
    <img class="screen-img" src="${imgFieldAgent}" alt="Field Agent Mobile UI">
    <div class="screen-caption">
      <span><strong>Figure 2.1:</strong> Polling Unit Field Agent Mobile Interface</span>
      <span>Route: <code>/field-agent</code></span>
    </div>
  </div>

  <h3>Verbatim Demonstration Script for Facilitators:</h3>
  <div class="alert alert-info">
    <em>"Trainees, hold up your smartphones. Open Chrome or Safari and enter the URL. Tap 'Capture Morning Check-In Selfie'. Look behind you: make sure the polling unit signpost or INEC banner is in the frame. Tap confirm. Notice the green badge: GEOFENCE VERIFIED. Next, toggle the 6 setup items: BVAS on, box emptied, register present, staff sworn, security present, blank EC8A confirmed. Tap 'Submit Readiness Report'."</em>
  </div>

  <!-- MODULE 3 & 4: WARD SUPERVISOR & LGA DESK -->
  <div class="page-break-before"></div>
  <div class="doc-header">
    <span>Oyo Election Monitor &bull; ToT Facilitator Manual</span>
    <span>Module 3 &amp; 4: Ward Supervisor &amp; LGA Desk</span>
  </div>

  <h1>3. Role 2: Ward Supervisor (<code>SUPERVISOR</code>) Training</h1>
  <div class="screen-box">
    <img class="screen-img" src="${imgSupervisors}" alt="Ward Supervisor Console">
    <div class="screen-caption">
      <span><strong>Figure 3.1:</strong> Ward Supervisor Command Interface</span>
      <span>Route: <code>/supervisors</code></span>
    </div>
    <div class="screen-annotated-legend">
      <div class="pointer-row"><span class="pointer-badge">1</span> <strong>Ward Metrics Ribbon:</strong> Total Assigned PUs, Checked-In Count, Missing/Delayed, and Incidents.</div>
      <div class="pointer-row"><span class="pointer-badge">2</span> <strong>Roster Status Cards:</strong> Green (Checked In), Amber (Pending Selfie), Red (Missing past 07:30 AM).</div>
      <div class="pointer-row"><span class="pointer-badge pointer-badge-gold">3</span> <strong>Action Buttons:</strong> Direct phone call icon and instant direct chat icon for each agent.</div>
      <div class="pointer-row"><span class="pointer-badge pointer-badge-red">4</span> <strong>Reassign PU Modal:</strong> Assigns a certified standby relief agent to replace an unresponsive agent.</div>
      <div class="pointer-row"><span class="pointer-badge">5</span> <strong>Comms Broadcast Composer:</strong> Broadcasts urgent ward-wide advisory messages via <code>/comms</code>.</div>
    </div>
  </div>

  <h1>4. Role 3: LGA Collation Desk Officer (<code>LGA_DESK</code>) Training</h1>
  <div class="screen-box">
    <img class="screen-img" src="${imgLgadesks}" alt="LGA Collation Console">
    <div class="screen-caption">
      <span><strong>Figure 4.1:</strong> LGA Collation Desk Operations Console</span>
      <span>Route: <code>/lga-desks</code></span>
    </div>
    <div class="screen-annotated-legend">
      <div class="pointer-row"><span class="pointer-badge">A</span> <strong>LGA Selector:</strong> Dropdown to filter assigned LGA (e.g. Ibadan North, Ogbomoso North).</div>
      <div class="pointer-row"><span class="pointer-badge">B</span> <strong>Collation Progress Bar:</strong> Percentage of reporting units reconciled in LGA.</div>
      <div class="pointer-row"><span class="pointer-badge pointer-badge-gold">C</span> <strong>Ward Collation Grid:</strong> Ward-by-ward breakdown of declared Form EC8B vs sum of Form EC8A.</div>
      <div class="pointer-row"><span class="pointer-badge pointer-badge-red">D</span> <strong>Collation Hold Flag:</strong> Red flag button triggered if variance between EC8B and EC8A exceeds 0.5%.</div>
      <div class="pointer-row"><span class="pointer-badge pointer-badge-green">E</span> <strong>LGA Sign-Off Statement:</strong> Formal sign-off button transmitting verified LGA total to Situation Room.</div>
    </div>
  </div>

  <!-- MODULE 5 & 6: REVIEWER, SITUATION ROOM & PUBLIC -->
  <div class="page-break-before"></div>
  <div class="doc-header">
    <span>Oyo Election Monitor &bull; ToT Facilitator Manual</span>
    <span>Module 5 &amp; 6: Reviewer &amp; Situation Room</span>
  </div>

  <h1>5. Role 4: Verification Officer / Reviewer (<code>REVIEWER</code>) Training</h1>
  <p>Train reviewers to conduct the 4-point forensic document audit, enforce arithmetic consistency ($Valid + Rejected = Total Cast \le Accredited$), use the Audit Override tool to correct clerical typos with justification notes, and enforce statutory quarantine under Section 51.</p>
  <div class="screen-box">
    <img class="screen-img" src="${imgVerification}" alt="Verification Desk">
    <div class="screen-caption">
      <span><strong>Figure 5.1:</strong> Forensic Inspection Drawer</span>
      <span>Route: <code>/verification</code></span>
    </div>
  </div>

  <h1>6. Role 5: Situation Room Analyst &amp; Comms (<code>SITUATION_ROOM</code>)</h1>
  <div class="screen-box">
    <img class="screen-img" src="${imgSituationRoom}" alt="Situation Room Console">
    <div class="screen-caption">
      <span><strong>Figure 6.1:</strong> Master Situation Room Command Center</span>
      <span>Route: <code>/situation-room</code></span>
    </div>
    <div class="screen-annotated-legend">
      <div class="pointer-row"><span class="pointer-badge">A</span> <strong>State Coverage Heatmap:</strong> Live geographic progress across Oyo South, Oyo Central, and Oyo North.</div>
      <div class="pointer-row"><span class="pointer-badge">B</span> <strong>Macro Metrics Strip:</strong> Reporting PUs %, Form EC8A Verified %, Active Incidents, and Quarantined.</div>
      <div class="pointer-row"><span class="pointer-badge pointer-badge-red">C</span> <strong>Emergency SOS Banner:</strong> Flashing red alert displaying PU name, coordinates, and dispatch timer.</div>
      <div class="pointer-row"><span class="pointer-badge">D</span> <strong>Turnout Velocity Graph:</strong> Trajectory of voter turnout plotted against historical trends.</div>
    </div>
  </div>

  <div class="alert alert-critical">
    <strong>60-SECOND SOS RAPID RESPONSE DRILL:</strong> When the red flashing banner triggers, the trainee must click <strong>"Acknowledge &amp; Trigger Rapid Response"</strong> within 60 seconds, dispatching GPS data to Police/NSCDC command desks.
  </div>

  <!-- MODULE 7 & 8: PUBLIC PORTAL & SIMULATION DRILLS -->
  <div class="page-break-before"></div>
  <div class="doc-header">
    <span>Oyo Election Monitor &bull; ToT Facilitator Manual</span>
    <span>Module 7 &amp; 8: Public Portal &amp; Drills</span>
  </div>

  <h1>7. Role 6: Public Civic Observer Portal (<code>PUBLIC</code>)</h1>
  <p>Teach facilitators how accredited journalists, international observers, and citizens explore verified data via <code>/</code> and <code>/results</code>:</p>
  <ul>
    <li><strong>Interactive 33 LGA Map:</strong> Drill down from LGA &rarr; Ward &rarr; Polling Unit.</li>
    <li><strong>Certified Form EC8A Viewer:</strong> Inspect the original scanned result sheet and PO signature.</li>
    <li><strong>Verification Badges:</strong> Green (<code>ORGANISATION_VERIFIED</code>), Amber (<code>UNDER_REVIEW</code>), Red (<code>DISCREPANCY_FLAGGED</code>).</li>
  </ul>

  <h1>8. Three Mandatory Hands-On Classroom Simulation Drills</h1>

  <div class="step-card">
    <div class="step-num">1</div>
    <div class="step-content">
      <div class="step-title">Drill 1: Blurry Photo &amp; Mathematical Discrepancy Roleplay</div>
      <p>Field Agent trainee submits an unreadable Form EC8A photo where APC has 210 votes, PDP has 180 votes, but Valid Votes is recorded as 350 (210 + 180 = 390!). Reviewer trainee spots math mismatch, triggers <strong>Request Clarification</strong>, and agent resubmits.</p>
    </div>
  </div>

  <div class="step-card">
    <div class="step-num">2</div>
    <div class="step-content">
      <div class="step-title">Drill 2: Total Network Blackout &amp; Airplane Mode Sync Drill</div>
      <p>Trainees enable <strong>Airplane Mode</strong> on phones. They enter vote figures and tap Submit. Trainees verify data is saved safely in IndexedDB with a yellow <code>QUEUED OFFLINE</code> badge. Trainees disable Airplane Mode and observe automatic sync to green <code>SYNCED</code>.</p>
    </div>
  </div>

  <div class="step-card">
    <div class="step-num">3</div>
    <div class="step-content">
      <div class="step-title">Drill 3: Critical SOS Armed Thuggery Alert &amp; 60-Second Dispatch</div>
      <p>Field Agent trainee triggers mock SOS button. Situation Room trainee acknowledges alert within 60 seconds. Ward Supervisor trainee routes standby relief agent.</p>
    </div>
  </div>

  <!-- EVALUATION RUBRIC -->
  <h2>8.1 Trainee Evaluation Rubric &amp; 10-Point Master Certification Sheet</h2>
  <table>
    <thead>
      <tr><th>#</th><th>Competency Item</th><th>Pass Standard</th><th>Status</th></tr>
    </thead>
    <tbody>
      <tr><td>1</td><td>PWA Installation &amp; Permissions</td><td>Installs app; grants GPS and Camera access</td><td>[ ] PASS</td></tr>
      <tr><td>2</td><td>Morning Check-In &amp; Geofence</td><td>Captures selfie meeting &le;250m geofence compliance</td><td>[ ] PASS</td></tr>
      <tr><td>3</td><td>Station Readiness Audit</td><td>Audits and toggles all 6 polling station readiness items</td><td>[ ] PASS</td></tr>
      <tr><td>4</td><td>Arithmetic Reconciliation</td><td>Demonstrates Valid + Rejected = Total Cast &le; Accredited</td><td>[ ] PASS</td></tr>
      <tr><td>5</td><td>Form EC8A Photography</td><td>Captures Form EC8A adhering to all 5 sacred photo rules</td><td>[ ] PASS</td></tr>
      <tr><td>6</td><td>Offline Queue Persistence</td><td>Executes Airplane Mode offline queue and background sync</td><td>[ ] PASS</td></tr>
      <tr><td>7</td><td>Emergency SOS Protocol</td><td>Demonstrates 2-second hold-down trigger and 60s dispatch</td><td>[ ] PASS</td></tr>
      <tr><td>8</td><td>Forensic Document Audit</td><td>Reviewer identifies unendorsed alterations &amp; over-voting</td><td>[ ] PASS</td></tr>
      <tr><td>9</td><td>Supervisor Roster Tracking</td><td>Supervisor identifies delayed units; reassigns relief agent</td><td>[ ] PASS</td></tr>
      <tr><td>10</td><td>Non-Partisan Code of Conduct</td><td>Signs non-partisan observer impartiality pledge</td><td>[ ] PASS</td></tr>
    </tbody>
  </table>

  <div class="doc-footer">
    <span>Oyo Election Monitor &bull; OEM-TOT-FACILITATOR-2027-V3.0</span>
    <span>ToT Master Curriculum &bull; Master Instructional Manual &bull; End of Document</span>
  </div>

</body>
</html>`;

// Write the 3 updated HTML files
const htmlPathReviewer = path.join(rootDir, 'Reviewer_Training_Manual.html');
const htmlPathPuAgent = path.join(rootDir, 'PU_Agent_Training_Manual.html');
const htmlPathTot = path.join(rootDir, 'Training_of_Trainers_Manual.html');

fs.writeFileSync(htmlPathReviewer, htmlReviewer);
fs.writeFileSync(htmlPathPuAgent, htmlPuAgent);
fs.writeFileSync(htmlPathTot, htmlTot);

console.log('Successfully wrote all 3 HTML manual files.');

// Convert each to PDF
const pdfPathReviewer = path.join(rootDir, 'Reviewer_Training_Manual.pdf');
const pdfPathPuAgent = path.join(rootDir, 'PU_Agent_Training_Manual.pdf');
const pdfPathTot = path.join(rootDir, 'Training_of_Trainers_Manual.pdf');

convertHtmlToPdf(htmlPathReviewer, pdfPathReviewer);
convertHtmlToPdf(htmlPathPuAgent, pdfPathPuAgent);
convertHtmlToPdf(htmlPathTot, pdfPathTot);

// Also copy to public/manuals and docs/
const publicManualsDir = path.join(rootDir, 'public', 'manuals');
const docsDir = path.join(rootDir, 'docs');

if (!fs.existsSync(publicManualsDir)) fs.mkdirSync(publicManualsDir, { recursive: true });
if (!fs.existsSync(docsDir)) fs.mkdirSync(docsDir, { recursive: true });

fs.copyFileSync(pdfPathReviewer, path.join(publicManualsDir, 'Reviewer_Training_Manual.pdf'));
fs.copyFileSync(pdfPathPuAgent, path.join(publicManualsDir, 'PU_Agent_Training_Manual.pdf'));
fs.copyFileSync(pdfPathTot, path.join(publicManualsDir, 'Training_of_Trainers_Manual.pdf'));

fs.copyFileSync(pdfPathReviewer, path.join(docsDir, 'Reviewer_Training_Manual.pdf'));
fs.copyFileSync(pdfPathPuAgent, path.join(docsDir, 'PU_Agent_Training_Manual.pdf'));
fs.copyFileSync(pdfPathTot, path.join(docsDir, 'Training_of_Trainers_Manual.pdf'));

console.log('All 3 PDF manuals generated and synchronized successfully!');
