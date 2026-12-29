# Asset Flow — Design System (`DESIGN.md`)

Single-panel personal asset management web app tracking **Shares**, **Fixed Deposits (FDs)**, **SIPs**, **Mutual Funds**, and other holdings across light and dark themes.

---

## 1. Color Palette (Source of Truth)

Exact tokens migrated from `AppColors`:

### Neutrals

| Token         | Hex       | Role                                          |
| ------------- | --------- | --------------------------------------------- |
| `black`       | `#000000` | Pure black (rare, high-contrast ink/overlays) |
| `neutral-900` | `#090B0C` | Dark canvas background                        |
| `neutral-850` | `#121418` | Dark elevated surface / card / sidebar        |
| `neutral-800` | `#23292E` | Dark secondary surface / input / hover        |
| `neutral-700` | `#2F3338` | Dark border / divider                         |
| `neutral-600` | `#474D54` | Dark strong border / muted icon               |
| `neutral-500` | `#646973` | Muted text (light & dark secondary captions)  |
| `neutral-400` | `#8E939D` | Secondary text on dark / placeholder          |
| `neutral-300` | `#C5C9CE` | Light strong border / disabled                |
| `neutral-200` | `#E7E9ED` | Light canvas secondary / border / divider     |
| `white`       | `#FFFFFF` | Light card surface / pure white ink           |

### Brand & Accents

| Family                      | Light Variant | Dark Variant | Semantic Role                                                          |
| --------------------------- | ------------- | ------------ | ---------------------------------------------------------------------- |
| **Primary** (Mint/Emerald)  | `#58F4A8`     | `#05CA98`    | Brand primary, positive returns, gains, active states, primary CTA     |
| **Secondary** (Violet)      | `#936BFF`     | `#5E2AE8`    | Mutual Funds / SIPs accent, secondary actions, chart series 2          |
| **Tertiary** (Coral/Red)    | `#FF7D85`     | `#F94B5F`    | Negative returns, losses, destructive actions, alerts                  |
| **Complimentary 1** (Blue)  | `#567FFE`     | `#1951F4`    | Shares / Equities accent, info states, links, chart series 3           |
| **Complimentary 2** (Amber) | `#FFEB7B`     | `#FFC631`    | Fixed Deposits (FDs) accent, pending/maturity warnings, chart series 4 |

> **Usage rule:** Use `*Dark` variants as text/accent fills on **light** backgrounds (better contrast), and `*Light` variants as accents/text/fills on **dark** backgrounds.

---

## 2. Semantic Theme Tokens (Light & Dark)

Use CSS custom properties with `.dark` class switching (compatible with `next-themes` or `data-theme`).

```css
:root {
  /* Surfaces */
  --bg-canvas: #e7e9ed; /* neutral-200 — subtle off-white canvas */
  --bg-surface: #ffffff; /* white — cards, modals, tables */
  --bg-surface-muted: #f4f5f7; /* light tint inside cards/rows */
  --bg-input: #ffffff;

  /* Borders */
  --border-subtle: #e7e9ed; /* neutral-200 */
  --border-default: #c5c9ce; /* neutral-300 */

  /* Typography */
  --text-primary: #090b0c; /* neutral-900 */
  --text-secondary: #474d54; /* neutral-600 */
  --text-muted: #646973; /* neutral-500 */
  --text-on-accent: #090b0c;

  /* Brand & Status (use dark shades on light surfaces) */
  --primary: #05ca98;
  --primary-soft: rgba(5, 202, 152, 0.12);
  --secondary: #5e2ae8;
  --secondary-soft: rgba(94, 42, 232, 0.1);
  --tertiary: #f94b5f;
  --tertiary-soft: rgba(249, 75, 95, 0.1);
  --comp-1: #1951f4;
  --comp-1-soft: rgba(25, 81, 244, 0.1);
  --comp-2: #ffc631;
  --comp-2-soft: rgba(255, 198, 49, 0.18);

  /* Elevation */
  --shadow-card:
    0 1px 2px rgba(9, 11, 12, 0.06), 0 4px 16px rgba(9, 11, 12, 0.04);
  --shadow-popover: 0 12px 32px rgba(9, 11, 12, 0.12);
}

.dark {
  /* Surfaces */
  --bg-canvas: #090b0c; /* neutral-900 */
  --bg-surface: #121418; /* neutral-850 */
  --bg-surface-muted: #23292e; /* neutral-800 */
  --bg-input: #23292e; /* neutral-800 */

  /* Borders */
  --border-subtle: #23292e; /* neutral-800 */
  --border-default: #2f3338; /* neutral-700 */

  /* Typography */
  --text-primary: #ffffff; /* white */
  --text-secondary: #c5c9ce; /* neutral-300 */
  --text-muted: #8e939d; /* neutral-400 */
  --text-on-accent: #090b0c;

  /* Brand & Status (use light shades on dark surfaces) */
  --primary: #58f4a8;
  --primary-soft: rgba(88, 244, 168, 0.14);
  --secondary: #936bff;
  --secondary-soft: rgba(147, 107, 255, 0.16);
  --tertiary: #ff7d85;
  --tertiary-soft: rgba(255, 125, 133, 0.14);
  --comp-1: #567ffe;
  --comp-1-soft: rgba(86, 127, 254, 0.16);
  --comp-2: #ffeb7b;
  --comp-2-soft: rgba(255, 235, 123, 0.14);

  /* Elevation (rely on borders over heavy shadows) */
  --shadow-card: 0 0 0 1px #23292e;
  --shadow-popover: 0 16px 40px rgba(0, 0, 0, 0.55);
}
```

### Asset Class Color Mapping

Consistent across charts, category pills, icons, and breakdown bars:

- **Shares / Equities** → `Complimentary 1` (`#1951F4` light / `#567FFE` dark)
- **Mutual Funds** → `Secondary` (`#5E2AE8` light / `#936BFF` dark)
- **SIPs** → `Primary` (`#05CA98` light / `#58F4A8` dark)
- **Fixed Deposits (FDs)** → `Complimentary 2` (`#FFC631` light / `#FFEB7B` dark)
- **Liabilities / Loss / Exits** → `Tertiary` (`#F94B5F` light / `#FF7D85` dark)
- **Profit / Gain / Positive Delta** → `Primary` (`#05CA98` light / `#58F4A8` dark)

> **Contrast note:** Text rendered directly on `#58F4A8` or `#FFEB7B` / `#FFC631` buttons/badges must use `#090B0C` (dark ink), never white.

---

## 3. Typography

Both local fonts live in `/public/fonts`:

- **Display / Headings:** `public/fonts/Telegraf.otf` (`--font-telegraf`)
- **Body / UI / Financial Figures:** `public/fonts/SF-Pro-Display.otf` (`--font-sf-pro`)

```css
@font-face {
  font-family: "Telegraf";
  src: url("/fonts/Telegraf.otf") format("opentype");
  font-display: swap;
}

@font-face {
  font-family: "SF Pro Display";
  src: url("/fonts/SF-Pro-Display.otf") format("opentype");
  font-display: swap;
}

:root {
  --font-display: "Telegraf", system-ui, sans-serif;
  --font-sans:
    "SF Pro Display", -apple-system, BlinkMacSystemFont, system-ui, sans-serif;
}
```

### Type Scale (Responsive with `clamp`)

| Role                 | Font             | Size                               | Weight | Line Height | Tracking   |
| -------------------- | ---------------- | ---------------------------------- | ------ | ----------- | ---------- |
| Net Worth Hero       | `Telegraf`       | `clamp(2rem, 4vw, 3rem)`           | 700    | 1.1         | `-0.03em`  |
| Page Title (H1)      | `Telegraf`       | `clamp(1.5rem, 2.5vw, 2rem)`       | 600    | 1.2         | `-0.02em`  |
| Section Heading (H2) | `Telegraf`       | `clamp(1.125rem, 1.5vw, 1.375rem)` | 600    | 1.25        | `-0.015em` |
| Card Title (H3)      | `Telegraf`       | `1rem`                             | 600    | 1.3         | `-0.01em`  |
| KPI Value            | `SF Pro Display` | `clamp(1.25rem, 2vw, 1.5rem)`      | 600    | 1.2         | `-0.01em`  |
| Body                 | `SF Pro Display` | `0.9375rem` (15px)                 | 400    | 1.5         | `0`        |
| Table Cell / Control | `SF Pro Display` | `0.875rem` (14px)                  | 500    | 1.4         | `0`        |
| Caption / Label      | `SF Pro Display` | `0.75rem` (12px)                   | 500    | 1.35        | `0.01em`   |

**Financial numbers rule:** Apply `font-variant-numeric: tabular-nums lining-nums;` on all currency values, percentages, quantities, NAVs, and table numeric columns so digits align vertically.

---

## 4. Responsive Design System

Mobile-first layout designed to work seamlessly from `360px` phones to `1440px+` widescreens.

### Breakpoints (Tailwind defaults)

| Name   | Width       | Target        | Navigation                                                  |
| ------ | ----------- | ------------- | ----------------------------------------------------------- |
| `base` | `< 640px`   | Mobile phones | Sticky top bar + fixed bottom nav bar (max 5 items)         |
| `sm`   | `>= 640px`  | Large phones  | Sticky top bar + bottom nav bar                             |
| `md`   | `>= 768px`  | Tablets       | Compact top bar or collapsible icon rail (`72px`)           |
| `lg`   | `>= 1024px` | Laptops       | Fixed left sidebar (`240px`) + fluid main panel             |
| `xl`   | `>= 1280px` | Desktop       | Fixed left sidebar (`256px`) + max-width content (`1400px`) |
| `2xl`  | `>= 1536px` | Wide screens  | Centered shell (`max-w-[1440px]`) with generous margins     |

### Layout Rules by Breakpoint

- **Single-Panel Dashboard Shell**
  - Mobile (`< lg`): Single column stack, `px-4 py-4 pb-24` (bottom clearance for nav bar).
  - Tablet (`md`): 2-column KPI grid, full-width chart, scrollable/stacked holdings list, `px-6`.
  - Desktop (`>= lg`): Persistent sidebar + top utility bar (search, theme toggle, `+ Add Asset` CTA) + main grid, `px-8 py-6`.

- **KPI Summary Cards (Net Worth, Invested, Returns, Upcoming SIP/FD)**
  - `base`: `grid-cols-1` (Net Worth full width) or `grid-cols-2` for compact secondary metrics.
  - `md`: `grid-cols-2 gap-4`
  - `xl`: `grid-cols-4 gap-5`

- **Charts & Allocation Section**
  - `base` / `md`: Stacked (`Portfolio Growth` chart full width, then `Allocation Breakdown` donut/list).
  - `lg`+: 12-column grid — `col-span-8` growth chart, `col-span-4` allocation breakdown.

- **Holdings Table (Shares, FDs, SIPs, Mutual Funds)**
  - `base` (`< md`): Switch to **stacked holding cards** (name + type pill, value + P&L right-aligned, subtle meta row below). Avoid horizontal scrolling tables on phones.
  - `md` (`768px–1023px`): Compact horizontal table hiding secondary columns (e.g. avg buy price, folio/bank).
  - `lg`+: Full data table with sticky header, sortable columns, inline quick actions, tabular numbers.

- **Add / Edit Asset Form**
  - `base` (`< md`): Full-height bottom sheet / drawer (`rounded-t-2xl`), single-column fields, sticky bottom submit bar.
  - `md`+: Centered modal (`max-w-lg`, `rounded-2xl`), 2-column field pairs for compact numeric inputs (e.g. Quantity + Buy Price, Rate + Tenure).

- **Touch Targets & Safe Areas**
  - Minimum interactive hit target: `44px x 44px` on touch devices.
  - Respect bottom safe area: `padding-bottom: env(safe-area-inset-bottom)`.
  - Prevent iOS input zoom: keep form inputs `>= 16px` on `< md`.

---

## 5. Spacing, Radius & Elevation

- **Spacing unit:** `4px` base (`gap-2` = 8px, `gap-4` = 16px, `gap-6` = 24px).
- **Card padding:** `16px` (`p-4`) mobile, `20px–24px` (`md:p-5 lg:p-6`) desktop.
- **Section gap:** `20px` mobile, `24px–32px` desktop.
- **Border radius:**
  - Inputs & buttons: `10px` (`rounded-[10px]`)
  - Cards & panels: `16px` (`rounded-2xl`)
  - Modals & bottom sheets: `20px` (`rounded-[20px]`)
  - Status pills, asset badges, filter chips: `9999px` (`rounded-full`)
- **Borders:** Prefer `1px solid var(--border-subtle)` on cards in dark mode rather than drop shadows.

---

## 6. Core Component Guidelines

- **Buttons**
  - _Primary:_ Solid `--primary` fill, `--text-on-accent` (`#090B0C`) text, hover slight brightness shift.
  - _Secondary:_ `--bg-surface-muted` fill, `1px solid var(--border-default)`, `--text-primary` text.
  - _Ghost:_ Transparent fill, hover `--bg-surface-muted`.
  - _Destructive:_ `--tertiary-soft` fill, `--tertiary` text (or solid `--tertiary` on confirm).
- **Asset Category Pills**
  - Soft tinted background (`--*-soft`) + matching strong foreground color + compact icon.
- **Return Delta Chips**
  - Positive: `--primary-soft` bg, `--primary` text, upward arrow icon (`+12.4%`).
  - Negative: `--tertiary-soft` bg, `--tertiary` text, downward arrow icon (`-3.1%`).
- **Theme Toggle**
  - Accessible icon button in header (mobile) and sidebar/topbar (desktop) toggling Light ↔ Dark smoothly (`transition-colors duration-200`).
- **Focus States**
  - Visible keyboard ring: `2px solid var(--primary)` with `2px` offset.

---

## 7. Motion & Accessibility

- Keep motion crisp and functional: `300ms–400ms cubic-bezier(0.2, 0, 0, 1)` for hovers, drawers, tabs, and theme switches.
- Honor `prefers-reduced-motion: reduce` (disable non-essential chart/entry animations).
- Maintain WCAG AA contrast (`>= 4.5:1` for body text, `>= 3:1` for large headings/UI icons) in both light and dark modes.
- Never rely on color alone for gain/loss — always pair with `+`/`-` sign and directional arrow.
- Provide clear empty states per asset category (e.g., "No FDs added yet — track maturity dates and interest").
