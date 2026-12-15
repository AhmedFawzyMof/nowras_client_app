---
name: "النورس باص — Al-Nouras Bus"
description: "Modern, high-contrast Arabic-first intercity travel design system inspired by Uber's clarity and speed, tailored for Al-Nouras Bus (النورس باص)."
---

## Overview

Al-Nouras Bus (النورس باص) is a modern, high-contrast intercity bus and coach booking system designed for Egyptian travelers. Inspired by Uber's crisp utility and immediate legibility, it pairs stark obsidian ink and clean neutral surfaces with deep coastal blue brand anchors and warm gold accents. Every screen prioritizes scannability, single-tap booking actions, and clear Arabic (`dir="rtl"`) typographic hierarchy.

## Colors

The palette reflects Al-Nouras Bus's official brand identity: deep Coastal Blue (`#003468` / `#134B8A`) for primary actions, active route pills, and brand anchors, paired with crisp white (`#FFFFFF`) cards and soft Ice-Blue (`#F3F3F9` / `#EDEDF3`) surface tiers. Warm Gold (`#80561A` / `#FEC47E`) highlights trip ratings and featured badges, Coral (`#70000E` / `#B12A2E`) marks destination pins and fare prices, and Emerald (`#0E7A4D`) is reserved for confirmed/paid trip status.

```yaml
colors:
  success: "#0E7A4D"
  on-success: "#FFFFFF"
  success-container: "#D8F5E5"
  on-success-container: "#084D30"
  warning: "#B45309"
  on-warning: "#FFFFFF"
  premium: "#6D28D9"
  on-premium: "#FFFFFF"
  premium-container: "#EDE9FE"
  on-premium-container: "#4C1D95"
  light:
    primary: "#003468"
    on-primary: "#FFFFFF"
    primary-container: "#134B8A"
    on-primary-container: "#93BDFF"
    secondary: "#80561A"
    on-secondary: "#FFFFFF"
    secondary-container: "#FEC47E"
    on-secondary-container: "#794F14"
    tertiary: "#70000E"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#FFDAD7"
    on-tertiary-container: "#410005"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD5"
    on-error-container: "#930009"
    background: "#F9F9FF"
    on-background: "#1A1C20"
    surface: "#F9F9FF"
    surface-dim: "#D9D9DF"
    surface-bright: "#FFFFFF"
    surface-beige: "#F7F1E5"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F3F3F9"
    surface-container: "#EDEDF3"
    surface-container-high: "#E8E8EE"
    surface-container-highest: "#E2E2E8"
    on-surface: "#1A1C20"
    surface-variant: "#DFE2EE"
    on-surface-variant: "#424750"
    outline: "#737781"
    outline-variant: "#C2C6D2"
    inverse-surface: "#2E3035"
    inverse-on-surface: "#F0F0F6"
    inverse-primary: "#A7C8FF"
  dark:
    primary: "#A7C8FF"
    on-primary: "#003061"
    primary-container: "#134B8A"
    on-primary-container: "#93BDFF"
    secondary: "#F5BC77"
    on-secondary: "#472A00"
    secondary-container: "#653E02"
    on-secondary-container: "#E2AB67"
    tertiary: "#FFB3AE"
    on-tertiary: "#68000C"
    tertiary-container: "#95131D"
    on-tertiary-container: "#FFA29D"
    error: "#FFB4AB"
    on-error: "#690004"
    error-container: "#930009"
    on-error-container: "#FFDAD5"
    background: "#111318"
    on-background: "#E2E2E8"
    surface: "#111318"
    surface-dim: "#111318"
    surface-bright: "#37393E"
    surface-beige: "#1E1B16"
    surface-container-lowest: "#0C0E12"
    surface-container-low: "#1A1C20"
    surface-container: "#1E2024"
    surface-container-high: "#282A2E"
    surface-container-highest: "#333539"
    on-surface: "#E2E2E8"
    surface-variant: "#424750"
    on-surface-variant: "#C2C6D2"
    outline: "#8C919B"
    outline-variant: "#424750"
    inverse-surface: "#E2E2E8"
    inverse-on-surface: "#2E3035"
    inverse-primary: "#2E5F9F"
```

## Typography

Arabic-first (`dir="rtl"`) unified typography using **Tajawal** across the entire application—from bold display headlines to body copy, form inputs, and `tabular-nums` prices and schedules.

```yaml
typography:
  display-lg:
    fontFamily: "Tajawal"
    fontSize: 36px
    fontWeight: 800
    lineHeight: 44px
    letterSpacing: 0px
  display-lg-mobile:
    fontFamily: "Tajawal"
    fontSize: 28px
    fontWeight: 800
    lineHeight: 36px
    letterSpacing: 0px
  headline-lg:
    fontFamily: "Tajawal"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: 0px
  headline-md:
    fontFamily: "Tajawal"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Tajawal"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Tajawal"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Tajawal"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Tajawal"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Tajawal"
    fontSize: 14px
    fontWeight: 700
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Tajawal"
    fontSize: 12px
    fontWeight: 700
    lineHeight: 16px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Tajawal"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
  mono-md:
    fontFamily: "Tajawal"
    fontSize: 13px
    fontWeight: 700
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

Mobile-first fluid layout targeting 390px viewports with 16px horizontal page margins (`page-margin`) and an 8px base rhythm (`4px` micro-step). Sections are separated by 24px vertical gaps (`gutter-lg`), while card interiors use 16px padding (`gutter-md`).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 28px
  page-margin: 16px
```

## Elevation & Depth

Tonal layering is the primary depth mechanism: the app canvas sits on `surface-container-low` (`#F6F3F4`), while primary interactive cards—such as the From/To booking module and upcoming paid tickets—rise onto `surface-container-lowest` (`#FFFFFF`) with subtle 1px `outline-variant` borders and a soft, diffused shadow (`0 4px 16px rgba(20, 28, 43, 0.06)`). No backdrop blur or glassmorphism is used.

## Shapes

Generous, Uber-inspired pill and soft-rectangle radii: primary CTAs and filter chips use `full` (`9999px`) or `lg` (`16px`), booking cards use `xl` (`20px`), and inner input rows use `md` (`12px`).

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  xl: 20px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp and functional. Taps on governorate chips, trip-type toggles, and star ratings respond within `100ms`, while route swaps and card transitions decelerate cleanly over `200ms`. Only `transform`, `opacity`, and color properties animate.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

All copy is written in natural, friendly, modern Egyptian/Modern Standard Arabic (`dir="rtl"`), concise and action-oriented:
- **Tone:** Direct, reassuring, and smart—like a helpful travel companion.
- **Actions:** Verb-led labels ("احجز رحلتك", "ابحث عن رحلات", "أرسل التقييم", "عرض التذكرة").
- **Numbers & Currency:** Use Western Arabic numerals (`0-9`) with `tabular-nums` for times, dates, and prices in Egyptian Pounds ("ج.م") for instant scannability.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
