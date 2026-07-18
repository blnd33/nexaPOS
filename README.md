# Nexa — Offline-First POS & Business OS

**Your business, fully in control — even offline.**

Nexa is a complete, installable **Progressive Web App** point-of-sale and business
management system that runs 100% in the browser and keeps working with **no internet**.
It is built for every kind of business: markets, stores, restaurants, cafés, supermarkets,
pharmacies, warehouses, salons, boutiques, electronics shops and companies.

There is **no build step and no backend** — open `index.html` and it runs.

---

## 📲 App icon (when installed / released)

Nexa is a **PWA** — no Flutter, no native shell. When a user taps **Install app** /
**Add to Home Screen**, the home-screen/taskbar icon is the **Nexa "Signal N"** mark. Real
**PNG** icons are shipped (`assets/icon-192.png`, `icon-512.png`, `icon-maskable.png`,
`apple-touch-icon.png`, `favicon-16/32.png`) alongside the SVGs, because iOS Safari and some
Android/desktop installers ignore SVG icons and would otherwise fall back to a generic letter.
The manifest lists PNG `any` + `maskable`; `index.html` sets the apple-touch + favicon PNGs.

To regenerate them from the SVG marks: `sharp` (or any SVG→PNG tool) at 192/512/180/32/16.

## ▶️ Run it

Any static file server works. For example:

```bash
# from this folder
npx serve .
#   or
python -m http.server 5599
```

Then open the URL (e.g. `http://localhost:5599`). On first launch Nexa seeds a full
demo store (products, sales, customers, suppliers, expenses, users).

> Opening `index.html` directly with `file://` also runs the UI, but service-worker
> offline caching and “Install app” only activate over `http(s)://`.

**Demo login PINs** — Owner: `1234` · Manager: `2222` · Cashier: `3333`
(any listed user; PIN field is optional in the demo).

---

## 📦 What’s inside

```
full-pos/
├── index.html                # App shell + splash
├── manifest.webmanifest      # PWA install metadata
├── service-worker.js         # Offline caching (cache-first shell)
├── BRAND.md                  # Brand identity guide ("Signal N" v1.0)
├── assets/                   # Signal N marks (SVG) + PNG app icons
│                             #   (192/512/maskable/apple-touch/favicons)
├── css/
│   └── styles.css            # Full design system (tokens, light/dark, RTL)
└── js/
    ├── db.js                 # IndexedDB wrapper (all business data, local)
    ├── ui.js                 # Formatting, toasts, modals, SVG charts
    ├── seed.js               # First-run demo data
    ├── views-core.js         # Dashboard · POS · Products
    ├── views-ops.js          # Inventory · Barcode · Expenses · Customers · Suppliers
    ├── views-finance.js      # Financial Center · Reports · Invoices
    ├── views-admin.js        # Users & Roles · Settings · Backup · Offline
    └── app.js                # Store analytics · router · auth · chrome
```

---

## 🧩 Modules

- **Dashboard** — today’s sales, net profit, expenses, cash drawer, orders, top products,
  low-stock alerts, recent sales, best cashier, inventory value, P&L summary, 7-day chart.
- **POS Checkout** — product search & barcode scan, categories, cart, quantity, amount/percent
  discounts, below-wholesale warning, cash/card/split/on-account payment, hold orders,
  customer select, receipt print, offline invoice save.
- **Products** — full CRUD, category, barcode, SKU, cost/sell/wholesale price, min-stock,
  unit, supplier, status, emoji thumbnails, categories manager.
- **Barcode** — scanner test (keyboard-wedge), code generator, printable label sheet.
- **Inventory** — stock in/out, adjustments, damaged/expired reasons, movement history,
  valuation (cost & retail), low-stock tracking.
- **Financial Center** — P&L statement, gross/net profit, payment-method breakdown,
  cash-drawer, receivables (customer debt) & payables (supplier debt), monthly cash flow.
- **Expenses** — categorized expenses, payment method, recurring flag, category report.
- **Customers / Suppliers** — profiles, balances, debt collection & payments, history, points.
- **Purchases** — record buying stock from a supplier (on account or paid): increases stock,
  logs a stock-in movement, updates the product's latest cost, and adds to payables. Purchase
  history lives on the Suppliers screen; gated to roles with inventory access.
- **Invoices** — searchable invoice log, thermal-style receipt preview, print, and **refunds**:
  pick items/quantities from a past sale to return; stock is restocked, a refund receipt prints,
  on-account balances are reduced, and refunds net into revenue/profit while never inflating order
  counts. Partial and repeat refunds are capped at what's left un-refunded.
- **Reports** — **date-range filtered** (see below): sales by day/month, product & category,
  cashier performance, profit vs expenses, best sellers / slow movers, CSV export, print-to-PDF.
- **Users & Permissions** — Super Admin, Admin, Manager, Cashier, Accountant, Inventory Staff.
  **Roles are enforced, not decorative:** each role only sees the modules it may open, direct-URL
  access to other modules is blocked with a "No access" screen, users land on their first
  permitted module at login, and Cashiers get a read-only product catalog. The access map lives
  in `ACCESS`/`READONLY` in `js/app.js` (`App.can()` / `App.canEdit()`).
- **Settings** — store info, **currency (USD / IQD)**, tax, receipt/printer, theme,
  **language (EN/AR/KU + RTL)**.
- **Backup & Restore** — full JSON export/import, reset, auto-backup toggle.
- **Offline Status** — connection, service-worker state, IndexedDB usage, install button.

---

## 🌐 Languages (English / Arabic)

Switch language in **Settings → Appearance & Language**. **Arabic** renders the interface
in full **RTL** with Arabic text (Cairo font); **English** is the default. Kurdish flips to
RTL layout but its text translation is a later pass.

Translation is a DOM layer (`js/i18n.js`): English templates stay the single source of truth,
and when Arabic is active the rendered UI is translated by exact text-node match — so dynamic
values (customer names, money, dates) are never altered. A `MutationObserver` also translates
in-place re-renders (POS cart, modals, toasts). Add a language by adding a dictionary to `I18N`.

## 📅 Report date ranges

Every report is filtered by a date range, chosen from one-tap presets — **Today, Yesterday,
Last 7 days, Last 30 days, This month, Last month, This year, All time** — or a **custom
From → To** range. The filter drives *all four tabs* (Sales, Products, Cashiers, Profit &
Expenses) and the CSV export.

- **Inclusive of both end days** — the range runs from `00:00:00.000` on the start date to
  `23:59:59.999` on the end date, so nothing is lost at the edges.
- **Adaptive grouping** — ranges over ~2 months group by **month** (so "This year" shows 12 rows,
  not 365); shorter ranges group by **day**. The summary line states which.
- **Custom dates entered backwards are swapped** automatically instead of returning nothing.
- **CSV export follows the range**, and the filename records it
  (`nexa-sales-2026-07-11_to_2026-07-17.csv`).
- Empty ranges show a proper empty state rather than blank panels.

> **All dates are local-time.** Day bucketing uses the store's own timezone, not UTC — otherwise
> a 01:00 sale in Baghdad (UTC+3) would be reported under the previous day.

## 🖨️ One-tap checkout & auto-printing

The POS is built for speed: pick items, tap **Charge** — the sale is saved and the receipt
goes **straight to the printer**. There is no payment dialog and no receipt preview.

- **Payment method** is chosen with the compact chips in the cart (**Cash** by default, plus
  Card / Split / Account). It resets to Cash after every sale. Tap Charge and you're done.
- Only the receipt prints — the app UI is excluded — formatted for a **72mm thermal roll**.
- Charge is guarded against double-taps, so hammering it can't create duplicate sales.

### Printing with no dialog at all
Browsers always show the OS print dialog unless the browser is launched in kiosk-printing
mode. To make receipts print **completely silently**, start the browser once with:

```bash
# Chrome / Edge / Brave — prints to the default printer with no dialog
chrome.exe --kiosk-printing --app=http://localhost:5599
```

Set your thermal printer as the system default. Without this flag everything still works —
the print dialog just appears pre-filled, and you press Enter.

Viewing an **old** receipt from **Invoices** still opens a preview with a manual Print button.

## 💱 Currency — Dollar & Iraqi Dinar

Nexa sells in **US Dollar (`$`)** or **Iraqi Dinar (`د.ع`)**. Switch in
**Settings → Currency**.

- **The dinar is a first-class currency, not a relabelled dollar.** IQD is formatted with
  **no decimals** (`1,500 د.ع`), because the dinar isn't traded in fractions.
- **Switching converts your data.** Changing currency would otherwise leave a `$0.75` item
  reading `1 د.ع`. Nexa asks first and re-prices **everything** at your rate — products,
  invoice history and line items, expenses, customer & supplier debts, payments and the cash
  drawer — so reports and books stay consistent. Choose **Switch only** if your prices are
  already entered in the target currency.
- **Exchange rate** is editable (default `1 USD = 1,320 د.ع`, the Central Bank of Iraq
  official rate). Conversion is lossless round-trip at a clean rate.
- **Cashier-friendly:** price fields step by `250`, and checkout shows real dinar note keys —
  **250 / 500 / 1,000 / 5,000 / 10,000 / 25,000 / 50,000** — that accumulate as notes are handed
  over, with change calculated live.

Adding another currency is a single entry in the `CURRENCIES` map in `js/ui.js`
(symbol, position, decimals, input step, note denominations).

## 📡 How it works offline

| Layer | Technology |
|-------|-----------|
| Instant load without internet | **Service Worker** caches the whole app shell |
| All business data | **IndexedDB** (products, sales, invoices, customers, …) |
| Receipts | Printed directly from the browser (thermal / A4) |
| Barcodes | USB/Bluetooth scanners as keyboard input |
| Safety | Local JSON backup & restore |
| Future | Optional cloud sync — but the core is **offline-first** |

The app never blocks a sale because of a network problem. When the connection drops it
switches to **Offline mode** and keeps selling; when it returns, optional sync can run.

---

## 🎨 Design

Brand tokens, light/dark themes and RTL are all in `css/styles.css`; the identity is
documented in [`BRAND.md`](BRAND.md).

**Nexa "Signal N" identity v1.0** — the logo is one continuous monoline stroke ending in a
glowing cyan node, set in a dark rounded-square badge (the reusable `.nexa-badge` class).
Colors: Deep Navy `#0C1526`, Midnight `#16233F`, Nexa Blue `#2F6BFF`, Sky `#2F9BFF`,
Signal Cyan `#3FD8FF`, Cloud `#EEF1F6`, with green/orange/red status accents.
Signal gradient: `90deg, #2F6BFF → #2F9BFF → #3FD8FF`. Fonts: **Space Grotesk** (display,
headings & numbers) + **Helvetica** (body), Cairo/Noto Kufi Arabic for Arabic & Kurdish.

---

## 🔧 Tech notes

- Zero dependencies, zero build — vanilla JS + IndexedDB + Service Worker.
- Helvetica (body) is a system font, so body type never degrades offline. Space Grotesk (display)
  loads from Google Fonts when online and falls back to Helvetica offline; self-host the WOFF2
  file for a pixel-identical fully-offline experience.
- Tested in the browser: login → POS sale → stock decrement → receipt → reports all verified.
#   n e x a P O S  
 