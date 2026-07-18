# Nexa — Brand Identity Guide  ·  v1.0

> **Tagline:** *Your business, fully in control — even offline.*
> **Category:** Offline-first POS & Business Operating System

Nexa is a premium, offline-first Point-of-Sale and business management platform for
**every kind of business** — markets, stores, restaurants, cafés, supermarkets, pharmacies,
warehouses, salons, boutiques, electronics shops, mini-markets and companies.

---

## 01 — The Mark: "The Signal N"

One continuous stroke — **commerce flowing without interruption**. The line travels from
ground to signal, ending in a live node: the moment of every sale. It never breaks,
because Nexa never stops selling.

**Geometry** (viewBox `0 0 36 36`)
- Stroke path: `M9 27 V12 C9 9.4 12.2 8.2 13.9 10.2 L22.1 25.8 C23.8 27.8 27 26.6 27 24 V9`
- Stroke: width `3.6`, `stroke-linecap: round`, no fill
- Node: circle `(27, 9)` r `2.6`, filled
- Halo ring: circle `(27, 9)` r `5`, stroke-width `1`, opacity `0.35`
- Mark gradient (userSpaceOnUse, `(7,29) → (29,7)`): `#2F6BFF` → 60% `#2F9BFF` → `#3FD8FF`

**The Badge**
- Rounded square, radius = **32% of size** (56px → 18px; 112px → 32px)
- Background `linear-gradient(150deg, #0E1830, #091020)`
- Border `1px solid rgba(90,150,255,0.28)`
- Shadow `0 10px 28px -8px rgba(47,107,255,.55)`, `inset 0 1px 0 rgba(255,255,255,.08)`
- Mark inside badge: **64% of badge size**, centered

In code this is the reusable `.nexa-badge` class (`css/styles.css`); set `--badge-size`
to scale it. It renders `assets/nexa-mark-gradient.svg` inside.

**Variants**
| Variant | Use |
|---------|-----|
| `nexa-mark-gradient.svg` | **Primary** — on Deep Navy or White |
| `nexa-mark-white.svg` | Mono white — dark backgrounds without gradient |
| `nexa-mark-navy.svg` | Mono `#0C1526` — light backgrounds, print |
| `nexa-badge.svg` | Full badge, self-contained — favicon / app icon |
| `icon-512.svg` | PWA icon (badge, 512) |
| `icon-maskable.svg` | PWA **maskable** icon (full-bleed, mark in safe zone) |
| `logo-full.svg` | Lockup (badge + wordmark) — invoices, marketing |

**Lockup:** badge + 16px gap + wordmark. "Nexa" in Space Grotesk Bold ~26px (at 56px badge),
letter-spacing `-0.01em`; tagline "POS & BUSINESS OS" Helvetica Bold ~11px, tracking `0.16em`,
uppercase, `#7D90B3` on dark / `#8790A3` on light.

**Rules**
- **Do:** use on Deep Navy or White · keep the node glowing cyan · gradient runs left-to-right, upward · pair badge + wordmark at 56px+
- **Don't:** rotate or break the stroke · recolor the node · outline the wordmark · place on busy imagery or mid-tone backgrounds
- **Clear space:** the height of the node's halo ring, all sides
- **Minimum size:** 24px badge · 16px bare mark

---

## 02 — Color

| Token | Hex | CSS var | Role |
|-------|-----|---------|------|
| Deep Navy | `#0C1526` | `--navy` | Primary brand, sidebar, dark surface |
| Midnight | `#16233F` | `--navy-2` | Gradient partner, elevated dark surface |
| Void | `#070D1A` | `--navy-3` | Hero gradient base, dark app background |
| Nexa Blue | `#2F6BFF` | `--blue` / `--primary` | Primary action, links, active nav |
| Sky | `#2F9BFF` | `--sky` | Gradient midpoint |
| Signal Cyan | `#3FD8FF` | `--cyan` / `--accent` | The node, accents, gradient end |
| Cloud | `#EEF1F6` | `--cloud` / `--bg` | App background (light) |
| White | `#FFFFFF` | `--white` | Surfaces (light) |

**Signal Gradient** — `linear-gradient(90deg, #2F6BFF, #2F9BFF, #3FD8FF)` (`--brand-grad`)
**Hero Gradient** — `radial-gradient(120% 140% at 15% 10%, #16233F, #0C1526 55%, #070D1A)` (`--hero-grad`)
**Brand glow** — `0 10px 28px -8px rgba(47,107,255,.55)` (`--glow`) — shadows are *blue*, never neutral grey.

**Functional status colors** (POS semantics, outside the core palette):
Success `#22C55E` · Warning `#FF8A3D` · Amber `#FFB23D` · Danger `#EF4444`.

Full dark-mode mapping lives in `css/styles.css` under `:root[data-theme="dark"]`.

---

## 03 — Typography

| Role | Face | Notes |
|------|------|-------|
| **Display** | **Space Grotesk Bold (700)** | Headlines, **numbers**, hero moments, wordmark |
| **Body** | **Helvetica** (Arial fallback) | Interface copy, receipts, reports |
| **Labels** | Helvetica Bold, tracked +8% | Uppercase micro-labels |
| **Arabic / Kurdish** | **Cairo** / Noto Kufi Arabic | Full RTL layout |

- CSS vars: `--font-display` (Space Grotesk), `--font` (Helvetica), `--font-rtl` (Cairo).
- `h1`–`h4` and `.mono` use the display face; `.mono` adds tabular figures so money columns align.
- Helvetica is a **system font**, so body type never degrades offline. Space Grotesk loads from
  Google Fonts when online and falls back to Helvetica offline.
- **RTL:** Arabic & Kurdish flip the interface to `dir="rtl"` with the Cairo stack
  (headings switch too). Toggle in **Settings → Appearance & Language**.

---

## 04 — Voice

| | |
|---|---|
| **Direct** | "Sign in." not "Please proceed to authenticate." Short verbs, no jargon — cashiers read at a glance. |
| **Dependable** | Calm confidence, never hype. We say "even offline" — a promise, stated plainly. |
| **Human** | We talk to shop owners, not enterprises. Warm, first-name, occasionally a wave 👋 — never a lecture. |

---

## 05 — UI Language

- **Radius:** 12 / 14 / 18 / 28 px (controls · default · cards · hero).
- **Shadows:** blue-tinted brand glow, not neutral drop shadows.
- **Cards** everywhere — stat cards, tables, charts, forms.
- **Touch-friendly** POS: large product cards, big quantity steppers, full-width charge button.
- Density rises for managers (tables, reports) and drops for cashiers (POS).
- Status is always color-coded: green = healthy, orange = attention, red = problem.

**Where the brand appears:** web-app icon · favicon · POS dashboard · thermal & A4 invoice
header · splash screen · login hero · social profile · business card — all driven by the same
assets and tokens, from a 24px badge to a printed A4 invoice.

---

*Nexa Brand Identity — v1.0 · July 2026*
