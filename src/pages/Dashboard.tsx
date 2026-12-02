import React, { useMemo } from 'react';
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  FolderPlus,
  Receipt,
  Sparkles,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react';
import { Expense, NavSection } from '../types';
import { formatCurrency } from '../utils/currency';
import { formatDisplayDate } from '../utils/dateUtils';
import { useSplitmate } from '../hooks/useSplitmate';
import { Avatar } from '../components/common/Avatar';

interface DashboardProps {
  onNavigate: (section: NavSection) => void;
  onOpenGroup: (groupId: string) => void;
  onOpenNewGroup: () => void;
  onOpenExpenseDetail: (expense: Expense) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  onNavigate,
  onOpenGroup,
  onOpenNewGroup,
  onOpenExpenseDetail,
}) => {
  const {
    groups,
    members,
    expenses,
    settlements,
    settings,
    dashboardTotalsByCurrency,
    allSettlementPlans,
    groupSummariesMap,
    loadSampleData,
    clearSampleData,
  } = useSplitmate();

  const recentExpenses = useMemo(() => {
    return [...expenses]
      .sort((a, b) => {
        if (b.date !== a.date) return b.date.localeCompare(a.date);
        return b.createdAt.localeCompare(a.createdAt);
      })
      .slice(0, 5);
  }, [expenses]);

  const pendingSettlementsCount = useMemo(() => {
    return Object.values(allSettlementPlans).reduce(
      (sum, plan) => sum + (plan.verified ? plan.transferCount : 0),
      0
    );
  }, [allSettlementPlans]);

  const recentCompletedSettlements = useMemo(() => {
    return [...settlements]
      .filter((s) => s.status === 'completed' || s.status === 'partial')
      .sort((a, b) =>
        (b.settledAt ?? b.createdAt).localeCompare(a.settledAt ?? a.createdAt)
      )
      .slice(0, 4);
  }, [settlements]);

  const hasSampleGroups = useMemo(
    () => groups.some((g) => g.id.startsWith('grp_sample_')),
    [groups]
  );

  // First-launch empty state
  if (groups.length === 0) {
    return (
      <div className="space-y-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 sm:p-10">
          <div className="max-w-2xl space-y-4">
            <p className="text-xs font-semibold text-[#356AE6] dark:text-blue-400">
              SPLITMATE · Split Fair. Settle Easy.
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Track shared group expenses and settle debts in fewer transfers.
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
              Create your first group for a trip, shared apartment, dinner, or event. SPLITMATE keeps all your records locally in this browser, calculates exact balances down to the smallest currency unit, and simplifies who owes whom.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onOpenNewGroup}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-[#356AE6] hover:bg-[#2956C4] text-white transition-colors whitespace-nowrap"
              >
                <FolderPlus className="w-4 h-4" />
                Create Your First Group
              </button>
              <button
                type="button"
                onClick={loadSampleData}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4 text-[#356AE6] dark:text-blue-400" />
                Load Sample Data
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-10 pt-8 border-t border-slate-200 dark:border-slate-800">
            <div className="space-y-1.5">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                01. Group & Participant Control
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Select exactly who shared each expense—even when the payer did not participate in that item.
              </p>
            </div>
            <div className="space-y-1.5">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                02. Exact Minor-Unit Math
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Balances are computed in integer paise/cents so every group always balances to zero with no rounding drift.
              </p>
            </div>
            <div className="space-y-1.5">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                03. Simplified Settlements
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Consolidate overlapping IOUs into clear payer-to-receiver transfers with full and partial settlement tracking.
              </p>
            </div>
          </div>
        </section>
      </div>
    );
  }

  const isMultiCurrency = dashboardTotalsByCurrency.length > 1;
  const fallbackCurrency = settings.defaultCurrency;

  return (
    <div className="space-y-6">
      {/* Sample Data Banner (only when sample groups are present) */}
      {hasSampleGroups && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#EAF1FF] dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 text-sm">
          <div className="text-slate-800 dark:text-slate-200">
            <span className="font-semibold">Sample Data Mode active</span>
            <span className="text-slate-600 dark:text-slate-400">
              {' '}
              · Exploring pre-filled demonstration groups. You can remove sample data anytime.
            </span>
          </div>
          <button
            type="button"
            onClick={clearSampleData}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Remove Sample Data
          </button>
        </div>
      )}

      {/* Multi-currency clarification notice */}
      {isMultiCurrency && (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Your groups use multiple currencies ({dashboardTotalsByCurrency.map((c) => c.currency).join(', ')}). Totals are grouped by currency without automatic conversion.
        </p>
      )}

      {/* A. Four Financial Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* 1. Total Groups */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Groups
            </span>
            <span className="p-2 rounded-lg bg-[#EAF1FF] dark:bg-blue-950/60 text-[#356AE6] dark:text-blue-400">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-3">
            {groups.length}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {members.length} participants across active groups
          </p>
        </div>

        {/* 2. Total Expenses */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Expenses
            </span>
            <span className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              <Wallet className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 space-y-0.5">
            {dashboardTotalsByCurrency.length === 0 ? (
              <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {formatCurrency(0, fallbackCurrency)}
              </p>
            ) : (
              dashboardTotalsByCurrency.map((item) => (
                <p
                  key={item.currency}
                  className={`${
                    isMultiCurrency ? 'text-lg' : 'text-2xl'
                  } font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100`}
                >
                  {formatCurrency(item.totalExpenses, item.currency)}
                  {isMultiCurrency && (
                    <span className="text-xs font-normal text-slate-500 ml-1.5">
                      {item.currency}
                    </span>
                  )}
                </p>
              ))
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {expenses.length} recorded transaction{expenses.length === 1 ? '' : 's'}
          </p>
        </div>

        {/* 3. You Owe */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              You Owe
            </span>
            <span className="p-2 rounded-lg bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 space-y-0.5">
            {dashboardTotalsByCurrency.map((item) => (
              <p
                key={item.currency}
                className={`${
                  isMultiCurrency ? 'text-lg' : 'text-2xl'
                } font-bold font-mono tabular-nums ${
                  item.youOweMinor > 0
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-slate-900 dark:text-slate-100'
                }`}
              >
                {formatCurrency(item.youOwe, item.currency)}
                {isMultiCurrency && (
                  <span className="text-xs font-normal text-slate-500 ml-1.5">
                    {item.currency}
                  </span>
                )}
              </p>
            ))}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Net outstanding debt you owe others
          </p>
        </div>

        {/* 4. You're Owed */}
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              You&apos;re Owed
            </span>
            <span className="p-2 rounded-lg bg-[#E8F7EF] dark:bg-emerald-950/50 text-[#16A36A] dark:text-emerald-400">
              <ArrowDownLeft className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 space-y-0.5">
            {dashboardTotalsByCurrency.map((item) => (
              <p
                key={item.currency}
                className={`${
                  isMultiCurrency ? 'text-lg' : 'text-2xl'
                } font-bold font-mono tabular-nums ${
                  item.youAreOwedMinor > 0
                    ? 'text-[#16A36A] dark:text-emerald-400'
                    : 'text-slate-900 dark:text-slate-100'
                }`}
              >
                {formatCurrency(item.youAreOwed, item.currency)}
                {isMultiCurrency && (
                  <span className="text-xs font-normal text-slate-500 ml-1.5">
                    {item.currency}
                  </span>
                )}
              </p>
            ))}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Net receivables owed to you
          </p>
        </div>
      </section>

      {/* Main 2-column content area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Active Groups + Recent Activity */}
        <div className="lg:col-span-2 space-y-6">
          {/* C. Active Groups */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Active Groups
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Select a group to view balances, add expenses, or settle up
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('groups')}
                className="text-xs font-medium text-[#356AE6] dark:text-blue-400 hover:underline whitespace-nowrap"
              >
                Manage Groups
              </button>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {groups.slice(0, 6).map((group) => {
                const summary = groupSummariesMap[group.id];
                const userBalMinor = summary?.currentUserBalanceMinor ?? 0;
                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => onOpenGroup(group.id)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-lg shrink-0">
                        {group.icon}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {group.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                          {group.memberIds.length} member
                          {group.memberIds.length === 1 ? '' : 's'} · Total{' '}
                          <span className="font-mono tabular-nums">
                            {formatCurrency(summary?.totalExpenses ?? 0, group.currency)}
                          </span>
                          {summary?.latestActivityDate
                            ? ` · Active ${formatDisplayDate(summary.latestActivityDate)}`
                            : ' · No expenses yet'}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p
                        className={`text-sm font-semibold font-mono tabular-nums ${
                          userBalMinor > 0
                            ? 'text-[#16A36A] dark:text-emerald-400'
                            : userBalMinor < 0
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {userBalMinor === 0
                          ? 'Settled'
                          : formatCurrency(summary?.currentUserBalance ?? 0, group.currency, {
                              showSign: true,
                            })}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {userBalMinor > 0
                          ? "You're owed"
                          : userBalMinor < 0
                          ? 'You owe'
                          : 'All clear'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* B. Recent Activity (Latest 5) */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Recent Activity
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Latest 5 recorded shared expenses
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('expenses')}
                className="text-xs font-medium text-[#356AE6] dark:text-blue-400 hover:underline whitespace-nowrap"
              >
                View All
              </button>
            </div>

            {recentExpenses.length === 0 ? (
              <div className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                No expenses recorded yet. Open a group or click Add Expense to log your first shared bill.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {recentExpenses.map((exp) => {
                  const group = groups.find((g) => g.id === exp.groupId);
                  const payer = members.find((m) => m.id === exp.paidBy);
                  const currency = group?.currency ?? 'INR';
                  return (
                    <button
                      key={exp.id}
                      type="button"
                      onClick={() => onOpenExpenseDetail(exp)}
                      className="w-full px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                          <Receipt className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                            {exp.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                            {group?.name ?? 'Group'} · Paid by {payer?.name ?? 'Member'} ·{' '}
                            {exp.category} · {formatDisplayDate(exp.date)}
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 shrink-0">
                        {formatCurrency(exp.amount, currency)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: D. Settlement Overview */}
        <div className="space-y-6">
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Settlement Overview
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Simplified payment status
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('settlements')}
                className="text-xs font-medium text-[#356AE6] dark:text-blue-400 hover:underline whitespace-nowrap"
              >
                Settle Up
              </button>
            </div>

            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between text-sm py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">
                  Pending suggestions
                </span>
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {pendingSettlementsCount}
                </span>
              </div>

              {dashboardTotalsByCurrency.map((item) => (
                <div
                  key={item.currency}
                  className="space-y-2 py-2 border-b border-slate-100 dark:border-slate-800 last:border-b-0"
                >
                  {isMultiCurrency && (
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {item.currency} Groups
                    </p>
                  )}
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500 dark:text-slate-400">
                      Total group debt to settle
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {formatCurrency(item.outstandingDebt, item.currency)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500 dark:text-slate-400">
                      Your receivables
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-[#16A36A] dark:text-emerald-400">
                      {formatCurrency(item.youAreOwed, item.currency)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500 dark:text-slate-400">
                      Your debt
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-red-600 dark:text-red-400">
                      {formatCurrency(item.youOwe, item.currency)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('settlements')}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-[#EAF1FF] dark:bg-blue-950/60 text-[#356AE6] dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-950 transition-colors"
            >
              <span>Review Simplified Transfers</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {/* Recently Completed Settlements */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-3">
                Recently Completed Settlements
              </h3>
              {recentCompletedSettlements.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No completed settlements recorded yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {recentCompletedSettlements.map((stl) => {
                    const group = groups.find((g) => g.id === stl.groupId);
                    const fromM = members.find((m) => m.id === stl.fromMemberId);
                    const toM = members.find((m) => m.id === stl.toMemberId);
                    return (
                      <div
                        key={stl.id}
                        className="flex items-start justify-between gap-2.5 text-xs"
                      >
                        <div className="flex items-start gap-2 min-w-0">
                          <CheckCircle2 className="w-4 h-4 text-[#16A36A] dark:text-emerald-400 shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <p className="text-slate-800 dark:text-slate-200 font-medium truncate">
                              {fromM?.name ?? 'Member'} paid {toM?.name ?? 'Member'}
                            </p>
                            <p className="text-slate-500 dark:text-slate-400 truncate">
                              {group?.name ?? 'Group'} ·{' '}
                              {formatDisplayDate(stl.settledAt ?? stl.createdAt)}
                              {stl.status === 'partial' ? ' · Partial' : ''}
                            </p>
                          </div>
                        </div>
                        <span className="font-mono font-semibold tabular-nums text-[#16A36A] dark:text-emerald-400 shrink-0">
                          {formatCurrency(stl.paidAmount, group?.currency ?? 'INR')}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
