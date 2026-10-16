# Product

## Register

product

## Users

- **Field agents** — on foot at polling units and collation centres across Oyo State's 33 LGAs. Device-responsive reporting console (accessible on smartphones, tablets, or laptops). Job: check in, report what they observe, submit results with Form EC8A evidence, raise emergencies, talk to their supervisor — without losing work when the network drops.
- **On-site supervisors** — coordinating a group of assigned agents from the field or a desk. Job: know who is checked in, who is silent, what is going wrong, triage field incidents, and respond quickly.
- **Reviewers** — at desks, inspecting evidence and numbers. Job: forensic split-screen audit of Form EC8A against submitted numbers, automatic arithmetic verification, decide whether a submission can be certified as organisation-reviewed.
- **Owner / Situation Room staff** — 33 LGA desks plus 3 central desks, watching large displays and desktop workstations on election day. Job: state-wide awareness, incident response, verification oversight.
- **Super admins** — configure elections, geography, users, assignments; watch system health and immutable cryptographic audit trails.

> **Key Architectural Distinctions from NEIS:**
> 1. **No Public-Facing Pages:** Unlike NEIS, this platform has no citizen-facing or public-facing portal. It is an internal monitoring and verification infrastructure operated exclusively by accredited monitoring personnel.
> 2. **No RLS Role Gating:** Roles are not gated with database Row-Level Security (RLS). Capability boundaries are managed directly at the application layer, ensuring robust demo persona isolation without database restriction errors.
> 3. **Separated Demo Accounts with Differentiated Capabilities:** Five distinct demo personas (Field Agent, Supervisor, Reviewer, Situation Room Director, Super Admin) each with explicit allowed capabilities and prohibited boundaries.
> 4. **Device-Responsive Agent Portal:** The Polling Unit Agent portal is fully responsive across mobile, tablet, and desktop viewports, rather than being locked to a mobile-only phone frame.

## Product Purpose

An independent, neutral election monitoring and verification infrastructure for Oyo State. It turns field observations into evidence-backed, auditable records with an explicit verification lifecycle (Agent Reported → System Verified → Organisation Reviewed → Certified Internal Returns), and keeps that lifecycle clearly separate from Officially Declared results. It is not INEC, not a party tool, and never declares winners.

Success: every agent can report through bad connectivity without losing or duplicating work; every emergency is seen and acknowledged; every return has a traceable, reviewable chain of evidence; all operational personas have strictly enforced capability boundaries.

## Brand Personality

Trustworthy, calm, exact. The voice is plain and specific — it says what happened, what the user can do, and what happens next. Warmth comes from the chocolate-brown and custard-yellow identity, never from decoration. Under pressure (emergencies, discrepancies, offline) the interface becomes quieter and clearer, not louder.

## Anti-references

- Party or campaign aesthetics: party colours, candidate portraits, slogans, rankings, celebratory "winner" treatments.
- SaaS landing-page clichés: hero metrics with gradient accents, identical icon-card grids, eyebrow kickers over every section, purple/indigo gradients.
- "Command centre" theatre: neon-on-black, glowing borders, fake radar sweeps, decorative grids, animated numbers that imply activity that is not happening.
- Glassmorphism, over-rounded cards, sketchy illustrations, emoji-as-UI.
- Anything that fakes liveness: hardcoded counts, simulated feeds, "Coming soon" buttons.

## Design Principles

1. **Status is never ambiguous.** Every record shows its verification level and sync state in words, not only colour. Draft never looks like submitted; organisation-reviewed never looks official.
2. **Work survives the network.** Field flows assume failure: save locally first, show the queue, retry without duplicating, explain recovery in plain language.
3. **Calm under pressure.** Emergencies get one unmistakable treatment; everything else steps back. Motion only communicates state.
4. **Dense where experts work, generous where hands are busy.** Desktop desks get tables, filters and side panels; the agent app gets large targets, minimal typing, and one task per screen.
5. **Neutral by construction.** No visual element can be read as favouring a party or candidate.

## Accessibility & Inclusion

- WCAG 2.2 AA minimum across all surfaces; aim for AAA contrast on field-critical text (agent app is used in direct sunlight on low-quality screens).
- Status never conveyed by colour alone — always paired with a label or icon.
- Full keyboard operation on desktop surfaces; visible focus everywhere.
- Touch targets ≥ 44×44 px in the agent app; emergency actions use deliberate two-step confirmation.
- `prefers-reduced-motion` honoured: movement removed, opacity/colour feedback kept.
- Light and dark themes, user-selectable, both meeting AA.
- Plain English copy at a level appropriate for agents with varied literacy; avoid jargon in field flows.
