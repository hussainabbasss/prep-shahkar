# Shahkar Prep: Styling & Design System

> **Status: binding.** This file is the single source of truth for how Shahkar Prep looks, feels and behaves. Every screen, component and email follows it. A change to a token or a ground rule is a design decision: it gets updated **here first**, then in code, never the other way round.

Companion to [project-overview.md](project-overview.md). Brand source: the logo sheet (`Shahkar Prep Logo.pdf`). Graphics in this doc live in [`styling/`](styling/).

**Contents**
1. [Ground rules](#1-ground-rules-non-negotiable)
2. [Brand & logo](#2-brand--logo)
3. [Colour](#3-colour)
4. [Typography](#4-typography)
5. [Spacing, layout & breakpoints](#5-spacing-layout--breakpoints)
6. [Radius, borders & elevation](#6-radius-borders--elevation)
7. [Motion](#7-motion)
8. [Icons & imagery](#8-icons--imagery)
9. [Components](#9-components)
10. [The test-taking screen](#10-the-test-taking-screen)
11. [Charts & data](#11-charts--data)
12. [Dark mode](#12-dark-mode)
13. [Accessibility](#13-accessibility)
14. [Writing in the UI](#14-writing-in-the-ui)
15. [Implementation: tokens in code](#15-implementation-tokens-in-code)
16. [Design review checklist](#16-design-review-checklist)

---

## 1. Ground rules (non-negotiable)

These are the rules a PR gets rejected for breaking.

| # | Rule |
| --- | --- |
| **R1** | **Tokens only.** No raw hex, `rgb()`, arbitrary colours or arbitrary font sizes (`bg-[#13315C]`, `text-[15px]`) in components; spacing stays on the scale (`p-[13px]` is out). The only arbitrary values allowed are layout sizes this doc names (e.g. 480 px dialogs, 3 px nav bar, 1.5 px secondary border). If a value you need doesn't exist, add a token here first. `npm run check:tokens` enforces the colour part. |
| **R2** | **Semantic before primitive.** Components use role tokens (`bg-primary`, `text-muted-foreground`, `border-border`), not scale steps (`bg-navy-700`). Scale steps are for charts and illustrations only. This is what makes dark mode free. |
| **R3** | **Navy leads, amber accents.** Trust Navy is the primary action colour. Tick Amber is a highlight: *marked for review*, the 10-minute timer warning, focus rings in dark mode, and one hero CTA on the landing page. **At most one amber element competes for attention on any screen.** |
| **R4** | **Amber is never text on a light surface** (2.0:1 contrast). Amber text uses `amber-700` (6.3:1). |
| **R5** | **Amber never means "correct".** Correct = success green, wrong = danger red. Amber means "look here" or "time is running out". |
| **R6** | **Never colour alone.** Every state (correct, wrong, marked, answered, status, predictor band) also has an icon, shape or text label. ~8% of male students are colour-blind. |
| **R7** | **WCAG 2.2 AA is the floor**: text ≥ 4.5:1, large text and UI parts ≥ 3:1, visible focus on everything, 44 × 44 px touch targets. Question text targets AAA (≥ 7:1). |
| **R8** | **Mobile-first, 360 px up.** Design and build at 360 px wide first; every screen, including the full mock exam, works one-handed on a phone. |
| **R9** | **The exam screen is sacred.** No banners, upsells, announcements, confetti, decorative motion or sidebar nav while a timed test is running. Only the question, the palette, the timer and the controls. |
| **R10** | **One typeface: Plus Jakarta Sans.** Maths uses KaTeX's fonts. No third font. |
| **R11** | **The 4 px grid.** All spacing, sizing and positioning are multiples of 4 (Tailwind's default spacing scale already is). |
| **R12** | **Calm, not loud.** No gradients on UI surfaces, no pure-black shadows, no bounce/elastic easing, no emoji in UI chrome, no exclamation marks in system messages. |
| **R13** | **Skeletons, not spinners,** for loading content. Spinners only inside a button that is submitting. |
| **R14** | **Every screen has all its states designed**: loading, empty, error, success, and (where relevant) offline. |
| **R15** | **The logo is never redrawn, recoloured or rebuilt in CSS.** Use the master SVG/PNG exports from the logo sheet. |
| **R16** | **Light and dark ship together.** A component isn't done until it's checked in both themes. |
| **R17** | **shadcn/ui is the base, not the look.** Every shadcn component is restyled through these tokens; never ship shadcn's default zinc look. |

---

## 2. Brand & logo

![Logo usage](styling/logo-usage.svg)

**The mark:** a hand-drawn amber tick inside a Trust Navy rounded square. It's the only hand-drawn element in the product, which is what makes it recognisable. Don't add other hand-drawn decorations around the UI.

**Lockup:** mark + "Shahkar" (ExtraBold 800) + "Prep" (Medium 500), all in Trust Navy on light, white on navy.

**Tagline:** *"No Desmos? No problem."* Used on the landing hero, social and marketing. Not inside the student app.

| Rule | Value |
| --- | --- |
| Clear space | ¼ of the mark's height on every side |
| Minimum size | Mark 24 px; full lockup 120 px wide |
| Favicon / app icon | Mark only (16, 32, 180, 192, 512 px exports) |
| Approved backgrounds | White, Paper, Trust Navy (white square + navy tick), one-colour ink for print/watermarks |
| Inside the app | Mark only in the app header (32 px); full lockup on public pages, emails and PDFs |
| PDF footer / watermark | One-colour ink version at 40% opacity |

---

## 3. Colour

![Colour tokens](styling/palette.svg)

### 3.1 Primitive scales

These exist so semantic tokens have something to point at. **Components don't use them directly (R2).**

| Step | Navy | Amber | Neutral |
| --- | --- | --- | --- |
| 0 | | | `#FFFFFF` |
| 25 | | | `#F7F8FA` ★ Paper |
| 50 | `#EEF2F8` | `#FEF6E9` | `#F1F3F6` |
| 100 | `#D6E0EE` | `#FDEBCB` | `#E4E8EE` |
| 200 | `#AFC2DD` | `#FAD79A` | `#CDD4DE` |
| 300 | `#7F9CC6` | `#F7C46A` | `#AAB4C3` |
| 400 | `#4F74A8` | `#F2A93B` ★ Tick Amber | `#8290A4` |
| 500 | `#2C5288` | `#E08F1A` | `#627085` |
| 600 | `#1E4273` | `#B87212` | `#4A5668` |
| 700 | `#13315C` ★ Trust Navy | `#8A5300` | `#364152` |
| 800 | `#0F2749` | `#6B4100` | `#222C3B` |
| 900 | `#0A1B33` | `#4A2D00` | `#0E1A2B` ★ Ink |
| 950 | `#06101F` | | |

Plus: success `#17784F` / `#E8F5EE`, danger `#C2362B` / `#FCECEA`.

The neutral scale is tinted toward Ink (slightly blue), so greys sit naturally beside navy. Never use Tailwind's default `gray`, `slate` or `zinc`; they're disabled in code (see §15).

### 3.2 Semantic tokens (what components use)

| Token | Light | Dark | Used for |
| --- | --- | --- | --- |
| `background` | `#F7F8FA` | `#0A1322` | Page canvas |
| `foreground` | `#0E1A2B` | `#E8EDF4` | Body text, headings |
| `card` | `#FFFFFF` | `#101C2E` | Cards, panels, question area |
| `popover` | `#FFFFFF` | `#16253B` | Menus, dropdowns, tooltips |
| `primary` | `#13315C` | `#4F74A8` | Primary buttons, selected option, active nav |
| `primary-foreground` | `#FFFFFF` | `#FFFFFF` | Text on primary |
| `secondary` | `#EEF2F8` | `#16253B` | Secondary surfaces, selected-option fill |
| `secondary-foreground` | `#13315C` | `#D6E0EE` | Text on secondary |
| `muted` | `#F1F3F6` | `#16253B` | Subtle fills, disabled backgrounds |
| `muted-foreground` | `#5B677C` | `#9AA8BC` | Secondary text, captions, placeholders (darker than neutral-500 so it passes 4.5:1 on `muted` surfaces too; found by the axe scan, 7 Dec 2026) |
| `accent` | `#EEF2F8` | `#1B2F4C` | shadcn hover/highlight fill (**not amber**, see note) |
| `accent-foreground` | `#13315C` | `#E8EDF4` | Text on accent |
| `border` | `#E4E8EE` | `#24344C` | Card and divider borders |
| `input` | `#CDD4DE` | `#33465F` | Form field borders |
| `ring` | `#2C5288` | `#F2A93B` | Focus ring |
| `brand` | `#F2A93B` | `#F2A93B` | Amber accent (the R3 uses only) |
| `brand-foreground` | `#0E1A2B` | `#0E1A2B` | Text on amber (8.8:1) |
| `success` / `success-soft` | `#17784F` / `#E8F5EE` | `#3FBF85` / `#12301F` | Correct answers, approved, Safe |
| `danger` / `danger-soft` | `#C2362B` / `#FCECEA` | `#F0776B` / `#3A1714` | Wrong answers, rejected, Below, destructive |
| `warning` / `warning-soft` | `#8A5300` / `#FEF6E9` | `#F2A93B` / `#3A2A0E` | Pending, Borderline, timer ≤ 10 min |
| `info` / `info-soft` | `#2C5288` / `#EEF2F8` | `#7F9CC6` / `#16253B` | Tips, announcements |

> **Note on `accent`:** shadcn uses a token called `accent` for hover backgrounds. Ours stays navy-tinted. The amber brand colour is `brand`, so nobody turns every hover state amber by accident.

### 3.3 Exam-state tokens

| Token | Light | Dark | Meaning |
| --- | --- | --- | --- |
| `q-unanswered` | `#FFFFFF` bg, `#CDD4DE` border | `#101C2E` bg, `#33465F` border | Not answered |
| `q-answered` | `#13315C` bg, white text | `#4F74A8` bg, white text | Answered |
| `q-marked` | `#F2A93B` bg, ink text + bookmark glyph | same | Marked for review |
| `q-answered-marked` | `#13315C` bg + amber bookmark glyph | `#4F74A8` bg + amber glyph | Answered and marked |
| `q-current` | 2 px `ring` outline, 2 px offset | same | The question on screen |
| `timer-normal` | `#F1F3F6` bg / ink text | `#16253B` / `#E8EDF4` | > 10 min left |
| `timer-warn` | `#FDEBCB` bg / `#6B4100` text | `#3A2A0E` / `#F2A93B` | ≤ 10 min left |
| `timer-critical` | `#C2362B` bg / white text | `#C2362B` / white | ≤ 2 min left |

### 3.4 Which colour do I use?

```mermaid
flowchart TD
    A[I need a colour] --> B{Is it a chart or illustration?}
    B -- yes --> C[Use chart-1 … chart-5, see §11]
    B -- no --> D{Does it mean right / wrong / pending / info?}
    D -- yes --> E[success · danger · warning · info<br/>+ an icon or label, R6]
    D -- no --> F{Is it the main action on this screen?}
    F -- yes --> G[primary]
    F -- no --> H{Is it 'look here' or 'marked'?}
    H -- yes --> I[brand amber: max one per screen, R3]
    H -- no --> J[foreground · muted-foreground · border · card]
```

### 3.5 Verified contrast pairs

| Pair | Ratio | Allowed for |
| --- | --- | --- |
| Ink on white | 17.0:1 | All text |
| Navy-700 on white / white on navy-700 | 12.9:1 | All text |
| Navy-700 on Paper | 12.2:1 | All text |
| `muted-foreground` (#5B677C) on white | 5.7:1 | Secondary text |
| `muted-foreground` on Paper / `muted` | 5.1:1 | Secondary text on grey surfaces |
| Neutral-500 on `muted` (#F1F3F6) | 4.4:1 | **Fails** for text: use `muted-foreground` instead |
| Navy-500 on white | 7.2:1 | Links, info, focus ring |
| Success on white | 5.5:1 | Text and icons |
| Danger on white | 5.5:1 | Text and icons |
| Amber-700 on white | 6.3:1 | Warning text |
| Ink on amber-400 | 8.8:1 | Text on amber fills |
| Amber-400 on navy-700 | 6.5:1 | The logo tick, accents on navy |
| **Amber-400 on white** | **2.0:1** | **Never text. Fills and graphics only** |
| Neutral-400 on white | 3.2:1 | Icons and borders only, never text |

Any new pair gets checked (e.g. with WebAIM's contrast checker) and added here.

---

## 4. Typography

![Type scale](styling/type-scale.svg)

**Typeface:** Plus Jakarta Sans (Google Fonts, free for commercial use), loaded through `next/font` with weights **400, 500, 600, 700, 800**. Fallback: `ui-sans-serif, system-ui, "Segoe UI", Roboto, sans-serif`.

| Token | Size / line-height | Weight | Tracking | Mobile (< 768 px) | Use |
| --- | --- | --- | --- | --- | --- |
| `text-hero` | 64 / 68 | 800 | −0.03em | 40 / 46 | Landing hero headline only |
| `text-display` | 48 / 56 | 800 | −0.02em | 36 / 44 | Landing section headings |
| `text-lead` | 18 / 28 | 400 | 0 | 18 / 28 | Landing sub-headlines |
| `text-h1` | 36 / 44 | 700 | −0.02em | 30 / 38 | Page title (one per page) |
| `text-h2` | 28 / 36 | 700 | −0.01em | 24 / 32 | Section titles |
| `text-h3` | 22 / 30 | 600 | −0.01em | 20 / 28 | Card titles |
| `text-h4` | 18 / 26 | 600 | 0 | 18 / 26 | Sub-sections, dialog titles |
| `text-question` | 18 / 30 | 500 | 0 | 17 / 28 | Question stems and options |
| `text-passage` | 17 / 28 | 400 | 0 | 16 / 27 | Reading passages |
| `text-body` | 16 / 24 | 400 | 0 | 16 / 24 | Default UI text |
| `text-body-sm` | 14 / 20 | 400 | 0 | 14 / 20 | Table cells, helper text |
| `text-caption` | 12 / 16 | 500 | 0.01em | 12 / 16 | Metadata, timestamps |
| `text-overline` | 12 / 16 | 700 | 0.08em, uppercase | 12 / 16 | "QUESTION 12 OF 90", section labels |
| `text-button` | 15 / 20 | 600 | 0 | 15 / 20 | Medium buttons (§9.1) |
| `text-micro` | 11 / 14 | 600 | 0 | 11 / 14 | Mobile tab labels, keyboard hints, count dots. Never body text |

**Rules**
- Body text never goes below 16 px on mobile (also stops iOS zooming into inputs).
- Line length: **60–72 characters** (`max-w-prose` = 68ch) for passages, explanations and lessons.
- **Tabular figures** (`tabular-nums`) for the timer, scores, counts, tables and anything that updates live, so digits don't jitter.
- Weight does the work, not colour: headings are Ink, not navy, except the logo and page-level hero text.
- No italics for emphasis in UI; use 600 weight. Italics only inside passages where the source uses them.
- No all-caps except `text-overline`.

**Maths (KaTeX)**
- Inline maths renders at `1.05em` of the surrounding text so it optically matches Jakarta's x-height.
- Display maths (`$$…$$`) is centred, with `space-4` above and below, and scrolls horizontally on overflow rather than shrinking.
- Maths inherits `currentColor`, so it works on every state colour and in dark mode.
- Never put maths in an image when KaTeX can render it.

---

## 5. Spacing, layout & breakpoints

![Spacing, radius and elevation](styling/spacing-radius-elevation.svg)

### 5.1 Spacing scale (4 px grid)

| Token | px | Typical use |
| --- | --- | --- |
| `1` | 4 | Icon-to-text gap inside chips |
| `2` | 8 | Gap between related items, chip padding |
| `3` | 12 | Gap between options, input padding (y) |
| `4` | 16 | **Default.** Mobile gutter, card padding (mobile), input padding (x) |
| `5` | 20 | |
| `6` | 24 | Card padding (desktop), gap between cards |
| `8` | 32 | Gap between sections within a page |
| `10` | 40 | |
| `12` | 48 | Gap between major page sections |
| `16` | 64 | Landing page section padding (mobile) |
| `20` / `24` | 80 / 96 | Landing page section padding (desktop) |

**Rhythm rule:** related things are closer than unrelated things. Inside a card ≤ `space-4`; between cards `space-6`; between sections ≥ `space-8`.

### 5.2 Breakpoints

| Name | Min width | Layout |
| --- | --- | --- |
| base | 0 (design at **360**) | Single column, 16 px gutters, bottom navigation |
| `sm` | 640 | Single column, wider cards |
| `md` | 768 | 2-column grids, 24 px gutters |
| `lg` | 1024 | Sidebar appears (264 px), exam palette moves to the right column |
| `xl` | 1280 | Content max-width reached, 3-column dashboards |
| `2xl` | 1440 | Nothing new; content stays centred |

### 5.3 Layout sizes

| Token | Value |
| --- | --- |
| Content max-width | 1200 px (`max-w-6xl` + padding) |
| Reading width | 68ch |
| App sidebar | 264 px (collapsible to 72 px) |
| Header height | 64 px desktop, 56 px mobile |
| Exam palette panel | 320 px |
| Mobile bottom bar | 72 px + `env(safe-area-inset-bottom)` |
| Minimum touch target | 44 × 44 px |
| Answer option height | ≥ 56 px on mobile |

### 5.4 Z-index scale

| Token | Value | Used by |
| --- | --- | --- |
| `z-base` | 0 | Content |
| `z-sticky` | 10 | Sticky table headers, sticky question header |
| `z-header` | 20 | App header, mobile bottom bar |
| `z-dropdown` | 30 | Menus, selects, popovers |
| `z-sheet` | 40 | Bottom sheets, side drawers |
| `z-modal` | 50 | Dialogs (submit confirmation) |
| `z-toast` | 60 | Toasts |
| `z-tooltip` | 70 | Tooltips |

---

## 6. Radius, borders & elevation

| Radius token | px | Use |
| --- | --- | --- |
| `radius-xs` | 4 | Tiny chips inside inputs, kbd hints |
| `radius-sm` | 6 | Palette cells, tags, checkboxes |
| `radius-md` | 10 | **Default.** Buttons, inputs, answer options |
| `radius-lg` | 14 | Cards, panels |
| `radius-xl` | 20 | Dialogs, bottom sheets (top corners only) |
| `radius-full` | 9999 | Pills, badges, avatars, the timer |

Nested corners follow `inner = outer − padding` so curves stay parallel.

**Landing page exception:** marketing feature and pricing cards use `radius-xl` (20 px) and lift 4 px on hover; landing sections are padded 64 / 96 / 128 px (mobile / tablet / desktop) inside a 1200 px `max-w-page` container. Product mockups on the landing page are real HTML built from app components (`components/marketing/`), never screenshots.

**Borders:** 1 px `border` for structure; 2 px only for *state* (selected option, current palette cell, focus). Never use a border and a shadow of equal strength on the same element.

| Elevation token | Value (light) | Use |
| --- | --- | --- |
| `shadow-none` | none | Default. Most cards use a border, not a shadow |
| `shadow-sm` | `0 1px 2px rgb(14 26 43 / .06), 0 1px 3px rgb(14 26 43 / .06)` | Cards that need lift (dashboard stats) |
| `shadow-md` | `0 4px 12px -2px rgb(14 26 43 / .10), 0 2px 4px -2px rgb(14 26 43 / .06)` | Hovered cards, dropdowns, popovers |
| `shadow-lg` | `0 16px 40px -12px rgb(19 49 92 / .28)` | Dialogs, sheets, toasts |

In dark mode shadows are nearly invisible, so elevation comes from **surface lightness** instead: `background` → `card` → `popover` gets lighter as it rises.

---

## 7. Motion

Motion explains *what changed*. It never decorates.

| Token | Value | Use |
| --- | --- | --- |
| `duration-fast` | 120 ms | Hover, press, option select, checkbox |
| `duration-base` | 200 ms | Dropdowns, tooltips, tabs, toggles |
| `duration-slow` | 320 ms | Dialogs, sheets, drawers, page-level transitions |
| `ease-out` (enter) | `cubic-bezier(0.2, 0, 0, 1)` | Things appearing |
| `ease-in` (exit) | `cubic-bezier(0.4, 0, 1, 1)` | Things leaving (exit is ~75% of enter duration) |

**Rules**
- Animate only `opacity` and `transform` (GPU-cheap, no layout shift).
- Press feedback: `scale(0.98)` on buttons and options.
- No bounce, spring overshoot or elastic easing. No looping animation except loading skeletons (a 1.5 s shimmer).
- **Exam screen:** option selection, palette updates and timer colour changes only. No page transitions between questions; content swaps instantly so time isn't wasted.
- `prefers-reduced-motion: reduce` → all transforms off, durations → 0 ms, fades kept at ≤ 120 ms.
- **Landing page motion:** hero content enters with a staggered fade-up (`animate-enter`, 640 ms), the hand-drawn underline draws in once, sections fade up as they scroll into view, header links scroll smoothly to their section, and a pill slides under the section you are reading with a 2 px reading-progress line under the header. All of it is off under reduced motion.
- Celebration (e.g. a personal best on the result screen) is a single, static moment: a success badge and the score. No confetti.

---

## 8. Icons & imagery

- **Icon set:** [Lucide](https://lucide.dev) (shadcn's default), and only Lucide. Stroke width **1.75**. Sizes: **16** (inline in text, badges), **20** (buttons, inputs, nav), **24** (empty states, feature cards).
- Icons inherit `currentColor`. An icon that's the only content of a button needs an `aria-label`.
- Fixed icon meanings, used the same way everywhere:

| Meaning | Icon |
| --- | --- |
| Correct | `circle-check` (success) |
| Wrong | `circle-x` (danger) |
| Skipped | `circle-minus` (muted) |
| Marked for review | `bookmark` (amber fill) |
| Report question | `flag` |
| Timer | `clock` |
| Pending | `clock-3` |
| Export PDF | `file-down` |
| Retake | `rotate-ccw` |

- The logo tick is **never** used as a generic "correct" or "done" icon.
- **Imagery:** no stock photos of smiling students. The landing page uses real product screenshots in device frames plus simple flat illustrations in navy/amber/neutral only.
- **Question images** (geometry, graphs): white background, max-height 320 px on desktop and 240 px on mobile, tap to zoom, alt text required. In dark mode they sit on a white rounded card rather than being inverted.

---

## 9. Components

![Component states](styling/component-states.svg)

Base: **shadcn/ui** restyled with the tokens above (R17). Every interactive component defines **default, hover, active/pressed, focus-visible, disabled** and, where relevant, **loading, error, selected**.

### 9.1 Buttons

| Variant | Background | Text | Border | Use |
| --- | --- | --- | --- | --- |
| Primary | `primary` | `primary-foreground` | none | The single main action per view |
| Secondary | `card` | `primary` | 1.5 px `primary` | Alternative actions |
| Ghost | transparent | `primary` | none | Tertiary actions, toolbars |
| Destructive | `danger` | white | none | Delete, reject, suspend |
| Brand | `brand` | `brand-foreground` | none | **Landing hero CTA only** (R3) |
| Link | transparent | `info`, underlined on hover | none | Inline links |

| Size | Height | Padding x | Text |
| --- | --- | --- | --- |
| `sm` | 36 px | 12 px | 14 / 600 |
| `md` (default) | 44 px | 16 px | 15 / 600 |
| `lg` | 52 px | 24 px | 16 / 600 |

- Hover: primary darkens to `navy-800`; secondary/ghost fill with `accent`. Pressed: `scale(0.98)`. Disabled: 50% opacity, `cursor-not-allowed`, no hover effect.
- Loading: label stays, a 16 px spinner replaces the leading icon, the button keeps its width and is disabled.
- **One primary button per view.** Two equal choices → one primary + one secondary.
- Mobile: the main action of a form or flow is full-width and placed at the bottom.

### 9.2 Form fields

- Height 44 px, `radius-md`, 1 px `input` border, `card` background, 16 px text.
- Label **above** the field (14 / 600), never placeholder-as-label. Helper text below in `caption` / `muted-foreground`.
- Focus: border → `ring` colour + 3 px `ring` at 25% opacity outside.
- Error: border `danger`, message below in `danger` with a `circle-alert` icon, set via `aria-describedby`. Errors show on blur or submit, never while typing the first time.
- Required fields marked with "(required)" in the label, not a lone red asterisk.
- **File upload (payment screenshot):** a dashed `input` drop zone, 160 px tall, with a thumbnail preview after selection, file name and size, and a "Replace" button.
- **Checkboxes for refunds/terms/non-affiliation:** 20 px boxes, the whole label row is clickable, text at 14 / 400 with links in `info`.

### 9.3 Answer options (the most important component)

| State | Background | Border | Letter chip |
| --- | --- | --- | --- |
| Default | `card` | 1 px `input` | Outline, `muted-foreground` letter |
| Hover | `muted` | 1 px `neutral-300` | Outline |
| Selected | `secondary` | **2 px `primary`** | Filled `primary`, white letter |
| Correct (review / instant feedback) | `success-soft` | 2 px `success` | Filled `success` + "Correct ✓" label |
| Wrong (student's pick) | `danger-soft` | 2 px `danger` | Filled `danger` + "Your answer ✕" label |
| Correct but not picked | `card` | 2 px dashed `success` | Outline `success` + "Correct answer" label |
| Disabled (after time's up) | `card` at 60% | 1 px `border` | — |

- Full-width rows, min-height 56 px on mobile, padding `space-3` / `space-4`, gap `space-3` between rows.
- The whole row is the click target; options are a `radiogroup` with roving focus and A–D key shortcuts.
- Clicking the selected option again clears it (per the spec); the clear action is announced to screen readers.
- Selected-state change happens within one frame of the tap (optimistic UI); autosave runs behind it.

### 9.4 Question palette cell

40 × 40 px (36 on narrow phones), `radius-sm`, number in 13 / 700 tabular. States in §3.3. Marked states always show the **bookmark glyph** in the top-right corner (R6). A legend sits under the grid on desktop and at the top of the bottom sheet on mobile.

### 9.5 Timer

A `radius-full` pill with a clock icon and `HH:MM:SS` in 16 / 700 tabular. Three states (§3.3). It changes state at 10 min and 2 min, with a single text announcement to screen readers at 10, 5, 2 and 1 minutes (never every second). On mobile it stays in the sticky header and can be tapped to hide/show (some students find a visible clock stressful), but it always reappears at the 10-minute mark.

### 9.6 Badges

`radius-full`, height 24–28 px, 12 / 700, icon + label (see component-states graphic).

| Badge | Style |
| --- | --- |
| Pending | `warning-soft` / `warning` + clock |
| Approved | `success-soft` / `success` + check |
| Rejected | `danger-soft` / `danger` + x |
| Suspended | `neutral-800` / white + pause |
| Expired | `neutral-100` / `neutral-700` + minus |
| Safe / Borderline / Below | success ▲ / warning ● / danger ▼ |
| Difficulty Easy / Medium / Hard | `muted` background, 1, 2 or 3 filled dots. Not traffic-light colours, to avoid clashing with right/wrong |

### 9.7 Cards

`card` background, 1 px `border`, `radius-lg`, padding 16 (mobile) / 24 (desktop). Title `text-h3` or `text-h4`, then content, then actions bottom-right (bottom, full-width on mobile). Clickable cards get `shadow-md` and a navy-tinted border on hover, plus a visible focus ring.

**Stat card:** overline label, big number (28 / 700 tabular), and a delta chip (`▲ +16` success or `▼ −4` danger) with an icon (R6).

### 9.8 Feedback: toasts, alerts, dialogs

- **Toast** (Sonner via shadcn): bottom-centre on mobile, bottom-right on desktop, 4 s, max 3 stacked. Saved/success toasts are silent and small. Errors stay until dismissed.
- **Inline alert:** `*-soft` background, 4 px left bar in the solid colour, icon, title + body. Used for rejection reasons, expiry warnings, announcements.
- **Dialog:** `radius-xl`, `shadow-lg`, max-width 480 px, a scrim of Ink at 60%. On mobile, dialogs become bottom sheets. Destructive confirmations name the thing ("Delete 'Mock Exam 3'?") and the destructive button is on the right.
- **Submit-test confirmation:** shows answered / unanswered / marked counts as three stat chips, then "Keep working" (secondary, gets default focus) and "Submit test" (primary).

### 9.9 Empty, loading and error states (R13, R14)

- **Empty:** 24 px Lucide icon in a 48 px `muted` circle, a one-line title, one sentence, and one action. E.g. *"No attempts yet. Take your first mock to see your score here." [Start a mock]*
- **Loading:** skeletons matching the real layout (same heights, `muted` blocks, `radius-md`).
- **Error:** what happened + what to do + a retry button. Never a raw error code alone.
- **Offline during a test:** a sticky `warning-soft` bar: *"You're offline. Your answers are saved on this device and will sync when you reconnect."* The timer keeps running.

### 9.10 Navigation

- **Desktop student panel:** left sidebar (264 px), logo mark at the top, nav items 40 px tall with a 20 px icon + label; active item = `secondary` background, `primary` text, 3 px `primary` left bar.
- **Mobile:** bottom tab bar with 4 tabs (Home, Mocks, Practice, Progress) + a "More" sheet. Labels always visible under icons.
- **Admin panel:** same sidebar pattern but on a `navy-900` sidebar with white text, so it's instantly obvious you're in admin mode.

### 9.11 Tables (admin)

Row height 52 px (44 px "compact" toggle), header `text-overline` on `muted`, numbers right-aligned and tabular, sticky header, row hover `muted`. On mobile, tables become stacked cards. Bulk-action bar slides up from the bottom when rows are selected.

---

## 10. The test-taking screen

![Exam screen anatomy](styling/exam-screen.svg)

This is the screen students spend the most time on, under the most pressure. It follows R9 strictly.

| # | Element | Rules |
| --- | --- | --- |
| 1 | **Header + timer** | Sticky. Logo mark (no lockup), test name, section. Timer pill and the Submit button on the right. Submit is `primary` but never the first focused element. |
| 2 | **Question stem** | `text-overline` position line ("QUESTION 12 OF 90 · MATHS · ALGEBRA"), then the stem in `text-question`. Max 68ch. Images below the stem. |
| 3 | **Options** | §9.3. Fixed order A–D; option heights don't jump between questions. |
| 4 | **Mark for review / Report** | Mark is a pill toggle with a bookmark icon that fills amber when on. Report is a quiet ghost text button so it isn't hit by accident. |
| 5 | **Previous / Next** | Secondary + primary, bottom of the question card. On the last question, Next becomes "Review & submit". |
| 6 | **Palette** | 320 px right column on `lg`+. Filters: All / Unanswered / Marked. Five columns. |
| 7 | **Counts + keyboard hints** | "58 answered · 4 marked · 28 left" and the shortcut hint line (A–D, ← →, M). Hints hide on touch devices. |
| 8 | **Mobile bottom bar** | ← Prev, a palette button showing "12 / 90" that opens the palette as a bottom sheet, → Next. Thumb-reachable, 44 px targets, safe-area aware. |

**Reading-comprehension layout:** on `xl` (≥ 1280) the passage sits in its own scrollable column left of the question (passage 50%, question 50%, palette collapses to a drawer button). Below `xl`, the passage is a collapsible panel above the question, expanded by default, with its scroll position remembered per passage.

**Never on this screen:** announcement banners, sidebar navigation, notifications, toasts other than connection status, dark/light toggling mid-test, or any amber besides the marked state and the timer warning.

---

## 11. Charts & data

Built with Recharts, themed through CSS variables so dark mode works.

| Token | Light | Dark | Fixed meaning |
| --- | --- | --- | --- |
| `chart-1` | `#2C5288` navy-500 | `#7F9CC6` | **Maths** / "this attempt" / primary series |
| `chart-2` | `#F2A93B` amber-400 | `#F2A93B` | **English** / secondary series |
| `chart-3` | `#7F9CC6` navy-300 | `#4F74A8` | Third series |
| `chart-4` | `#8A5300` amber-700 | `#F7C46A` | Fourth series |
| `chart-5` | `#AAB4C3` neutral-300 | `#4A5668` | "Previous attempt" / comparison / other |

- **Maths is always navy, English is always amber**, on every chart in the product. (Charts are the one place amber can appear several times per screen.)
- **Cut-off line:** a dashed 1.5 px `foreground` line labelled directly ("Cut-off 230"), not via the legend.
- Gridlines: horizontal only, 1 px `border`. Axis text: `caption` in `muted-foreground`. No chart borders, no 3D, no pie charts for more than 3 slices (use bars).
- Max 5 series per chart. Label lines directly at their end when there are ≤ 3 series, instead of a legend.
- Tooltips use the `popover` style with tabular numbers.
- Every chart has a text summary for screen readers ("Your mock scores rose from 198 to 240 over 4 attempts").
- Improvement/decline uses success/danger with ▲/▼ glyphs (R6).

---

## 12. Dark mode

- Ships with light mode (R16). **Light is the default** (decided 4 Dec 2026, landing redesign); users can switch to Dark or System with the theme toggle or in Profile. The choice is stored per user.
- Implemented with `next-themes` (class strategy) and the `.dark` token block in §15. Components never use `dark:` overrides for colour; tokens switch automatically (R2).
- The dark canvas is deep navy (`#0A1322`), not black, so the brand still feels present.
- Amber becomes the focus-ring colour in dark mode (contrast against dark surfaces is 9:1+).
- Question images and the logo's navy square sit on white/`card` surfaces and are never colour-inverted.
- PDFs and emails are always light.
- The theme can't be toggled during a timed test (R9).

---

## 13. Accessibility

Minimum **WCAG 2.2 AA** (R7). Checklist:

- [ ] Every text/background pair is in §3.5 or has been checked.
- [ ] Visible `:focus-visible` ring on every interactive element: 2 px `ring` + 2 px offset. Never `outline: none` without a replacement.
- [ ] Logical tab order; the exam screen supports **A–D** select, **← →** move, **M** mark, **Esc** closes sheets.
- [ ] Touch targets ≥ 44 × 44 px, ≥ 8 px apart.
- [ ] Page works at 200% zoom and at 320 px wide without horizontal scrolling (except display maths and data tables).
- [ ] Never disable pinch-zoom.
- [ ] Semantic HTML first: real `<button>`, `<a>`, `<label>`, `<fieldset>`/`<legend>` for option groups, landmarks (`header`, `nav`, `main`).
- [ ] Form errors linked via `aria-describedby` and summarised at the top on submit.
- [ ] Timer announcements via a polite live region at 10/5/2/1 min only.
- [ ] KaTeX output includes its MathML for screen readers (KaTeX's default `htmlAndMathml` output).
- [ ] All images have alt text; decorative ones have `alt=""`.
- [ ] `prefers-reduced-motion` respected (§7).
- [ ] No information by colour alone (R6).

---

## 14. Writing in the UI

The voice is a **calm, competent senior who's done this test**: clear, warm, direct. Never hype, never jokey under pressure.

| Do | Don't |
| --- | --- |
| "Your payment is being verified. This usually takes a few hours." | "Hang tight!! 🚀 We're on it!" |
| "Time's up. Your answers have been submitted." | "Oops! Time ran out!" |
| "We couldn't upload your screenshot. Check it's a JPG, PNG or WebP under 5 MB and try again." | "Upload failed (error 413)." |
| "Submit test" | "Finish" / "Done" / "OK" |
| "Mark for review" | "Bookmark" / "Save for later" |

- Sentence case everywhere ("Start mock exam", not "Start Mock Exam"), except proper nouns (IBA, Maths, English).
- Buttons say what happens, as a verb + noun ("Export PDF", "Approve payment").
- Numbers: scores as **"240 / 360"**, durations as **"2 h 45 min"**, dates as **"14 June 2027"**, times as **"3:40 pm"**, PKR as **"Rs 1,000"**.
- British/Pakistani spelling: colour, practise (verb), practice (noun), Maths.
- "Not affiliated with IBA Karachi" appears in the footer in `caption` / `muted-foreground`. Visible, not hidden.

---

## 15. Implementation: tokens in code

### 15.1 How the token layers connect

```mermaid
flowchart LR
    subgraph P[Primitives]
      p1[navy-700 #13315C]
      p2[amber-400 #F2A93B]
      p3[neutral-25 #F7F8FA]
    end
    subgraph S[Semantic: light / dark]
      s1[--primary]
      s2[--brand]
      s3[--background]
    end
    subgraph C[Components]
      c1[Button primary]
      c2[Marked palette cell]
      c3[Page canvas]
    end
    p1 --> s1 --> c1
    p2 --> s2 --> c2
    p3 --> s3 --> c3
```

### 15.2 `app/globals.css` (Tailwind v4 + shadcn/ui)

```css
@import "tailwindcss";
@import "tw-animate-css";

@custom-variant dark (&:where(.dark, .dark *));

/* ---------- Primitives (charts & illustrations only, R2) ---------- */
@theme {
  /* Remove Tailwind's default palette so only brand colours exist (R1) */
  --color-*: initial;
  --color-white: #FFFFFF;
  --color-black: #000000;

  --color-navy-50: #EEF2F8;  --color-navy-100: #D6E0EE; --color-navy-200: #AFC2DD;
  --color-navy-300: #7F9CC6; --color-navy-400: #4F74A8; --color-navy-500: #2C5288;
  --color-navy-600: #1E4273; --color-navy-700: #13315C; --color-navy-800: #0F2749;
  --color-navy-900: #0A1B33; --color-navy-950: #06101F;

  --color-amber-50: #FEF6E9;  --color-amber-100: #FDEBCB; --color-amber-200: #FAD79A;
  --color-amber-300: #F7C46A; --color-amber-400: #F2A93B; --color-amber-500: #E08F1A;
  --color-amber-600: #B87212; --color-amber-700: #8A5300; --color-amber-800: #6B4100;
  --color-amber-900: #4A2D00;

  --color-neutral-0: #FFFFFF;   --color-neutral-25: #F7F8FA;  --color-neutral-50: #F1F3F6;
  --color-neutral-100: #E4E8EE; --color-neutral-200: #CDD4DE; --color-neutral-300: #AAB4C3;
  --color-neutral-400: #8290A4; --color-neutral-500: #627085; --color-neutral-600: #4A5668;
  --color-neutral-700: #364152; --color-neutral-800: #222C3B; --color-neutral-900: #0E1A2B;

  /* Type scale */
  --text-display: 3rem;      --text-display--line-height: 3.5rem;   --text-display--letter-spacing: -0.02em; --text-display--font-weight: 800;
  --text-h1: 2.25rem;        --text-h1--line-height: 2.75rem;       --text-h1--letter-spacing: -0.02em;      --text-h1--font-weight: 700;
  --text-h2: 1.75rem;        --text-h2--line-height: 2.25rem;       --text-h2--letter-spacing: -0.01em;      --text-h2--font-weight: 700;
  --text-h3: 1.375rem;       --text-h3--line-height: 1.875rem;      --text-h3--letter-spacing: -0.01em;      --text-h3--font-weight: 600;
  --text-h4: 1.125rem;       --text-h4--line-height: 1.625rem;      --text-h4--font-weight: 600;
  --text-question: 1.125rem; --text-question--line-height: 1.875rem; --text-question--font-weight: 500;
  --text-passage: 1.0625rem; --text-passage--line-height: 1.75rem;
  --text-body: 1rem;         --text-body--line-height: 1.5rem;
  --text-body-sm: 0.875rem;  --text-body-sm--line-height: 1.25rem;
  --text-caption: 0.75rem;   --text-caption--line-height: 1rem;     --text-caption--letter-spacing: 0.01em;  --text-caption--font-weight: 500;
  --text-overline: 0.75rem;  --text-overline--line-height: 1rem;    --text-overline--letter-spacing: 0.08em; --text-overline--font-weight: 700;
  --text-button: 0.9375rem;  --text-button--line-height: 1.25rem;   --text-button--font-weight: 600;
  --text-micro: 0.6875rem;   --text-micro--line-height: 0.875rem;   --text-micro--font-weight: 600;
  /* Mobile sizes, used as `text-h1-m md:text-h1`: display-m 36/44, h1-m 30/38, h2-m 24/32, h3-m 20/28, question-m 17/28, passage-m 16/27 (see app/globals.css) */

  /* Radius */
  --radius-xs: 4px; --radius-sm: 6px; --radius-md: 10px; --radius-lg: 14px; --radius-xl: 20px;

  /* Elevation */
  --shadow-sm: 0 1px 2px rgb(14 26 43 / 0.06), 0 1px 3px rgb(14 26 43 / 0.06);
  --shadow-md: 0 4px 12px -2px rgb(14 26 43 / 0.10), 0 2px 4px -2px rgb(14 26 43 / 0.06);
  --shadow-lg: 0 16px 40px -12px rgb(19 49 92 / 0.28);

  /* Motion */
  --ease-out: cubic-bezier(0.2, 0, 0, 1);
  --ease-in: cubic-bezier(0.4, 0, 1, 1);

  /* Breakpoints (Tailwind defaults kept: sm 640, md 768, lg 1024, xl 1280, 2xl 1536 → override 2xl) */
  --breakpoint-2xl: 90rem;
}

/* ---------- Semantic tokens: light ---------- */
:root {
  --radius: 10px;
  --background: #F7F8FA;  --foreground: #0E1A2B;
  --card: #FFFFFF;        --card-foreground: #0E1A2B;
  --popover: #FFFFFF;     --popover-foreground: #0E1A2B;
  --primary: #13315C;     --primary-foreground: #FFFFFF;  --primary-hover: #0F2749;
  --secondary: #EEF2F8;   --secondary-foreground: #13315C;
  --muted: #F1F3F6;       --muted-foreground: #627085;
  --accent: #EEF2F8;      --accent-foreground: #13315C;
  --border: #E4E8EE;      --input: #CDD4DE;               --ring: #2C5288;
  --brand: #F2A93B;       --brand-foreground: #0E1A2B;
  --success: #17784F;     --success-soft: #E8F5EE;
  --danger: #C2362B;      --danger-soft: #FCECEA;
  --destructive: #C2362B; --destructive-foreground: #FFFFFF;
  --warning: #8A5300;     --warning-soft: #FEF6E9;
  --info: #2C5288;        --info-soft: #EEF2F8;
  --q-answered: #13315C;  --q-marked: #F2A93B;
  --timer-warn-bg: #FDEBCB; --timer-warn-fg: #6B4100;
  --chart-1: #2C5288; --chart-2: #F2A93B; --chart-3: #7F9CC6; --chart-4: #8A5300; --chart-5: #AAB4C3;
}

/* ---------- Semantic tokens: dark ---------- */
.dark {
  --background: #0A1322;  --foreground: #E8EDF4;
  --card: #101C2E;        --card-foreground: #E8EDF4;
  --popover: #16253B;     --popover-foreground: #E8EDF4;
  --primary: #4F74A8;     --primary-foreground: #FFFFFF;  --primary-hover: #2C5288;
  --secondary: #16253B;   --secondary-foreground: #D6E0EE;
  --muted: #16253B;       --muted-foreground: #9AA8BC;
  --accent: #1B2F4C;      --accent-foreground: #E8EDF4;
  --border: #24344C;      --input: #33465F;               --ring: #F2A93B;
  --brand: #F2A93B;       --brand-foreground: #0E1A2B;
  --success: #3FBF85;     --success-soft: #12301F;
  --danger: #F0776B;      --danger-soft: #3A1714;
  --destructive: #C2362B; --destructive-foreground: #FFFFFF;
  --warning: #F2A93B;     --warning-soft: #3A2A0E;
  --info: #7F9CC6;        --info-soft: #16253B;
  --q-answered: #4F74A8;  --q-marked: #F2A93B;
  --timer-warn-bg: #3A2A0E; --timer-warn-fg: #F2A93B;
  --chart-1: #7F9CC6; --chart-2: #F2A93B; --chart-3: #4F74A8; --chart-4: #F7C46A; --chart-5: #4A5668;
}

/* ---------- Expose semantic tokens as Tailwind utilities ---------- */
@theme inline {
  --font-sans: var(--font-jakarta), ui-sans-serif, system-ui, "Segoe UI", Roboto, sans-serif;

  --color-background: var(--background);   --color-foreground: var(--foreground);
  --color-card: var(--card);               --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);         --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);         --color-primary-foreground: var(--primary-foreground);
  --color-primary-hover: var(--primary-hover);
  --color-secondary: var(--secondary);     --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);             --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);           --color-accent-foreground: var(--accent-foreground);
  --color-border: var(--border);           --color-input: var(--input);   --color-ring: var(--ring);
  --color-brand: var(--brand);             --color-brand-foreground: var(--brand-foreground);
  --color-success: var(--success);         --color-success-soft: var(--success-soft);
  --color-danger: var(--danger);           --color-danger-soft: var(--danger-soft);
  --color-destructive: var(--destructive); --color-destructive-foreground: var(--destructive-foreground);
  --color-warning: var(--warning);         --color-warning-soft: var(--warning-soft);
  --color-info: var(--info);               --color-info-soft: var(--info-soft);
  --color-q-answered: var(--q-answered);   --color-q-marked: var(--q-marked);
  --color-timer-warn-bg: var(--timer-warn-bg); --color-timer-warn-fg: var(--timer-warn-fg);
  --color-chart-1: var(--chart-1); --color-chart-2: var(--chart-2); --color-chart-3: var(--chart-3);
  --color-chart-4: var(--chart-4); --color-chart-5: var(--chart-5);
}

@layer base {
  * { @apply border-border; }
  html { -webkit-text-size-adjust: 100%; }
  body { @apply bg-background text-foreground font-sans text-body antialiased; }
  :focus-visible { @apply outline-2 outline-offset-2 outline-ring; }
  .tabular { font-variant-numeric: tabular-nums; }
  .katex { font-size: 1.05em; }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
  }
}
```

### 15.3 Font loading (`app/fonts.ts`)

```ts
import { Plus_Jakarta_Sans } from "next/font/google";

export const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});
// app/layout.tsx → <html lang="en" className={jakarta.variable} suppressHydrationWarning>
```

### 15.4 Enforcement

- **No default palette:** `--color-*: initial` above means `bg-slate-500`, `text-gray-600` etc. simply don't exist.
- **Lint:** `eslint-plugin-tailwindcss` (or Tailwind v4's equivalent) with arbitrary values disallowed, plus a CI step that fails on raw hex outside `globals.css`, `lib/pdf/`, `lib/email/` and `components/charts/`:
  ```bash
  ! grep -rnE "#[0-9A-Fa-f]{3,8}\b" app components --include=*.tsx | grep -v "components/charts"
  ```
- **Variants:** components define their variants with `class-variance-authority` (shadcn's pattern) so variant names match this doc (`primary`, `secondary`, `ghost`, `destructive`, `brand`, `link`).
- **PDF & email:** `@react-pdf/renderer` and React Email can't read CSS variables, so they import the same values from a single `lib/design-tokens.ts` file that mirrors §3. That file and `globals.css` change together, in the same PR, with this doc.
- **Storybook-free catalogue:** a hidden `/admin/design` route renders every component in every state, light and dark, for visual review before each release.

---

## 16. Design review checklist

Run before merging any PR that touches UI.

- [ ] Tokens only: no raw hex, arbitrary values or default Tailwind colours (R1, R2)
- [ ] Checked at **360 px**, 768 px and 1280 px (R8)
- [ ] Checked in **light and dark** (R16)
- [ ] Loading, empty, error (and offline, if relevant) states exist (R14)
- [ ] One primary button per view; amber used at most once (R3)
- [ ] States readable without colour (R6)
- [ ] Keyboard-only walkthrough works, focus ring always visible (R7)
- [ ] Text sizes from the type scale; numbers tabular where they change
- [ ] Copy follows §14 (sentence case, verb buttons, no exclamation marks)
- [ ] Exam screen: nothing added that breaks R9
- [ ] If a token or rule changed: this doc, `globals.css` and `lib/design-tokens.ts` all updated in the same PR

---

*Whenever a token in this doc changes, update the values in [`styling/generate.mjs`](styling/generate.mjs) and run `node project/docs/styling/generate.mjs`, so the pictures never disagree with the tables.*
