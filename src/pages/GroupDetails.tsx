import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  Edit3,
  History,
  Mail,
  Phone,
  Plus,
  Receipt,
  RotateCcw,
  Scale,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  Expense,
  ExpenseCategory,
  Group,
  Member,
  SuggestedSettlement,
} from '../types';
import { formatCurrency, fromMinorUnits, toMinorUnits } from '../utils/currency';
import {
  formatDisplayDate,
  formatMonthLabel,
  getMonthKey,
  isWithinDateRange,
} from '../utils/dateUtils';
import { useSplitmate } from '../hooks/useSplitmate';
import { Avatar } from '../components/common/Avatar';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { EmptyState } from '../components/common/EmptyState';
import {
  CategoryDonutChart,
  CategorySlice,
  SpendingTrendChart,
  TrendPoint,
} from '../components/charts/ExpenseCharts';
import { MemberFormModal } from '../components/members/MemberFormModal';
import { SettleUpModal } from '../components/settlements/SettleUpModal';

interface GroupDetailsProps {
  groupId: string;
  onBack: () => void;
  onEditGroup: (group: Group) => void;
  onAddExpense: (groupId: string) => void;
  onEditExpense: (expense: Expense) => void;
  onViewExpense: (expense: Expense) => void;
}

type GroupTab = 'overview' | 'members' | 'expenses' | 'settlements';

export const GroupDetails: React.FC<GroupDetailsProps> = ({
  groupId,
  onBack,
  onEditGroup,
  onAddExpense,
  onEditExpense,
  onViewExpense,
}) => {
  const {
    groups,
    members,
    expenses,
    settlements,
    settings,
    groupBalancesMap,
    groupSummariesMap,
    allSettlementPlans,
    deleteGroup,
    removeMember,
    canRemoveMember,
    setCurrentUserInGroup,
    deleteExpense,
    deleteSettlement,
  } = useSplitmate();

  const group = groups.find((g) => g.id === groupId);

  const [activeTab, setActiveTab] = useState<GroupTab>('overview');
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [memberToRemove, setMemberToRemove] = useState<Member | null>(null);
  const [deleteGroupConfirmOpen, setDeleteGroupConfirmOpen] = useState(false);
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);
  const [activeSuggestion, setActiveSuggestion] =
    useState<SuggestedSettlement | null>(null);
  const [settlementToDelete, setSettlementToDelete] = useState<string | null>(null);

  // Expense filter state
  const [expSearch, setExpSearch] = useState('');
  const [expCategory, setExpCategory] = useState<'ALL' | ExpenseCategory>('ALL');
  const [expPayer, setExpPayer] = useState<string>('ALL');
  const [expParticipant, setExpParticipant] = useState<string>('ALL');
  const [expStartDate, setExpStartDate] = useState('');
  const [expEndDate, setExpEndDate] = useState('');
  const [expSort, setExpSort] = useState<
    'newest' | 'oldest' | 'highest' | 'lowest'
  >('newest');

  const groupMembers = useMemo(
    () => members.filter((m) => m.groupId === groupId),
    [members, groupId]
  );

  const groupExpenses = useMemo(
    () => expenses.filter((e) => e.groupId === groupId),
    [expenses, groupId]
  );

  const groupSettlements = useMemo(
    () =>
      settlements
        .filter((s) => s.groupId === groupId)
        .sort((a, b) =>
          (b.settledAt ?? b.createdAt).localeCompare(a.settledAt ?? a.createdAt)
        ),
    [settlements, groupId]
  );

  const balances = groupBalancesMap[groupId] ?? [];
  const summary = groupSummariesMap[groupId];
  const settlementPlan = allSettlementPlans[groupId];

  const categoryData = useMemo<CategorySlice[]>(() => {
    if (!group || groupExpenses.length === 0) return [];
    const totals = new Map<ExpenseCategory, number>();
    let grandMinor = 0;
    for (const e of groupExpenses) {
      const minor = toMinorUnits(e.amount, group.currency);
      grandMinor += minor;
      totals.set(e.category, (totals.get(e.category) ?? 0) + minor);
    }
    return Array.from(totals.entries())
      .map(([category, minor]) => ({
        category,
        amount: fromMinorUnits(minor, group.currency),
        percentage: grandMinor > 0 ? (minor / grandMinor) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [group, groupExpenses]);

  const trendData = useMemo<TrendPoint[]>(() => {
    if (!group || groupExpenses.length === 0) return [];
    const byMonth = new Map<string, { minor: number; count: number }>();
    for (const e of groupExpenses) {
      const key = getMonthKey(e.date);
      const curr = byMonth.get(key) ?? { minor: 0, count: 0 };
      curr.minor += toMinorUnits(e.amount, group.currency);
      curr.count += 1;
      byMonth.set(key, curr);
    }
    return Array.from(byMonth.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([monthKey, val]) => ({
        label: formatMonthLabel(monthKey),
        amount: fromMinorUnits(val.minor, group.currency),
        count: val.count,
      }));
  }, [group, groupExpenses]);

  const filteredExpenses = useMemo(() => {
    const q = expSearch.trim().toLowerCase();
    return groupExpenses
      .filter((e) => {
        if (q && !e.title.toLowerCase().includes(q)) return false;
        if (expCategory !== 'ALL' && e.category !== expCategory) return false;
        if (expPayer !== 'ALL' && e.paidBy !== expPayer) return false;
        if (expParticipant !== 'ALL' && !e.participantIds.includes(expParticipant)) {
          return false;
        }
        if (!isWithinDateRange(e.date, expStartDate || undefined, expEndDate || undefined)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (expSort === 'oldest') return a.date.localeCompare(b.date);
        if (expSort === 'highest') return b.amount - a.amount;
        if (expSort === 'lowest') return a.amount - b.amount;
        if (b.date !== a.date) return b.date.localeCompare(a.date);
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [
    groupExpenses,
    expSearch,
    expCategory,
    expPayer,
    expParticipant,
    expStartDate,
    expEndDate,
    expSort,
  ]);

  const hasExpFilters =
    expSearch.trim() !== '' ||
    expCategory !== 'ALL' ||
    expPayer !== 'ALL' ||
    expParticipant !== 'ALL' ||
    expStartDate !== '' ||
    expEndDate !== '' ||
    expSort !== 'newest';

  const clearExpFilters = () => {
    setExpSearch('');
    setExpCategory('ALL');
    setExpPayer('ALL');
    setExpParticipant('ALL');
    setExpStartDate('');
    setExpEndDate('');
    setExpSort('newest');
  };

  if (!group) {
    return (
      <EmptyState
        icon={<AlertCircle className="w-6 h-6" />}
        title="Group not found"
        description="This group may have been deleted."
        primaryAction={{ label: 'Back to My Groups', onClick: onBack }}
      />
    );
  }

  const currency = group.currency;
  const isDark = settings.theme === 'dark';

  return (
    <div className="space-y-6">
      {/* Group Header Card */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-4 min-w-0">
            <span className="w-13 h-13 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-2xl shrink-0">
              {group.icon}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 truncate">
                  {group.name}
                </h2>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {group.type} · {currency} · {groupMembers.length} member
                {groupMembers.length === 1 ? '' : 's'} · Total spent{' '}
                <span className="font-mono font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                  {formatCurrency(summary?.totalExpenses ?? 0, currency)}
                </span>
              </p>
              {group.description && (
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 max-w-2xl">
                  {group.description}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onEditGroup(group)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit Group
            </button>
            <button
              type="button"
              onClick={() => setDeleteGroupConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-red-200 dark:border-red-900/70 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </button>
          </div>
        </div>

        {/* Quick Actions Bar */}
        <div className="flex flex-wrap items-center gap-2.5 mt-5 pt-5 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => onAddExpense(group.id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg bg-[#356AE6] hover:bg-[#2956C4] text-white transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Expense
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingMember(null);
              setMemberModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4" />
            Add Member
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('members')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Scale className="w-4 h-4" />
            View Balances
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('settlements')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg bg-[#E8F7EF] dark:bg-emerald-950/50 text-[#16A36A] dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950 transition-colors whitespace-nowrap"
          >
            <ArrowLeftRight className="w-4 h-4" />
            Settle Up
            {settlementPlan && settlementPlan.transferCount > 0
              ? ` (${settlementPlan.transferCount})`
              : ''}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('expenses')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <History className="w-4 h-4" />
            View History
          </button>
        </div>
      </section>

      {/* Section Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-xl w-full sm:w-fit overflow-x-auto">
        {(
          [
            { id: 'overview', label: 'Overview & Summary' },
            { id: 'members', label: `Members & Balances (${groupMembers.length})` },
            { id: 'expenses', label: `Expenses (${groupExpenses.length})` },
            {
              id: 'settlements',
              label: `Settlements (${settlementPlan?.transferCount ?? 0})`,
            },
          ] as { id: GroupTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              activeTab === tab.id
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW & SUMMARY */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Group Overview Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-3.5">
            <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Total Expenses
              </p>
              <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
                {formatCurrency(summary?.totalExpenses ?? 0, currency)}
              </p>
            </div>
            <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Transactions
              </p>
              <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
                {summary?.transactionCount ?? 0}
              </p>
            </div>
            <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Participants
              </p>
              <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
                {summary?.participantCount ?? 0}
              </p>
            </div>
            <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Average Expense
              </p>
              <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
                {formatCurrency(summary?.averageExpense ?? 0, currency)}
              </p>
            </div>
            <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Highest Expense
              </p>
              <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
                {summary?.highestExpense
                  ? formatCurrency(summary.highestExpense.amount, currency)
                  : '—'}
              </p>
            </div>
            <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Top Category
              </p>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1.5 truncate">
                {summary?.mostExpensiveCategory?.category ?? '—'}
              </p>
            </div>
          </div>

          {/* Individual Balances Snapshot + Pending Settlements Snapshot */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Individual Balances
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('members')}
                  className="text-xs font-medium text-[#356AE6] dark:text-blue-400 hover:underline"
                >
                  Full Breakdown
                </button>
              </div>
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {balances.map((b) => (
                  <div
                    key={b.memberId}
                    className="px-5 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar name={b.memberName} color={b.memberColor} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {b.memberName}
                          {b.isCurrentUser && (
                            <span className="text-xs text-slate-500 dark:text-slate-400 font-normal">
                              {' '}
                              (You)
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                          Paid {formatCurrency(b.totalPaid, currency)} · Share{' '}
                          {formatCurrency(b.totalShare, currency)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p
                        className={`text-sm font-bold font-mono tabular-nums ${
                          b.outstandingBalanceMinor > 0
                            ? 'text-[#16A36A] dark:text-emerald-400'
                            : b.outstandingBalanceMinor < 0
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {b.outstandingBalanceMinor === 0
                          ? formatCurrency(0, currency)
                          : formatCurrency(b.outstandingBalance, currency, {
                              showSign: true,
                            })}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {b.status === 'owed'
                          ? 'Is owed money'
                          : b.status === 'owes'
                          ? 'Owes money'
                          : 'Settled'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Simplified Settlement Suggestions
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('settlements')}
                  className="text-xs font-medium text-[#356AE6] dark:text-blue-400 hover:underline"
                >
                  Open Settlements
                </button>
              </div>

              {!settlementPlan || settlementPlan.transfers.length === 0 ? (
                <div className="p-8 text-center">
                  <CheckCircle2 className="w-8 h-8 text-[#16A36A] dark:text-emerald-400 mx-auto mb-2" />
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    All balances are settled
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    No pending payments are needed in this group.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {settlementPlan.transfers.slice(0, 4).map((t) => {
                    const fromM = groupMembers.find((m) => m.id === t.fromMemberId);
                    const toM = groupMembers.find((m) => m.id === t.toMemberId);
                    return (
                      <div
                        key={t.id}
                        className="px-5 py-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2 text-sm min-w-0">
                          <span className="font-semibold text-red-600 dark:text-red-400 truncate">
                            {fromM?.name ?? 'Member'}
                          </span>
                          <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                          <span className="font-semibold text-[#16A36A] dark:text-emerald-400 truncate">
                            {toM?.name ?? 'Member'}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono font-bold tabular-nums text-sm text-slate-900 dark:text-slate-100">
                            {formatCurrency(t.amount, currency)}
                          </span>
                          <button
                            type="button"
                            onClick={() => setActiveSuggestion(t)}
                            className="px-2.5 py-1 text-xs font-medium rounded-md bg-[#16A36A] hover:bg-[#138959] text-white transition-colors whitespace-nowrap"
                          >
                            Settle
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4">
                Expense Distribution by Category
              </h3>
              <CategoryDonutChart
                data={categoryData}
                currency={currency}
                isDark={isDark}
              />
            </div>

            <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-4">
                Group Spending Over Time
              </h3>
              <SpendingTrendChart
                data={trendData}
                currency={currency}
                isDark={isDark}
              />
            </div>
          </div>

          {/* Recent Group Expenses */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Recent Group Expenses
              </h3>
              <button
                type="button"
                onClick={() => setActiveTab('expenses')}
                className="text-xs font-medium text-[#356AE6] dark:text-blue-400 hover:underline"
              >
                View All ({groupExpenses.length})
              </button>
            </div>
            {groupExpenses.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                No expenses yet. Click Add Expense to record the first bill.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {[...groupExpenses]
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .slice(0, 5)
                  .map((exp) => {
                    const payer = groupMembers.find((m) => m.id === exp.paidBy);
                    return (
                      <button
                        key={exp.id}
                        type="button"
                        onClick={() => onViewExpense(exp)}
                        className="w-full px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                            {exp.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Paid by {payer?.name ?? 'Member'} · {exp.category} ·{' '}
                            {exp.participantIds.length} participant
                            {exp.participantIds.length === 1 ? '' : 's'} ·{' '}
                            {formatDisplayDate(exp.date)}
                          </p>
                        </div>
                        <span className="font-mono font-semibold tabular-nums text-sm text-slate-900 dark:text-slate-100 shrink-0">
                          {formatCurrency(exp.amount, currency)}
                        </span>
                      </button>
                    );
                  })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: MEMBERS & BALANCES */}
      {activeTab === 'members' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Participants & Financial Balances
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Net Balance = Total Paid − Total Expense Share, adjusted for completed settlements.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingMember(null);
                setMemberModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg bg-[#356AE6] hover:bg-[#2956C4] text-white transition-colors whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4" />
              Add Member
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <th className="py-3 px-4">Member</th>
                    <th className="py-3 px-4 text-right">Total Paid</th>
                    <th className="py-3 px-4 text-right">Total Share</th>
                    <th className="py-3 px-4 text-right">Expense Balance</th>
                    <th className="py-3 px-4 text-right">Outstanding</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                  {balances.map((b) => {
                    const memberObj = groupMembers.find((m) => m.id === b.memberId);
                    const removalCheck = canRemoveMember(b.memberId);
                    return (
                      <tr
                        key={b.memberId}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <Avatar
                              name={b.memberName}
                              color={b.memberColor}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                                {b.memberName}
                                {b.isCurrentUser && (
                                  <span className="text-xs font-medium text-[#356AE6] dark:text-blue-400 ml-1.5">
                                    · You
                                  </span>
                                )}
                              </p>
                              {(memberObj?.email || memberObj?.phone) && (
                                <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-0.5">
                                  {memberObj.email && (
                                    <span className="inline-flex items-center gap-1">
                                      <Mail className="w-3 h-3" />
                                      {memberObj.email}
                                    </span>
                                  )}
                                  {memberObj.phone && (
                                    <span className="inline-flex items-center gap-1">
                                      <Phone className="w-3 h-3" />
                                      {memberObj.phone}
                                    </span>
                                  )}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {formatCurrency(b.totalPaid, currency)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {formatCurrency(b.totalShare, currency)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                          {formatCurrency(b.expenseBalance, currency, {
                            showSign: b.expenseBalanceMinor !== 0,
                          })}
                        </td>
                        <td
                          className={`py-3.5 px-4 text-right font-mono font-bold tabular-nums ${
                            b.outstandingBalanceMinor > 0
                              ? 'text-[#16A36A] dark:text-emerald-400'
                              : b.outstandingBalanceMinor < 0
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {formatCurrency(b.outstandingBalance, currency, {
                            showSign: b.outstandingBalanceMinor !== 0,
                          })}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap text-xs font-medium">
                          {b.status === 'owed' ? (
                            <span className="text-[#16A36A] dark:text-emerald-400">
                              Is owed money
                            </span>
                          ) : b.status === 'owes' ? (
                            <span className="text-red-600 dark:text-red-400">
                              Owes money
                            </span>
                          ) : (
                            <span className="text-slate-500 dark:text-slate-400">
                              Settled
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            {!b.isCurrentUser && (
                              <button
                                type="button"
                                onClick={() =>
                                  setCurrentUserInGroup(group.id, b.memberId)
                                }
                                title="Track as your profile in Dashboard"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-[#356AE6] dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                              >
                                <UserCheck className="w-4 h-4" />
                              </button>
                            )}
                            {memberObj && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingMember(memberObj);
                                  setMemberModalOpen(true);
                                }}
                                aria-label={`Edit ${memberObj.name}`}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                            )}
                            {memberObj && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (!removalCheck.canRemove) {
                                    removeMember(memberObj.id);
                                  } else {
                                    setMemberToRemove(memberObj);
                                  }
                                }}
                                title={
                                  removalCheck.canRemove
                                    ? `Remove ${memberObj.name}`
                                    : removalCheck.reason
                                }
                                aria-label={`Remove ${memberObj.name}`}
                                className={`p-1.5 rounded-lg transition-colors ${
                                  removalCheck.canRemove
                                    ? 'text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40'
                                    : 'text-slate-300 dark:text-slate-700 hover:text-amber-600 dark:hover:text-amber-400'
                                }`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {summary && (
              <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  Group zero-sum ledger check:{' '}
                  <strong
                    className={
                      summary.isZeroSumValid
                        ? 'text-[#16A36A] dark:text-emerald-400'
                        : 'text-red-600 dark:text-red-400'
                    }
                  >
                    {summary.isZeroSumValid
                      ? 'Balanced (Sum = 0)'
                      : `Imbalance detected (${formatCurrency(
                          fromMinorUnits(summary.sumOfBalancesMinor, currency),
                          currency
                        )})`}
                  </strong>
                </span>
                <span>
                  Members referenced in expenses or settlements cannot be removed until cleared.
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: GROUP EXPENSE HISTORY */}
      {activeTab === 'expenses' && (
        <div className="space-y-4">
          <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={expSearch}
                  onChange={(e) => setExpSearch(e.target.value)}
                  placeholder="Search expense title..."
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#356AE6]/30"
                />
              </div>

              <select
                value={expCategory}
                onChange={(e) =>
                  setExpCategory(e.target.value as 'ALL' | ExpenseCategory)
                }
                aria-label="Filter by category"
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              >
                <option value="ALL">All Categories</option>
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                value={expPayer}
                onChange={(e) => setExpPayer(e.target.value)}
                aria-label="Filter by payer"
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              >
                <option value="ALL">All Payers</option>
                {groupMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    Paid by {m.name}
                  </option>
                ))}
              </select>

              <select
                value={expParticipant}
                onChange={(e) => setExpParticipant(e.target.value)}
                aria-label="Filter by participant"
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              >
                <option value="ALL">All Participants</option>
                {groupMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    Includes {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
              <input
                type="date"
                value={expStartDate}
                onChange={(e) => setExpStartDate(e.target.value)}
                aria-label="Start date"
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              />
              <input
                type="date"
                value={expEndDate}
                onChange={(e) => setExpEndDate(e.target.value)}
                aria-label="End date"
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              />
              <select
                value={expSort}
                onChange={(e) =>
                  setExpSort(
                    e.target.value as 'newest' | 'oldest' | 'highest' | 'lowest'
                  )
                }
                aria-label="Sort expenses"
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              >
                <option value="newest">Sort: Newest First</option>
                <option value="oldest">Sort: Oldest First</option>
                <option value="highest">Sort: Highest Amount</option>
                <option value="lowest">Sort: Lowest Amount</option>
              </select>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={clearExpFilters}
                  disabled={!hasExpFilters}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Clear Filters
                </button>
              </div>
            </div>
          </div>

          {groupExpenses.length === 0 ? (
            <EmptyState
              icon={<Receipt className="w-6 h-6" />}
              title="No expenses recorded in this group"
              description="Add your first shared bill to automatically split costs and calculate who owes whom."
              primaryAction={{
                label: 'Add First Expense',
                onClick: () => onAddExpense(group.id),
              }}
            />
          ) : filteredExpenses.length === 0 ? (
            <EmptyState
              icon={<Search className="w-6 h-6" />}
              title="No matching expenses"
              description="Adjust or clear your active filters to view group expenses."
              primaryAction={{ label: 'Clear Filters', onClick: clearExpFilters }}
            />
          ) : (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Expense</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Paid By</th>
                      <th className="py-3 px-4">Participants</th>
                      <th className="py-3 px-4 text-right">Amount</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                    {filteredExpenses.map((exp) => {
                      const payer = groupMembers.find((m) => m.id === exp.paidBy);
                      const participantNames = exp.participantIds
                        .map(
                          (pid) =>
                            groupMembers.find((m) => m.id === pid)?.name ?? '?'
                        )
                        .join(', ');
                      return (
                        <tr
                          key={exp.id}
                          onClick={() => onViewExpense(exp)}
                          className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                            {formatDisplayDate(exp.date)}
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-medium text-slate-900 dark:text-slate-100">
                              {exp.title}
                            </p>
                            {exp.description && (
                              <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-xs">
                                {exp.description}
                              </p>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                            {exp.category}
                          </td>
                          <td className="py-3.5 px-4 text-sm text-slate-800 dark:text-slate-200 whitespace-nowrap">
                            {payer?.name ?? 'Unknown'}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400 max-w-[200px] truncate">
                            {exp.participantIds.length} · {participantNames}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                            {formatCurrency(exp.amount, currency)}
                          </td>
                          <td
                            className="py-3.5 px-4 text-right whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onEditExpense(exp)}
                                aria-label={`Edit ${exp.title}`}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setExpenseToDelete(exp)}
                                aria-label={`Delete ${exp.title}`}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: SIMPLIFIED SETTLEMENTS */}
      {activeTab === 'settlements' && settlementPlan && (
        <div className="space-y-6">
          {/* Settlement Summary Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
            <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Total to Settle
              </p>
              <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
                {formatCurrency(settlementPlan.totalToSettle, currency)}
              </p>
            </div>
            <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Suggested Payments
              </p>
              <p className="text-lg font-bold font-mono tabular-nums text-[#356AE6] dark:text-blue-400 mt-1">
                {settlementPlan.transferCount}
              </p>
            </div>
            <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <p className="text-xs text-slate-500 dark:text-slate-400">Debtors</p>
              <p className="text-lg font-bold font-mono tabular-nums text-red-600 dark:text-red-400 mt-1">
                {settlementPlan.debtorCount}
              </p>
            </div>
            <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <p className="text-xs text-slate-500 dark:text-slate-400">Creditors</p>
              <p className="text-lg font-bold font-mono tabular-nums text-[#16A36A] dark:text-emerald-400 mt-1">
                {settlementPlan.creditorCount}
              </p>
            </div>
            <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Fully Settled
              </p>
              <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
                {settlementPlan.settledCount}
              </p>
            </div>
          </div>

          {/* Suggested Transfers */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Simplified Settlement Plan
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Deterministic greedy matching reduces overlapping debts into practical direct transfers (lower bound {settlementPlan.minPossibleTransfers}, greedy upper bound {settlementPlan.upperBoundTransfers}).
                </p>
              </div>
              {settlementPlan.verified && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#16A36A] dark:text-emerald-400">
                  <ShieldCheck className="w-4 h-4" />
                  Zero-balance verified
                </span>
              )}
            </div>

            {!settlementPlan.verified ? (
              <div className="p-6 text-sm text-red-600 dark:text-red-400">
                {settlementPlan.verificationError ??
                  'Unable to verify settlement plan.'}
              </div>
            ) : settlementPlan.transfers.length === 0 ? (
              <div className="p-10 text-center">
                <CheckCircle2 className="w-10 h-10 text-[#16A36A] dark:text-emerald-400 mx-auto mb-2.5" />
                <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Everyone in {group.name} is settled up
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  All member balances are currently zero.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {settlementPlan.transfers.map((t) => {
                  const fromM = groupMembers.find((m) => m.id === t.fromMemberId);
                  const toM = groupMembers.find((m) => m.id === t.toMemberId);
                  return (
                    <div
                      key={t.id}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 flex-wrap">
                        <div className="flex items-center gap-2">
                          <Avatar
                            name={fromM?.name ?? '?'}
                            color={fromM?.color ?? '#EF4444'}
                            size="sm"
                          />
                          <div>
                            <p className="text-[11px] font-medium text-red-600 dark:text-red-400">
                              Pays
                            </p>
                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {fromM?.name ?? 'Member'}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 px-2 text-slate-400">
                          <ArrowRight className="w-5 h-5" />
                        </div>

                        <div className="flex items-center gap-2">
                          <Avatar
                            name={toM?.name ?? '?'}
                            color={toM?.color ?? '#16A36A'}
                            size="sm"
                          />
                          <div>
                            <p className="text-[11px] font-medium text-[#16A36A] dark:text-emerald-400">
                              Receives
                            </p>
                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {toM?.name ?? 'Member'}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-4">
                        <div className="text-left sm:text-right">
                          <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                            {formatCurrency(t.amount, currency)}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            Suggested payment
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveSuggestion(t)}
                          className="px-4 py-2 text-xs sm:text-sm font-medium rounded-lg bg-[#16A36A] hover:bg-[#138959] text-white transition-colors whitespace-nowrap"
                        >
                          Mark as Settled
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Group Settlement History */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Settlement History ({groupSettlements.length})
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Completed and partial settlements recorded locally without altering original expenses.
              </p>
            </div>

            {groupSettlements.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                No settlements have been recorded for this group yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Payer</th>
                      <th className="py-3 px-4">Receiver</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Amount Paid</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                    {groupSettlements.map((stl) => {
                      const fromM = groupMembers.find(
                        (m) => m.id === stl.fromMemberId
                      );
                      const toM = groupMembers.find((m) => m.id === stl.toMemberId);
                      return (
                        <tr key={stl.id}>
                          <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                            {formatDisplayDate(stl.settledAt ?? stl.createdAt)}
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                            {fromM?.name ?? 'Member'}
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                            {toM?.name ?? 'Member'}
                          </td>
                          <td className="py-3 px-4 text-xs font-medium whitespace-nowrap">
                            {stl.status === 'partial' ? (
                              <span className="text-amber-600 dark:text-amber-400">
                                Partial (of {formatCurrency(stl.amount, currency)})
                              </span>
                            ) : (
                              <span className="text-[#16A36A] dark:text-emerald-400">
                                Completed
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                            {formatCurrency(stl.paidAmount, currency)}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => setSettlementToDelete(stl.id)}
                              title="Undo settlement record"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modals */}
      <MemberFormModal
        open={memberModalOpen}
        onClose={() => {
          setMemberModalOpen(false);
          setEditingMember(null);
        }}
        groupId={group.id}
        editingMember={editingMember}
      />

      <SettleUpModal
        suggestion={activeSuggestion}
        onClose={() => setActiveSuggestion(null)}
      />

      <ConfirmDialog
        open={Boolean(memberToRemove)}
        onClose={() => setMemberToRemove(null)}
        onConfirm={() => {
          if (memberToRemove) removeMember(memberToRemove.id);
        }}
        title="Remove Member?"
        message={`Remove ${memberToRemove?.name ?? ''} from "${group.name}"?`}
        details="This member has a zero balance and no linked expense or settlement records."
        confirmLabel="Remove Member"
        variant="danger"
      />

      <ConfirmDialog
        open={Boolean(expenseToDelete)}
        onClose={() => setExpenseToDelete(null)}
        onConfirm={() => {
          if (expenseToDelete) deleteExpense(expenseToDelete.id);
        }}
        title="Delete Expense?"
        message={`Delete "${expenseToDelete?.title ?? ''}" (${
          expenseToDelete
            ? formatCurrency(expenseToDelete.amount, currency)
            : ''
        })?`}
        details="All member balances, group totals, charts, and simplified settlement suggestions will be recalculated automatically."
        confirmLabel="Delete Expense"
        variant="danger"
      />

      <ConfirmDialog
        open={deleteGroupConfirmOpen}
        onClose={() => setDeleteGroupConfirmOpen(false)}
        onConfirm={() => {
          deleteGroup(group.id);
          onBack();
        }}
        title="Delete Expense Group?"
        message={`Permanently delete "${group.name}"?`}
        details="All members, shared expenses, and settlement history for this group will be deleted from LocalStorage."
        confirmLabel="Delete Group"
        variant="danger"
      />

      <ConfirmDialog
        open={Boolean(settlementToDelete)}
        onClose={() => setSettlementToDelete(null)}
        onConfirm={() => {
          if (settlementToDelete) deleteSettlement(settlementToDelete);
        }}
        title="Remove Settlement Record?"
        message="Are you sure you want to remove this settlement record?"
        details="Removing a settlement entry will restore the corresponding outstanding balance and regenerate settlement suggestions."
        confirmLabel="Remove Record"
        variant="danger"
      />
    </div>
  );
};
