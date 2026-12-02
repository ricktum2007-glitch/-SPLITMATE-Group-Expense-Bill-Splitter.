import React, { useMemo, useState } from 'react';
import {
  Edit3,
  Plus,
  Receipt,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  Expense,
  ExpenseCategory,
} from '../types';
import { formatCurrency } from '../utils/currency';
import { formatDisplayDate, isWithinDateRange } from '../utils/dateUtils';
import { useSplitmate } from '../hooks/useSplitmate';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { EmptyState } from '../components/common/EmptyState';

interface ExpensesProps {
  onAddExpense: () => void;
  onEditExpense: (expense: Expense) => void;
  onViewExpense: (expense: Expense) => void;
  onOpenGroup: (groupId: string) => void;
  onCreateGroup: () => void;
}

export const Expenses: React.FC<ExpensesProps> = ({
  onAddExpense,
  onEditExpense,
  onViewExpense,
  onOpenGroup,
  onCreateGroup,
}) => {
  const { groups, members, expenses, deleteExpense } = useSplitmate();

  const [searchQuery, setSearchQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | ExpenseCategory>('ALL');
  const [payerFilter, setPayerFilter] = useState('ALL');
  const [participantFilter, setParticipantFilter] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'highest' | 'lowest'>(
    'newest'
  );
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);

  const memberOptions = useMemo(() => {
    const scoped =
      groupFilter === 'ALL'
        ? members
        : members.filter((m) => m.groupId === groupFilter);
    return scoped;
  }, [members, groupFilter]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    groupFilter !== 'ALL' ||
    categoryFilter !== 'ALL' ||
    payerFilter !== 'ALL' ||
    participantFilter !== 'ALL' ||
    startDate !== '' ||
    endDate !== '' ||
    minAmount !== '' ||
    maxAmount !== '' ||
    sortBy !== 'newest';

  const clearFilters = () => {
    setSearchQuery('');
    setGroupFilter('ALL');
    setCategoryFilter('ALL');
    setPayerFilter('ALL');
    setParticipantFilter('ALL');
    setStartDate('');
    setEndDate('');
    setMinAmount('');
    setMaxAmount('');
    setSortBy('newest');
  };

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const minVal = minAmount.trim() !== '' ? Number(minAmount) : null;
    const maxVal = maxAmount.trim() !== '' ? Number(maxAmount) : null;

    return expenses
      .filter((e) => {
        if (q) {
          const matchesTitle = e.title.toLowerCase().includes(q);
          const matchesDesc = (e.description ?? '').toLowerCase().includes(q);
          if (!matchesTitle && !matchesDesc) return false;
        }
        if (groupFilter !== 'ALL' && e.groupId !== groupFilter) return false;
        if (categoryFilter !== 'ALL' && e.category !== categoryFilter) return false;
        if (payerFilter !== 'ALL' && e.paidBy !== payerFilter) return false;
        if (
          participantFilter !== 'ALL' &&
          !e.participantIds.includes(participantFilter)
        ) {
          return false;
        }
        if (!isWithinDateRange(e.date, startDate || undefined, endDate || undefined)) {
          return false;
        }
        if (minVal !== null && Number.isFinite(minVal) && e.amount < minVal) {
          return false;
        }
        if (maxVal !== null && Number.isFinite(maxVal) && e.amount > maxVal) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'oldest') return a.date.localeCompare(b.date);
        if (sortBy === 'highest') return b.amount - a.amount;
        if (sortBy === 'lowest') return a.amount - b.amount;
        if (b.date !== a.date) return b.date.localeCompare(a.date);
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [
    expenses,
    searchQuery,
    groupFilter,
    categoryFilter,
    payerFilter,
    participantFilter,
    startDate,
    endDate,
    minAmount,
    maxAmount,
    sortBy,
  ]);

  if (groups.length === 0) {
    return (
      <EmptyState
        icon={<Receipt className="w-6 h-6" />}
        title="No groups created yet"
        description="Create a group first so you can record shared expenses and split bills with participants."
        primaryAction={{ label: 'Create Your First Group', onClick: onCreateGroup }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            All Expenses
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Search, filter, inspect, and edit shared expenses across all your groups.
          </p>
        </div>
        <button
          type="button"
          onClick={onAddExpense}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-[#356AE6] hover:bg-[#2956C4] text-white transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add Expense
        </button>
      </div>

      {/* Multi-Filter Panel */}
      <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search expense title or notes..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#356AE6]/30"
            />
          </div>

          <select
            value={groupFilter}
            onChange={(e) => {
              setGroupFilter(e.target.value);
              setPayerFilter('ALL');
              setParticipantFilter('ALL');
            }}
            aria-label="Filter by group"
            className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
          >
            <option value="ALL">All Groups</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.icon} {g.name}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as 'ALL' | ExpenseCategory)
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
            value={sortBy}
            onChange={(e) =>
              setSortBy(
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
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3 items-center">
          <select
            value={payerFilter}
            onChange={(e) => setPayerFilter(e.target.value)}
            aria-label="Filter by payer"
            className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
          >
            <option value="ALL">All Payers</option>
            {memberOptions.map((m) => {
              const g = groups.find((grp) => grp.id === m.groupId);
              return (
                <option key={m.id} value={m.id}>
                  {m.name}
                  {groupFilter === 'ALL' && g ? ` (${g.name})` : ''}
                </option>
              );
            })}
          </select>

          <select
            value={participantFilter}
            onChange={(e) => setParticipantFilter(e.target.value)}
            aria-label="Filter by participant"
            className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
          >
            <option value="ALL">All Participants</option>
            {memberOptions.map((m) => {
              const g = groups.find((grp) => grp.id === m.groupId);
              return (
                <option key={m.id} value={m.id}>
                  {m.name}
                  {groupFilter === 'ALL' && g ? ` (${g.name})` : ''}
                </option>
              );
            })}
          </select>

          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            aria-label="Start date"
            className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
          />

          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            aria-label="End date"
            className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
          />

          <input
            type="number"
            min="0"
            step="0.01"
            value={minAmount}
            onChange={(e) => setMinAmount(e.target.value)}
            placeholder="Min amount"
            aria-label="Minimum amount"
            className="w-full px-3 py-2 text-sm tabular-nums rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
          />

          <input
            type="number"
            min="0"
            step="0.01"
            value={maxAmount}
            onChange={(e) => setMaxAmount(e.target.value)}
            placeholder="Max amount"
            aria-label="Maximum amount"
            className="w-full px-3 py-2 text-sm tabular-nums rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
          />

          <button
            type="button"
            onClick={clearFilters}
            disabled={!hasActiveFilters}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Clear Filters
          </button>
        </div>
      </div>

      {/* Results Table */}
      {expenses.length === 0 ? (
        <EmptyState
          icon={<Receipt className="w-6 h-6" />}
          title="No expenses recorded yet"
          description="Record your first shared bill to automatically split shares and calculate balances."
          primaryAction={{ label: 'Add First Expense', onClick: onAddExpense }}
        />
      ) : filteredExpenses.length === 0 ? (
        <EmptyState
          icon={<Search className="w-6 h-6" />}
          title="No expenses match your filters"
          description="Try broadening your search criteria or clearing active filters."
          primaryAction={{ label: 'Clear Filters', onClick: clearFilters }}
        />
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              Showing <strong className="text-slate-900 dark:text-slate-100">{filteredExpenses.length}</strong> of{' '}
              {expenses.length} expenses
            </span>
            <span>Click any row to inspect individual shares</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Expense</th>
                  <th className="py-3 px-4">Group</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Paid By</th>
                  <th className="py-3 px-4">Split</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {filteredExpenses.map((exp) => {
                  const group = groups.find((g) => g.id === exp.groupId);
                  const payer = members.find((m) => m.id === exp.paidBy);
                  const currency = group?.currency ?? 'INR';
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
                      <td
                        className="py-3.5 px-4 whitespace-nowrap"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (group) onOpenGroup(group.id);
                        }}
                      >
                        <button
                          type="button"
                          className="text-xs font-medium text-[#356AE6] dark:text-blue-400 hover:underline"
                        >
                          {group ? `${group.icon} ${group.name}` : 'Unknown'}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {exp.category}
                      </td>
                      <td className="py-3.5 px-4 text-sm text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {payer?.name ?? 'Member'}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        Equal · {exp.participantIds.length} member
                        {exp.participantIds.length === 1 ? '' : 's'}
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

      <ConfirmDialog
        open={Boolean(expenseToDelete)}
        onClose={() => setExpenseToDelete(null)}
        onConfirm={() => {
          if (expenseToDelete) deleteExpense(expenseToDelete.id);
        }}
        title="Delete Expense?"
        message={`Delete "${expenseToDelete?.title ?? ''}"?`}
        details="Balances, dashboard totals, analytics charts, and settlement suggestions will immediately recalculate."
        confirmLabel="Delete Expense"
        variant="danger"
      />
    </div>
  );
};
