import {
  CurrencyCode,
  CurrencyTotals,
  Expense,
  ExpenseCategory,
  Group,
  Member,
  MemberBalance,
  Settlement,
} from '../types';
import { fromMinorUnits, toMinorUnits } from '../utils/currency';

export interface GroupSummaryMetrics {
  groupId: string;
  currency: CurrencyCode;
  totalExpensesMinor: number;
  totalExpenses: number;
  transactionCount: number;
  participantCount: number;
  averageExpenseMinor: number;
  averageExpense: number;
  highestExpense: Expense | null;
  mostExpensiveCategory: { category: ExpenseCategory; amountMinor: number; amount: number } | null;
  latestActivityDate: string | null;
  currentUserBalanceMinor: number;
  currentUserBalance: number;
  totalOutstandingDebtMinor: number;
  totalOutstandingDebt: number;
  sumOfBalancesMinor: number;
  isZeroSumValid: boolean;
}

/**
 * Calculates exact individual member balances for a single group using integer minor units.
 *
 * Financial accounting separation:
 * 1. Expense Balance = Total Paid - Total Share (derived strictly from group expenses)
 * 2. Settlement Adjustment = +PaidOut (as debtor) - Received (as creditor) from completed/partial settlements only
 * 3. Outstanding Balance = Expense Balance + Settlement Adjustment
 *
 * Pending settlement suggestions are NEVER subtracted from balances.
 */
export function calculateGroupBalances(
  group: Group,
  allMembers: Member[],
  allExpenses: Expense[],
  allSettlements: Settlement[]
): MemberBalance[] {
  const currency = group.currency;
  const groupMembers = allMembers.filter((m) => m.groupId === group.id);
  const groupExpenses = allExpenses.filter((e) => e.groupId === group.id);
  const groupSettlements = allSettlements.filter(
    (s) =>
      s.groupId === group.id &&
      (s.status === 'completed' || s.status === 'partial') &&
      s.paidAmount > 0
  );

  const paidMap = new Map<string, number>();
  const shareMap = new Map<string, number>();
  const settlementAdjMap = new Map<string, number>();
  const expenseCountMap = new Map<string, number>();
  const settlementCountMap = new Map<string, number>();

  for (const m of groupMembers) {
    paidMap.set(m.id, 0);
    shareMap.set(m.id, 0);
    settlementAdjMap.set(m.id, 0);
    expenseCountMap.set(m.id, 0);
    settlementCountMap.set(m.id, 0);
  }

  for (const exp of groupExpenses) {
    const amountMinor = toMinorUnits(exp.amount, currency);
    if (paidMap.has(exp.paidBy)) {
      paidMap.set(exp.paidBy, (paidMap.get(exp.paidBy) ?? 0) + amountMinor);
    }

    const touchedInExpense = new Set<string>([exp.paidBy]);
    for (const pid of exp.participantIds) {
      const shareVal = exp.shares[pid] ?? 0;
      const shareMinor = toMinorUnits(shareVal, currency);
      if (shareMap.has(pid)) {
        shareMap.set(pid, (shareMap.get(pid) ?? 0) + shareMinor);
      }
      touchedInExpense.add(pid);
    }

    touchedInExpense.forEach((mid) => {
      if (expenseCountMap.has(mid)) {
        expenseCountMap.set(mid, (expenseCountMap.get(mid) ?? 0) + 1);
      }
    });
  }

  for (const stl of groupSettlements) {
    const paidMinor = toMinorUnits(stl.paidAmount, currency);
    if (paidMinor <= 0) continue;

    // Debtor (fromMemberId) paid money -> their negative balance moves up toward 0 (+paidMinor)
    if (settlementAdjMap.has(stl.fromMemberId)) {
      settlementAdjMap.set(
        stl.fromMemberId,
        (settlementAdjMap.get(stl.fromMemberId) ?? 0) + paidMinor
      );
      settlementCountMap.set(
        stl.fromMemberId,
        (settlementCountMap.get(stl.fromMemberId) ?? 0) + 1
      );
    }

    // Creditor (toMemberId) received money -> their positive balance moves down toward 0 (-paidMinor)
    if (settlementAdjMap.has(stl.toMemberId)) {
      settlementAdjMap.set(
        stl.toMemberId,
        (settlementAdjMap.get(stl.toMemberId) ?? 0) - paidMinor
      );
      settlementCountMap.set(
        stl.toMemberId,
        (settlementCountMap.get(stl.toMemberId) ?? 0) + 1
      );
    }
  }

  return groupMembers.map((m) => {
    const totalPaidMinor = paidMap.get(m.id) ?? 0;
    const totalShareMinor = shareMap.get(m.id) ?? 0;
    const expenseBalanceMinor = totalPaidMinor - totalShareMinor;
    const settlementAdjustmentMinor = settlementAdjMap.get(m.id) ?? 0;
    const outstandingBalanceMinor = expenseBalanceMinor + settlementAdjustmentMinor;

    const status: MemberBalance['status'] =
      outstandingBalanceMinor > 0
        ? 'owed'
        : outstandingBalanceMinor < 0
        ? 'owes'
        : 'settled';

    return {
      memberId: m.id,
      memberName: m.name,
      memberColor: m.color,
      isCurrentUser: Boolean(m.isCurrentUser),
      totalPaidMinor,
      totalShareMinor,
      expenseBalanceMinor,
      settlementAdjustmentMinor,
      outstandingBalanceMinor,
      totalPaid: fromMinorUnits(totalPaidMinor, currency),
      totalShare: fromMinorUnits(totalShareMinor, currency),
      expenseBalance: fromMinorUnits(expenseBalanceMinor, currency),
      outstandingBalance: fromMinorUnits(outstandingBalanceMinor, currency),
      status,
      expenseCount: expenseCountMap.get(m.id) ?? 0,
      settlementCount: settlementCountMap.get(m.id) ?? 0,
    };
  });
}

/**
 * Computes complete financial overview metrics for a single group.
 */
export function calculateGroupSummary(
  group: Group,
  allMembers: Member[],
  allExpenses: Expense[],
  allSettlements: Settlement[]
): GroupSummaryMetrics {
  const currency = group.currency;
  const balances = calculateGroupBalances(group, allMembers, allExpenses, allSettlements);
  const groupExpenses = allExpenses.filter((e) => e.groupId === group.id);

  let totalExpensesMinor = 0;
  let highestExpense: Expense | null = null;
  let highestMinor = -1;
  let latestActivityDate: string | null = null;
  const categoryTotals = new Map<ExpenseCategory, number>();

  for (const exp of groupExpenses) {
    const minor = toMinorUnits(exp.amount, currency);
    totalExpensesMinor += minor;
    if (minor > highestMinor) {
      highestMinor = minor;
      highestExpense = exp;
    }
    if (!latestActivityDate || exp.date > latestActivityDate) {
      latestActivityDate = exp.date;
    }
    categoryTotals.set(exp.category, (categoryTotals.get(exp.category) ?? 0) + minor);
  }

  let mostExpensiveCategory: GroupSummaryMetrics['mostExpensiveCategory'] = null;
  categoryTotals.forEach((amountMinor, category) => {
    if (!mostExpensiveCategory || amountMinor > mostExpensiveCategory.amountMinor) {
      mostExpensiveCategory = {
        category,
        amountMinor,
        amount: fromMinorUnits(amountMinor, currency),
      };
    }
  });

  const currentUserEntry =
    balances.find((b) => b.isCurrentUser) ?? balances[0] ?? null;
  const currentUserBalanceMinor = currentUserEntry?.outstandingBalanceMinor ?? 0;

  let sumOfBalancesMinor = 0;
  let totalOutstandingDebtMinor = 0;
  for (const b of balances) {
    sumOfBalancesMinor += b.outstandingBalanceMinor;
    if (b.outstandingBalanceMinor < 0) {
      totalOutstandingDebtMinor += -b.outstandingBalanceMinor;
    }
  }

  const transactionCount = groupExpenses.length;
  const averageExpenseMinor =
    transactionCount > 0 ? Math.round(totalExpensesMinor / transactionCount) : 0;

  return {
    groupId: group.id,
    currency,
    totalExpensesMinor,
    totalExpenses: fromMinorUnits(totalExpensesMinor, currency),
    transactionCount,
    participantCount: balances.length,
    averageExpenseMinor,
    averageExpense: fromMinorUnits(averageExpenseMinor, currency),
    highestExpense,
    mostExpensiveCategory,
    latestActivityDate,
    currentUserBalanceMinor,
    currentUserBalance: fromMinorUnits(currentUserBalanceMinor, currency),
    totalOutstandingDebtMinor,
    totalOutstandingDebt: fromMinorUnits(totalOutstandingDebtMinor, currency),
    sumOfBalancesMinor,
    isZeroSumValid: sumOfBalancesMinor === 0,
  };
}

/**
 * Aggregates Dashboard financial metrics strictly grouped by currency.
 * Never combines amounts from different currencies into one total.
 * Uses each group's current user net outstanding balance so transactions are never double-counted.
 */
export function calculateDashboardTotalsByCurrency(
  groups: Group[],
  members: Member[],
  expenses: Expense[],
  settlements: Settlement[]
): CurrencyTotals[] {
  const byCurrency = new Map<CurrencyCode, CurrencyTotals>();

  for (const group of groups) {
    const currency = group.currency;
    if (!byCurrency.has(currency)) {
      byCurrency.set(currency, {
        currency,
        totalExpensesMinor: 0,
        totalExpenses: 0,
        youOweMinor: 0,
        youOwe: 0,
        youAreOwedMinor: 0,
        youAreOwed: 0,
        outstandingDebtMinor: 0,
        outstandingDebt: 0,
        groupCount: 0,
      });
    }

    const bucket = byCurrency.get(currency)!;
    const summary = calculateGroupSummary(group, members, expenses, settlements);

    bucket.groupCount += 1;
    bucket.totalExpensesMinor += summary.totalExpensesMinor;
    bucket.outstandingDebtMinor += summary.totalOutstandingDebtMinor;

    // Net balance for current user in this group:
    // Positive -> other participants owe you; Negative -> you owe other participants.
    if (summary.currentUserBalanceMinor > 0) {
      bucket.youAreOwedMinor += summary.currentUserBalanceMinor;
    } else if (summary.currentUserBalanceMinor < 0) {
      bucket.youOweMinor += -summary.currentUserBalanceMinor;
    }
  }

  return Array.from(byCurrency.values()).map((bucket) => ({
    ...bucket,
    totalExpenses: fromMinorUnits(bucket.totalExpensesMinor, bucket.currency),
    youOwe: fromMinorUnits(bucket.youOweMinor, bucket.currency),
    youAreOwed: fromMinorUnits(bucket.youAreOwedMinor, bucket.currency),
    outstandingDebt: fromMinorUnits(bucket.outstandingDebtMinor, bucket.currency),
  }));
}

/**
 * Determines whether a member can safely be removed without invalidating financial records.
 */
export function checkMemberRemovalEligibility(
  memberId: string,
  group: Group,
  members: Member[],
  expenses: Expense[],
  settlements: Settlement[]
): { canRemove: boolean; reason?: string } {
  const balances = calculateGroupBalances(group, members, expenses, settlements);
  const memberBal = balances.find((b) => b.memberId === memberId);

  if (!memberBal) {
    return { canRemove: false, reason: 'Member was not found in this group.' };
  }

  if (memberBal.outstandingBalanceMinor !== 0) {
    return {
      canRemove: false,
      reason: `${memberBal.memberName} still has an unsettled balance. Settle their balance or update related expenses before removing them.`,
    };
  }

  const hasHistoricalExpenses = expenses.some(
    (e) =>
      e.groupId === group.id &&
      (e.paidBy === memberId || e.participantIds.includes(memberId))
  );

  if (hasHistoricalExpenses) {
    return {
      canRemove: false,
      reason: `${memberBal.memberName} is referenced in existing group expenses. Edit or remove those expenses first so historical financial records remain accurate.`,
    };
  }

  const hasHistoricalSettlements = settlements.some(
    (s) =>
      s.groupId === group.id &&
      (s.fromMemberId === memberId || s.toMemberId === memberId)
  );

  if (hasHistoricalSettlements) {
    return {
      canRemove: false,
      reason: `${memberBal.memberName} appears in completed settlement history and cannot be removed without corrupting audit records.`,
    };
  }

  const groupMemberCount = members.filter((m) => m.groupId === group.id).length;
  if (groupMemberCount <= 1) {
    return {
      canRemove: false,
      reason: 'A group must have at least one member. Delete the group instead if you no longer need it.',
    };
  }

  return { canRemove: true };
}
