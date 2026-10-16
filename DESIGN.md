---
name: Oyo Election Monitor
description: Neutral, evidence-first election monitoring — chocolate structure, custard signal.
colors:
  chocolate-950: "#1c0d06"
  chocolate-900: "#2e170c"
  chocolate-800: "#442415"
  chocolate-700: "#5c3420"
  chocolate-600: "#72462f"
  chocolate-500: "#8a5d44"
  chocolate-300: "#c8aa96"
  chocolate-200: "#e3d0c3"
  chocolate-100: "#f3e8e0"
  custard-700: "#945f0e"
  custard-500: "#e8b12d"
  custard-400: "#f7cb52"
  custard-300: "#ffdd74"
  custard-100: "#fff4c6"
  custard-50: "#fffae4"
  canvas-light: "#f9f6f4"
  surface-light: "#ffffff"
  line-light: "#e5e0dd"
  ink-muted-light: "#645c57"
  canvas-dark: "#150e0a"
  surface-dark: "#1d1511"
  raised-dark: "#281e19"
  line-dark: "#3b302b"
  ink-dark: "#f2eee7"
  ink-muted-dark: "#9f978f"
  success: "#21763c"
  warning: "#b64e10"
  danger: "#be2323"
  info: "#1666aa"
  official: "#663e9e"
typography:
  display:
    fontFamily: "Source Serif 4, Georgia, serif"
    fontSize: "clamp(2.25rem, 4vw + 1rem, 3.75rem)"
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Public Sans, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 650
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Public Sans, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: "Public Sans, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Public Sans, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 550
    lineHeight: 1.3
  data:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "0.8125rem"
    fontWeight: 500
    fontFeature: "\"tnum\" 1"
rounded:
  sm: "4px"
  md: "8px"
  lg: "10px"
  xl: "14px"
  full: "9999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "20px"
  "6": "24px"
  "8": "32px"
  "12": "48px"
components:
  button-primary:
    backgroundColor: "{colors.chocolate-800}"
    textColor: "{colors.surface-light}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
  button-primary-hover:
    backgroundColor: "{colors.chocolate-900}"
  button-accent:
    backgroundColor: "{colors.custard-300}"
    textColor: "{colors.chocolate-900}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
  button-accent-hover:
    backgroundColor: "{colors.custard-400}"
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.surface-light}"
    rounded: "{rounded.md}"
  nav-rail:
    backgroundColor: "{colors.chocolate-900}"
    textColor: "{colors.chocolate-200}"
  nav-item-active:
    backgroundColor: "{colors.chocolate-800}"
    textColor: "{colors.custard-300}"
  input:
    backgroundColor: "{colors.surface-light}"
    textColor: "{colors.chocolate-900}"
    rounded: "{rounded.md}"
    padding: "10px 12px"
    height: "44px"
  badge:
    rounded: "{rounded.full}"
    padding: "2px 8px"
---

<!-- Canonical colour values are OKLCH in src/styles/design-system.css; hex here is the sRGB rendering. -->

## Overview

**Creative North Star: "The Ledger Room."** A well-kept record office, not a war room. Chocolate brown is the binding of the ledger — structure, ink, navigation. Custard yellow is the highlighter — it marks the one thing that needs attention: the current selection, the primary field action, the focus ring in dark mode. Everything else is quiet, tinted neutrals.

The system is restrained: tinted neutrals carry 85–90% of every surface, chocolate carries structure, custard stays under 10%. Status colours (green, burnt orange, red, blue, violet) are reserved for meaning and always paired with a text label.

Two themes, user-selectable and persisted: **Light** (default for the agent app — direct sunlight, low-end screens) and **Dark** (preferred for long Situation Room shifts on large displays). Both meet WCAG AA; field-critical text exceeds AAA.

Layout: desktop surfaces use a fixed chocolate nav rail (260px), sticky top bar (56px), dense tables, side panels instead of modals. The agent app is single-column, bottom tab bar (64px), 44px+ targets, one task per screen. Spacing runs on a 4px base with deliberately varied rhythm (tight inside groups, generous between them).

Motion is functional only: 120–220ms, strong ease-out `cubic-bezier(0.23, 1, 0.32, 1)`, transform/opacity only, press feedback `scale(0.97)`, no page-load choreography. `prefers-reduced-motion` removes movement and keeps opacity.

Anti-references: party colours and campaign styling; SaaS gradient hero metrics; neon "command centre" theatre; glassmorphism; anything that animates to imply activity that isn't real.

## Colors

- **Chocolate** (hue ≈ 47°): `chocolate-900` is primary ink on light; `chocolate-800` is the primary button; `chocolate-900` is the nav rail. `chocolate-100/200` are selected-row and hover tints.
- **Custard** (hue ≈ 90°): `custard-300` is the accent fill (always with chocolate text — never custard text on white, it fails contrast). In dark theme custard becomes the primary button and focus colour.
- **Neutrals**: chroma ≈ 0.004–0.014 toward the chocolate hue. Canvas `#f9f6f4`, surfaces pure white, lines `#e5e0dd`, muted text `#645c57` (6.6:1). Dark canvas `#150e0a`, surface `#1d1511`, raised `#281e19`.
- **Semantic**: success green, warning burnt-orange (deliberately not yellow, so it never collides with the custard accent), danger red, info blue.
- **Verification ladder**: Agent Reported → neutral; System Verified → info blue; Organisation Reviewed → chocolate; Published → success green; Officially Declared → violet. The ladder is always written out in words.
- **Emergency**: danger red, used for exactly one thing at a time.

## Typography

- **Public Sans** for all product UI — a neutral, public-service grotesque with tabular figures. One family, weights 400/550/650.
- **IBM Plex Mono** (tabular) for codes, IDs, timestamps and vote counts in tables.
- **Source Serif 4** for public-site display headings only (brand register). Never in product UI labels or data.
- Fixed rem scale in product UI (ratio ≈ 1.15): 12 / 13 / 15 / 17 / 20 / 24 / 30. Fluid clamp only on public-site display.
- Body copy capped at 70ch. `text-wrap: balance` on h1–h3.
- No all-caps tracked eyebrows. Section labels are sentence case, weight 600, muted.

## Elevation

Flat and tonal. Layers are expressed by surface colour and a 1px line, not shadow. Shadows exist only for things that genuinely float: menus, popovers, toasts, the mobile emergency sheet (`0 8px 24px -8px` at low alpha, no border pairing). Dark theme uses lighter raised surfaces instead of shadows.

## Components

- **Buttons**: 8px radius, 40px default height (48px in agent app), `scale(0.97)` on press. Variants: primary (chocolate / custard in dark), accent (custard), secondary (surface + line), ghost, danger. Every button has hover, focus-visible, active, disabled and loading states; loading keeps width and shows an inline spinner plus verb ("Submitting…").
- **Inputs**: 44px, 1px line, chocolate focus border + 3px custard halo. Errors show inline text with an icon below the field and are announced via `aria-live`.
- **Badges / status chips**: full pill, tinted background, dark text in the same hue, leading icon or dot plus word. Never colour-only.
- **Verification chip**: fixed vocabulary from the ladder above; shows level name and, on hover/focus, what it means.
- **Sync chip** (agent app): Draft / Queued / Uploading / Submitted / Synced / Failed — each with icon and text.
- **Tables**: sticky header in sentence case, 44px rows, tabular numerals, row hover tint, selected row chocolate-100.
- **Nav rail**: chocolate-900 background, items chocolate-200 text, active item chocolate-800 fill with custard text and a custard 2px leading marker inside the pill (not a side-stripe border).
- **Banners**: full-width, full border, tinted background, icon + sentence + action. No left-stripe accents.
- **Emergency control**: red, two-step (press → confirm sheet → describe → send), then an "Emergency active" persistent banner until acknowledged.
- **Empty states**: one line of what will appear here and why, plus the next action when one exists.
- **Skeletons**: tinted neutral blocks with a slow opacity pulse (no shimmer gradients).

## Do's and Don'ts

- **Do** write every status in words; pair colour with icon or label.
- **Do** keep custard for one focal thing per view.
- **Do** use side panels and inline expansion before reaching for a modal.
- **Do** show sync and verification state on every field record.
- **Don't** put custard text on light backgrounds.
- **Don't** use gradients, glass, glows, coloured side-stripe borders, or radius above 14px on containers.
- **Don't** use party colours, candidate imagery, or any treatment that ranks candidates.
- **Don't** animate numbers or feeds to suggest activity; show real timestamps.
- **Don't** use uppercase tracked kickers or 01/02/03 section scaffolding.
