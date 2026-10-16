# OYO STATE ELECTION MONITORING & VERIFICATION PLATFORM
## MASTER PRODUCT, ENGINEERING, UX, SECURITY & IMPLEMENTATION BUILD PROMPT

> **IMPORTANT:** This is the master build specification for the entire application.
>
> Do not treat this as a simple website or dashboard task.
>
> Build this as a complete, production-ready election monitoring, evidence collection, verification, communication, Situation Room, and public results platform.
>
> The quality bar is **Apple-level product craftsmanship**: extremely intentional interaction design, clarity, responsiveness, accessibility, reliability, polished micro-interactions, sensible defaults, excellent information hierarchy, strong performance, and careful handling of edge cases.
>
> This does **not** mean copying Apple branding, layouts, proprietary interfaces, or visual assets.
>
> It means applying the principles of excellent product engineering and interface design to this project.

---

# 1. FIRST: INSPECT THE ENTIRE PROJECT AND ALL AVAILABLE SKILLS

Before writing or modifying application code:

1. Inspect the entire repository.
2. Inspect the root directory.
3. Inspect the `skills` folder.
4. Inspect **every subfolder and nested folder inside `skills`**.
5. Read the relevant skill instructions and supporting references.
6. Identify which skills apply to:
   - UI/UX
   - frontend architecture
   - Next.js
   - Supabase
   - database design
   - authentication
   - security
   - PWA
   - offline functionality
   - accessibility
   - responsive design
   - testing
   - performance
   - forms
   - file uploads
   - maps
   - realtime systems
   - notifications
   - AI integration
   - deployment
   - code quality
   - any other relevant area
7. Use those skills throughout the implementation.
8. Do not merely acknowledge the skills. **Actually follow their instructions.**

If a skill contains a design system, implementation pattern, testing methodology, component architecture, or engineering rule relevant to this project, use it.

### Critical instruction

Do not start building blindly.

First understand:

```text
Repository
    ↓
Available skills
    ↓
Existing architecture
    ↓
Existing dependencies
    ↓
Existing database/schema
    ↓
Existing components
    ↓
Implementation plan
    ↓
Build
```

Do not unnecessarily replace an existing working architecture.

Do not introduce a second competing design system.

Do not create duplicate components when an existing component can be properly extended.

---

# 2. PRODUCT DEFINITION

Build an independent digital election monitoring and verification infrastructure for Oyo State.

The platform allows:

- field agents to report observations from the field
- field agents to submit evidence
- field agents to submit election results
- field agents to report incidents and emergencies
- field agents to communicate with their assigned on-site supervisors
- supervisors to monitor agents and review reports
- reviewers to verify submitted information
- owners to operate a private Situation Room
- administrators to manage the entire platform
- the public to view approved and published information
- AI services to assist with analysis, anomaly detection, classification, prioritisation, and operational intelligence

The platform is **not**:

- an INEC replacement
- an official election declaration system
- a political party platform
- a campaign platform
- a candidate promotion platform
- a government system
- a tool for predicting or declaring election winners
- a partisan advocacy platform

The system must remain neutral.

---

# 3. CORE VERIFICATION LANGUAGE

The system must distinguish clearly between different levels of information status.

Use these concepts consistently:

### Agent Reported

Information submitted by a field agent but not yet fully reviewed.

### System Verified

Information that has passed automated system checks such as:

- required fields
- authentication
- timestamp
- location metadata where available
- evidence presence
- numerical consistency
- duplicate checks
- agent identity verification

### Organisation Reviewed

Information reviewed by an authorised human reviewer or organisation-level reviewer.

### Published / Verified

Information approved for public display.

### Officially Declared

Information that is explicitly identified as an official declaration from the relevant official authority.

Never display organisation-reviewed information in a way that makes it appear to be an official government result.

The UI must make these distinctions obvious.

---

# 4. TECHNOLOGY STACK

Use the existing project architecture where possible.

The intended architecture is:

### Frontend

Next.js

### Backend / Database

Supabase

Use Supabase for:

- PostgreSQL database
- authentication
- role-based access control
- Row Level Security
- realtime functionality
- secure backend data access
- database functions where appropriate
- storage metadata where necessary

### Media

Cloudinary

Use Cloudinary for:

- agent selfies
- evidence photographs
- result-sheet photographs
- supporting videos
- other approved media

Media access must be controlled.

Never expose private Cloudinary credentials in client-side code.

### AI

Use the supplied AI model/token infrastructure for:

- report classification
- incident categorisation
- anomaly detection
- numerical inconsistency detection
- operational summaries
- report prioritisation
- pattern identification
- Situation Room intelligence
- post-election analysis

AI is an assistant.

AI must never independently:

- declare a winner
- alter submitted results
- reject a result as invalid without human review
- fabricate evidence
- fabricate reports
- make partisan judgements

### Hosting

The application must be deployable to a production environment such as Vercel.

---

# 5. APPLICATION SURFACES

The system consists of separate experiences.

## A. Public Website

Public users can:

- understand the project
- view methodology
- view published monitoring information
- view approved results
- navigate the election geography
- view coverage
- understand verification status
- understand limitations
- understand that the platform is independent

Public users cannot:

- access private agent data
- see private messages
- see private selfies
- see internal evidence
- see unreviewed reports
- see internal reviewer notes
- access Situation Room information
- access agent personal information

---

# 6. AUTHENTICATED PORTALS

## Agent Portal

Mobile-first PWA.

Designed primarily for field use.

## On-Site Supervisor Portal

Used by supervisors responsible for monitoring assigned field agents and coordinating activity at an operational location.

## Owner / Organisation Portal

Private Situation Room and operational dashboard.

## Reviewer Portal

Dedicated review and verification interface.

## Super Admin Portal

Full system administration.

---

# 7. ROLE SYSTEM

Implement robust RBAC.

Roles:

```text
SUPER_ADMIN
OWNER
SUPERVISOR
REVIEWER
FIELD_AGENT
PUBLIC
```

Do not rely solely on frontend role checks.

Authorization must be enforced server-side and through Supabase Row Level Security.

---

# 8. SUPER ADMIN

Super Admin can:

- create/edit elections
- activate/deactivate elections
- configure election dates
- configure reporting windows
- upload geography
- manage states
- manage LGAs
- manage wards
- manage polling units
- manage federal constituencies
- manage senatorial districts
- manage collation centres
- manage political parties
- manage candidates
- create Owners
- create agents
- create supervisors
- create reviewers
- assign agents
- reassign agents
- suspend accounts
- reset passwords
- view all reports
- view evidence
- review discrepancies
- manage public publication
- manage audit logs
- manage system settings
- manage AI settings
- manage notification settings
- manage operational statuses

Super Admin must not silently alter historical data.

Every sensitive modification must be auditable.

---

# 9. OWNER

There is one organisation Owner.

Owner can:

- create/manage agents
- create/manage supervisors
- assign agents
- reassign agents
- monitor agent status
- see live reports
- see emergencies
- communicate with agents
- communicate with supervisors
- review reports
- review evidence
- review result submissions
- manage discrepancies
- manage organisation reviewers
- view analytics
- view coverage
- manage Situation Room operations

Owner must only see their organisation's permitted data.

---

# 10. SUPERVISOR

Add a dedicated **On-Site Supervisor** role.

A supervisor is responsible for coordinating field agents assigned to them.

A supervisor should be able to:

- see assigned agents
- see agent online/offline status
- see agent check-in status
- see agent location when available
- see recent reports
- see pending reports
- see emergencies
- receive incident alerts
- receive direct messages
- send direct messages to field agents
- send operational announcements to assigned agents
- acknowledge emergencies
- request clarification
- request additional evidence
- request a report correction where appropriate
- monitor reporting progress
- see result submissions from assigned agents
- flag discrepancies
- escalate serious incidents to the Situation Room
- maintain communication history

A supervisor must not automatically have unrestricted access to all organisation data.

Their access should be limited to:

```text
Supervisor
    ↓
Assigned operational area
    ↓
Assigned field agents
    ↓
Reports and incidents belonging to those agents
```

Supervisors must not:

- change submitted results
- delete reports
- impersonate agents
- alter evidence
- modify timestamps
- edit agent selfies
- change historical submissions
- declare election results
- publish public results unless explicitly granted a separate permission

---

# 11. FIELD AGENT

Field agents are the primary data collection users.

Agents can:

- log in
- view their assignment
- view polling unit information
- check in
- submit pre-election reports
- submit live election reports
- submit incidents
- trigger emergency alerts
- submit result reports
- upload evidence
- capture live selfies
- communicate with their assigned supervisor
- receive supervisor messages
- receive operational announcements
- view submission history
- continue work from another device
- use the application offline
- sync pending reports when connectivity returns

Agents cannot:

- manually change their polling unit
- change their election assignment
- create candidates
- create parties
- edit approved reports
- delete evidence
- alter timestamps
- bypass selfie verification
- bypass required validation
- see other agents' private data unless explicitly allowed
- access organisation-wide data

---

# 12. REVIEWER

Reviewers can:

- review reports
- inspect evidence
- inspect selfies
- inspect timestamps
- inspect location metadata
- inspect result calculations
- inspect discrepancies
- compare reports
- approve reports
- reject reports
- request clarification
- add review notes
- escalate issues

Reviewer permissions must be granular.

Do not automatically make every reviewer a Super Admin.

---

# 13. ELECTION ARCHITECTURE

The architecture must support:

- Presidential
- Governorship
- Senatorial
- State House of Assembly
- Federal House of Representatives
- Local Government

However, the initial Oyo deployment must activate only:

- Governorship
- Senatorial
- State House of Assembly
- Federal House of Representatives

Presidential and Local Government must remain architecturally supported but inactive unless explicitly enabled later.

Election types are hardcoded.

Do not create an arbitrary "create new election type" interface.

---

# 14. ELECTION CONFIGURATION

Super Admin can configure:

- election name
- election type
- election date
- opening time
- closing time
- reporting windows
- participating parties
- candidates
- constituencies
- senatorial districts
- federal constituencies
- polling units
- wards
- LGAs
- collation centres
- active/inactive status

---

# 15. GEOGRAPHICAL HIERARCHY

Use:

```text
STATE
 ↓
SENATORIAL DISTRICT
 ↓
FEDERAL CONSTITUENCY
 ↓
LGA
 ↓
WARD
 ↓
POLLING UNIT
```

Where necessary, relationships must support the actual electoral geography without forcing a false hierarchy.

Each polling unit must be associated with:

- State
- LGA
- Ward
- Federal Constituency
- Senatorial District

Each agent assignment must reference:

- election
- polling unit
- ward
- LGA
- constituency where applicable
- senatorial district where applicable

---

# 16. GEOGRAPHICAL DATA IMPORT

Admin must be able to upload geography using CSV/Excel-compatible structured data.

Import flow:

```text
Upload
 ↓
Validate
 ↓
Preview
 ↓
Detect errors
 ↓
Resolve mapping
 ↓
Confirm
 ↓
Import
 ↓
Audit
```

Never import immediately without preview.

Detect:

- duplicate polling units
- missing LGAs
- missing wards
- invalid relationships
- duplicate codes
- missing required fields
- malformed rows
- orphan records
- invalid constituency associations

Show row-level errors.

Allow corrected files to be uploaded.

Never partially import corrupted data without clearly reporting what happened.

---

# 17. POLLING UNIT ASSIGNMENTS

Maximum:

**3 agents per polling unit.**

The system must prevent assignment of a fourth active agent unless an authorised override mechanism is explicitly implemented.

If multiple agents are assigned to one polling unit:

```text
Polling Unit
 ├── Agent A
 ├── Agent B
 └── Agent C
```

The system must automatically compare their reports.

Detect:

- different vote totals
- different incident reports
- conflicting opening times
- conflicting closing times
- conflicting accreditation figures
- conflicting material reports
- different location information
- unusual timing differences

Do not automatically decide which agent is correct.

Create:

**REQUIRES REVIEW**

---

# 18. AGENT ACCOUNT CREATION

Owner or Super Admin creates the agent account.

Agent receives:

- login identifier
- temporary onboarding state
- instructions for password creation

Agent creates their own password.

No OTP is required.

Do not expose passwords to administrators.

Admin may trigger a password reset flow.

An agent may log in from another device.

Device changes must not invalidate their assignment.

---

# 19. AGENT CHECK-IN

Create a dedicated check-in workflow.

Agent check-in should capture:

- agent ID
- election
- polling unit
- timestamp
- GPS if available
- device information
- session information
- selfie
- connectivity status

Do not enforce strict GPS geofencing.

An agent may legitimately report from:

- polling unit
- RAC centre
- collation centre
- authorised monitoring location
- other legitimate operational location

If GPS is unavailable:

Do not block check-in.

Mark:

**Location unavailable**

and make it reviewable.

---

# 20. LIVE SELFIE VERIFICATION

Every important field report must require a fresh live selfie.

The selfie must be captured from the device camera.

Do not allow:

- gallery selfie selection
- previously stored selfie reuse
- file picker selfie upload
- copied selfie upload

The interface should explicitly tell the agent:

**Take a live selfie to verify this report.**

The selfie should be associated with:

- report
- agent
- timestamp
- election
- location
- device/session metadata

Retain original metadata where available.

The system should attempt to preserve:

- EXIF
- original capture timestamp
- file metadata

Do not rely on EXIF as the sole proof of capture time because metadata can be missing or altered.

The system-generated submission timestamp is authoritative for when the platform received the report.

---

# 21. EVIDENCE UPLOADS

Supporting evidence can be uploaded from:

- camera
- gallery
- device storage

Evidence types:

- photo
- video
- result sheet
- document
- supporting image

The system must distinguish:

```text
LIVE SELFIE
```

from

```text
SUPPORTING EVIDENCE
```

They are not interchangeable.

Validate:

- file type
- file size
- upload completion
- media integrity
- ownership
- report association

If upload fails:

Do not lose the report.

Store it as pending upload.

Retry automatically when connectivity returns.

---

# 22. PRE-ELECTION REPORTING

Agents must be able to report:

### Arrival

- arrival time
- check-in
- location
- selfie

### Polling Unit Readiness

- polling unit ready
- polling unit not ready
- officials present
- security present
- other agents present

### Materials

Track:

- ballot papers
- result sheets
- BVAS
- ballot box
- voting cubicle
- other relevant materials

Each material can have statuses such as:

```text
Present
Missing
Late
Damaged
Insufficient
Unknown
```

Allow evidence.

### Opening

Capture:

- accreditation start time
- voting start time
- delays
- reason for delay

### Incidents

Allow pre-election incidents.

---

# 23. LIVE ELECTION REPORTING

Provide a fast reporting interface.

Do not force the agent through a long form for every event.

Quick actions:

- Voting ongoing
- Accreditation ongoing
- Queue
- BVAS issue
- Ballot paper issue
- Result sheet issue
- Ballot box issue
- Security presence
- Violence
- Intimidation
- Vote-buying allegation
- Voter suppression
- Medical emergency
- Missing official
- Missing material
- Polling interruption
- Polling resumed
- Other
- No incident observed

Every incident should allow:

- text
- evidence
- live selfie
- timestamp
- GPS if available

---

# 24. EMERGENCY BUTTON

The emergency button must be highly visible but not dangerously easy to trigger accidentally.

Use a two-step confirmation for emergency activation.

Example:

```text
EMERGENCY
↓
Confirm emergency
↓
Describe what is happening
↓
Submit
```

After submission:

- notify supervisor
- notify Situation Room
- create incident
- timestamp event
- attach agent identity
- attach location if available
- attach selfie
- generate realtime alert

Do not repeatedly trigger duplicate alerts if the agent taps multiple times.

Use:

```text
Emergency Active
```

state.

---

# 25. INCIDENT WORKFLOW

Incident lifecycle:

```text
REPORTED
 ↓
ACKNOWLEDGED
 ↓
INVESTIGATING
 ↓
RESOLVED
 ↓
CLOSED
```

Allow authorised users to move incidents through statuses.

Every transition must be logged.

Do not overwrite the previous status.

---

# 26. RESULT COLLECTION

Agents submit:

- accredited voters
- total votes cast
- valid votes
- invalid/rejected votes
- vote count for each preconfigured party/candidate
- result sheet evidence
- live selfie
- supporting evidence

Party/candidate options must be preconfigured.

Agents must not manually create party/candidate names.

---

# 27. RESULT VALIDATION

Automatically validate:

```text
Sum of candidate/party votes <= valid votes
```

and:

```text
Valid votes + invalid votes = total votes cast
```

and other relevant numerical consistency checks.

If inconsistent:

Do not automatically block submission.

Show:

**REQUIRES REVIEW**

Allow the agent to submit with an explanation.

Record the discrepancy.

---

# 28. MULTI-AGENT RESULT COMPARISON

When two or three agents report from the same polling unit:

Automatically compare:

- accredited voters
- total votes
- valid votes
- invalid votes
- candidate totals
- opening time
- closing time
- incidents
- evidence

If reports agree:

mark:

**Reports Consistent**

If they differ:

mark:

**Discrepancy Detected**

Create a review task.

Never silently choose one submission.

---

# 29. COLLATION CENTRE REPORTING

Agents may also report from collation centres.

No separate permanent "collation agent" role is required.

Agents may travel from their assigned polling units to legitimate collation locations.

Collation reporting should support:

- arrival
- activity
- results received
- results outstanding
- discrepancies
- objections
- corrections
- violence
- security situation
- official presence/absence
- no incident observed
- adjournment
- resumption
- announced figures
- evidence

---

# 30. CHAT: FIELD AGENT ↔ ON-SITE SUPERVISOR

Build a dedicated communication system between field agents and their assigned on-site supervisor.

This is a core feature, not an optional feature.

## Chat requirements

Each agent should have a conversation with their assigned supervisor.

Example:

```text
Field Agent
    ↕
On-Site Supervisor
```

Supervisor can communicate with all assigned agents.

The Situation Room should also have authorised escalation access where appropriate.

---

# 31. CHAT FEATURES

Support:

- text messages
- image attachments
- evidence references
- report references
- incident references
- timestamps
- delivery state
- read state
- unread count
- message retries
- offline queue
- realtime updates

Message states:

```text
Sending
Sent
Delivered
Read
Failed
Queued Offline
```

If the agent is offline:

Message should be stored locally and queued.

When connection returns:

Automatically retry.

Do not create duplicate messages.

Use a client-generated idempotency key.

---

# 32. CHAT SAFETY AND AUDIT

Messages are operational communications.

Do not allow users to edit historical messages in a way that destroys auditability.

If message editing is necessary:

retain:

- original message
- edited message
- editor
- timestamp

Allow message deletion only under an explicit retention policy.

Do not permanently destroy operational evidence without authorisation.

---

# 33. CHAT ESCALATION

Supervisor should be able to:

- escalate a message
- attach the message to an incident
- reference a report
- request clarification
- request additional evidence

Example:

```text
Agent:
"BVAS stopped working."

Supervisor:
"Please confirm whether accreditation has stopped completely."

[Request Clarification]

[Create Incident]
```

Do not require agents to leave chat just to report an emergency.

Provide contextual actions:

```text
Report Incident
Request Help
Attach Evidence
View Assignment
```

---

# 34. CHAT OFFLINE EDGE CASES

If an agent writes a message without connectivity:

```text
Queued Offline
```

When connection returns:

```text
Sending...
Sent
```

If it fails:

```text
Retry
```

The user must never be unsure whether a message was sent.

Never duplicate a message because of:

- reconnect
- browser refresh
- PWA restart
- app reopening
- poor network
- server timeout

---

# 35. OFFLINE-FIRST FIELD EXPERIENCE

The Agent Portal must work as a PWA.

Agents may experience:

- poor mobile data
- no connectivity
- intermittent connectivity
- slow networks
- network switching
- device restarts

Critical forms should work offline.

Store pending submissions locally.

Use IndexedDB or an appropriate persistent client-side storage layer.

Pending queue must include:

- report
- evidence references
- selfie state
- timestamps
- idempotency key
- sync state

States:

```text
Draft
Queued
Uploading
Submitted
Synced
Failed
Requires Retry
```

---

# 36. OFFLINE CONFLICT HANDLING

If a user edits a draft offline and another session changes the same data:

Do not silently overwrite.

Use conflict resolution.

Historical submitted records should generally be immutable.

---

# 37. DUPLICATE PREVENTION

Every important submission must have an idempotency key.

Prevent duplicate creation caused by:

- double tap
- poor network
- retry
- browser refresh
- app restart
- API timeout
- reconnect

If the same request is received twice:

Return the original submission state rather than creating another record.

---

# 38. SITUATION ROOM

The Situation Room is the operational heart of the platform.

It must provide a live overview of the entire operation.

Dashboard metrics:

- total polling units
- assigned polling units
- unassigned polling units
- agents assigned
- agents online
- agents offline
- agents checked in
- agents not checked in
- reports received
- reports pending
- reports under review
- verified reports
- active incidents
- emergencies
- result submissions
- verified results
- discrepancies
- coverage percentage

---

# 39. LIVE SITUATION ROOM MAP

Provide a map or geographic visualisation.

Hierarchy:

```text
Oyo State
 ↓
LGA
 ↓
Ward
 ↓
Polling Unit
```

Use status indicators.

Examples:

- Not Assigned
- Assigned
- Checked In
- Reporting
- Awaiting Report
- Emergency
- Incident
- Result Submitted
- Result Verified
- Discrepancy
- Complete

Do not make the map the only way to access information.

Provide a table/list alternative.

---

# 40. PROGRESS BARS

Coverage must be visible at every level.

Progress calculations must be based on actual records.

Never hardcode fake progress.

---

# 41. LGA DESKS

The Situation Room is structured around the 33 LGAs.

Each LGA has:

- monitoring desk
- workstation
- dashboard
- assigned operational personnel
- access to reports from that LGA
- incident view
- result progress
- agent communication where permitted

Central administration has 3 additional desks.

Total:

**36 workstations**

```text
33 LGA monitoring desks
+
3 central administration desks
=
36 workstations
```

---

# 42. CENTRAL ADMINISTRATION

Central desks should support:

### Central Operations

State-wide monitoring and coordination.

### Central Verification

Reviewing evidence, reports, and discrepancies.

### Super Admin / Technical Operations

System administration, technical health, access, and state-level oversight.

---

# 43. LIVE ACTIVITY FEED

Create a realtime activity feed.

Examples:

```text
07:42
Agent checked in at Polling Unit X.

07:44
Pre-election report submitted.

07:51
Supervisor acknowledged incident.

08:03
Evidence uploaded.

08:17
Result submission received.

08:19
Result discrepancy detected.
```

Every event should be timestamped.

Do not fabricate events.

---

# 44. NOTIFICATIONS

Support:

- in-app notifications
- realtime alerts
- push notifications where supported

Notification priorities:

### Critical

Emergency, major incident, system failure.

### High

Result discrepancy, unresolved incident.

### Normal

New report, supervisor message.

### Informational

Coverage updates, routine activity.

Do not overwhelm users with unnecessary alerts.

Allow notification read/unread state.

---

# 45. PUBLIC WEBSITE

Public pages should include:

- Home
- About
- Methodology
- How verification works
- Election monitoring
- Results
- Coverage
- Incident/monitoring overview where appropriate
- FAQs
- Transparency
- Contact

Public results navigation:

```text
Oyo State
 ↓
Senatorial District
 ↓
Federal Constituency
 ↓
LGA
 ↓
Ward
 ↓
Polling Unit
```

Only approved/publicly releasable information should appear.

---

# 46. PUBLIC RESULTS

Display:

- election
- location
- candidate
- party
- reported result
- verification status
- source level
- last updated time

Clearly distinguish:

**Organisation Verified**

from:

**Officially Declared**

Never imply the platform is the official declaration authority.

---

# 47. RESULT IMMUTABILITY

Once an agent submits a result:

Do not overwrite it.

If a correction is needed:

Create a new revision.

Store:

- previous value
- new value
- reason
- user
- timestamp
- approval
- evidence

---

# 48. AUDIT LOG

Create comprehensive audit logging.

Log:

- login
- logout
- failed login
- account creation
- role changes
- assignment changes
- report creation
- report review
- report approval
- report rejection
- evidence access
- result submission
- result revision
- incident status changes
- emergency acknowledgement
- publication
- administrative changes
- permission changes
- message escalation
- system configuration changes

Audit logs must be append-only from the normal application interface.

---

# 49. SECURITY

Implement:

- Supabase RLS
- server-side authorization
- secure sessions
- secure password handling
- rate limiting
- input validation
- output sanitisation
- CSRF protection where applicable
- secure headers
- upload validation
- access-controlled media
- signed/private media URLs where required
- database backups
- error monitoring
- secret management
- environment variable separation
- least-privilege permissions

Never put secrets in:

- frontend code
- public environment variables
- Git
- browser local storage

---

# 50. PRIVACY

Agent personal information is sensitive.

Protect:

- names
- phone numbers
- email
- selfies
- GPS
- device information
- private communications
- assignment information

Do not expose agent information publicly.

Public results should not reveal unnecessary personal information.

---

# 51. LOCATION PRIVACY

Location is useful operational metadata but must not become a public tracking feature.

Do not expose live agent GPS to public users.

Only authorised operational users should see it.

---

# 52. MEDIA SECURITY

Cloudinary integration must:

- validate uploads
- control access
- avoid exposing private credentials
- separate public media from private evidence
- preserve metadata where available
- prevent unauthorised media enumeration
- generate secure access URLs where required

Never expose all evidence through predictable public URLs.

---

# 53. DATABASE ARCHITECTURE

Design a clean relational schema.

Expected entities include:

```text
users
profiles
roles
organisations
elections
election_types
states
senatorial_districts
federal_constituencies
lgas
wards
polling_units
collation_centres
parties
candidates
agent_assignments
supervisor_assignments
check_ins
reports
report_types
incidents
incident_updates
emergencies
results
result_entries
result_revisions
evidence
selfies
messages
conversations
message_attachments
notifications
review_tasks
discrepancies
audit_logs
ai_analysis
publication_records
sync_events
```

Do not blindly create every table if an existing schema can represent the same relationship cleanly.

Use foreign keys.

Use indexes on frequently queried fields.

---

# 54. DATABASE INTEGRITY

Enforce:

- unique assignment constraints
- maximum 3 agents per polling unit
- valid election relationships
- valid geography relationships
- candidate-party relationships
- result relationships
- organisation ownership
- supervisor-agent relationships

Do not rely only on frontend validation.

---

# 55. SEARCH

Provide fast search for authorised users.

Search:

- agents
- polling units
- wards
- LGAs
- incidents
- reports
- results
- supervisors
- messages

Search results must respect permissions.

A Supervisor must not search into an LGA they do not have access to.

---

# 56. FILTERING

Situation Room filters:

- election
- LGA
- ward
- polling unit
- status
- agent
- incident type
- result status
- verification status
- time range

Filters should be combinable.

---

# 57. PERFORMANCE

The system may receive many simultaneous field submissions.

Design for:

- burst traffic
- realtime events
- image uploads
- video uploads
- multiple supervisors
- many agents reconnecting simultaneously

Do not load the entire database into the browser.

Use:

- pagination
- cursor-based loading where appropriate
- lazy loading
- indexed queries
- server-side filtering
- efficient realtime subscriptions

---

# 58. MOBILE UX

The Agent Portal is primarily mobile.

Prioritise:

- one-handed interaction
- large tap targets
- clear buttons
- minimal typing
- obvious status
- fast camera access
- resilient uploads
- offline support

Do not build desktop dashboards and simply shrink them for mobile.

Design mobile intentionally.

---

# 59. DESKTOP UX

Situation Room and admin interfaces are desktop-first.

Use:

- dense but readable information
- tables
- maps
- side panels
- keyboard navigation
- filtering
- multi-column layouts where appropriate

Do not make desktop dashboards look like oversized mobile cards.

---

# 60. ACCESSIBILITY

Follow strong accessibility principles.

Include:

- semantic HTML
- keyboard navigation
- visible focus
- adequate contrast
- descriptive labels
- accessible forms
- screen-reader support
- error announcements
- reduced motion support
- touch-friendly controls

Do not use colour as the only indicator of status.

---

# 61. DESIGN SYSTEM

Create a consistent design system.

Define:

- typography
- spacing
- radius
- shadows
- buttons
- inputs
- dropdowns
- cards
- tables
- badges
- alerts
- modals
- drawers
- tabs
- navigation
- loading states
- empty states
- error states

Avoid excessive:

- gradients
- glassmorphism
- glowing borders
- decorative cards
- meaningless animations

The interface should feel sophisticated and calm.

---

# 62. APPLE-LEVEL UX PRINCIPLES

Every interaction should answer:

1. What is happening?
2. What can I do?
3. What happens next?
4. Did my action succeed?
5. If it failed, what can I do?
6. Can I recover without losing work?

Use:

- progressive disclosure
- sensible defaults
- clear confirmation
- immediate feedback
- graceful failure
- subtle animation
- consistent navigation
- predictable interactions

Animations must communicate state rather than decorate the interface.

---

# 63. LOADING STATES

Never show blank screens while data is loading.

Use:

- skeletons
- progress indicators
- upload progress
- optimistic UI where safe

For critical submissions, clearly indicate:

```text
Saving
Uploading
Verifying
Submitted
```

---

# 64. EMPTY STATES

Every major empty state needs useful guidance.

Example:

**No incidents yet**

"Incidents reported by assigned agents will appear here."

Not simply:

"No data."

---

# 65. ERROR STATES

Errors must be understandable.

Bad:

> Error 500.

Better:

> We couldn't submit this report because the connection was interrupted. Your report is saved on this device and will retry automatically.

Provide recovery actions.

---

# 66. FORM DESIGN

Forms should:

- validate progressively
- preserve entered information
- identify exact errors
- avoid unnecessary fields
- support keyboard navigation
- work offline where required

Never clear a form because of a network error.

---

# 67. AGENT REPORT DRAFTS

Agents can save incomplete reports.

Drafts should survive:

- page refresh
- app close
- browser restart
- temporary logout
- connectivity loss

Drafts must clearly show:

**Not Submitted**

Do not mistake drafts for official reports.

---

# 68. DEVICE CHANGE

An agent may log in from another phone.

The system must:

- authenticate them
- retrieve their assignment
- restore relevant server-side drafts if supported
- preserve previous reports
- not duplicate assignments

Device changes should be visible in audit logs.

---

# 69. SESSION EDGE CASES

Handle:

- expired session
- password reset
- revoked account
- suspended agent
- deleted browser data
- offline login limitations
- network switching
- token expiration

If an agent is offline after a valid session expires, do not simply destroy unsynced work.

Protect unsynced local drafts and explain what needs to happen before synchronisation.

---

# 70. EMERGENCY EDGE CASES

Handle:

- emergency submitted offline
- emergency submitted twice
- emergency cancelled
- emergency acknowledged by supervisor
- supervisor unavailable
- multiple supervisors
- Situation Room offline
- duplicate emergency alerts

Use idempotency and escalation rules.

Critical emergencies should remain visible until acknowledged.

---

# 71. RESULT EDGE CASES

Handle:

- invalid numerical totals
- missing candidate
- duplicate candidate
- missing result sheet
- multiple agents disagree
- result submitted late
- result submitted offline
- result upload fails
- result sheet unreadable
- agent accidentally closes app
- duplicate submission
- corrected result
- reviewer rejects result
- reviewer requests clarification

Never destroy the original submission.

---

# 72. REPORTING DEADLINES

Support configurable reporting windows.

Examples:

- pre-election
- opening
- live monitoring
- closing
- result reporting
- collation

If a report arrives outside a window:

Do not automatically delete or reject it.

Mark:

**Submitted Outside Expected Reporting Window**

and make it reviewable.

---

# 73. TIME MANAGEMENT

Use server-authoritative timestamps for important events.

Store timestamps consistently.

Display local time appropriately.

Do not trust the user's device clock as the sole source of truth.

If a device clock differs significantly from server time:

Flag the event for review.

---

# 74. AI ANALYTICS

AI should assist with:

- report categorisation
- incident severity suggestions
- duplicate detection
- anomaly detection
- result inconsistency detection
- operational summaries
- unusual reporting patterns
- delayed reporting detection
- coverage gaps
- hotspot identification
- Situation Room summaries
- post-election analysis

Every AI output should have:

- confidence where applicable
- source records
- timestamp
- model/version
- human review state

AI outputs are recommendations, not final decisions.

---

# 75. AI FAILURE HANDLING

If AI is unavailable:

The platform must continue working.

Never make core election reporting dependent on AI availability.

AI failure should produce:

**AI analysis unavailable. Core reporting remains operational.**

---

# 76. AI BIAS AND NEUTRALITY

AI must not:

- rank candidates
- recommend candidates
- predict winners as a political judgement
- generate campaign messaging
- classify political parties positively or negatively
- manipulate public opinion

AI analysis must remain operational and evidence-oriented.

---

# 77. SUPERVISOR WORKSPACE

Build a dedicated supervisor dashboard.

Show:

### My Agents

- total
- online
- offline
- checked in
- not checked in
- active incidents
- pending reports
- result status

### Communication

- unread chats
- emergency conversations
- escalated messages

### Operations

- latest reports
- missing reports
- anomalies
- discrepancies

### Quick Actions

- message agent
- request contact if an approved contact mechanism exists
- request clarification
- escalate incident
- view assignment

---

# 78. OWNER SITUATION ROOM

Owner dashboard should show:

### State overview

- coverage
- active agents
- active incidents
- emergencies
- results

### LGA monitoring

All 33 LGAs.

### Communications

- supervisor activity
- agent messages
- escalations

### Verification

- pending reviews
- discrepancies
- result inconsistencies

---

# 79. REVIEW WORKFLOW

Review queue:

```text
New
 ↓
Assigned
 ↓
Under Review
 ↓
Approved / Rejected / Clarification Required
 ↓
Published if eligible
```

Reviewer must see:

- original submission
- evidence
- selfie
- location
- timestamp
- agent
- related reports
- related incidents
- AI analysis
- discrepancy information

---

# 80. CLARIFICATION WORKFLOW

Reviewer or supervisor can request clarification.

Agent receives:

**Clarification Required**

Show:

- what needs clarification
- related report
- deadline if configured
- response field
- evidence upload option

The original report remains unchanged.

The clarification becomes a linked record.

---

# 81. PUBLICATION WORKFLOW

Private data must never accidentally become public.

Publication must be deliberate.

Flow:

```text
Agent Reported
 ↓
System Verified
 ↓
Organisation Reviewed
 ↓
Approved for Publication
 ↓
Published
```

Not every internal report must become public.

---

# 82. DATA RETENTION

Create a configurable retention policy.

Do not permanently delete important election records from normal interfaces.

Use statuses such as:

- Active
- Rejected
- Voided
- Archived

Preserve audit history.

---

# 83. BACKUPS

Configure appropriate Supabase backup strategy.

Document:

- database backup
- restoration procedure
- media recovery
- disaster recovery
- failure scenarios

---

# 84. NETWORK RESILIENCE

The Situation Room is expected to use:

```text
STARLINK
   ↓
ROUTER / FIREWALL
   ↓
MANAGED NETWORK SWITCH
   ↓
WIRED WORKSTATIONS
```

There should be network segmentation where practical:

```text
Operational Network
Administrative Network
Guest Network
```

The local wired network should reduce unnecessary wireless exposure and provide controlled connectivity.

Do not claim that a wired network makes the system immune to cyberattacks.

---

# 85. POWER RESILIENCE

The Situation Room should support:

- grid power
- UPS
- generator and/or inverter/solar backup

Critical equipment should be protected by appropriate power conditioning.

System must be designed so a short power interruption does not immediately destroy active work.

---

# 86. SITUATION ROOM PHYSICAL DESIGN

Design around:

- 33 LGA desks
- 3 central desks
- central display
- networking rack
- router
- switches
- patch panels
- cable management
- power management
- controlled access

The UI should include a Situation Room layout representation where appropriate.

---

# 87. ADMIN DATA IMPORT

Provide safe import tools for:

- agents
- geography
- elections
- parties
- candidates
- assignments

Every import must support:

```text
Upload
Preview
Validate
Fix Errors
Confirm
Import
Audit
```

---

# 88. BULK AGENT IMPORT

Agent upload should support fields such as:

- name
- email
- phone where required
- role
- polling unit
- ward
- LGA
- election
- supervisor

Do not create duplicate accounts.

Show duplicate conflicts before import.

---

# 89. AGENT ASSIGNMENT MANAGEMENT

Admin can:

- assign
- reassign
- suspend
- deactivate

Reassignment must be logged.

Historical reports remain linked to the original agent and original assignment.

---

# 90. SYSTEM HEALTH DASHBOARD

Super Admin should see:

- database status
- API status
- Cloudinary status
- AI status
- realtime status
- notification status
- storage usage
- failed uploads
- sync queue health
- error rates

This is especially important during election operations.

---

# 91. OBSERVABILITY

Implement structured logging.

Track:

- API errors
- failed uploads
- sync failures
- authentication failures
- database errors
- realtime failures
- AI failures

Do not expose technical stack traces to normal users.

---

# 92. TESTING

Do not consider the project complete until it has tests for:

### Authentication

- valid login
- invalid login
- password reset
- suspended user
- wrong role
- expired session

### RBAC

- agent cannot access admin
- supervisor cannot access unrelated agents
- reviewer cannot perform admin actions
- owner cannot access another organisation
- public cannot access private data

### Reporting

- successful submission
- failed submission
- duplicate submission
- offline submission
- retry
- evidence upload failure

### Results

- valid result
- invalid totals
- multiple-agent discrepancy
- revision
- review rejection
- clarification

### Chat

- realtime delivery
- offline queue
- retry
- duplicate prevention
- unread state
- supervisor access
- agent access

### Emergency

- alert
- acknowledgement
- duplicate prevention
- offline emergency
- escalation

### Security

- RLS
- unauthorised API access
- media access
- permission escalation

---

# 93. END-TO-END TESTING

Test complete workflows.

### Field agent workflow

```text
Login
 ↓
View Assignment
 ↓
Check In
 ↓
Live Selfie
 ↓
Pre-election Report
 ↓
Incident
 ↓
Chat with Supervisor
 ↓
Result Submission
 ↓
Evidence Upload
 ↓
Sync
```

### Supervisor workflow

```text
Login
 ↓
View Agents
 ↓
Receive Message
 ↓
Receive Incident
 ↓
Acknowledge
 ↓
Request Clarification
 ↓
Review Result
 ↓
Escalate
```

### Situation Room workflow

```text
Receive Report
 ↓
Realtime Update
 ↓
Review
 ↓
Discrepancy
 ↓
Investigation
 ↓
Verification
 ↓
Publication
```

---

# 94. DEMO DATA

Use realistic but clearly fictional development data.

Never present test data as real election data.

Mark development/test environments clearly.

Do not hardcode production results.

---

# 95. ENVIRONMENT SEPARATION

Maintain separate:

```text
Development
Staging
Production
```

Do not accidentally connect development UI to production election data.

---

# 96. DEPLOYMENT

Prepare for production deployment.

Verify:

- environment variables
- Supabase project
- Cloudinary configuration
- AI token configuration
- domain
- authentication redirects
- PWA configuration
- service worker
- HTTPS
- security headers
- database migrations
- backup configuration

---

# 97. NO FAKE FUNCTIONALITY

Do not create buttons that only display:

> Coming Soon

unless the feature is genuinely outside the agreed scope.

If the feature is part of this specification, implement it.

Do not simulate realtime using fake timers.

Do not use fake report counts.

Do not use fake progress percentages.

Do not hardcode dashboard statistics.

---

# 98. NO FAKE EVIDENCE

Never generate fake election evidence.

Never generate fake result sheets.

Never fabricate agent reports.

Test data must be clearly identified as test data.

---

# 99. NO PARTISAN DESIGN

Avoid:

- party colours
- candidate promotion
- campaign slogans
- candidate portraits
- political persuasion
- political rankings

The visual language should communicate:

**trust + neutrality + evidence + operational clarity**

---

# 100. MICRO-INTERACTIONS

Use subtle, purposeful interaction.

Examples:

- successful save
- report submission
- message arrival
- emergency acknowledgement
- upload progress
- sync completion
- status changes

Do not over-animate the application.

---

# 101. RESPONSIVE DESIGN

The system must work across:

- low-end Android phones
- modern Android phones
- tablets
- laptops
- desktop monitors
- large Situation Room displays

Do not assume high-end hardware.

---

# 102. LOW-BANDWIDTH DESIGN

Optimise for Nigerian field conditions.

Reduce:

- unnecessary API calls
- huge images
- automatic video downloads
- unnecessary realtime subscriptions

Compress media appropriately.

Do not compromise evidence integrity unnecessarily.

---

# 103. CAMERA UX

When requesting a selfie:

- explain why
- open the camera directly where supported
- prevent gallery selection
- show camera permissions clearly
- handle permission denial
- provide recovery instructions

If camera access is unavailable:

Do not silently replace it with gallery upload.

Mark the report appropriately and require authorised review or an appropriate recovery workflow.

---

# 104. PERMISSION DENIAL

Handle:

- camera denied
- location denied
- notification denied
- storage denied

Never trap the user.

Explain how to recover.

---

# 105. LOCATION FAILURE

If GPS is unavailable:

Do not block normal reporting.

Capture:

```text
Location unavailable
```

and create a review signal where appropriate.

---

# 106. NETWORK FAILURE

When offline:

Show a persistent but unobtrusive status:

**Offline**

Do not repeatedly show error modals.

Queue supported work.

Sync automatically.

---

# 107. RECONNECTION

When network returns:

Show:

**Connection restored**

Then:

**Syncing pending reports...**

Then:

**All reports synced**

If something fails:

**2 reports need attention**

Provide access to the failed queue.

---

# 108. DATA CONSISTENCY

Never allow a report to appear:

**Verified**

if its required verification process has not completed.

Never show:

**Published**

before publication approval.

Never show:

**Official**

unless the record is actually sourced and labelled as official.

---

# 109. TRANSPARENCY

Provide a methodology page explaining:

- what the platform monitors
- how agents report
- how evidence is handled
- how verification works
- how discrepancies are handled
- what AI does
- what AI does not do
- what the platform cannot independently establish
- distinction between organisation-reviewed and official results

---

# 110. FINAL PRODUCT QUALITY BAR

Before declaring the project complete, inspect it as if it were going to be used during a real election tomorrow.

Ask:

### Agent

Can an agent:

- log in?
- understand their assignment?
- check in?
- capture a live selfie?
- report quickly?
- work offline?
- upload evidence?
- report an emergency?
- chat with their supervisor?
- submit results?
- recover from bad connectivity?

### Supervisor

Can a supervisor:

- see agents?
- communicate?
- identify missing reports?
- respond to emergencies?
- request clarification?
- monitor results?
- escalate issues?

### Reviewer

Can a reviewer:

- see original evidence?
- verify reports?
- compare submissions?
- identify anomalies?
- approve/reject?
- preserve audit history?

### Owner

Can the Owner:

- operate the Situation Room?
- monitor all LGAs?
- see coverage?
- manage incidents?
- communicate?
- monitor results?

### Super Admin

Can the Super Admin:

- configure the system?
- manage users?
- manage geography?
- manage elections?
- manage assignments?
- inspect system health?
- manage permissions?
- audit activity?

### Public

Can a citizen:

- understand what the platform is?
- understand verification status?
- navigate results?
- distinguish reviewed information from official declarations?

If any answer is no, continue building.

---

# 111. FINAL IMPLEMENTATION RULE

Do not optimise for:

> "The page looks finished."

Optimise for:

> "The entire system behaves correctly under normal conditions, poor connectivity, duplicate submissions, conflicting reports, missing evidence, device changes, role restrictions, emergencies, realtime communication, and operational pressure."

The application should feel like a carefully engineered product rather than a collection of dashboards.

Every screen must have a reason to exist.

Every action must have a clear outcome.

Every important failure must have a recovery path.

Every sensitive action must be auditable.

Every role must see only what it needs.

Every important piece of data must have a clear lifecycle.

Every field workflow must survive unreliable connectivity.

Every public result must have an explicit verification status.

Every AI-assisted conclusion must remain subject to human review.

---

# 112. DEFINITION OF DONE

The project is complete only when:

- all agreed portals exist
- all roles work correctly
- RBAC is enforced
- Supabase RLS is implemented
- election configuration works
- geography import works
- agent assignment works
- 3-agent polling-unit limit is enforced
- agent check-in works
- live selfie capture works
- evidence upload works
- pre-election reporting works
- live incident reporting works
- emergency workflow works
- result collection works
- mathematical validation works
- multi-agent comparison works
- collation reporting works
- supervisor dashboard works
- Agent ↔ Supervisor chat works
- Situation Room works
- realtime updates work
- offline reporting works
- offline chat works
- automatic sync works
- duplicate prevention works
- review workflow works
- clarification workflow works
- audit logging works
- public results work
- publication controls work
- Cloudinary integration works
- AI integration works without becoming a single point of failure
- notification system works
- responsive layouts work
- accessibility requirements are addressed
- error states are handled
- loading states are handled
- empty states are handled
- security controls are implemented
- production environment configuration is documented
- tests cover critical workflows
- no fake production data exists
- no fake functionality remains
- no hardcoded dashboard statistics remain
- no unresolved critical security issue remains

---

# 113. FINAL INSTRUCTION TO THE BUILD AGENT

**Build the actual product.**

Do not respond with a proposal for how you might build it.

Do not only create a visual prototype.

Do not stop after creating the landing page.

Do not build only the dashboard.

Do not omit backend functionality.

Do not omit database relationships.

Do not omit RLS.

Do not omit offline support.

Do not omit chat.

Do not omit the supervisor role.

Do not omit evidence handling.

Do not omit audit logs.

Do not omit edge cases.

Do not omit error handling.

Do not omit accessibility.

Do not omit testing.

First inspect the repository and every relevant skill in the `skills` folder and its subfolders.

Then inspect the existing implementation.

Then create or update the architecture.

Then implement the complete system incrementally.

After implementation, run the available tests and perform a full product-quality review.

Fix issues rather than merely reporting them.

The final result should be a **production-grade, neutral, evidence-driven election monitoring platform for Oyo State**, with a polished field experience, a powerful Situation Room, dedicated supervisor communication, secure verification workflows, robust offline operation, and a clear public information layer.

**Build it with the level of care, restraint, reliability, and attention to detail expected from an Apple-quality product team.**
