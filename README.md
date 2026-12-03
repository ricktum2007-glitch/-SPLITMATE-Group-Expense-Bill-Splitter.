# SPLITMATE — Group Expense & Bill Splitter

> **Split Fair. Settle Easy.**

A local-first, privacy-focused group expense management and bill-splitting web application built with React, TypeScript, Tailwind CSS, and Recharts. Designed for friends, roommates, families, students, and travel groups to track shared expenses, compute exact individual balances, and settle outstanding debts in fewer transfers—all running directly in the browser with zero backend servers or external API calls.

**Live Demo:** [https://splitmate-group-expense-bill-splitt.vercel.app/](https://splitmate-group-expense-bill-splitt.vercel.app/)

---

## Key Features

### Financial Dashboard & Multi-Currency Overview
- Real-time summary cards for **Total Groups**, **Total Expenses**, **You Owe**, and **You're Owed**.
- Supports **INR (`₹`)**, **USD (`$`)**, **EUR (`€`)**, and **GBP (`£`)**—each group maintains its own independent currency, and dashboard totals are grouped by currency without mixing or auto-converting amounts.
- Displays active groups, the latest five expense activities, and a settlement overview with recently completed payments.
- Clean first-launch onboarding experience with an optional, removable **Sample Data Mode**.

### Group & Participant Management
- Create, edit, search, filter, sort, and delete expense groups with custom icons, descriptions, group types (`Trip`, `Roommates`, `Friends`, `Family`, `College`, `Event`, `Other`), and currencies.
- Add and edit group members with custom avatar colors and optional contact details (stored locally for reference).
- **Financial Record Protection:** Prevents removing members who have unsettled balances or are referenced in historical expenses or settlements, preserving ledger integrity.

### Expense Tracking & Exact Minor-Unit Splitting
- Record, inspect, edit, and delete shared expenses with a pre-save **Review & Confirm** breakdown step.
- Flexible participant selection per expense—supports partial group participation as well as cases where the **payer did not participate** in the expense.
- All monetary arithmetic uses **integer minor currency units** (e.g., paise/cents) with deterministic remainder distribution so individual shares always sum to the exact expense total and every group ledger stays zero-sum balanced.
- Full search and multi-filter support across groups, categories, payers, participants, date ranges, and amount ranges.

### Intelligent Simplified Settlement Engine
- Consolidates overlapping group debts into a practical set of direct **Payer → Receiver** payment instructions using a **deterministic greedy matching algorithm**.
- Every generated plan runs through an internal **6-point verification check** confirming every debtor is covered, every creditor receives their exact credit, no member overpays, and all simulated post-settlement balances equal zero.
- Supports **full** and **partial settlements** with local confirmation prompts, recording payments in settlement history without altering original expense records.

### Spending Analytics & Interactive Charts
- Powered by **Recharts**, calculated directly from locally stored transactions:
  - **Category-Wise Expense Donut Chart** (amounts and percentages)
  - **Monthly Spending Trend Area Chart**
  - **Group Spending Comparison Bar Chart**
  - **Individual Contribution Chart** (Total Paid vs. Expense Share)
- Filterable by group, currency scope, and preset or custom date ranges.

### Privacy-First LocalStorage, Themes & JSON Backups
- **100% Client-Side:** No backend, no external databases, no API keys, and no external network requests.
- Resilient LocalStorage persistence with graceful corruption recovery and referential integrity checks.
- **Light Mode & Dark Mode** with persistent theme preferences.
- **Export / Import JSON Backups** with full schema, unique ID, and relationship validation before restoring, plus a confirmed **Clear All Data** reset option.

---

## How the Simplified Settlement Algorithm Works

1. **Compute Net Balances:** For each member in a group, `Expense Balance = Total Paid − Total Share`, adjusted by completed and partial settlements (`Outstanding Balance`). Pending suggestions are never subtracted from balances.
2. **Partition & Sort:** Separate members into **Creditors** (positive balance) and **Debtors** (negative balance), sorted deterministically by outstanding amount descending.
3. **Greedy Matching:** Repeatedly match the largest remaining debtor with the largest remaining creditor for `min(debt, credit)`, reducing both balances until all reach zero.
4. **Verify:** Confirm internally that all simulated balances resolve to `0`, no debtor pays another debtor, no creditor pays another creditor, and total transfers match total outstanding debt. For `D` debtors and `C` creditors, transfer count is bounded between `max(D, C)` and `D + C − 1`.

**Example:**
- Balances: Rahul `+₹800`, Priya `+₹200`, Amit `-₹600`, Neha `-₹400`
- Simplified Plan (3 transfers, `₹1,000` total):
  1. Amit pays Rahul `₹600`
  2. Neha pays Rahul `₹200`
  3. Neha pays Priya `₹200`

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend Framework | React 19 + TypeScript |
| Build Tool | Vite |
| Styling | Tailwind CSS v4 |
| Icons | Lucide React |
| Data Visualization | Recharts |
| Persistence | Browser `localStorage` |

---

## Project Structure

```text
src/
├── components/
│   ├── charts/
│   │   └── ExpenseCharts.tsx        # Donut, trend, group comparison & contribution charts
│   ├── common/
│   │   ├── Avatar.tsx               # Member initials avatar
│   │   ├── ConfirmDialog.tsx        # Reusable destructive/confirmation dialog
│   │   ├── EmptyState.tsx           # Standardized empty states
│   │   ├── Modal.tsx                # Accessible modal wrapper
│   │   └── ToastContainer.tsx       # Action feedback notifications
│   ├── expenses/
│   │   ├── ExpenseDetailModal.tsx   # Per-expense share breakdown viewer
│   │   └── ExpenseFormModal.tsx     # Add/edit expense form with review step
│   ├── groups/
│   │   └── GroupFormModal.tsx       # Create/edit group modal
│   ├── layout/
│   │   └── AppLayout.tsx            # Collapsible desktop sidebar + mobile navigation
│   ├── members/
│   │   └── MemberFormModal.tsx      # Add/edit member modal
│   └── settlements/
│       └── SettleUpModal.tsx        # Full & partial local settlement confirmation
├── hooks/
│   └── useSplitmate.tsx             # Central React Context & LocalStorage sync
├── pages/
│   ├── Analytics.tsx                # Overall KPIs and Recharts visualizations
│   ├── Dashboard.tsx                # Multi-currency summary, active groups & activity
│   ├── Expenses.tsx                 # Global expense ledger with multi-filters
│   ├── GroupDetails.tsx             # Group overview, balances, history & settlements
│   ├── Groups.tsx                   # Group directory with search, filters & CRUD
│   ├── Settings.tsx                 # Profile, default currency, theme & JSON backup
│   └── Settlements.tsx              # Simplified payment plans & settlement history
├── services/
│   ├── balanceService.ts            # Minor-unit balance engine & removal guard
│   ├── sampleDataService.ts         # Optional demonstration dataset generator
│   ├── settlementService.ts         # Deterministic greedy settlement & 6-point verifier
│   └── storageService.ts            # LocalStorage persistence & JSON backup helper
├── types/
│   └── index.ts                     # Core TypeScript domain models & constants
├── utils/
│   ├── calculations.ts              # Exact minor-unit equal split calculator
│   ├── currency.ts                  # Currency formatting & minor-unit conversion
│   ├── dateUtils.ts                 # Date formatting & range filtering
│   └── validation.ts                # Form & JSON backup integrity validators
├── App.tsx
├── index.css
└── main.tsx
```

---

## LocalStorage Keys

All application state is stored locally in the browser under five namespaced keys:

- `splitmate_groups` — Expense groups and metadata
- `splitmate_members` — Group participants and display settings
- `splitmate_expenses` — Recorded expenses and per-member share maps
- `splitmate_settlements` — Completed and partial settlement history
- `splitmate_settings` — Default currency, theme (`light` / `dark`), and profile name

---

## Getting Started

### Prerequisites

- **Node.js** 18+ and **npm** (or **Bun**)

### Installation & Local Development

```bash
# 1. Clone the repository
git clone <your-repository-url>
cd splitmate

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

The application will be available at `http://localhost:3000`.

### Production Build & Type Check

```bash
# Type-check TypeScript
npm run lint

# Build production bundle
npm run build

# Preview production build locally
npm run preview
```

---

## Disclaimer

SPLITMATE is a local expense tracking and calculation tool. Marking a settlement as completed records the payment locally in your browser to update group balances and **does not transfer real money** or connect to any bank or payment processor.
