import React, { useMemo, useState } from 'react';
import { BarChart3, RotateCcw } from 'lucide-react';
import { CurrencyCode, ExpenseCategory } from '../types';
import { formatCurrency, fromMinorUnits, toMinorUnits } from '../utils/currency';
import {
  formatMonthLabel,
  getDaysAgoISO,
  getMonthKey,
  isWithinDateRange,
} from '../utils/dateUtils';
import { useSplitmate } from '../hooks/useSplitmate';
import { EmptyState } from '../components/common/EmptyState';
import {
  CategoryDonutChart,
  CategorySlice,
  GroupBarPoint,
  GroupComparisonChart,
  MemberContributionChart,
  MemberContributionPoint,
  SpendingTrendChart,
  TrendPoint,
} from '../components/charts/ExpenseCharts';

interface AnalyticsProps {
  onCreateGroup: () => void;
  onAddExpense: () => void;
}

export const Analytics: React.FC<AnalyticsProps> = ({
  onCreateGroup,
  onAddExpense,
}) => {
  const { groups, members, expenses, settings } = useSplitmate();

  const availableCurrencies = useMemo(() => {
    const set = new Set<CurrencyCode>();
    groups.forEach((g) => set.add(g.currency));
    return Array.from(set);
  }, [groups]);

  const [selectedGroupId, setSelectedGroupId] = useState<string>('ALL');
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode>(
    availableCurrencies[0] ?? settings.defaultCurrency
  );
  const [rangePreset, setRangePreset] = useState<'all' | '30d' | '90d' | 'custom'>(
    'all'
  );
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  // Keep activeCurrency valid if selectedGroupId or availableCurrencies changes
  const selectedGroup = groups.find((g) => g.id === selectedGroupId) ?? null;
  const activeCurrency: CurrencyCode = selectedGroup
    ? selectedGroup.currency
    : availableCurrencies.includes(selectedCurrency)
    ? selectedCurrency
    : availableCurrencies[0] ?? settings.defaultCurrency;

  const effectiveStartDate =
    rangePreset === '30d'
      ? getDaysAgoISO(30)
      : rangePreset === '90d'
      ? getDaysAgoISO(90)
      : rangePreset === 'custom'
      ? customStart || undefined
      : undefined;

  const effectiveEndDate =
    rangePreset === 'custom' ? customEnd || undefined : undefined;

  // Groups matching scope (strictly single-currency for accurate aggregation)
  const scopedGroups = useMemo(() => {
    if (selectedGroup) return [selectedGroup];
    return groups.filter((g) => g.currency === activeCurrency);
  }, [groups, selectedGroup, activeCurrency]);

  const scopedGroupIds = useMemo(
    () => new Set(scopedGroups.map((g) => g.id)),
    [scopedGroups]
  );

  const scopedExpenses = useMemo(() => {
    return expenses.filter(
      (e) =>
        scopedGroupIds.has(e.groupId) &&
        isWithinDateRange(e.date, effectiveStartDate, effectiveEndDate)
    );
  }, [expenses, scopedGroupIds, effectiveStartDate, effectiveEndDate]);

  // Overall KPI metrics
  const kpis = useMemo(() => {
    let totalMinor = 0;
    let highestMinor = -1;
    let highestTitle = '—';
    const categoryFreq = new Map<ExpenseCategory, number>();

    for (const e of scopedExpenses) {
      const minor = toMinorUnits(e.amount, activeCurrency);
      totalMinor += minor;
      if (minor > highestMinor) {
        highestMinor = minor;
        highestTitle = e.title;
      }
      categoryFreq.set(e.category, (categoryFreq.get(e.category) ?? 0) + 1);
    }

    let mostFrequentCategory: { category: ExpenseCategory; count: number } | null =
      null;
    for (const [category, count] of categoryFreq.entries()) {
      if (!mostFrequentCategory || count > mostFrequentCategory.count) {
        mostFrequentCategory = { category, count };
      }
    }

    const txCount = scopedExpenses.length;
    const avgMinor = txCount > 0 ? Math.round(totalMinor / txCount) : 0;

    return {
      totalSpent: fromMinorUnits(totalMinor, activeCurrency),
      activeGroupsCount: scopedGroups.length,
      txCount,
      avgAmount: fromMinorUnits(avgMinor, activeCurrency),
      highestAmount: highestMinor > 0 ? fromMinorUnits(highestMinor, activeCurrency) : 0,
      highestTitle,
      mostFrequentCategory,
    };
  }, [scopedExpenses, scopedGroups.length, activeCurrency]);

  // Chart 1: Group Comparison
  const groupComparisonData = useMemo<GroupBarPoint[]>(() => {
    const map = new Map<string, { minor: number; tx: number }>();
    for (const g of scopedGroups) {
      map.set(g.id, { minor: 0, tx: 0 });
    }
    for (const e of scopedExpenses) {
      const entry = map.get(e.groupId);
      if (entry) {
        entry.minor += toMinorUnits(e.amount, activeCurrency);
        entry.tx += 1;
      }
    }
    return scopedGroups
      .map((g) => {
        const entry = map.get(g.id) ?? { minor: 0, tx: 0 };
        return {
          name: g.name.length > 18 ? `${g.name.slice(0, 17)}…` : g.name,
          amount: fromMinorUnits(entry.minor, activeCurrency),
          transactions: entry.tx,
        };
      })
      .sort((a, b) => b.amount - a.amount);
  }, [scopedGroups, scopedExpenses, activeCurrency]);

  // Chart 2: Category Breakdown Donut
  const categoryData = useMemo<CategorySlice[]>(() => {
    const totals = new Map<ExpenseCategory, number>();
    let grandMinor = 0;
    for (const e of scopedExpenses) {
      const minor = toMinorUnits(e.amount, activeCurrency);
      grandMinor += minor;
      totals.set(e.category, (totals.get(e.category) ?? 0) + minor);
    }
    return Array.from(totals.entries())
      .map(([category, minor]) => ({
        category,
        amount: fromMinorUnits(minor, activeCurrency),
        percentage: grandMinor > 0 ? (minor / grandMinor) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [scopedExpenses, activeCurrency]);

  // Chart 3: Monthly Expense Trend
  const monthlyTrendData = useMemo<TrendPoint[]>(() => {
    const byMonth = new Map<string, { minor: number; count: number }>();
    for (const e of scopedExpenses) {
      const key = getMonthKey(e.date);
      const curr = byMonth.get(key) ?? { minor: 0, count: 0 };
      curr.minor += toMinorUnits(e.amount, activeCurrency);
      curr.count += 1;
      byMonth.set(key, curr);
    }
    return Array.from(byMonth.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([monthKey, val]) => ({
        label: formatMonthLabel(monthKey),
        amount: fromMinorUnits(val.minor, activeCurrency),
        count: val.count,
      }));
  }, [scopedExpenses, activeCurrency]);

  // Chart 4: Individual Contribution (Paid vs Share)
  const memberContributionData = useMemo<MemberContributionPoint[]>(() => {
    const targetGroupId = selectedGroup?.id ?? scopedGroups[0]?.id;
    if (!targetGroupId) return [];
    const targetMembers = members.filter((m) => m.groupId === targetGroupId);
    const targetExpenses = scopedExpenses.filter((e) => e.groupId === targetGroupId);

    const paidMap = new Map<string, number>();
    const shareMap = new Map<string, number>();
    for (const m of targetMembers) {
      paidMap.set(m.id, 0);
      shareMap.set(m.id, 0);
    }

    for (const e of targetExpenses) {
      if (paidMap.has(e.paidBy)) {
        paidMap.set(
          e.paidBy,
          (paidMap.get(e.paidBy) ?? 0) + toMinorUnits(e.amount, activeCurrency)
        );
      }
      for (const pid of e.participantIds) {
        if (shareMap.has(pid)) {
          shareMap.set(
            pid,
            (shareMap.get(pid) ?? 0) +
              toMinorUnits(e.shares[pid] ?? 0, activeCurrency)
          );
        }
      }
    }

    return targetMembers.map((m) => ({
      name: m.name.length > 14 ? `${m.name.slice(0, 13)}…` : m.name,
      paid: fromMinorUnits(paidMap.get(m.id) ?? 0, activeCurrency),
      share: fromMinorUnits(shareMap.get(m.id) ?? 0, activeCurrency),
    }));
  }, [selectedGroup, scopedGroups, members, scopedExpenses, activeCurrency]);

  const contributionGroupName =
    selectedGroup?.name ?? scopedGroups[0]?.name ?? 'Selected Group';

  const hasFilters =
    selectedGroupId !== 'ALL' ||
    rangePreset !== 'all' ||
    customStart !== '' ||
    customEnd !== '';

  const resetFilters = () => {
    setSelectedGroupId('ALL');
    setRangePreset('all');
    setCustomStart('');
    setCustomEnd('');
  };

  if (groups.length === 0) {
    return (
      <EmptyState
        icon={<BarChart3 className="w-6 h-6" />}
        title="No analytics data yet"
        description="Create a group and record shared expenses to see category breakdowns, monthly trends, and member contribution comparisons."
        primaryAction={{ label: 'Create Your First Group', onClick: onCreateGroup }}
      />
    );
  }

  if (expenses.length === 0) {
    return (
      <EmptyState
        icon={<BarChart3 className="w-6 h-6" />}
        title="Record expenses to unlock analytics"
        description="Once you log shared bills in your groups, SPLITMATE automatically calculates real-time spending analytics and charts."
        primaryAction={{ label: 'Add First Expense', onClick: onAddExpense }}
      />
    );
  }

  const isDark = settings.theme === 'dark';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Spending Analytics
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Real-time financial breakdowns calculated directly from your local expense records.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-wrap items-center gap-3">
        <select
          value={selectedGroupId}
          onChange={(e) => setSelectedGroupId(e.target.value)}
          aria-label="Filter analytics by group"
          className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
        >
          <option value="ALL">All Groups ({activeCurrency})</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.icon} {g.name} ({g.currency})
            </option>
          ))}
        </select>

        {selectedGroupId === 'ALL' && availableCurrencies.length > 1 && (
          <select
            value={activeCurrency}
            onChange={(e) => setSelectedCurrency(e.target.value as CurrencyCode)}
            aria-label="Select currency scope"
            className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
          >
            {availableCurrencies.map((c) => (
              <option key={c} value={c}>
                Currency: {c}
              </option>
            ))}
          </select>
        )}

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          {(
            [
              { id: 'all', label: 'All Time' },
              { id: '30d', label: '30 Days' },
              { id: '90d', label: '90 Days' },
              { id: 'custom', label: 'Custom' },
            ] as const
          ).map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => setRangePreset(preset.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                rangePreset === preset.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {rangePreset === 'custom' && (
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              aria-label="Analytics start date"
              className="px-3 py-1.5 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
            />
            <span className="text-xs text-slate-400">to</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              aria-label="Analytics end date"
              className="px-3 py-1.5 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
            />
          </div>
        )}

        {hasFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap ml-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Clear Filters
          </button>
        )}
      </div>

      {/* Overall KPI Grid */}
      <section className="grid grid-cols-2 lg:grid-cols-6 gap-3.5">
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Expenses</p>
          <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {formatCurrency(kpis.totalSpent, activeCurrency)}
          </p>
        </div>
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <p className="text-xs text-slate-500 dark:text-slate-400">Active Groups</p>
          <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {kpis.activeGroupsCount}
          </p>
        </div>
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <p className="text-xs text-slate-500 dark:text-slate-400">Transactions</p>
          <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {kpis.txCount}
          </p>
        </div>
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <p className="text-xs text-slate-500 dark:text-slate-400">Avg Transaction</p>
          <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {formatCurrency(kpis.avgAmount, activeCurrency)}
          </p>
        </div>
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <p className="text-xs text-slate-500 dark:text-slate-400">Highest Expense</p>
          <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {kpis.highestAmount > 0
              ? formatCurrency(kpis.highestAmount, activeCurrency)
              : '—'}
          </p>
          {kpis.highestAmount > 0 && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {kpis.highestTitle}
            </p>
          )}
        </div>
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <p className="text-xs text-slate-500 dark:text-slate-400">Most Frequent</p>
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1.5 truncate">
            {kpis.mostFrequentCategory?.category ?? '—'}
          </p>
          {kpis.mostFrequentCategory && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
              {kpis.mostFrequentCategory.count} expense
              {kpis.mostFrequentCategory.count === 1 ? '' : 's'}
            </p>
          )}
        </div>
      </section>

      {/* 2x2 Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Category-Wise Expense Breakdown
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Share of total spending by expense category ({activeCurrency})
            </p>
          </div>
          <CategoryDonutChart
            data={categoryData}
            currency={activeCurrency}
            isDark={isDark}
          />
        </div>

        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Monthly Expense Trend
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Total shared spending across months ({activeCurrency})
            </p>
          </div>
          <SpendingTrendChart
            data={monthlyTrendData}
            currency={activeCurrency}
            isDark={isDark}
          />
        </div>

        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Group Spending Comparison
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Total recorded expenses per group ({activeCurrency})
            </p>
          </div>
          <GroupComparisonChart
            data={groupComparisonData}
            currency={activeCurrency}
            isDark={isDark}
          />
        </div>

        <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Individual Contribution ({contributionGroupName})
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Green = Total Paid · Blue = Expense Share
              </p>
            </div>
          </div>
          <MemberContributionChart
            data={memberContributionData}
            currency={activeCurrency}
            isDark={isDark}
          />
        </div>
      </div>
    </div>
  );
};
