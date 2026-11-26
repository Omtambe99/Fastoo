---
name: Fastoo Precision Electronics
colors:
  surface: '#f8f9ff'
  surface-dim: '#cbdbf5'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e5eeff'
  surface-container-high: '#dce9ff'
  surface-container-highest: '#d3e4fe'
  on-surface: '#0b1c30'
  on-surface-variant: '#434655'
  inverse-surface: '#213145'
  inverse-on-surface: '#eaf1ff'
  outline: '#737686'
  outline-variant: '#c3c6d7'
  surface-tint: '#0053db'
  primary: '#004ac6'
  on-primary: '#ffffff'
  primary-container: '#2563eb'
  on-primary-container: '#eeefff'
  inverse-primary: '#b4c5ff'
  secondary: '#565e74'
  on-secondary: '#ffffff'
  secondary-container: '#dae2fd'
  on-secondary-container: '#5c647a'
  tertiary: '#006242'
  on-tertiary: '#ffffff'
  tertiary-container: '#007d55'
  on-tertiary-container: '#bdffdb'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dbe1ff'
  primary-fixed-dim: '#b4c5ff'
  on-primary-fixed: '#00174b'
  on-primary-fixed-variant: '#003ea8'
  secondary-fixed: '#dae2fd'
  secondary-fixed-dim: '#bec6e0'
  on-secondary-fixed: '#131b2e'
  on-secondary-fixed-variant: '#3f465c'
  tertiary-fixed: '#6ffbbe'
  tertiary-fixed-dim: '#4edea3'
  on-tertiary-fixed: '#002113'
  on-tertiary-fixed-variant: '#005236'
  background: '#f8f9ff'
  on-background: '#0b1c30'
  surface-variant: '#d3e4fe'
typography:
  display:
    fontFamily: Plus Jakarta Sans
    fontSize: 56px
    fontWeight: '700'
    lineHeight: 64px
    letterSpacing: -0.03em
  display-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 44px
    letterSpacing: -0.025em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 40px
    fontWeight: '600'
    lineHeight: 48px
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 28px
    fontWeight: '600'
    lineHeight: 36px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 28px
    fontWeight: '600'
    lineHeight: 36px
    letterSpacing: -0.015em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.01em
  title:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
    letterSpacing: -0.005em
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
    letterSpacing: -0.01em
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
    letterSpacing: 0em
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
    letterSpacing: 0.01em
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.04em
  label-sm:
    fontFamily: Inter
    fontSize: 10px
    fontWeight: '600'
    lineHeight: 14px
    letterSpacing: 0.06em
  mono-data:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 18px
    letterSpacing: 0em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-mobile: 1rem
  margin: 3rem
  margin-mobile: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style

The design system establishes a high-performance, precision-engineered retail experience inspired by industrial product design and Scandinavian minimalism. It pairs technical clarity with tactile restraint, communicating engineering excellence, trust, and uncompromised speed.

Targeting tech enthusiasts, creative professionals, and discerning hardware buyers, the interface avoids decorative clutter. The aesthetic merges Apple's disciplined white-space management with Nothing’s functional, component-revealing transparency:
- **Purity & Precision:** Crisp white grounds, millimeter-exact 1px hairline dividers, and surgical alignment.
- **Controlled Interaction:** High-contrast accents applied solely to directional and transactional anchors.
- **Physicality via Micro-Elevation:** Surfaces remain grounded on a single plane until interacted with, surfacing subtle optical shifts rather than dramatic simulated lighting.

## Colors

The palette relies on stark tonal contrast and deliberate, single-point chromatic emphasis. 

- **Background Canvas (`#FFFFFF`):** Absolute optical white for edge-to-edge clarity and seamless hardware photography integration.
- **Surface Elevation (`#F8FAFC`):** A cool-slate structural foundation for cards, technical modules, and secondary trays.
- **Borders & Framing (`#E2E8F0` / `#E5E7EB`):** Hairline precision dividers that frame containers without drawing visual mass away from imagery.
- **Text Hierarchy:** Primary headlines and transactional pricing use Deep Slate (`#0F172A`). Metadata, specification labels, and secondary context utilize Muted Slate (`#64748B`).
- **Interactive Action:** Electric Indigo (`#2563EB`) acts as the focal accent for conversion funnels and active navigation states, shifting to Deep Indigo (`#1D4ED8`) on hover.
- **Telemetry & Status:** Emerald (`#10B981`) for guaranteed inventory states, Amber (`#F59E0B`) for inventory depletion alerts, and Carmine (`#EF4444`) for critical errors, stockouts, and drop deadlines.

## Typography

The typographic hierarchy combines **Plus Jakarta Sans** for commanding, geometric headlines with **Inter** for neutral, utilitarian body copy and data presentation.

### Technical Data Formatting
- All tabular data, prices in Indian Rupees (`₹`), stock countdown timers, and hardware benchmarks must enforce tabular numbers via `font-feature-settings: "tnum" 1, "cv05" 1`.
- Hardware spec labels and category indicators use uppercase tracking (`label-sm`, `label-md`) with `letter-spacing: 0.05em` to mirror physical engineering stencils.

## Layout & Spacing

The layout is grounded in a 12-column responsive fluid grid designed to display multi-tier hardware comparisons and data-dense administration modules without visual degradation.

### Breakpoints & Canvas Bounds
- **Desktop (≥ 1280px):** 12 columns, max-width `1440px`, centered with `margin` of `3rem` (48px) and `gutter` of `1.5rem` (24px).
- **Tablet (768px – 1279px):** 8 columns, dynamic margins of `2rem` (32px), `gutter` of `1.25rem` (20px).
- **Mobile (< 768px):** 4 columns, fixed margin of `1rem` (16px), `gutter-mobile` of `1rem` (16px).

### Spacing Discipline
All component internals operate on strict 4px / 8px multiples. Element groupings inside technical sheets and specification grids utilize `space-xs` and `space-sm` for high-density legibility, while marketing landing grids utilize `space-xl` to frame flagship hero photography.

## Elevation & Depth

Visual hierarchy uses physical precision cues: flat structural planes, 1px low-contrast outlines, and localized ambient diffuse shadows rather than dramatic multi-stop elevations.

### Surface Tiers
- **Tier 0 (Base Canvas):** `#FFFFFF`. Completely flat.
- **Tier 1 (Cards, Modules, Trays):** `#F8FAFC`. Structured using a 1px border (`#E2E8F0`).
- **Tier 2 (Popovers, Flyouts, Active Selectors):** `#FFFFFF` with a 1px border (`#E2E8F0`) and an ambient shadow: `box-shadow: 0 8px 30px rgba(15, 23, 42, 0.06)`.

### Interactive Feedback & Edge Glow
Card components avoid large translation hops on hover. Elevate by applying a micro-lift (`translateY(-2px)`), an expanded soft ambient diffusion (`0 12px 32px -4px rgba(15, 23, 42, 0.08)`), and an electric accent edge tint (`border-color: rgba(37, 99, 235, 0.35)`).

## Shapes

The design system employs **Rounded (`roundedness: 2`)** geometry, reflecting precision-milled aluminum hardware with CNC-beveled edges:
- Standard structural containers, input frames, and product display units utilize a continuous curvature radius of `0.5rem` (8px).
- Larger layout surfaces, modal panels, and feature highlight zones use `rounded-lg` (`1rem` / 16px).
- Tactile spec tags, filter chips, category pills, and dynamic action buttons override standard radiuses to use full continuous capsular pill geometry (`9999px`).

## Components

### Buttons
- **Primary:** Background `#2563EB`, text `#FFFFFF`, border `transparent`, shape `rounded-full` (capsule). On hover, `#1D4ED8` with subtle transition `150ms cubic-bezier(0.16, 1, 0.3, 1)`.
- **Secondary / Tertiary:** Background `#F8FAFC`, text `#0F172A`, 1px border `#E2E8F0`. Hover transitions to background `#FFFFFF` and border `#CBD5E1`.
- **Icon Actions:** 40x40px square or circular container, centered glyph, hairline border `#E2E8F0`, minimal hover shift.

### Hairline Hardware Cards
- **Structure:** Background `#F8FAFC`, border `1px solid #E2E8F0`, corner radius `0.5rem`.
- **Media Canvas:** Inset product asset on `#FFFFFF` background with subtle internal boundary.
- **Interaction:** Hover triggers border transition to `rgba(37, 99, 235, 0.4)` and a 2px elevation lift.

### Tactile Spec Pills
- **Geometry:** Height 24px or 28px, shape `rounded-full`, padding `0 10px`.
- **Visuals:** Background `#FFFFFF`, 1px border `#E2E8F0`, text `#0F172A`, font `label-md` (`font-feature-settings: "tnum"` enabled). Designed for fast skimming of chipsets, refresh rates, and capacities.

### Status Indicators & Badges
- **In-Stock Indicator:** Pill tag with `#ECFDF5` background, `#10B981` text, with a 6px pulsing dot element (`#10B981`).
- **Low Stock / Warning:** `#FFFBEB` background, `#D97706` text.
- **Discount & Drop Badges:** `#0F172A` deep contrast background, crisp `#FFFFFF` tabular numbers, positioned with precision hairline borders.

### Input Fields
- **Container:** Height 44px, background `#FFFFFF`, border `1px solid #CBD5E1`, text `#0F172A`.
- **Focus State:** 1px border `#2563EB`, outer ring `3px rgba(37, 99, 235, 0.15)`.

### Technical Data Tables (Admin & Product Specifications)
- **Cell Structure:** Fixed row height 40px (compact) or 48px (standard), border-bottom `1px solid #F1F5F9`.
- **Header:** Sticky top, background `#F8FAFC`, uppercase `label-sm` tracking with muted tone `#64748B`.
- **Numeric Alignment:** Strict right alignment on all quantitative specs, dimensions, weights, and currency columns using tabular numeral rules.