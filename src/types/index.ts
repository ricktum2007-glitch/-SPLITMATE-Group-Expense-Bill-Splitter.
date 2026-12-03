export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';

export type GroupType =
  | 'Trip'
  | 'Roommates'
  | 'Friends'
  | 'Family'
  | 'College'
  | 'Event'
  | 'Other';

export type ExpenseCategory =
  | 'Food & Dining'
  | 'Groceries'
  | 'Transportation'
  | 'Accommodation'
  | 'Shopping'
  | 'Entertainment'
  | 'Utilities'
  | 'Rent'
  | 'Travel'
  | 'Medical'
  | 'Education'
  | 'Other';

export type SplitType = 'equal';

export type SettlementStatus = 'pending' | 'partial' | 'completed';

export type ThemeMode = 'light' | 'dark';

export type NavSection =
  | 'dashboard'
  | 'groups'
  | 'group-details'
  | 'expenses'
  | 'settlements'
  | 'analytics'
  | 'settings';

export interface Group {
  id: string;
  name: string;
  description: string;
  type: GroupType;
  icon: string;
  currency: CurrencyCode;
  memberIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Member {
  id: string;
  groupId: string;
  name: string;
  email?: string;
  phone?: string;
  color: string;
  isCurrentUser?: boolean;
  createdAt: string;
}

export interface Expense {
  id: string;
  groupId: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  paidBy: string;
  participantIds: string[];
  splitType: SplitType;
  shares: Record<string, number>;
  date: string; // YYYY-MM-DD
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Settlement {
  id: string;
  groupId: string;
  fromMemberId: string;
  toMemberId: string;
  amount: number; // original suggested or agreed settlement amount
  status: SettlementStatus;
  paidAmount: number; // actual amount paid in this settlement record
  createdAt: string;
  settledAt?: string;
  note?: string;
}

export interface AppSettings {
  defaultCurrency: CurrencyCode;
  theme: ThemeMode;
  currentUserName: string;
  hasCompletedOnboarding?: boolean;
  isSampleData?: boolean;
}

export interface SplitmateBackup {
  version: number;
  exportedAt: string;
  groups: Group[];
  members: Member[];
  expenses: Expense[];
  settlements: Settlement[];
  settings: AppSettings;
}

export interface MemberBalance {
  memberId: string;
  memberName: string;
  memberColor: string;
  isCurrentUser: boolean;
  totalPaidMinor: number;
  totalShareMinor: number;
  expenseBalanceMinor: number; // totalPaid - totalShare (before settlements)
  settlementAdjustmentMinor: number; // +paidOut as debtor, -received as creditor
  outstandingBalanceMinor: number; // expenseBalance + settlementAdjustment
  totalPaid: number;
  totalShare: number;
  expenseBalance: number;
  outstandingBalance: number;
  status: 'owes' | 'owed' | 'settled';
  expenseCount: number;
  settlementCount: number;
}

export interface SuggestedSettlement {
  id: string; // deterministic key: `${groupId}:${fromMemberId}:${toMemberId}`
  groupId: string;
  fromMemberId: string;
  toMemberId: string;
  amountMinor: number;
  amount: number;
}

export interface SettlementPlanResult {
  groupId: string;
  transfers: SuggestedSettlement[];
  verified: boolean;
  verificationError?: string;
  totalToSettleMinor: number;
  totalToSettle: number;
  transferCount: number;
  debtorCount: number;
  creditorCount: number;
  settledCount: number;
  minPossibleTransfers: number;
  upperBoundTransfers: number;
  sumOfBalancesMinor: number;
}

export interface CurrencyTotals {
  currency: CurrencyCode;
  totalExpensesMinor: number;
  totalExpenses: number;
  youOweMinor: number;
  youOwe: number;
  youAreOwedMinor: number;
  youAreOwed: number;
  outstandingDebtMinor: number;
  outstandingDebt: number;
  groupCount: number;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string;
}

export const GROUP_TYPES: GroupType[] = [
  'Trip',
  'Roommates',
  'Friends',
  'Family',
  'College',
  'Event',
  'Other',
];

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Food & Dining',
  'Groceries',
  'Transportation',
  'Accommodation',
  'Shopping',
  'Entertainment',
  'Utilities',
  'Rent',
  'Travel',
  'Medical',
  'Education',
  'Other',
];

export const GROUP_ICONS: string[] = [
  '✈️',
  '🏠',
  '🍽️',
  '🎉',
  '🏖️',
  '🎓',
  '👨‍👩‍👧‍👦',
  '🚗',
  '🏕️',
  '🛒',
  '🎬',
  '💼',
];

export const MEMBER_COLORS: string[] = [
  '#356AE6',
  '#16A36A',
  '#D97706',
  '#7C3AED',
  '#DB2777',
  '#0891B2',
  '#DC2626',
  '#4F46E5',
  '#0D9488',
  '#EA580C',
];

export const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  'Food & Dining': '#356AE6',
  Groceries: '#16A36A',
  Transportation: '#D97706',
  Accommodation: '#7C3AED',
  Shopping: '#DB2777',
  Entertainment: '#0891B2',
  Utilities: '#0D9488',
  Rent: '#14213D',
  Travel: '#4F46E5',
  Medical: '#DC2626',
  Education: '#EA580C',
  Other: '#64748B',
};
