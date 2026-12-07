# TelSense Design System — V0.1

> **Status:** Draft for team review · **Date:** 2026-12-04 · **Version:** `0.1.0`
> **Sources of truth:** approved TelSense logo, Mini Brand Guidelines (Edition 01), Information Architecture & User Flows V0.1.
> **Companion files:** `design-system/tokens.json` (single source of truth) · `design-system/tokens.css` (generated) · `design-system/TelSense_Design_System_V0.1.pdf` (visual review, Arabic).

> **Repository rules (for all contributors)**
> - The logo files in `frontend/public/brand/` are approved artwork: use them as-is (no recolouring, cropping, effects or redrawing).
> - Brand colours: purple `#4C1571`, midnight `#060C36`, lilac `#DAB9F1`, mint `#A4E5CF`; fonts IBM Plex Sans Arabic / IBM Plex Sans / IBM Plex Mono.
> - Change tokens only in `design-system/tokens.json`, regenerate with `node design-system/source/build-tokens.mjs`, and get team approval in the PR. The frontend picks them up via `npm run tokens:sync`.
> - UI must work in Arabic (RTL) and English (LTR), light and dark.
> - **Product scope note (2026-12-07):** the identity and tokens below remain valid for TelSense V2. Component specs tied to the V1 feedback workflow (ticket/plan/task statuses, sources, customer portal) are historical; V2 components (segment badges, recommendation cards, forecast charts, alerts) will be added later using the same tokens. Product reference: [docs/TELSENSE_MASTER_CONTEXT.md](docs/TELSENSE_MASTER_CONTEXT.md).

Items marked **🟡 Provisional** need team approval before high-fidelity prototyping. Everything else follows the approved brand or the approved IA.

---

## Table of contents

1. [Files & build pipeline](#1-files--build-pipeline)
2. [Naming conventions](#2-naming-conventions)
3. [Color](#3-color)
4. [Typography](#4-typography)
5. [Spacing, radius, borders, sizes, layout, motion, z-index](#5-spacing-radius-borders-sizes-layout-motion-z-index)
6. [Elevation (shadows)](#6-elevation-shadows)
7. [Grid, layout & breakpoints](#7-grid-layout--breakpoints)
8. [Iconography](#8-iconography)
9. [Motion](#9-motion)
10. [RTL / LTR implementation rules](#10-rtl--ltr-implementation-rules)
11. [Accessibility rules & contrast report](#11-accessibility-rules--contrast-report)
12. [Core UI components](#12-core-ui-components)
13. [TelSense-specific components](#13-telsense-specific-components)
14. [Status & priority mappings](#14-status--priority-mappings)
15. [Data visualization guidelines](#15-data-visualization-guidelines)
16. [Suggested React component structure](#16-suggested-react-component-structure)
17. [Provisional decisions (need approval)](#17-provisional-decisions-need-approval)

---

## 1. Files & build pipeline

| File | Role | Edit by hand? |
|---|---|---|
| `tokens.json` | **Single source of truth.** W3C DTCG-style tokens (`$value`, `$type`, `{alias}` references) + domain status mappings. | ✅ Yes — all changes start here |
| `tokens.css` | CSS custom properties for React. Light theme on `:root`, dark on `[data-theme="dark"]` and on `prefers-color-scheme: dark`. | ❌ Generated |
| `DESIGN_SYSTEM.md` | This document. Blocks between `<!-- GENERATED:* -->` markers are injected from `tokens.json`. | ✅ Outside the markers |
| `design-system/source/build-tokens.mjs` | Builds `tokens.css`, the contrast report and the generated Markdown blocks. No dependencies. | ✅ |
| `design-system/source/contrast-report.json` | WCAG contrast results for 110 token pairs (both themes). | ❌ Generated |
| `design-system/source/TelSense_Design_System_V0.1.html` + `ds.css` + `ds.js` | Source of the PDF specimen. Reads live CSS variables, so the PDF cannot drift from `tokens.css`. | ✅ |
| `design-system/source/render-pdf.mjs` | Prints the PDF with a local headless Chromium (DevTools protocol) and runs an overflow QA. | ✅ |

```bash
node design-system/source/build-tokens.mjs
```

```bash
node design-system/source/render-pdf.mjs
```

The build exits with code `1` if any required contrast pair fails.

---

## 2. Naming conventions

### 2.1 Token tiers

| Tier | JSON path | CSS variable | Used by |
|---|---|---|---|
| **Primitive** | `color.purple.700` | `--ts-color-purple-700` | Theme tokens only. **Never in components.** |
| **Semantic (themed)** | `theme.light.bg.surface` / `theme.dark.bg.surface` | `--ts-bg-surface` | All components |
| **Scale** | `space.4`, `radius.md`, `typography.body-md` | `--ts-space-4`, `--ts-radius-md`, `--ts-type-body-md-size` | All components |
| **Domain mapping** | `mapping.ticket-status.resolved` | — (resolved in code → `--ts-status-success-*`) | TelSense components |

### 2.2 CSS variable pattern

```
--ts-{category}-{role}[-{variant}][-{state}]
```

- Prefix: `ts` (TelSense) to avoid collisions with third-party CSS.
- Categories: `color` (primitives only), `bg`, `text`, `border`, `action`, `status`, `chart`, `shadow`, `type`, `font`, `space`, `radius`, `border-width`, `focus`, `size`, `layout`, `breakpoint`, `duration`, `easing`, `z`.
- States are suffixes: `-hover`, `-active`. Tones are infixes: `--ts-status-{tone}-{fg|bg|border}`.
- Kebab-case everywhere. Numeric scales use the step name (`--ts-space-0-5` = 2px).

### 2.3 Code naming

| Thing | Convention | Example |
|---|---|---|
| React components | PascalCase | `TicketStatusPill`, `PipelineStageCard` |
| Props for variants | lower-case string unions | `variant="primary" \| "secondary" \| "ghost" \| "danger"` |
| Domain enum values | snake_case, identical to API | `pending_approval`, `in_progress` |
| CSS classes (if CSS Modules) | camelCase per module | `styles.stageCard` |
| Test IDs | kebab-case | `data-testid="plan-approve-button"` |

---

## 3. Color

### 3.1 Brand colors (approved — do not change)

| Name | Hex | Role | Primitive |
|---|---|---|---|
| Focus purple | `#4C1571` | Primary (light theme) | `--ts-color-purple-700` |
| Midnight | `#060C36` | Secondary; text (light theme) | `--ts-color-midnight-950` |
| Soft lilac | `#DAB9F1` | Dark-theme accent / primary (dark theme) | `--ts-color-purple-200` |
| Signal mint | `#A4E5CF` | Highlight / focal point only | `--ts-color-mint-200` |

**Rules**
- Purple is used for the **one** primary action per area, selected/active states, focus rings and brand marks. Never as a large background fill in the app (except the brand-graphic band `--ts-bg-brand-graphic` on covers / auth).
- Signal mint is a **focal point** (one per view: e.g. the "Human approval" node, empty-state square). Never use mint as text on light surfaces (contrast 1.4:1).
- Shades marked `added` below exist only for a function (hover, active, selected, chart, dark subtle). Do not add more without a documented need.

### 3.2 Primitive palette (generated)

<!-- GENERATED:color-primitives -->
| CSS variable | Value | Origin | Use |
|---|---|---|---|
| `--ts-color-purple-50` | `#F6F1FA` | added | Selected/subtle brand background (light) |
| `--ts-color-purple-100` | `#EDE3F7` | added | Sequential ramp step 1 (light); primary hover (dark) |
| `--ts-color-purple-200` | `#DAB9F1` | brand (Soft lilac) | Dark-theme accent / primary (dark) |
| `--ts-color-purple-300` | `#C7A0EA` | added | Primary active (dark) |
| `--ts-color-purple-400` | `#A779E0` | added | Chart series 1 (dark) |
| `--ts-color-purple-500` | `#7A45C2` | added | Chart series 1 (light) |
| `--ts-color-purple-700` | `#4C1571` | brand (Focus purple) | Primary (light) |
| `--ts-color-purple-800` | `#3D1159` | added | Primary hover (light) |
| `--ts-color-purple-850` | `#362A4F` | added | Selected/subtle brand background (dark) |
| `--ts-color-purple-900` | `#2E0C44` | added | Primary active (light) |
| `--ts-color-purple-950` | `#320A3D` | brand-graphic | Brand graphic band background (sampled from approved graphic language) |
| `--ts-color-midnight-950` | `#060C36` | brand (Midnight) | Secondary; light-theme text |
| `--ts-color-mint-200` | `#A4E5CF` | brand (Signal mint) | Highlight / focal point only — never text on light surfaces |
| `--ts-color-white` | `#FFFFFF` | brand |  |
| `--ts-color-neutral-light-background` | `#FAF9FC` | brand |  |
| `--ts-color-neutral-light-surface` | `#FFFFFF` | brand |  |
| `--ts-color-neutral-light-sunken` | `#F3F1F7` | added |  |
| `--ts-color-neutral-light-hover` | `#EFECF4` | added |  |
| `--ts-color-neutral-light-pressed` | `#E6E2EE` | added |  |
| `--ts-color-neutral-light-divider` | `#ECE9F1` | added |  |
| `--ts-color-neutral-light-border` | `#D9D6E0` | brand |  |
| `--ts-color-neutral-light-border-strong` | `#858096` | added | Input boundaries (WCAG 1.4.11, >=3:1) |
| `--ts-color-neutral-light-disabled-text` | `#9A96A6` | added |  |
| `--ts-color-neutral-light-muted-text` | `#4B4757` | brand |  |
| `--ts-color-neutral-light-text` | `#060C36` | brand |  |
| `--ts-color-neutral-dark-background` | `#151323` | brand |  |
| `--ts-color-neutral-dark-surface` | `#211E31` | brand |  |
| `--ts-color-neutral-dark-raised` | `#2A2740` | added |  |
| `--ts-color-neutral-dark-sunken` | `#1B1929` | added |  |
| `--ts-color-neutral-dark-hover` | `#2A2740` | added |  |
| `--ts-color-neutral-dark-pressed` | `#332F4A` | added |  |
| `--ts-color-neutral-dark-divider` | `#36324A` | added |  |
| `--ts-color-neutral-dark-border` | `#484359` | brand |  |
| `--ts-color-neutral-dark-border-strong` | `#7D7790` | added | Input boundaries (WCAG 1.4.11, >=3:1) |
| `--ts-color-neutral-dark-disabled-text` | `#6F6A80` | added |  |
| `--ts-color-neutral-dark-muted-text` | `#C4BFD0` | brand |  |
| `--ts-color-neutral-dark-text` | `#F5F3FA` | brand |  |
| `--ts-color-success-light` | `#137050` | brand |  |
| `--ts-color-success-light-subtle` | `#E6F4EE` | added |  |
| `--ts-color-success-dark` | `#82E0BA` | brand |  |
| `--ts-color-success-dark-subtle` | `#173A31` | added |  |
| `--ts-color-warning-light` | `#845200` | brand |  |
| `--ts-color-warning-light-subtle` | `#FBF0DC` | added |  |
| `--ts-color-warning-dark` | `#FFD381` | brand |  |
| `--ts-color-warning-dark-subtle` | `#3D3119` | added |  |
| `--ts-color-error-light` | `#B32943` | brand |  |
| `--ts-color-error-light-hover` | `#952036` | added |  |
| `--ts-color-error-light-subtle` | `#FCEBEE` | added |  |
| `--ts-color-error-dark` | `#FFA4B3` | brand |  |
| `--ts-color-error-dark-hover` | `#FFC2CC` | added |  |
| `--ts-color-error-dark-subtle` | `#45222C` | added |  |
| `--ts-color-info-light` | `#225DA8` | brand |  |
| `--ts-color-info-light-subtle` | `#E8F0FA` | added |  |
| `--ts-color-info-dark` | `#A5CBFF` | brand |  |
| `--ts-color-info-dark-subtle` | `#1C2C48` | added |  |
| `--ts-color-chart-light-1` | `#7A45C2` | data-viz |  |
| `--ts-color-chart-light-2` | `#14936A` | data-viz |  |
| `--ts-color-chart-light-3` | `#DD5F2A` | data-viz |  |
| `--ts-color-chart-light-4` | `#2A78D6` | data-viz |  |
| `--ts-color-chart-light-5` | `#AD7600` | data-viz |  |
| `--ts-color-chart-light-6` | `#D14F86` | data-viz |  |
| `--ts-color-chart-dark-1` | `#A779E0` | data-viz |  |
| `--ts-color-chart-dark-2` | `#199E70` | data-viz |  |
| `--ts-color-chart-dark-3` | `#D95926` | data-viz |  |
| `--ts-color-chart-dark-4` | `#3987E5` | data-viz |  |
| `--ts-color-chart-dark-5` | `#C98500` | data-viz |  |
| `--ts-color-chart-dark-6` | `#D55181` | data-viz |  |
| `--ts-color-sequential-light-1` | `#EDE3F7` | data-viz |  |
| `--ts-color-sequential-light-2` | `#CDB0EA` | data-viz |  |
| `--ts-color-sequential-light-3` | `#A67AD8` | data-viz |  |
| `--ts-color-sequential-light-4` | `#7A45C2` | data-viz |  |
| `--ts-color-sequential-light-5` | `#4C1571` | data-viz |  |
| `--ts-color-sequential-dark-1` | `#3B2E58` | data-viz |  |
| `--ts-color-sequential-dark-2` | `#5A3F8C` | data-viz |  |
| `--ts-color-sequential-dark-3` | `#8259BE` | data-viz |  |
| `--ts-color-sequential-dark-4` | `#AF87E3` | data-viz |  |
| `--ts-color-sequential-dark-5` | `#DAB9F1` | data-viz |  |
<!-- /GENERATED:color-primitives -->

### 3.3 Semantic theme tokens — light ↔ dark mapping (generated)

<!-- GENERATED:theme-colors -->
| CSS variable | Light | Dark |
|---|---|---|
| `--ts-bg-canvas` | `#FAF9FC` ← `{color.neutral-light.background}` | `#151323` ← `{color.neutral-dark.background}` |
| `--ts-bg-surface` | `#FFFFFF` ← `{color.neutral-light.surface}` | `#211E31` ← `{color.neutral-dark.surface}` |
| `--ts-bg-raised` | `#FFFFFF` ← `{color.neutral-light.surface}` | `#2A2740` ← `{color.neutral-dark.raised}` |
| `--ts-bg-sunken` | `#F3F1F7` ← `{color.neutral-light.sunken}` | `#1B1929` ← `{color.neutral-dark.sunken}` |
| `--ts-bg-hover` | `#EFECF4` ← `{color.neutral-light.hover}` | `#2A2740` ← `{color.neutral-dark.hover}` |
| `--ts-bg-pressed` | `#E6E2EE` ← `{color.neutral-light.pressed}` | `#332F4A` ← `{color.neutral-dark.pressed}` |
| `--ts-bg-selected` | `#F6F1FA` ← `{color.purple.50}` | `#362A4F` ← `{color.purple.850}` |
| `--ts-bg-disabled` | `#F3F1F7` ← `{color.neutral-light.sunken}` | `#1B1929` ← `{color.neutral-dark.sunken}` |
| `--ts-bg-inverse` | `#060C36` ← `{color.midnight.950}` | `#F5F3FA` ← `{color.neutral-dark.text}` |
| `--ts-bg-brand` | `#4C1571` ← `{color.purple.700}` | `#DAB9F1` ← `{color.purple.200}` |
| `--ts-bg-brand-subtle` | `#F6F1FA` ← `{color.purple.50}` | `#362A4F` ← `{color.purple.850}` |
| `--ts-bg-brand-graphic` | `#320A3D` ← `{color.purple.950}` | `#320A3D` ← `{color.purple.950}` |
| `--ts-bg-highlight` | `#A4E5CF` ← `{color.mint.200}` | `#A4E5CF` ← `{color.mint.200}` |
| `--ts-bg-overlay` | `rgba(6, 12, 54, 0.48)` | `rgba(0, 0, 0, 0.60)` |
| `--ts-text-primary` | `#060C36` ← `{color.neutral-light.text}` | `#F5F3FA` ← `{color.neutral-dark.text}` |
| `--ts-text-secondary` | `#4B4757` ← `{color.neutral-light.muted-text}` | `#C4BFD0` ← `{color.neutral-dark.muted-text}` |
| `--ts-text-placeholder` | `#4B4757` ← `{color.neutral-light.muted-text}` | `#C4BFD0` ← `{color.neutral-dark.muted-text}` |
| `--ts-text-disabled` | `#9A96A6` ← `{color.neutral-light.disabled-text}` | `#6F6A80` ← `{color.neutral-dark.disabled-text}` |
| `--ts-text-brand` | `#4C1571` ← `{color.purple.700}` | `#DAB9F1` ← `{color.purple.200}` |
| `--ts-text-link` | `#4C1571` ← `{color.purple.700}` | `#DAB9F1` ← `{color.purple.200}` |
| `--ts-text-on-brand` | `#FFFFFF` ← `{color.white}` | `#060C36` ← `{color.midnight.950}` |
| `--ts-text-on-highlight` | `#060C36` ← `{color.midnight.950}` | `#060C36` ← `{color.midnight.950}` |
| `--ts-text-inverse` | `#FFFFFF` ← `{color.white}` | `#060C36` ← `{color.midnight.950}` |
| `--ts-border-subtle` | `#ECE9F1` ← `{color.neutral-light.divider}` | `#36324A` ← `{color.neutral-dark.divider}` |
| `--ts-border-default` | `#D9D6E0` ← `{color.neutral-light.border}` | `#484359` ← `{color.neutral-dark.border}` |
| `--ts-border-strong` | `#858096` ← `{color.neutral-light.border-strong}` | `#7D7790` ← `{color.neutral-dark.border-strong}` |
| `--ts-border-brand` | `#4C1571` ← `{color.purple.700}` | `#DAB9F1` ← `{color.purple.200}` |
| `--ts-border-focus` | `#4C1571` ← `{color.purple.700}` | `#DAB9F1` ← `{color.purple.200}` |
| `--ts-action-primary` | `#4C1571` ← `{color.purple.700}` | `#DAB9F1` ← `{color.purple.200}` |
| `--ts-action-primary-hover` | `#3D1159` ← `{color.purple.800}` | `#EDE3F7` ← `{color.purple.100}` |
| `--ts-action-primary-active` | `#2E0C44` ← `{color.purple.900}` | `#C7A0EA` ← `{color.purple.300}` |
| `--ts-action-on-primary` | `#FFFFFF` ← `{color.white}` | `#060C36` ← `{color.midnight.950}` |
| `--ts-action-danger` | `#B32943` ← `{color.error.light}` | `#FFA4B3` ← `{color.error.dark}` |
| `--ts-action-danger-hover` | `#952036` ← `{color.error.light-hover}` | `#FFC2CC` ← `{color.error.dark-hover}` |
| `--ts-action-on-danger` | `#FFFFFF` ← `{color.white}` | `#060C36` ← `{color.midnight.950}` |
| `--ts-status-neutral-fg` | `#4B4757` ← `{color.neutral-light.muted-text}` | `#C4BFD0` ← `{color.neutral-dark.muted-text}` |
| `--ts-status-neutral-bg` | `#F3F1F7` ← `{color.neutral-light.sunken}` | `#2A2740` ← `{color.neutral-dark.raised}` |
| `--ts-status-neutral-border` | `#D9D6E0` ← `{color.neutral-light.border}` | `#484359` ← `{color.neutral-dark.border}` |
| `--ts-status-brand-fg` | `#4C1571` ← `{color.purple.700}` | `#DAB9F1` ← `{color.purple.200}` |
| `--ts-status-brand-bg` | `#F6F1FA` ← `{color.purple.50}` | `#362A4F` ← `{color.purple.850}` |
| `--ts-status-brand-border` | `#DAB9F1` ← `{color.purple.200}` | `#5E4A82` |
| `--ts-status-success-fg` | `#137050` ← `{color.success.light}` | `#82E0BA` ← `{color.success.dark}` |
| `--ts-status-success-bg` | `#E6F4EE` ← `{color.success.light-subtle}` | `#173A31` ← `{color.success.dark-subtle}` |
| `--ts-status-success-border` | `#A9D8C3` | `#2E6B57` |
| `--ts-status-warning-fg` | `#845200` ← `{color.warning.light}` | `#FFD381` ← `{color.warning.dark}` |
| `--ts-status-warning-bg` | `#FBF0DC` ← `{color.warning.light-subtle}` | `#3D3119` ← `{color.warning.dark-subtle}` |
| `--ts-status-warning-border` | `#E9C98F` | `#6E5A2C` |
| `--ts-status-error-fg` | `#B32943` ← `{color.error.light}` | `#FFA4B3` ← `{color.error.dark}` |
| `--ts-status-error-bg` | `#FCEBEE` ← `{color.error.light-subtle}` | `#45222C` ← `{color.error.dark-subtle}` |
| `--ts-status-error-border` | `#EDB3BE` | `#7A3A4A` |
| `--ts-status-info-fg` | `#225DA8` ← `{color.info.light}` | `#A5CBFF` ← `{color.info.dark}` |
| `--ts-status-info-bg` | `#E8F0FA` ← `{color.info.light-subtle}` | `#1C2C48` ← `{color.info.dark-subtle}` |
| `--ts-status-info-border` | `#B3CBEA` | `#3B5888` |
| `--ts-chart-series-1` | `#7A45C2` ← `{color.chart-light.1}` | `#A779E0` ← `{color.chart-dark.1}` |
| `--ts-chart-series-2` | `#14936A` ← `{color.chart-light.2}` | `#199E70` ← `{color.chart-dark.2}` |
| `--ts-chart-series-3` | `#DD5F2A` ← `{color.chart-light.3}` | `#D95926` ← `{color.chart-dark.3}` |
| `--ts-chart-series-4` | `#2A78D6` ← `{color.chart-light.4}` | `#3987E5` ← `{color.chart-dark.4}` |
| `--ts-chart-series-5` | `#AD7600` ← `{color.chart-light.5}` | `#C98500` ← `{color.chart-dark.5}` |
| `--ts-chart-series-6` | `#D14F86` ← `{color.chart-light.6}` | `#D55181` ← `{color.chart-dark.6}` |
| `--ts-chart-seq-1` | `#EDE3F7` ← `{color.sequential-light.1}` | `#3B2E58` ← `{color.sequential-dark.1}` |
| `--ts-chart-seq-2` | `#CDB0EA` ← `{color.sequential-light.2}` | `#5A3F8C` ← `{color.sequential-dark.2}` |
| `--ts-chart-seq-3` | `#A67AD8` ← `{color.sequential-light.3}` | `#8259BE` ← `{color.sequential-dark.3}` |
| `--ts-chart-seq-4` | `#7A45C2` ← `{color.sequential-light.4}` | `#AF87E3` ← `{color.sequential-dark.4}` |
| `--ts-chart-seq-5` | `#4C1571` ← `{color.sequential-light.5}` | `#DAB9F1` ← `{color.sequential-dark.5}` |
| `--ts-chart-no-data` | `#F3F1F7` ← `{color.neutral-light.sunken}` | `#2A2740` ← `{color.neutral-dark.raised}` |
| `--ts-chart-grid` | `#ECE9F1` ← `{color.neutral-light.divider}` | `#36324A` ← `{color.neutral-dark.divider}` |
| `--ts-chart-axis` | `#D9D6E0` ← `{color.neutral-light.border}` | `#484359` ← `{color.neutral-dark.border}` |
| `--ts-chart-label` | `#4B4757` ← `{color.neutral-light.muted-text}` | `#C4BFD0` ← `{color.neutral-dark.muted-text}` |
<!-- /GENERATED:theme-colors -->

### 3.4 Usage rules

| Need | Token |
|---|---|
| App background | `--ts-bg-canvas` |
| Cards, tables, inputs, sidebar, header | `--ts-bg-surface` |
| Popovers, dropdowns, modals, drawers, toasts | `--ts-bg-raised` |
| Table header, skeletons, segmented track, footer strips | `--ts-bg-sunken` |
| Row/item hover · pressed | `--ts-bg-hover` · `--ts-bg-pressed` |
| Selected row, active nav item, active filter | `--ts-bg-selected` + `--ts-text-brand` (+ `--ts-border-brand` for chips) |
| Body text · secondary text | `--ts-text-primary` · `--ts-text-secondary` |
| Card borders · dividers inside tables | `--ts-border-default` · `--ts-border-subtle` |
| Input / checkbox / radio boundaries | `--ts-border-strong` (≥3:1, WCAG 1.4.11) |
| Focus ring | `--ts-focus-ring` (box-shadow) or `outline: 2px solid var(--ts-border-focus); outline-offset: 2px` |
| Tooltip | `--ts-bg-inverse` + `--ts-text-inverse` |
| Modal scrim | `--ts-bg-overlay` |

### 3.5 Dark theme rules
- Primary becomes Soft lilac (`#DAB9F1`) with **Midnight text** on it (`--ts-text-on-brand` flips automatically).
- Elevation is expressed by surface lightness (`canvas` → `surface` → `raised`), not by shadow strength.
- Semantic colors switch to the approved dark-theme values; subtle backgrounds are dark tints (`--ts-status-*-bg`).
- Never hard-code a color for "dark mode only" — add a theme token instead.

---

## 4. Typography

### 4.1 Families

| Token | Value | Use |
|---|---|---|
| `--ts-font-family-sans` | `'IBM Plex Sans', 'IBM Plex Sans Arabic', system-ui, …` | Default for `lang="en"` |
| `--ts-font-family-arabic` | `'IBM Plex Sans Arabic', 'IBM Plex Sans', Tahoma, …` | Applied automatically for `:lang(ar)` |
| `--ts-font-family-mono` 🟡 | `'IBM Plex Mono', ui-monospace, …` | Ticket / run / plan IDs, model names, token logs |
| `--ts-font-family-base` | resolves to sans or arabic by `lang` | Use this in components |

Weights: `--ts-font-weight-regular` 400 (body) · `--ts-font-weight-medium` 500 (labels, numbers) · `--ts-font-weight-semibold` 600 (headings). **700 is not used.**

Load (already in `tokens.css`): Google Fonts — IBM Plex Sans 400/500/600, IBM Plex Sans Arabic 400/500/600, IBM Plex Mono 400/500, `display=swap`.

### 4.2 Type scale (generated)

<!-- GENERATED:typography -->
| Style (`--ts-type-<style>-*`) | Size | Line height (LTR) | Line height (Arabic) | Weight | Letter spacing | Notes |
|---|---|---|---|---|---|---|
| `display` | 40px | 48px | 60px | 600 | -0.01em |  |
| `heading-1` | 32px | 40px | 52px | 600 | -0.005em |  |
| `heading-2` | 24px | 32px | 40px | 600 | 0 |  |
| `heading-3` | 20px | 28px | 34px | 600 | 0 |  |
| `heading-4` | 16px | 24px | 28px | 600 | 0 |  |
| `body-lg` | 16px | 24px | 28px | 400 | 0 |  |
| `body-md` | 14px | 20px | 24px | 400 | 0 |  |
| `body-sm` | 13px | 18px | 22px | 400 | 0 |  |
| `label-md` | 14px | 20px | 22px | 500 | 0 |  |
| `label-sm` | 12px | 16px | 20px | 500 | 0 |  |
| `caption` | 12px | 16px | 20px | 400 | 0 |  |
| `overline` | 12px | 16px | 20px | 500 | 0.06em | uppercase (LTR only) |
| `data-xl` | 32px | 40px | 44px | 500 | -0.01em | tabular-nums |
| `data-lg` | 24px | 32px | 36px | 500 | 0 | tabular-nums |
| `data-md` | 14px | 20px | 24px | 500 | 0 | tabular-nums |
| `code` | 13px | 20px | 20px | 400 | 0 |  |
<!-- /GENERATED:typography -->

Each style exposes `--ts-type-{style}-size | -line-height | -line-height-ar | -weight | -letter-spacing`, plus helper classes `.ts-type-{style}`. Under `:lang(ar)` the helper classes switch to `line-height-ar` and reset `letter-spacing` to `0`.

### 4.3 Rules
- Default UI text: `body-md` (14px). Long reading (ticket descriptions, plan rationale): `body-lg` (16px). Minimum size: **12px**.
- Arabic: no letter-spacing, no uppercase, taller line-heights (`line-height-ar`). Do not use italic for Arabic.
- `overline` uppercase is LTR-only; in Arabic it renders as a normal `label-sm`.
- Numbers in tables, KPI cards, costs and token counts use `font-variant-numeric: tabular-nums` (`data-*` styles).
- 🟡 **Numerals:** proposal — Western digits (0–9) for data-dense UI in both languages (tables, KPIs, IDs, costs) via `Intl.NumberFormat('ar-SA-u-nu-latn')`; Arabic-Indic digits (`ar-SA`) optional for Arabic running text, as shown in the brand guidelines. Needs a decision.

---

## 5. Spacing, radius, borders, sizes, layout, motion, z-index

<!-- GENERATED:scales -->
| Token | Value | Use |
|---|---|---|
| `--ts-space-0` | `0px` |  |
| `--ts-space-1` | `4px` |  |
| `--ts-space-2` | `8px` |  |
| `--ts-space-3` | `12px` |  |
| `--ts-space-4` | `16px` |  |
| `--ts-space-5` | `20px` |  |
| `--ts-space-6` | `24px` |  |
| `--ts-space-8` | `32px` |  |
| `--ts-space-10` | `40px` |  |
| `--ts-space-12` | `48px` |  |
| `--ts-space-16` | `64px` |  |
| `--ts-space-20` | `80px` |  |
| `--ts-space-0-5` | `2px` |  |
| `--ts-radius-none` | `0px` |  |
| `--ts-radius-xs` | `2px` | AI status chips, checkbox, chart bar ends |
| `--ts-radius-sm` | `4px` | Tags, tooltips, small inputs |
| `--ts-radius-md` | `6px` | Buttons, inputs, selects, dropdown items |
| `--ts-radius-lg` | `8px` | Cards, tables, dropdown menus, toasts |
| `--ts-radius-xl` | `12px` | Modals, drawers (inner edge) |
| `--ts-radius-full` | `9999px` | Ticket status pills, switches, avatars |
| `--ts-border-width-default` | `1px` |  |
| `--ts-border-width-strong` | `2px` |  |
| `--ts-border-width-accent` | `3px` | Active nav indicator, alert inline-start bar |
| `--ts-focus-ring-width` | `2px` |  |
| `--ts-focus-ring-offset` | `2px` |  |
| `--ts-size-control-sm` | `32px` |  |
| `--ts-size-control-md` | `40px` |  |
| `--ts-size-control-lg` | `48px` |  |
| `--ts-size-touch-target-min` | `44px` |  |
| `--ts-size-icon-xs` | `14px` |  |
| `--ts-size-icon-sm` | `16px` |  |
| `--ts-size-icon-md` | `20px` |  |
| `--ts-size-icon-lg` | `24px` |  |
| `--ts-size-avatar-sm` | `24px` |  |
| `--ts-size-avatar-md` | `32px` |  |
| `--ts-size-avatar-lg` | `40px` |  |
| `--ts-breakpoint-sm` | `640px` |  |
| `--ts-breakpoint-md` | `768px` |  |
| `--ts-breakpoint-lg` | `1024px` |  |
| `--ts-breakpoint-xl` | `1280px` |  |
| `--ts-breakpoint-2xl` | `1536px` |  |
| `--ts-layout-sidebar-width` | `264px` |  |
| `--ts-layout-sidebar-width-collapsed` | `72px` |  |
| `--ts-layout-header-height` | `64px` |  |
| `--ts-layout-content-max-width` | `1440px` |  |
| `--ts-layout-portal-max-width` | `960px` | Customer Portal content column |
| `--ts-layout-drawer-width-md` | `480px` |  |
| `--ts-layout-drawer-width-lg` | `640px` |  |
| `--ts-layout-modal-width-sm` | `400px` |  |
| `--ts-layout-modal-width-md` | `560px` |  |
| `--ts-layout-modal-width-lg` | `800px` |  |
| `--ts-layout-grid-columns-mobile` | `4` |  |
| `--ts-layout-grid-columns-tablet` | `8` |  |
| `--ts-layout-grid-columns-desktop` | `12` |  |
| `--ts-layout-grid-gutter-mobile` | `16px` |  |
| `--ts-layout-grid-gutter-tablet` | `24px` |  |
| `--ts-layout-grid-gutter-desktop` | `24px` |  |
| `--ts-layout-page-margin-mobile` | `16px` |  |
| `--ts-layout-page-margin-tablet` | `24px` |  |
| `--ts-layout-page-margin-desktop` | `32px` |  |
| `--ts-z-base` | `0` |  |
| `--ts-z-raised` | `10` |  |
| `--ts-z-sticky` | `100` |  |
| `--ts-z-header` | `200` |  |
| `--ts-z-dropdown` | `1000` |  |
| `--ts-z-drawer` | `1100` |  |
| `--ts-z-modal` | `1200` |  |
| `--ts-z-toast` | `1300` |  |
| `--ts-z-tooltip` | `1400` |  |
| `--ts-duration-instant` | `0ms` | |
| `--ts-duration-fast` | `100ms` | |
| `--ts-duration-base` | `150ms` | |
| `--ts-duration-moderate` | `200ms` | |
| `--ts-duration-slow` | `300ms` | |
| `--ts-duration-spin` | `900ms` | |
| `--ts-duration-shimmer` | `1400ms` | |
| `--ts-easing-standard` | `cubic-bezier(0.2, 0, 0, 1)` | |
| `--ts-easing-enter` | `cubic-bezier(0, 0, 0.2, 1)` | |
| `--ts-easing-exit` | `cubic-bezier(0.4, 0, 1, 1)` | |
| `--ts-easing-linear` | `cubic-bezier(0, 0, 1, 1)` | |
<!-- /GENERATED:scales -->

**Spacing rules:** inside a component 4–12px · between related components 16–24px · between page sections 32–48px. Card padding 16px (KPI) / 20px (content cards). Page margin by breakpoint (see §7).

**Radius rules:** the brand symbol is built from sharp squares, so radii stay small. `xs` AI chips & checkboxes · `sm` tags & tooltips · `md` buttons, inputs, menu items · `lg` cards, tables, menus, toasts · `xl` modals & drawers · `full` ticket-status pills, switches, avatars, count badges.

**Border rules:** 1px default everywhere. 2px only for focus and the selected map region. 3px (`--ts-border-width-accent`) for the active sidebar indicator and the plan-approval stamp's inline-start bar.

---

## 6. Elevation (shadows)

<!-- GENERATED:shadows -->
| CSS variable | Theme | Value |
|---|---|---|
| `--ts-shadow-xs` | light | `0 1px 2px 0 rgba(6, 12, 54, 0.06)` |
| `--ts-shadow-sm` | light | `0 1px 3px 0 rgba(6, 12, 54, 0.08), 0 1px 2px -1px rgba(6, 12, 54, 0.06)` |
| `--ts-shadow-md` | light | `0 4px 12px -2px rgba(6, 12, 54, 0.10), 0 2px 4px -2px rgba(6, 12, 54, 0.06)` |
| `--ts-shadow-lg` | light | `0 16px 40px -8px rgba(6, 12, 54, 0.18), 0 4px 8px -4px rgba(6, 12, 54, 0.08)` |
| `--ts-shadow-xs` | dark | `0 1px 2px 0 rgba(0, 0, 0, 0.30)` |
| `--ts-shadow-sm` | dark | `0 1px 3px 0 rgba(0, 0, 0, 0.40), 0 1px 2px -1px rgba(0, 0, 0, 0.30)` |
| `--ts-shadow-md` | dark | `0 4px 12px -2px rgba(0, 0, 0, 0.50), 0 2px 4px -2px rgba(0, 0, 0, 0.30)` |
| `--ts-shadow-lg` | dark | `0 16px 40px -8px rgba(0, 0, 0, 0.60), 0 4px 8px -4px rgba(0, 0, 0, 0.40)` |
<!-- /GENERATED:shadows -->

| Level | Use |
|---|---|
| none | Cards, tables, panels (border only) |
| `xs` | Switch thumb, segmented-control active item |
| `sm` | Clickable card hover |
| `md` | Dropdown menu, popover, date picker |
| `lg` | Modal, drawer, toast |

No glassmorphism, no colored/glow shadows, no gradients on surfaces.

---

## 7. Grid, layout & breakpoints

| Breakpoint | Min width | Columns | Gutter | Page margin | Sidebar (internal platform) | Notes |
|---|---|---|---|---|---|---|
| base | 0 | 4 | 16px | 16px | Hidden → drawer | Customer Portal primary target on mobile |
| `sm` | 640px | 4 | 16px | 16px | Hidden → drawer | Tables collapse into stacked cards below 640px |
| `md` | 768px | 8 | 24px | 24px | Collapsed 72px | Tablet |
| `lg` | 1024px | 12 | 24px | 32px | Collapsed 72px or expanded 264px | Minimum width for full Admin dashboard |
| `xl` | 1280px | 12 | 24px | 32px | Expanded 264px | **Reference width for hi-fi prototypes** |
| `2xl` | 1536px | 12 | 24px | 32px | Expanded 264px | Content capped at `--ts-layout-content-max-width` (1440px) |

CSS custom properties cannot be used inside `@media` queries; use the literal values above (or a build-time constant) and keep them in sync with `tokens.json → breakpoint`. Mobile-first: write base styles, then `@media (min-width: …)`.

**App shell (Admin / Employee):** sidebar on the inline-start side (right in Arabic) · header 64px · scrollable content area · sticky table headers.
**Customer Portal 🟡:** separate, simpler shell — top bar (logo, "My Tickets", "Profile", primary "Submit ticket" button, avatar) and a single content column max 960px.

---

## 8. Iconography

- **Library 🟡:** [Lucide](https://lucide.dev) (`lucide-react`), outline style, stroke width **1.75** (`--ts-icon-stroke-width`).
- **Sizes:** 14 (`icon-xs`, inline meta) · 16 (`icon-sm`, inside inputs/chips/table) · 20 (`icon-md`, nav & buttons default) · 24 (`icon-lg`, headings & empty states).
- Color: `currentColor` — icons inherit the text color next to them.
- Decorative icons: `aria-hidden="true"`. Icon-only buttons: `aria-label` + tooltip.
- **Mirror in RTL:** arrows, chevrons, back/forward, "send", undo/redo, list-indent (they follow reading direction).
- **Never mirror:** trend arrows (`trending-up/down` show value direction), logo/symbol, clock, play/skip media, check, search, brand marks.
- No emoji as icons.

Navigation icon map (Admin, from IA):

| # | Page (AR / EN) | Icon |
|---|---|---|
| 1 | لوحة التحكم · Overview | `layout-dashboard` |
| 2 | التذاكر وصوت العملاء · Tickets & Customer Voice | `ticket` |
| 3 | مصادر البيانات · Data Sources | `database` |
| 4 | مسارات الـ AI · AI Pipelines | `workflow` |
| 5 | خطط المعالجة · Action Plans | `clipboard-check` |
| 6 | إدارة المهام · Task Management | `list-checks` |
| 7 | التحليل الجغرافي · Regional Insights | `map` |
| 8 | التقارير · Reports | `bar-chart-3` |
| 9 | الإعدادات · Settings | `settings` |

---

## 9. Motion

| Token | Value | Use |
|---|---|---|
| `--ts-duration-fast` | 100ms | Hover color changes |
| `--ts-duration-base` | 150ms | Buttons, checkbox, switch |
| `--ts-duration-moderate` | 200ms | Dropdown, tooltip, toast enter |
| `--ts-duration-slow` | 300ms | Modal, drawer, sidebar collapse |
| `--ts-duration-spin` | 900ms | Spinner rotation (linear) |
| `--ts-duration-shimmer` | 1400ms | Skeleton shimmer |
| `--ts-easing-standard` | `cubic-bezier(0.2, 0, 0, 1)` | Most transitions |
| `--ts-easing-enter` | `cubic-bezier(0, 0, 0.2, 1)` | Elements appearing |
| `--ts-easing-exit` | `cubic-bezier(0.4, 0, 1, 1)` | Elements leaving (use ~75% of enter duration) |

- Animate `opacity` and `transform` only.
- AI "running" state = rotating icon only. No pulsing, glowing or gradient animation.
- `prefers-reduced-motion: reduce` sets all durations to `0ms` in `tokens.css`; spinners should switch to a static icon + "Running…" text.

---

## 10. RTL / LTR implementation rules

1. Set direction and language on `<html>`: `<html lang="ar" dir="rtl">` or `<html lang="en" dir="ltr">`. Fonts and Arabic line-heights switch automatically through `:lang(ar)`.
2. **Logical properties only:** `margin-inline-start/end`, `padding-inline-*`, `inset-inline-*`, `border-inline-*`, `text-align: start/end`. Lint rule: forbid `left`/`right`/`margin-left`/`padding-right` etc. in component CSS (exceptions: the logo/symbol geometry and chart SVG internals).
3. Flex/grid rows follow `dir` automatically — do not reverse with `row-reverse`.
4. Directional icons: add a `mirrorInRtl` prop (or `.flip-rtl` → `transform: scaleX(-1)` under `:dir(rtl)`).
5. Isolate LTR fragments inside Arabic text with `<bdi>` or `unicode-bidi: isolate`: ticket IDs (`TS-10482`), emails, phone numbers, model names, money (`$184.20`), percentages with signs (`+8.1%`), ratios (`3 / 5`).
6. Numbers in tables align to `end`. Money and token counts always render LTR.
7. Drawers open from the inline-**end** side. Toasts appear at the bottom inline-end corner. Modal footer actions align to inline-end, primary action last.
8. Sidebar sits on the inline-start side; its active indicator bar is on the inline-start edge.
9. 🟡 Charts: time axis is mirrored in RTL (latest period at the left); horizontal bars grow from the inline-start; the AI pipeline flows in reading direction (right → left in Arabic, as in the IA). Compact run-stage strips (`S1 S2 S3`) stay LTR for scanning.
10. Inside SVG charts set `direction: ltr` on the `<svg>` and compute mirrored geometry in code; label strings stay single-script to avoid bidi reordering.
11. Arabic copy: simple Saudi everyday tone; keep key technical terms in English inside parentheses — e.g. "خطط المعالجة (Action Plans)".

---

## 11. Accessibility rules & contrast report

**Target: WCAG 2.1 AA.**

| Area | Rule |
|---|---|
| Text contrast | ≥ 4.5:1 for all text (≥ 3:1 only for ≥ 24px regular / 18.66px semibold). Verified below. |
| Non-text contrast | Input borders, focus ring, icons that convey meaning, chart marks ≥ 3:1. |
| Color alone | Never. Every status = color + icon/shape + text label. Charts have legends (≥2 series) and a table alternative. |
| Focus | Visible `:focus-visible` ring on every interactive element (`--ts-focus-ring`). Never `outline: none` without replacement. |
| Targets | 40px controls on desktop; ≥ 44×44px on touch breakpoints (`--ts-size-touch-target-min`). |
| Forms | Visible `<label>` for every field; required marked with `*` + `aria-required`; errors below the field with `aria-describedby` and `aria-invalid`; placeholder is never the label. |
| Live updates | Toasts and AI status changes: `aria-live="polite"`; blocking errors: `role="alert"`. |
| Overlays | Modal/drawer: `role="dialog"`, `aria-modal`, labelled by title, focus trap, `Esc` closes, focus returns to the trigger. |
| Tables | `<th scope>`; sortable headers expose `aria-sort`; row selection checkboxes labelled ("Select ticket TS-10482"). |
| Motion | Respect `prefers-reduced-motion`. |
| Zoom | Works at 200% zoom and 320px width without horizontal page scroll (tables scroll inside their container). |
| Language | `lang` attribute set per page; mixed-language fragments isolated (§10). |

### 11.1 Computed contrast report (generated)

<!-- GENERATED:contrast -->
Computed by `build-tokens.mjs` (WCAG 2.x relative luminance). 110 pairs checked, 0 failing.

| Theme | Foreground | Background | Ratio | Required | Result |
|---|---|---|---|---|---|
| light | `text.primary` #060C36 | `bg.canvas` #FAF9FC | **17.98:1** | 4.5:1 (text) | ✅ Pass |
| light | `text.secondary` #4B4757 | `bg.canvas` #FAF9FC | **8.56:1** | 4.5:1 (text) | ✅ Pass |
| light | `text.primary` #060C36 | `bg.surface` #FFFFFF | **18.86:1** | 4.5:1 (text) | ✅ Pass |
| light | `text.secondary` #4B4757 | `bg.surface` #FFFFFF | **8.98:1** | 4.5:1 (text) | ✅ Pass |
| light | `text.primary` #060C36 | `bg.raised` #FFFFFF | **18.86:1** | 4.5:1 (text) | ✅ Pass |
| light | `text.secondary` #4B4757 | `bg.raised` #FFFFFF | **8.98:1** | 4.5:1 (text) | ✅ Pass |
| light | `text.primary` #060C36 | `bg.sunken` #F3F1F7 | **16.82:1** | 4.5:1 (text) | ✅ Pass |
| light | `text.secondary` #4B4757 | `bg.sunken` #F3F1F7 | **8.01:1** | 4.5:1 (text) | ✅ Pass |
| light | `text.primary` #060C36 | `bg.hover` #EFECF4 | **16.14:1** | 4.5:1 (text) | ✅ Pass |
| light | `text.secondary` #4B4757 | `bg.hover` #EFECF4 | **7.69:1** | 4.5:1 (text) | ✅ Pass |
| light | `text.primary` #060C36 | `bg.selected` #F6F1FA | **16.96:1** | 4.5:1 (text) | ✅ Pass |
| light | `text.secondary` #4B4757 | `bg.selected` #F6F1FA | **8.08:1** | 4.5:1 (text) | ✅ Pass |
| light | `text.brand` #4C1571 | `bg.canvas` #FAF9FC | **12.11:1** | 4.5:1 (text) | ✅ Pass |
| light | `text.brand` #4C1571 | `bg.surface` #FFFFFF | **12.7:1** | 4.5:1 (text) | ✅ Pass |
| light | `text.brand` #4C1571 | `bg.selected` #F6F1FA | **11.42:1** | 4.5:1 (text) | ✅ Pass |
| light | `text.brand` #4C1571 | `bg.hover` #EFECF4 | **10.87:1** | 4.5:1 (text) | ✅ Pass |
| light | `text.on-brand` #FFFFFF | `action.primary` #4C1571 | **12.7:1** | 4.5:1 (text) | ✅ Pass |
| light | `text.on-brand` #FFFFFF | `action.primary-hover` #3D1159 | **14.76:1** | 4.5:1 (text) | ✅ Pass |
| light | `text.on-brand` #FFFFFF | `action.primary-active` #2E0C44 | **16.77:1** | 4.5:1 (text) | ✅ Pass |
| light | `action.on-danger` #FFFFFF | `action.danger` #B32943 | **6.33:1** | 4.5:1 (text) | ✅ Pass |
| light | `action.on-danger` #FFFFFF | `action.danger-hover` #952036 | **8.27:1** | 4.5:1 (text) | ✅ Pass |
| light | `text.on-highlight` #060C36 | `bg.highlight` #A4E5CF | **13.19:1** | 4.5:1 (text) | ✅ Pass |
| light | `text.inverse` #FFFFFF | `bg.inverse` #060C36 | **18.86:1** | 4.5:1 (text) | ✅ Pass |
| light | `status.neutral-fg` #4B4757 | `status.neutral-bg` #F3F1F7 | **8.01:1** | 4.5:1 (text) | ✅ Pass |
| light | `status.neutral-fg` #4B4757 | `bg.surface` #FFFFFF | **8.98:1** | 4.5:1 (text) | ✅ Pass |
| light | `status.neutral-fg` #4B4757 | `bg.canvas` #FAF9FC | **8.56:1** | 4.5:1 (text) | ✅ Pass |
| light | `status.brand-fg` #4C1571 | `status.brand-bg` #F6F1FA | **11.42:1** | 4.5:1 (text) | ✅ Pass |
| light | `status.brand-fg` #4C1571 | `bg.surface` #FFFFFF | **12.7:1** | 4.5:1 (text) | ✅ Pass |
| light | `status.brand-fg` #4C1571 | `bg.canvas` #FAF9FC | **12.11:1** | 4.5:1 (text) | ✅ Pass |
| light | `status.success-fg` #137050 | `status.success-bg` #E6F4EE | **5.36:1** | 4.5:1 (text) | ✅ Pass |
| light | `status.success-fg` #137050 | `bg.surface` #FFFFFF | **6.07:1** | 4.5:1 (text) | ✅ Pass |
| light | `status.success-fg` #137050 | `bg.canvas` #FAF9FC | **5.78:1** | 4.5:1 (text) | ✅ Pass |
| light | `status.warning-fg` #845200 | `status.warning-bg` #FBF0DC | **5.83:1** | 4.5:1 (text) | ✅ Pass |
| light | `status.warning-fg` #845200 | `bg.surface` #FFFFFF | **6.59:1** | 4.5:1 (text) | ✅ Pass |
| light | `status.warning-fg` #845200 | `bg.canvas` #FAF9FC | **6.28:1** | 4.5:1 (text) | ✅ Pass |
| light | `status.error-fg` #B32943 | `status.error-bg` #FCEBEE | **5.51:1** | 4.5:1 (text) | ✅ Pass |
| light | `status.error-fg` #B32943 | `bg.surface` #FFFFFF | **6.33:1** | 4.5:1 (text) | ✅ Pass |
| light | `status.error-fg` #B32943 | `bg.canvas` #FAF9FC | **6.04:1** | 4.5:1 (text) | ✅ Pass |
| light | `status.info-fg` #225DA8 | `status.info-bg` #E8F0FA | **5.71:1** | 4.5:1 (text) | ✅ Pass |
| light | `status.info-fg` #225DA8 | `bg.surface` #FFFFFF | **6.56:1** | 4.5:1 (text) | ✅ Pass |
| light | `status.info-fg` #225DA8 | `bg.canvas` #FAF9FC | **6.26:1** | 4.5:1 (text) | ✅ Pass |
| light | `border.strong` #858096 | `bg.surface` #FFFFFF | **3.8:1** | 3:1 (ui) | ✅ Pass |
| light | `border.focus` #4C1571 | `bg.surface` #FFFFFF | **12.7:1** | 3:1 (ui) | ✅ Pass |
| light | `action.primary` #4C1571 | `bg.surface` #FFFFFF | **12.7:1** | 3:1 (ui) | ✅ Pass |
| light | `border.strong` #858096 | `bg.canvas` #FAF9FC | **3.62:1** | 3:1 (ui) | ✅ Pass |
| light | `border.focus` #4C1571 | `bg.canvas` #FAF9FC | **12.11:1** | 3:1 (ui) | ✅ Pass |
| light | `action.primary` #4C1571 | `bg.canvas` #FAF9FC | **12.11:1** | 3:1 (ui) | ✅ Pass |
| light | `chart.series-1` #7A45C2 | `bg.surface` #FFFFFF | **6.07:1** | 3:1 (graphic) | ✅ Pass |
| light | `chart.series-2` #14936A | `bg.surface` #FFFFFF | **3.88:1** | 3:1 (graphic) | ✅ Pass |
| light | `chart.series-3` #DD5F2A | `bg.surface` #FFFFFF | **3.66:1** | 3:1 (graphic) | ✅ Pass |
| light | `chart.series-4` #2A78D6 | `bg.surface` #FFFFFF | **4.42:1** | 3:1 (graphic) | ✅ Pass |
| light | `chart.series-5` #AD7600 | `bg.surface` #FFFFFF | **3.91:1** | 3:1 (graphic) | ✅ Pass |
| light | `chart.series-6` #D14F86 | `bg.surface` #FFFFFF | **4.06:1** | 3:1 (graphic) | ✅ Pass |
| light | `chart.seq-5` #4C1571 | `bg.surface` #FFFFFF | **12.7:1** | 3:1 (graphic) | ✅ Pass |
| light | `text.disabled` #9A96A6 | `bg.surface` #FFFFFF | **2.88:1** | — (exempt (disabled)) | ✅ Pass |
| dark | `text.primary` #F5F3FA | `bg.canvas` #151323 | **16.6:1** | 4.5:1 (text) | ✅ Pass |
| dark | `text.secondary` #C4BFD0 | `bg.canvas` #151323 | **10.19:1** | 4.5:1 (text) | ✅ Pass |
| dark | `text.primary` #F5F3FA | `bg.surface` #211E31 | **14.74:1** | 4.5:1 (text) | ✅ Pass |
| dark | `text.secondary` #C4BFD0 | `bg.surface` #211E31 | **9.04:1** | 4.5:1 (text) | ✅ Pass |
| dark | `text.primary` #F5F3FA | `bg.raised` #2A2740 | **13.05:1** | 4.5:1 (text) | ✅ Pass |
| dark | `text.secondary` #C4BFD0 | `bg.raised` #2A2740 | **8.01:1** | 4.5:1 (text) | ✅ Pass |
| dark | `text.primary` #F5F3FA | `bg.sunken` #1B1929 | **15.67:1** | 4.5:1 (text) | ✅ Pass |
| dark | `text.secondary` #C4BFD0 | `bg.sunken` #1B1929 | **9.62:1** | 4.5:1 (text) | ✅ Pass |
| dark | `text.primary` #F5F3FA | `bg.hover` #2A2740 | **13.05:1** | 4.5:1 (text) | ✅ Pass |
| dark | `text.secondary` #C4BFD0 | `bg.hover` #2A2740 | **8.01:1** | 4.5:1 (text) | ✅ Pass |
| dark | `text.primary` #F5F3FA | `bg.selected` #362A4F | **11.92:1** | 4.5:1 (text) | ✅ Pass |
| dark | `text.secondary` #C4BFD0 | `bg.selected` #362A4F | **7.31:1** | 4.5:1 (text) | ✅ Pass |
| dark | `text.brand` #DAB9F1 | `bg.canvas` #151323 | **10.61:1** | 4.5:1 (text) | ✅ Pass |
| dark | `text.brand` #DAB9F1 | `bg.surface` #211E31 | **9.42:1** | 4.5:1 (text) | ✅ Pass |
| dark | `text.brand` #DAB9F1 | `bg.selected` #362A4F | **7.61:1** | 4.5:1 (text) | ✅ Pass |
| dark | `text.brand` #DAB9F1 | `bg.hover` #2A2740 | **8.33:1** | 4.5:1 (text) | ✅ Pass |
| dark | `text.on-brand` #060C36 | `action.primary` #DAB9F1 | **10.95:1** | 4.5:1 (text) | ✅ Pass |
| dark | `text.on-brand` #060C36 | `action.primary-hover` #EDE3F7 | **15.2:1** | 4.5:1 (text) | ✅ Pass |
| dark | `text.on-brand` #060C36 | `action.primary-active` #C7A0EA | **8.66:1** | 4.5:1 (text) | ✅ Pass |
| dark | `action.on-danger` #060C36 | `action.danger` #FFA4B3 | **10.07:1** | 4.5:1 (text) | ✅ Pass |
| dark | `action.on-danger` #060C36 | `action.danger-hover` #FFC2CC | **12.43:1** | 4.5:1 (text) | ✅ Pass |
| dark | `text.on-highlight` #060C36 | `bg.highlight` #A4E5CF | **13.19:1** | 4.5:1 (text) | ✅ Pass |
| dark | `text.inverse` #060C36 | `bg.inverse` #F5F3FA | **17.14:1** | 4.5:1 (text) | ✅ Pass |
| dark | `status.neutral-fg` #C4BFD0 | `status.neutral-bg` #2A2740 | **8.01:1** | 4.5:1 (text) | ✅ Pass |
| dark | `status.neutral-fg` #C4BFD0 | `bg.surface` #211E31 | **9.04:1** | 4.5:1 (text) | ✅ Pass |
| dark | `status.neutral-fg` #C4BFD0 | `bg.canvas` #151323 | **10.19:1** | 4.5:1 (text) | ✅ Pass |
| dark | `status.brand-fg` #DAB9F1 | `status.brand-bg` #362A4F | **7.61:1** | 4.5:1 (text) | ✅ Pass |
| dark | `status.brand-fg` #DAB9F1 | `bg.surface` #211E31 | **9.42:1** | 4.5:1 (text) | ✅ Pass |
| dark | `status.brand-fg` #DAB9F1 | `bg.canvas` #151323 | **10.61:1** | 4.5:1 (text) | ✅ Pass |
| dark | `status.success-fg` #82E0BA | `status.success-bg` #173A31 | **7.9:1** | 4.5:1 (text) | ✅ Pass |
| dark | `status.success-fg` #82E0BA | `bg.surface` #211E31 | **10.29:1** | 4.5:1 (text) | ✅ Pass |
| dark | `status.success-fg` #82E0BA | `bg.canvas` #151323 | **11.59:1** | 4.5:1 (text) | ✅ Pass |
| dark | `status.warning-fg` #FFD381 | `status.warning-bg` #3D3119 | **9.01:1** | 4.5:1 (text) | ✅ Pass |
| dark | `status.warning-fg` #FFD381 | `bg.surface` #211E31 | **11.5:1** | 4.5:1 (text) | ✅ Pass |
| dark | `status.warning-fg` #FFD381 | `bg.canvas` #151323 | **12.95:1** | 4.5:1 (text) | ✅ Pass |
| dark | `status.error-fg` #FFA4B3 | `status.error-bg` #45222C | **7.39:1** | 4.5:1 (text) | ✅ Pass |
| dark | `status.error-fg` #FFA4B3 | `bg.surface` #211E31 | **8.66:1** | 4.5:1 (text) | ✅ Pass |
| dark | `status.error-fg` #FFA4B3 | `bg.canvas` #151323 | **9.76:1** | 4.5:1 (text) | ✅ Pass |
| dark | `status.info-fg` #A5CBFF | `status.info-bg` #1C2C48 | **8.37:1** | 4.5:1 (text) | ✅ Pass |
| dark | `status.info-fg` #A5CBFF | `bg.surface` #211E31 | **9.72:1** | 4.5:1 (text) | ✅ Pass |
| dark | `status.info-fg` #A5CBFF | `bg.canvas` #151323 | **10.95:1** | 4.5:1 (text) | ✅ Pass |
| dark | `border.strong` #7D7790 | `bg.surface` #211E31 | **3.79:1** | 3:1 (ui) | ✅ Pass |
| dark | `border.focus` #DAB9F1 | `bg.surface` #211E31 | **9.42:1** | 3:1 (ui) | ✅ Pass |
| dark | `action.primary` #DAB9F1 | `bg.surface` #211E31 | **9.42:1** | 3:1 (ui) | ✅ Pass |
| dark | `border.strong` #7D7790 | `bg.canvas` #151323 | **4.28:1** | 3:1 (ui) | ✅ Pass |
| dark | `border.focus` #DAB9F1 | `bg.canvas` #151323 | **10.61:1** | 3:1 (ui) | ✅ Pass |
| dark | `action.primary` #DAB9F1 | `bg.canvas` #151323 | **10.61:1** | 3:1 (ui) | ✅ Pass |
| dark | `chart.series-1` #A779E0 | `bg.surface` #211E31 | **4.99:1** | 3:1 (graphic) | ✅ Pass |
| dark | `chart.series-2` #199E70 | `bg.surface` #211E31 | **4.76:1** | 3:1 (graphic) | ✅ Pass |
| dark | `chart.series-3` #D95926 | `bg.surface` #211E31 | **4.18:1** | 3:1 (graphic) | ✅ Pass |
| dark | `chart.series-4` #3987E5 | `bg.surface` #211E31 | **4.46:1** | 3:1 (graphic) | ✅ Pass |
| dark | `chart.series-5` #C98500 | `bg.surface` #211E31 | **5.28:1** | 3:1 (graphic) | ✅ Pass |
| dark | `chart.series-6` #D55181 | `bg.surface` #211E31 | **4.11:1** | 3:1 (graphic) | ✅ Pass |
| dark | `chart.seq-5` #DAB9F1 | `bg.surface` #211E31 | **9.42:1** | 3:1 (graphic) | ✅ Pass |
| dark | `text.disabled` #6F6A80 | `bg.surface` #211E31 | **3.13:1** | — (exempt (disabled)) | ✅ Pass |
<!-- /GENERATED:contrast -->

---

## 12. Core UI components

Conventions for every component: uses only semantic tokens · supports `dir` and both themes · interactive states **default / hover / active / focus-visible / disabled**, plus **loading** where async · min target sizes per §11.

### 12.1 Button — `Button`

| Prop | Values | Default |
|---|---|---|
| `variant` | `primary` · `secondary` · `ghost` · `danger` · `danger-outline` | `secondary` |
| `size` | `sm` (32px, padding-inline 12, 13px) · `md` (40px, 16, 14px) · `lg` (48px, 20, 15px) | `md` |
| `iconStart` / `iconEnd` | Lucide icon (18px in md) | — |
| `loading` | boolean — shows spinner, keeps width, sets `aria-busy` and disables clicks | `false` |
| `disabled` | boolean | `false` |

| Variant | Default | Hover | Active | Disabled |
|---|---|---|---|---|
| primary | bg `--ts-action-primary`, text `--ts-text-on-brand` | bg `--ts-action-primary-hover` | bg `--ts-action-primary-active` | bg `--ts-bg-disabled`, text `--ts-text-disabled`, border `--ts-border-default` |
| secondary | bg `--ts-bg-surface`, border `--ts-border-strong`, text `--ts-text-primary` | bg `--ts-bg-hover` | bg `--ts-bg-pressed` | same as above |
| ghost | transparent, text `--ts-text-brand` | bg `--ts-bg-hover` | bg `--ts-bg-pressed` | text `--ts-text-disabled`, transparent |
| danger | bg `--ts-action-danger`, text `--ts-action-on-danger` | bg `--ts-action-danger-hover` | bg `--ts-action-danger-hover` | same as above |
| danger-outline | bg surface, border `--ts-status-error-border`, text `--ts-status-error-fg` | bg `--ts-status-error-bg` | bg `--ts-status-error-bg` | same as above |

Focus (all): `box-shadow: var(--ts-focus-ring)`. Radius `--ts-radius-md`. Label `label-md`. Gap 8px. Transition `background-color, border-color var(--ts-duration-base) var(--ts-easing-standard)`.
**Usage:** one `primary` per region (e.g. "Approve plan", "Submit ticket"). Destructive, irreversible actions (reject plan, delete user) use `danger` + confirmation modal.

### 12.2 Icon button — `IconButton`
Square (`width = height` of the size), variants `secondary` · `ghost` · `primary`. **Required** `aria-label`; shows a tooltip on hover/focus. Icon 20px (md) / 16px (sm).

### 12.3 Text input — `TextField`
Height 40 (`control-md`; `sm` 32 for filter bars), padding-inline 12, radius `md`, bg `--ts-bg-surface`, border 1px `--ts-border-strong`, text `body-md`, placeholder `--ts-text-placeholder`.
Slots: `label` (label-md, required `*` in `--ts-status-error-fg`), `iconStart`, `iconEnd`/clear button, `helperText` (12px, secondary), `error` (12px, `--ts-status-error-fg` + `circle-alert` icon), `counter`.

| State | Style |
|---|---|
| hover | border `--ts-text-secondary` |
| focus | border `--ts-border-focus` + 1px inner ring (`box-shadow: 0 0 0 1px var(--ts-border-focus)`) |
| error | border `--ts-status-error-fg`, trailing error icon, `aria-invalid="true"` |
| disabled | bg `--ts-bg-disabled`, border `--ts-border-default`, text `--ts-text-disabled` |
| read-only | bg `--ts-bg-sunken`, no border change |

### 12.4 Textarea — `TextArea`
Same tokens as TextField; min-height 76px; padding-block 9px; line-height 22px (AR 24px); optional character counter (`62 / 1000`, isolated LTR). Used for ticket description, resolution notes, rejection reason.

### 12.5 Select — `Select` (single) / `MultiSelect`
Trigger = TextField with `chevron-down` at inline-end. Menu = Dropdown (§12.17). Selected option shows `check` at inline-end. Supports option icons (ticket type) and a trailing tag (e.g. "AI suggestion"). Keyboard: arrows, type-ahead, `Enter`, `Esc`.

### 12.6 Checkbox — `Checkbox`
18×18 box, radius `xs`, border 1.5px `--ts-border-strong`. Checked / indeterminate: bg `--ts-action-primary`, glyph `--ts-text-on-brand`. Disabled: bg `--ts-bg-disabled`, border `--ts-border-default`. Focus: focus ring. Label `body-md`, gap 8px, whole row clickable.

### 12.7 Radio — `RadioGroup`
18×18 circle; checked = 5px border `--ts-action-primary` on surface. Same states as checkbox. Use for ≤ 5 mutually exclusive options; otherwise Select.

### 12.8 Switch — `Switch`
Track 36×20, radius full, off `--ts-border-strong`, on `--ts-action-primary`; thumb 16px `--ts-bg-surface` + `shadow-xs`; thumb moves to inline-end when on. `role="switch"` + `aria-checked`. Use for **immediate** settings (theme, notifications). Use Checkbox inside forms that need "Save".

### 12.9 Search — `SearchField`
TextField with `search` icon at inline-start and clear button at inline-end; debounce 300ms; `type="search"`, `aria-label`. Global header search: width 280px (lg+), collapses to icon button below `md`.

### 12.10 Filters — `FilterBar`, `FilterChip`
One row above the content: search + chips + "Clear all" (ghost sm).
Chip: height 32, radius `md`, border `--ts-border-default`, bg surface, `label` 13px/500, leading icon 16px, trailing `chevron-down`.
Active chip: bg `--ts-bg-selected`, border `--ts-border-brand`, text `--ts-text-brand`; shows value ("Priority: High") or a count badge; trailing `x` to remove.
IA filters for Tickets: **Priority, Category, Source, Status, Region** (+ type tabs). Regional Insights adds geographic filters.

### 12.11 Card — `Card`
bg surface, border 1px `--ts-border-default`, radius `lg`, padding 16–20, **no shadow**. Optional header (title 15px/600 + actions), body, footer (`--ts-bg-sunken` strip). Clickable cards: hover `shadow-sm` + border `--ts-border-strong`, focus ring, whole card is one link.

### 12.12 KPI card — `KpiCard`
Anatomy: label (13px, secondary) with 8×8 brand square · value (`data-xl` 32/40, tabular) with optional unit (14px secondary) · delta badge · optional sparkline/caption.
**Delta tone follows the metric's meaning, not the arrow direction:** `polarity="higher-is-better" | "lower-is-better" | "neutral"`. ↑ complaints = `error`; ↑ completion = `success`; ↓ cost = `success`; unchanged = `neutral`. Arrow icon (`trending-up/down`, `minus`) always shows the direction.

### 12.13 Data table — `DataTable`
Container: surface, border default, radius `lg`, overflow hidden.
Header: height 38, bg `--ts-bg-sunken`, `label-sm` 12px/500 secondary, sticky on scroll, sortable headers with `arrow-up/down` + `aria-sort`.
Rows: height 46 (comfortable) / 40 (compact) / 32 (dense lists), divider `--ts-border-subtle`, hover `--ts-bg-hover`, selected `--ts-bg-selected` + checked checkbox.
Cells: text `body-sm/md`; IDs in mono; numbers tabular & aligned `end`; status cells use the status components (§13).
Row actions: trailing `more-horizontal` icon button → Dropdown. Bulk-selection toolbar replaces the filter bar when rows are selected.
States: loading → skeleton rows; empty → EmptyState inside the table body; error → ErrorState with retry.
< 640px: rows become stacked cards (ID + status on top, key fields below).

### 12.14 Pagination — `Pagination`
"Showing 1–20 of 1,248" (13px secondary, numbers primary) · page buttons 32×32 radius `md` (current: selected style) · prev/next chevrons (mirrored in RTL, disabled at bounds) · rows-per-page select (20 default; 10/20/50/100).

### 12.15 Tabs — `Tabs` / Segmented — `SegmentedControl`
Tabs: underline style, gap 20, item padding-block 10, `label-md`; active = `--ts-text-brand`, 2px bottom border `--ts-border-brand`, weight 600; optional count pill. Keyboard: arrow keys, `role="tablist"`.
Used for ticket types: الكل · شكاوى · اقتراحات · عامة.
Segmented: track `--ts-bg-sunken`, item height 28, active item surface + `shadow-xs`. Used for **List / Board** in Task Management and map layer toggles.

### 12.16 Breadcrumbs — `Breadcrumbs`
13px secondary, separator `chevron-right` (mirrored in RTL), current page `--ts-text-primary` 500 and not a link (`aria-current="page"`). Shown on detail pages only (Ticket, Run, Plan, Task details).

### 12.17 Dropdown menu — `DropdownMenu`
bg `--ts-bg-raised`, border default, radius `lg`, `shadow-md`, padding 4, min-width 200. Item height 34, radius `md`, icon 16 secondary, hover `--ts-bg-hover`; destructive item `--ts-status-error-fg`; disabled `--ts-text-disabled`; divider `--ts-border-subtle`; checked item shows `check` at inline-end. `role="menu"`, roving focus.

### 12.18 Tooltip — `Tooltip`
bg `--ts-bg-inverse`, text `--ts-text-inverse` 12/18, radius `sm`, padding 6×10, max-width 240, 8px arrow. Opens after 300ms hover or on focus; no interactive content.

### 12.19 Modal — `Modal`
Widths sm 400 / md 560 / lg 800. bg raised, radius `xl`, `shadow-lg`, border default. Header (title 17px/600 + close icon button) · body (13–14px, secondary) · footer (top divider, actions aligned inline-end, primary/danger last). Scrim `--ts-bg-overlay`. Enter: fade + 8px translate, `slow` / `enter` easing. Use for confirmations and short decisions (e.g. reject plan with required reason).

### 12.20 Drawer — `Drawer`
Widths 480 / 640 (full width below `md`). Opens from inline-end; radius `xl` on the inner edge; `shadow-lg`. Header with ID (mono 12px) + title + close. Used for quick details without leaving a list (ticket preview, run details).

### 12.21 Alert — `Alert`
Tones `info · success · warning · error` (+ `neutral`, `brand` for AI insights). bg `--ts-status-{tone}-bg`, border `--ts-status-{tone}-border`, icon `--ts-status-{tone}-fg`, title 13–14px/600 primary, body secondary. Optional action link and dismiss. Inline, persistent, page/section-scoped.

### 12.22 Toast — `Toast`
bg raised, border default, radius `lg`, `shadow-lg`, width 360. Tone icon + title + description + max **one** action + close. Bottom inline-end, stack max 3, auto-dismiss 5s (errors stay until closed), pause on hover/focus, `aria-live="polite"`. Use for the result of an action the user just took.

### 12.23 Notification — `NotificationItem` / `NotificationPanel`
Panel from the header bell (dropdown, width 360). Item: 30×30 tone icon tile, title 13px/500, meta (12px secondary), unread = `--ts-bg-brand-subtle` + 8px brand dot. "Mark all as read" ghost button. Events from IA: plan awaiting approval, task assigned, status update, failed pipeline stage.

### 12.24 Badges — `CountBadge`, `StatusDot`, `Tag`
- CountBadge: min 18×18, radius full, 11px/600 tabular. `brand` (action needed from you) · `danger` (urgent) · `muted` (informational). `99+` cap.
- StatusDot: 8px circle in tone fg + text label (e.g. data-source sync "Connected / Disconnected").
- Tag: height 22, radius `sm`, bg sunken, border default, 12px/500, optional icon 14. `brand` variant for "AI suggestion".

### 12.25 Loading — `Skeleton`, `Spinner`
Skeleton blocks `--ts-bg-sunken` with shimmer (`--ts-duration-shimmer`, disabled under reduced motion), shaped like the final content (no layout shift). Show after 300ms. Spinner: `loader-circle` icon rotating (`--ts-duration-spin`, linear) — inside buttons and AI running chips only.

### 12.26 Empty state — `EmptyState`
Centered: geometric art (two open corners in `--ts-border-default` + mint focal square `--ts-bg-highlight`, from the brand graphic language — **not mirrored in RTL**) · title 15px/600 · one-line description (12–13px secondary, max 230–320px) · one action (secondary/ghost). Variants: `no-data` (first use), `no-results` (search icon, "Clear filters").

### 12.27 Error state — `ErrorState`
Same layout; focal square in `--ts-status-error-fg`; title says what happened, body says what the user can do; primary "Retry" button with `rotate-ccw`; optional error ID in mono for support. No technical jargon.

### 12.28 Progress — `ProgressBar`, `SegmentedProgress`
ProgressBar: height 6, radius full, track `--ts-bg-sunken` + 1px `--ts-border-subtle`, fill tone fg (default `--ts-action-primary`), always with a text value next to it, `role="progressbar"` + `aria-valuenow`. SegmentedProgress: one segment per item when total ≤ 12 (done = success, doing = info, todo = sunken), fills from inline-start.

### 12.29 Avatar — `Avatar`, `AvatarStack`
Sizes 24/32/40, circle, initials 2 letters on `--ts-bg-brand-subtle` / `--ts-text-brand`. Stack overlaps 8px with a 2px surface ring; overflow as `+N` (isolated LTR).

---

## 13. TelSense-specific components

### 13.1 Status families — visually distinct by **shape**, not only color

A ticket, an AI run and a task can all be "in progress". Each family therefore has its own shape so they can sit in the same row without confusion.

| Family | Component | Shape | Anatomy |
|---|---|---|---|
| Ticket status | `TicketStatusPill` | **Pill** (radius full) | 6px dot + label, tone bg + 1px tone border, 24px high, 12px/500 |
| AI processing status | `AiStatusChip` | **Square chip** (radius `xs`, 2px) | 14px filled square with white glyph (check/x/clock/spinner) + label, surface bg, tone border, 22px high, 11.5px/600; `skipped` uses dashed border & hollow square |
| Task status | `TaskStatusGlyph` | **Glyph + text, no background** | 14px square outline that fills with progress: empty (todo) · half (in progress) · pause bars (on hold) · filled + check (done) |
| Plan approval | `PlanApprovalStamp` | **Stamp** (radius `sm`, 3px inline-start bar) | icon + label, tone bg/border, 26px high, 12px/600 |

The `icon` value in the ticket-status mapping is used where an icon is needed (timeline, notifications); the pill itself shows the dot.

### 13.2 `PriorityIndicator` 🟡
Four ascending signal bars (3px wide; 5/8/11/14px tall) + label. Filled bars = level count, so the level is readable without color. Tones: critical `error` · high `warning` · medium `info` · low `neutral`. Bars render LTR in both directions.

### 13.3 `TicketTypeTag`
Outlined tag (radius `sm`, 24px) with an 8px square in the type's **chart series color** + type icon + label, so tables and charts share the same color key. Complaint = series 3 · Suggestion = series 2 · General = series 1.

### 13.4 `SourceLabel`
Icon (14px) + label in secondary text, no background. Sources from IA: Customer Portal · Manual Import (CSV/Excel) · External Platforms 🟡 · Calls & Transcripts 🟡 · Surveys 🟡. Data Sources page adds a `StatusDot` (connected / error) and "last sync" caption.

### 13.5 AI Pipeline — `PipelineFlow`, `PipelineStageCard`, `RunStageStrip`, `RoutingFunnel`
- **PipelineFlow:** `S1 → S2 → S3 → Human approval`, flowing in reading direction (RTL in Arabic). Connectors 2px `--ts-border-strong` with arrowhead; the connector into the human node is dashed. Human approval node uses `--ts-bg-highlight` (Signal mint focal point) with `user-check` icon.
- **PipelineStageCard:** stage badge (`S1`, 26px square, `--ts-bg-inverse`) · stage name AR + EN · cost tier `$ / $$ / $$$` (active tier in primary text, remaining in `--ts-border-default`) · model tier tag (`cpu` icon: Small / Mid-tier / Advanced) · `AiStatusChip` · metrics grid: items in, tokens, cost, duration (tabular, LTR).
  States: default (border default) · running (`--ts-border-brand` + 1px ring, spinner chip) · failed (`--ts-status-error-border`, retry action 🟡) · skipped (dashed border, `--ts-bg-sunken`, shows `skip_reason`).
- **RunStageStrip:** three 16px squares `1 2 3` (always LTR) tinted by each stage's status tone; skipped = dashed. For run lists and tables.
- **RoutingFunnel:** horizontal bars S1 → S2 → S3 with counts and cost tier (illustrative 100 → 70 → 15), series-1 color, bars grow from inline-start.

Data fields (IA / API): `stage, model, tokens_in, tokens_out, cost, duration, status, skip_reason`.

### 13.6 Token & cost metrics — `TokenUsageCard`, `CostCard`, `BaselineComparison`, `StageCostChart`
- Token KPI: total (`4.82M`) + in/out split. Cost KPI in USD 🟡. Savings vs Baseline as % + absolute amount.
- **BaselineComparison** 🟡: two horizontal bars on **one shared axis** (USD) — actual (series 1) vs baseline (neutral `--ts-chart-label` at 35% opacity, dashed outline). Never a dual-axis chart.
- Formatting 🟡: aggregates `$184.20` (2 decimals) · per-run `$0.0042` (4 decimals) · tokens `48.2K`, `4.82M` · durations `12.4s`, `0:42` (running).

### 13.7 Action plan approval — `ActionPlanCard`, `PlanListItem`, `RejectPlanModal`
- Header: "AI suggested" brand tag + plan ID (mono) · title (18px/600) · `PlanApprovalStamp` · meta row: **confidence** (number + neutral/info progress bar — *not* red/green), supporting ticket count (`layers`), region (`map-pin`).
- Body (3 columns ≥ lg, stacked below): Root causes (numbered) · Evidence (ticket ID tags + `+N`, key stat) · Actions with department tags (checkbox per action in edit mode).
- Footer (`--ts-bg-sunken`): consequence text ("Approving creates 2 tasks") · **Reject** (`danger-outline`) · **Edit** (`secondary`) · **Approve plan** (`primary`) — always this order, aligned inline-end.
- Flows (IA Flow 03): Approve → success toast, status `approved`, tasks created · Edit → actions/departments editable → "Approve with edits" (`modified`) · Reject → `RejectPlanModal` with required reason, saved as AI feedback 🟡.

### 13.8 Task progress — `TaskCard`, `TaskProgress`
TaskCard (board & list): `TaskStatusGlyph` + `PriorityIndicator` (bars only) · title 13px/600 · plan ID + department (12px secondary) · assignee avatar + last update. Plan-level progress uses `SegmentedProgress` ("8 / 12 tasks"); step progress uses `ProgressBar`.

### 13.9 Assignment — `DepartmentSelect`, `EmployeePicker`, `WorkloadMeter`
- DepartmentSelect: Select with `building` icon; the AI-suggested department carries a brand tag "AI suggestion" and is pre-selected; admin confirms or changes (IA: "AI suggests, admin confirms").
- EmployeePicker: searchable list; each row avatar + name + `WorkloadMeter` (60px bar + "N open tasks") + radio. Thresholds 🟡: ≤4 `success`, ≤7 `warning`, >7 `error` ("high load").
- Assigned people shown with `AvatarStack`.

### 13.10 Geographic map legend — `MapLegend`, `RegionLayerToggle`
- Sequential single-hue purple ramp, 5 classes (`--ts-chart-seq-1…5`), class breaks shown under the swatches (`0 · 50 · 100 · 200 · 400 · 600+`), lightest = lowest, placed from inline-start.
- Extra keys: **No data** (`--ts-chart-no-data` + dashed border) · **Selected region** (2px `--ts-border-focus` outline) · **New recurring issue** marker (`alert-triangle`, warning fg).
- Every region polygon has a 1px `--ts-border-strong` stroke so light classes stay visible on the surface.
- Layer toggle (SegmentedControl): Complaints · Suggestions · All. Clicking a region opens the region panel → related tickets (IA Flow 05). 13 regions.

### 13.11 Role-based navigation — `AppSidebar`, `AppHeader`, `PortalTopBar`
| Role | Landing page (IA) | Navigation |
|---|---|---|
| Admin (A) | Overview | Sidebar, 9 items (see §8) |
| Employee (E) | My Tasks | Sidebar, 4 items: My dashboard · Related tickets · My tasks · Settings (language/theme only) |
| Customer (C) | My Tickets (portal) | Separate portal top bar: My tickets · Profile · primary "Submit ticket" |

Sidebar: width 264 / collapsed 72, surface bg, inline-end border; item height 40, radius `md`, icon 18, label 13px/500; active = `--ts-bg-selected` + `--ts-text-brand` + 600 + 3px inline-start indicator; hover = `--ts-bg-hover`. Counters: brand = needs your action (plans awaiting approval), muted = informational. Collapsed items show a tooltip with the label.
Header (64px): page title or breadcrumbs · global search · language toggle (AR/EN) · theme toggle · notifications bell with count · account avatar.
Navigation is generated from the role's permissions (IA access matrix); hidden items are not rendered (not just disabled).

---

## 14. Status & priority mappings

Generated from `tokens.json → mapping`. `tone` resolves to `--ts-status-{tone}-fg`, `-bg`, `-border` in the active theme.

<!-- GENERATED:mappings -->
#### `ticket-status` · shape: `pill`

| Value | Tone / color | Icon / glyph | EN | AR | Notes |
|---|---|---|---|---|---|
| `new` | `neutral` → `--ts-status-neutral-fg/-bg/-border` | `circle-dot` | New | جديدة |  |
| `processing` | `brand` → `--ts-status-brand-fg/-bg/-border` | `sparkles` | Processing | قيد التحليل |  |
| `pending_approval` | `warning` → `--ts-status-warning-fg/-bg/-border` | `hourglass` | Pending Approval | بانتظار الاعتماد |  |
| `in_progress` | `info` → `--ts-status-info-fg/-bg/-border` | `loader-circle` | In Progress | قيد التنفيذ |  |
| `resolved` | `success` → `--ts-status-success-fg/-bg/-border` | `circle-check` | Resolved | محلولة |  |

#### `customer-ticket-status` · shape: `pill`

Simplified view in Customer Portal (provisional). new+processing → received; pending_approval+in_progress → in_progress; resolved → resolved.

| Value | Tone / color | Icon / glyph | EN | AR | Notes |
|---|---|---|---|---|---|
| `received` | `neutral` → `--ts-status-neutral-fg/-bg/-border` | `inbox` | Received | مستلمة |  |
| `in_progress` | `info` → `--ts-status-info-fg/-bg/-border` | `loader-circle` | In Progress | قيد المعالجة |  |
| `resolved` | `success` → `--ts-status-success-fg/-bg/-border` | `circle-check` | Resolved | تم الحل |  |

#### `ai-run-status` · shape: `square-chip`

| Value | Tone / color | Icon / glyph | EN | AR | Notes |
|---|---|---|---|---|---|
| `queued` | `neutral` → `--ts-status-neutral-fg/-bg/-border` | `clock` | Queued | بالانتظار | provisional |
| `running` | `brand` → `--ts-status-brand-fg/-bg/-border` | `loader` | Running | قيد التشغيل | provisional |
| `success` | `success` → `--ts-status-success-fg/-bg/-border` | `check` | Success | نجحت |  |
| `failed` | `error` → `--ts-status-error-fg/-bg/-border` | `x` | Failed | فشلت |  |
| `skipped` | `neutral` → `--ts-status-neutral-fg/-bg/-border` | `skip-forward` | Skipped | تم التخطي | border: dashed |

#### `task-status` · shape: `glyph-label` · **provisional**

| Value | Tone / color | Icon / glyph | EN | AR | Notes |
|---|---|---|---|---|---|
| `todo` | `neutral` → `--ts-status-neutral-fg/-bg/-border` | `square-empty` | To Do | جديدة |  |
| `in_progress` | `info` → `--ts-status-info-fg/-bg/-border` | `square-half` | In Progress | قيد التنفيذ |  |
| `on_hold` | `warning` → `--ts-status-warning-fg/-bg/-border` | `square-pause` | On Hold | معلّقة |  |
| `done` | `success` → `--ts-status-success-fg/-bg/-border` | `square-check` | Done | منجزة |  |

#### `plan-approval-status` · shape: `stamp`

| Value | Tone / color | Icon / glyph | EN | AR | Notes |
|---|---|---|---|---|---|
| `pending` | `warning` → `--ts-status-warning-fg/-bg/-border` | `hourglass` | Pending Approval | بانتظار الاعتماد |  |
| `approved` | `success` → `--ts-status-success-fg/-bg/-border` | `badge-check` | Approved | معتمدة |  |
| `modified` | `info` → `--ts-status-info-fg/-bg/-border` | `pencil-line` | Approved with edits | معتمدة بتعديل |  |
| `rejected` | `error` → `--ts-status-error-fg/-bg/-border` | `ban` | Rejected | مرفوضة |  |

#### `priority` · shape: `signal-bars` · **provisional**

| Value | Tone / color | Icon / glyph | EN | AR | Notes |
|---|---|---|---|---|---|
| `critical` | `error` → `--ts-status-error-fg/-bg/-border` | `4 bars` | Critical | حرجة |  |
| `high` | `warning` → `--ts-status-warning-fg/-bg/-border` | `3 bars` | High | عالية |  |
| `medium` | `info` → `--ts-status-info-fg/-bg/-border` | `2 bars` | Medium | متوسطة |  |
| `low` | `neutral` → `--ts-status-neutral-fg/-bg/-border` | `1 bars` | Low | منخفضة |  |

#### `ticket-type` · shape: `type-tag`

| Value | Tone / color | Icon / glyph | EN | AR | Notes |
|---|---|---|---|---|---|
| `complaint` | `--ts-chart-series-3` | `message-square-warning` | Complaint | شكوى |  |
| `suggestion` | `--ts-chart-series-2` | `lightbulb` | Suggestion | اقتراح |  |
| `general` | `--ts-chart-series-1` | `message-square` | General | عامة |  |

#### `ticket-source` · shape: `source-chip`

| Value | Tone / color | Icon / glyph | EN | AR | Notes |
|---|---|---|---|---|---|
| `customer_portal` | — | `globe` | Customer Portal | بوابة العميل |  |
| `external_platforms` | — | `star` | External Platforms | المواقع ومنصات التقييم | provisional |
| `calls` | — | `phone` | Calls & Transcripts | المكالمات ونصوصها | provisional |
| `surveys` | — | `clipboard-list` | Surveys | الاستبيانات | provisional |
| `manual_import` | — | `file-up` | Manual Import | استيراد يدوي |  |

#### `pipeline-stage`

| Value | Tone / color | Icon / glyph | EN | AR | Notes |
|---|---|---|---|---|---|
| `s1` | cost tier $ | `Small model` | Preprocess & Extract | تجهيز واستخراج | model: Small model |
| `s2` | cost tier $ | `Mid-tier model` | Classify & Cluster | تصنيف وأولوية | model: Mid-tier model |
| `s3` | cost tier $$ | `Advanced model` | Reason & Plan | تحليل وخطة | model: Advanced model |

#### `sentiment`

| Value | Tone / color | Icon / glyph | EN | AR | Notes |
|---|---|---|---|---|---|
| `negative` | `error` → `--ts-status-error-fg/-bg/-border` | `—` | Negative | سلبي |  |
| `neutral` | `neutral` → `--ts-status-neutral-fg/-bg/-border` | `—` | Neutral | محايد |  |
| `positive` | `success` → `--ts-status-success-fg/-bg/-border` | `—` | Positive | إيجابي |  |
<!-- /GENERATED:mappings -->

---

## 15. Data visualization guidelines

**Palette** (validated with a CVD/contrast validator against `#FFFFFF` light and `#211E31` dark surfaces: lightness band, chroma floor, adjacent-pair CVD ΔE ≥ 8, normal-vision ΔE ≥ 15, contrast ≥ 3:1 — all pass in both themes; first three slots also pass all-pairs):

| Slot | Light | Dark | Entity binding |
|---|---|---|---|
| `--ts-chart-series-1` | `#7A45C2` | `#A779E0` | General tickets; default single series |
| `--ts-chart-series-2` | `#14936A` | `#199E70` | Suggestions |
| `--ts-chart-series-3` | `#DD5F2A` | `#D95926` | Complaints |
| `--ts-chart-series-4` | `#2A78D6` | `#3987E5` | — |
| `--ts-chart-series-5` | `#AD7600` | `#C98500` | — |
| `--ts-chart-series-6` | `#D14F86` | `#D55181` | — |
| `--ts-chart-seq-1…5` | `#EDE3F7 → #4C1571` | `#3B2E58 → #DAB9F1` | Map choropleth / heat (one hue) |

**Rules**
1. **Pick the form first:** a single headline number → KPI card, not a chart. Trend over time → line. Comparison of categories → horizontal bar (sorted). Part-to-whole across few groups → 100% stacked bar. Geography → choropleth with sequential ramp.
2. **Color follows the entity, never the rank.** Series order is fixed; filtering must not repaint remaining series. More than 6 series → fold into "Other" or use small multiples. Maps/scatter: max 3 categorical colors.
3. **One axis only.** No dual-axis charts; use two charts or index to a common base.
4. Marks: lines 2px with round joins; end-point markers ≥ 8px with a 2px surface ring; bars with 2px radius at the data end, anchored to the baseline; 2px surface gap between stacked segments.
5. Grid lines `--ts-chart-grid`, axis `--ts-chart-axis`, labels `--ts-chart-label` 10–11px. Recessive axes; no chart borders/backgrounds.
6. Text (values, labels, legends) uses text tokens, never the series color.
7. Legend always present for ≥ 2 series, placed above the plot; direct-label the most important value(s) only.
8. Status colors (`success/warning/error`) are reserved for status and **sentiment** (negative/neutral/positive) — never a generic series.
9. Interaction: hover tooltip on every mark (crosshair for line charts), filters in one row above charts, keyboard-focusable marks.
10. Accessibility: every chart has an accessible name, a "View as table" alternative, and a texture/pattern option for print.
11. RTL 🟡: mirror the time axis, bars grow from the inline-start, legends start at the inline-start. Charts in the IA: complaints vs suggestions, ticket status distribution, task completion, department performance, AI efficiency & token cost vs baseline, feedback trends, regional distribution.

---

## 16. Suggested React component structure

```
src/
├─ design-system/
│  ├─ tokens/
│  │  ├─ tokens.json            # copied/synced from repo root (single source of truth)
│  │  ├─ tokens.css             # generated — import once in main.tsx
│  │  └─ index.ts               # typed exports: breakpoints, durations, mapping tables
│  ├─ theme/
│  │  ├─ ThemeProvider.tsx      # sets <html data-theme>, persists user choice, follows OS by default
│  │  └─ DirectionProvider.tsx  # sets <html lang dir>, exposes useDirection()
│  ├─ primitives/               # unstyled building blocks (Radix UI or similar for a11y)
│  │  ├─ Icon.tsx               # lucide wrapper: size, mirrorInRtl, aria-hidden by default
│  │  ├─ VisuallyHidden.tsx
│  │  └─ Bdi.tsx                # LTR isolation helper for IDs, money, ratios
│  ├─ components/
│  │  ├─ Button/                # Button.tsx · Button.module.css · Button.stories.tsx · Button.test.tsx
│  │  ├─ IconButton/
│  │  ├─ TextField/  TextArea/  Select/  Checkbox/  RadioGroup/  Switch/
│  │  ├─ SearchField/  FilterBar/  FilterChip/
│  │  ├─ Card/  KpiCard/  DataTable/  Pagination/
│  │  ├─ Tabs/  SegmentedControl/  Breadcrumbs/
│  │  ├─ Modal/  Drawer/  Tooltip/  DropdownMenu/
│  │  ├─ Alert/  Toast/  NotificationPanel/  CountBadge/  StatusDot/  Tag/
│  │  ├─ Skeleton/  Spinner/  EmptyState/  ErrorState/
│  │  ├─ ProgressBar/  SegmentedProgress/  Avatar/
│  │  └─ index.ts
│  └─ layout/
│     ├─ AppShell.tsx           # sidebar + header + content grid
│     ├─ AppSidebar.tsx         # built from role permissions
│     ├─ AppHeader.tsx
│     └─ PortalShell.tsx        # Customer Portal top bar layout
├─ features/                    # TelSense domain components (use design-system only)
│  ├─ tickets/      TicketStatusPill · PriorityIndicator · TicketTypeTag · SourceLabel
│  ├─ pipeline/     PipelineFlow · PipelineStageCard · AiStatusChip · RunStageStrip · RoutingFunnel
│  ├─ ai-cost/      TokenUsageCard · CostCard · BaselineComparison · StageCostChart
│  ├─ action-plans/ ActionPlanCard · PlanListItem · PlanApprovalStamp · RejectPlanModal
│  ├─ tasks/        TaskCard · TaskStatusGlyph · TaskProgress · DepartmentSelect · EmployeePicker · WorkloadMeter
│  ├─ regional/     MapLegend · RegionLayerToggle · RegionPanel
│  └─ charts/       LineChart · BarChart · StackedBar · ChartLegend · ChartTable (accessible alternative)
└─ i18n/            ar.json · en.json — status labels come from tokens.json mapping (label.ar / label.en)
```

**Implementation notes**
- Import `tokens.css` once; components use `var(--ts-…)` only. No raw hex in components (lint with `stylelint-declaration-strict-value`).
- Drive status components from `mapping` in `tokens.json` so labels, tones, icons and shapes stay consistent:
  ```ts
  import tokens from "@/design-system/tokens/tokens.json";
  type TicketStatus = "new" | "processing" | "pending_approval" | "in_progress" | "resolved";
  const m = tokens.mapping["ticket-status"][status]; // { tone, icon, label: { en, ar } }
  // className={styles.pill} style={{ "--tone-fg": `var(--ts-status-${m.tone}-fg)`, ... }}
  ```
- Every component: Storybook stories for each variant × state × theme × direction; tests for keyboard and ARIA.
- Number/date formatting through one `format.ts` helper (`Intl.NumberFormat`, `Intl.DateTimeFormat`) that applies the numeral decision (§4.3) and LTR isolation.

---

## 17. Provisional decisions (need approval)

| # | Decision | Proposal in V0.1 | Owner |
|---|---|---|---|
| 1 | Priority levels | 4 levels: critical, high, medium, low | AI + Backend |
| 2 | Task statuses | todo, in_progress, on_hold, done | Backend |
| 3 | Extra AI run statuses | add `queued`, `running` to success / failed / skipped | AI |
| 4 | Customer-facing ticket status | 3 simplified states: received → in progress → resolved | UX + Backend |
| 5 | Numerals in Arabic UI | Western digits in data-dense UI; Arabic-Indic optional in running text | UX + Brand |
| 6 | Icon library | Lucide, stroke 1.75 | Frontend |
| 7 | Monospace font | IBM Plex Mono for IDs and AI logs | Frontend |
| 8 | Cost currency & format | USD; 2 decimals aggregate, 4 decimals per run | AI + Backend |
| 9 | RTL time axis | Mirrored (latest on the left) | UX |
| 10 | Workload thresholds | ≤4 normal · ≤7 medium · >7 high | Team |
| 11 | Customer Portal layout | Top bar + single column, max 960px | UX |
| 12 | Retry failed stage / reject-reason feedback | UI ready; depends on IA items still under technical validation | AI |
| 13 | External platforms, calls, surveys sources | Styled as sources now; marked proposed per IA | AI + Backend |

---

*Changelog — 0.1.0 (2026-12-04): first draft for team review.*
