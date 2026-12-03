<div align="center">

# SPLITMATE — Group Expense & Bill Splitter

### *Split Fair. Settle Easy.*

A modern, privacy-first group expense management and bill-splitting web application built with **React**, **TypeScript**, **Tailwind CSS**, and **Recharts**—running 100% locally in the browser with an intelligent simplified debt settlement engine.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-356AE6?style=for-the-badge&logo=vercel&logoColor=white)](https://splitmate-group-expense-bill-splitt.vercel.app/)
[![React](https://img.shields.io/badge/React-19-14213D?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)

**[Open Live Application →](https://splitmate-group-expense-bill-splitt.vercel.app/)**

</div>

---

## Table of Contents

- [Overview](#overview)
- [Core Features](#core-features)
- [Simplified Settlement Algorithm](#simplified-settlement-algorithm)
- [Financial Accuracy & Data Integrity](#financial-accuracy--data-integrity)
- [Tech Stack](#tech-stack)
- [Project Architecture](#project-architecture)
- [LocalStorage Data Model](#localstorage-data-model)
- [Getting Started](#getting-started)
- [Deployment](#deployment)
- [Disclaimer](#disclaimer)

---

## Overview

**SPLITMATE** eliminates the confusion of manually tracking shared bills across trips, roommates, college groups, family outings, and events. Users can create multiple groups in independent currencies, select exactly who participated in every expense, inspect real-time individual balances, and settle outstanding debts with minimal direct transfers.

Everything runs **entirely inside the browser** using `localStorage`—no backend servers, no external databases, no accounts, and no third-party API calls.

---

## Core Features

### 1. Financial Dashboard
- **Live Summary Cards:** Tracks **Total Groups**, **Total Expenses**, **You Owe**, and **You're Owed**, automatically recalculating on every change.
- **Multi-Currency Grouping:** Supports **INR (`₹`)**, **USD (`$`)**, **EUR (`€`)**, and **GBP (`£`)**. Groups keep independent currencies and dashboard totals are grouped by currency without arbitrary conversion.
- **Recent Activity & Active Groups:** Displays the latest five shared expenses, active group balances, and a settlement overview.
- **Clean Onboarding:** Starts with an empty workspace on first launch, with an optional and easily removable **Sample Data Mode** to explore realistic scenarios.

### 2. Group & Member Management
- Create, edit, search, filter, sort, and delete groups with custom icons, descriptions, types (`Trip`, `Roommates`, `Friends`, `Family`, `College`, `Event`, `Other`), and currencies.
- Add and edit group participants with custom avatar colors and optional contact details (stored locally for reference).
- **Safe Member Removal Guard:** Blocks removing members who still have unsettled balances or appear in historical expenses/settlements so audit records are never corrupted.

### 3. Expense Recording & Equal Splitting
- Full CRUD workflow for shared expenses with a **Review & Confirm** breakdown step prior to saving.
- **Custom Participant Selection:** Choose any subset of group members per expense, including cases where the **payer did not participate** in the expense.
- **Edit Reversal:** Editing or deleting an expense cleanly recalculates all balances, charts, and settlement plans without double-counting.
- **Global & Group Expense Ledger:** Search and combine filters across group, category, payer, participant, date range, amount range, and sort order.

### 4. Intelligent Simplified Settlements
- Consolidates overlapping group IOUs into a clean list of direct **Payer → Receiver** instructions.
- Supports both **Full Settlements** and **Partial Settlements** with explicit confirmation dialogs.
- Maintains a filterable **Settlement History** log without mutating original expense records.

### 5. Interactive Spending Analytics
- Built with **Recharts**, derived exclusively from real locally stored records:
  - **Category-Wise Expense Donut Chart** (totals & percentage shares)
  - **Monthly Spending Trend Area Chart**
  - **Group Spending Comparison Bar Chart**
  - **Individual Contribution Chart** (Total Paid vs. Expense Share)
- Filterable by group, currency, and preset (`All Time`, `30 Days`, `90 Days`) or custom date ranges.

### 6. Themes, Persistence & Backup Management
- **Light Mode & Dark Mode** toggle persisted in `localStorage`.
- **JSON Export & Import:** Download complete local backups and restore them with full schema, unique-ID, and referential integrity validation before overwriting existing data.
- **Confirmed Data Reset:** Safely clear all browser data with explicit confirmation.
- **Fully Responsive:** Collapsible desktop sidebar, tablet-optimized grids, and compact mobile bottom navigation with slide-over drawer.

---

## Simplified Settlement Algorithm

SPLITMATE uses a **deterministic greedy matching algorithm** operating on integer minor currency units (paise/cents) to simplify group debts:

1. **Compute Net Balances:**
   $$\text{Expense Balance} = \text{Total Paid} - \text{Total Share}$$
   $$\text{Outstanding Balance} = \text{Expense Balance} + \text{Completed/Partial Settlement Adjustments}$$
2. **Partition & Deterministic Sort:** Split non-zero balances into **Creditors** (`> 0`) and **Debtors** (`< 0`), sorted descending by magnitude with deterministic tie-breaking.
3. **Greedy Matching:** Match the largest debtor with the largest creditor for $\min(\text{debt}, \text{credit})$, deduct from both, and repeat until all balances settle to zero.
4. **Internal 6-Point Verification:** Every plan is verified before display to guarantee:
   - Every debtor's balance is fully covered.
   - Every creditor receives their exact receivable.
   - Total transferred equals total outstanding debt.
   - No debtor overpays and no creditor over-receives.
   - No debtor-to-debtor, creditor-to-creditor, zero-value, or duplicate transfers exist.
   - Every member's final simulated balance equals `0`.

For `D` debtors and `C` creditors, transfer count is bounded between $\max(D, C)$ and $D + C - 1$.

### Worked Example

| Member | Net Balance |
| :--- | ---: |
| Rahul | `+₹800` |
| Priya | `+₹200` |
| Amit | `-₹600` |
| Neha | `-₹400` |

**Generated Simplified Plan (3 transfers · `₹1,000` total):**
1. **Amit** pays **Rahul** `₹600`
2. **Neha** pays **Rahul** `₹200`
3. **Neha** pays **Priya** `₹200`

---

## Financial Accuracy & Data Integrity

- **Integer Minor-Unit Arithmetic:** All splits, balances, and settlements are calculated in minor units (`₹1.00 = 100 paise`) to prevent floating-point rounding drift.
- **Deterministic Remainder Distribution:** Indivisible amounts (e.g., `₹100 ÷ 3`) distribute remaining minor units (`₹33.34`, `₹33.33`, `₹33.33`) deterministically so `sum(shares) === expense.amount`.
- **Zero-Sum Ledger Check:** Every group's net balances sum to `0`.
- **Pending vs. Settled Separation:** Pending settlement suggestions are recommendations and are never subtracted from member balances until explicitly marked settled.

---

## Tech Stack

| Category | Technology |
| :--- | :--- |
| **UI Framework** | React 19 |
| **Language** | TypeScript |
| **Styling** | Tailwind CSS v4 |
| **Charts** | Recharts |
| **Icons** | Lucide React |
| **Build Tool** | Vite 8 |
| **Storage** | Browser `localStorage` |
| **Hosting** | Vercel |

---

## Project Architecture

```text
src/
├── components/
│   ├── charts/
│   │   └── ExpenseCharts.tsx        # Category donut, monthly trend, group & member charts
│   ├── common/
│   │   ├── Avatar.tsx               # Initials-based member avatar
│   │   ├── ConfirmDialog.tsx        # Reusable confirmation modal
│   │   ├── EmptyState.tsx           # Contextual empty-state views
│   │   ├── Modal.tsx                # Accessible modal dialog
│   │   └── ToastContainer.tsx       # Toast notifications
│   ├── expenses/
│   │   ├── ExpenseDetailModal.tsx   # Per-expense breakdown viewer
│   │   └── ExpenseFormModal.tsx     # Expense creation/editing with confirmation step
│   ├── groups/
│   │   └── GroupFormModal.tsx       # Group creation/editing form
│   ├── layout/
│   │   └── AppLayout.tsx            # Desktop sidebar, top bar & mobile navigation
│   ├── members/
│   │   └── MemberFormModal.tsx      # Member creation/editing form
│   └── settlements/
│       └── SettleUpModal.tsx        # Full & partial local settlement confirmation
├── hooks/
│   └── useSplitmate.tsx             # Global state provider & LocalStorage synchronization
├── pages/
│   ├── Analytics.tsx                # KPI summary cards & Recharts dashboards
│   ├── Dashboard.tsx                # Financial overview, active groups & recent activity
│   ├── Expenses.tsx                 # Searchable & filterable cross-group expense ledger
│   ├── GroupDetails.tsx             # Group summary, members, expenses & settlements tabs
│   ├── Groups.tsx                   # Group directory with search, filter & CRUD actions
│   ├── Settings.tsx                 # Profile, currency, theme, sample data & JSON backup
│   └── Settlements.tsx              # Simplified settlement plans & completed history
├── services/
│   ├── balanceService.ts            # Minor-unit balance engine & member removal guard
│   ├── sampleDataService.ts         # Optional demonstration dataset generator
│   ├── settlementService.ts         # Deterministic greedy settlement & 6-point verifier
│   └── storageService.ts            # LocalStorage persistence, recovery & JSON export
├── types/
│   └── index.ts                     # Domain TypeScript interfaces & constants
├── utils/
│   ├── calculations.ts              # Exact minor-unit equal split utility
│   ├── currency.ts                  # Currency formatting & minor-unit helpers
│   ├── dateUtils.ts                 # Date formatting & range filtering helpers
│   └── validation.ts                # Input & JSON backup integrity validators
├── App.tsx
├── index.css
└── main.tsx
```

---

## LocalStorage Data Model

SPLITMATE persists all data locally under five namespaced keys with automatic corruption recovery and referential integrity checks:

| Key | Contents |
| :--- | :--- |
| `splitmate_groups` | Group definitions, icons, types, currencies, and member lists |
| `splitmate_members` | Participant profiles, avatar colors, and optional contact info |
| `splitmate_expenses` | Shared expenses, payers, participant lists, and exact share maps |
| `splitmate_settlements` | Completed and partial local settlement records |
| `splitmate_settings` | Default currency, theme (`light` / `dark`), and display name |

---

## Getting Started

### Prerequisites

- **Node.js** `18+`
- **npm** (or **Bun**)

### Run Locally

```bash
# 1. Clone the repository
git clone <your-repository-url>
cd splitmate

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

Open **`http://localhost:3000`** in your browser.

### Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Vite development server on port `3000` |
| `npm run build` | Builds the optimized production bundle into `dist/` |
| `npm run preview` | Previews the production build locally |
| `npm run lint` | Runs TypeScript static type-checking (`tsc --noEmit`) |

---

## Deployment

SPLITMATE is a static client-side Single Page Application and deploys directly to **Vercel**, Netlify, or GitHub Pages with zero environment variables required.

- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Live Production URL:** [https://splitmate-group-expense-bill-splitt.vercel.app/](https://splitmate-group-expense-bill-splitt.vercel.app/)

---

## Disclaimer

SPLITMATE is a local browser-based expense ledger and settlement calculator. Marking a settlement as completed records the transaction locally to update balances and **does not perform real financial transfers** or connect to any banking or payment service.
