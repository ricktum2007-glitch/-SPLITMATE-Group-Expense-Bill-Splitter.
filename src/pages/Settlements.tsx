import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { CurrencyCode, SuggestedSettlement } from '../types';
import { formatCurrency, fromMinorUnits } from '../utils/currency';
import { formatDisplayDate, isWithinDateRange } from '../utils/dateUtils';
import { useSplitmate } from '../hooks/useSplitmate';
import { Avatar } from '../components/common/Avatar';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { EmptyState } from '../components/common/EmptyState';
import { SettleUpModal } from '../components/settlements/SettleUpModal';

interface SettlementsProps {
  onOpenGroup: (groupId: string) => void;
  onCreateGroup: () => void;
}

export const Settlements: React.FC<SettlementsProps> = ({
  onOpenGroup,
  onCreateGroup,
}) => {
  const {
    groups,
    members,
    settlements,
    allSettlementPlans,
    deleteSettlement,
  } = useSplitmate();

  const [groupFilter, setGroupFilter] = useState('ALL');
  const [payerFilter, setPayerFilter] = useState('ALL');
  const [receiverFilter, setReceiverFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<
    'ALL' | 'pending' | 'partial' | 'completed'
  >('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [activeSuggestion, setActiveSuggestion] =
    useState<SuggestedSettlement | null>(null);
  const [settlementToDelete, setSettlementToDelete] = useState<string | null>(null);

  const memberOptions = useMemo(() => {
    return groupFilter === 'ALL'
      ? members
      : members.filter((m) => m.groupId === groupFilter);
  }, [members, groupFilter]);

  const hasFilters =
    groupFilter !== 'ALL' ||
    payerFilter !== 'ALL' ||
    receiverFilter !== 'ALL' ||
    statusFilter !== 'ALL' ||
    startDate !== '' ||
    endDate !== '';

  const clearFilters = () => {
    setGroupFilter('ALL');
    setPayerFilter('ALL');
    setReceiverFilter('ALL');
    setStatusFilter('ALL');
    setStartDate('');
    setEndDate('');
  };

  // Aggregate settlement summary stats across selected scope
  const summaryStats = useMemo(() => {
    const scopedGroups =
      groupFilter === 'ALL'
        ? groups
        : groups.filter((g) => g.id === groupFilter);

    const totalsByCurrency = new Map<CurrencyCode, number>();
    let totalTransfers = 0;
    let totalDebtors = 0;
    let totalCreditors = 0;
    let totalSettled = 0;

    for (const g of scopedGroups) {
      const plan = allSettlementPlans[g.id];
      if (!plan) continue;
      totalsByCurrency.set(
        g.currency,
        (totalsByCurrency.get(g.currency) ?? 0) + plan.totalToSettleMinor
      );
      totalTransfers += plan.verified ? plan.transferCount : 0;
      totalDebtors += plan.debtorCount;
      totalCreditors += plan.creditorCount;
      totalSettled += plan.settledCount;
    }

    return {
      totalsByCurrency: Array.from(totalsByCurrency.entries()).map(
        ([currency, minor]) => ({
          currency,
          amount: fromMinorUnits(minor, currency),
          minor,
        })
      ),
      totalTransfers,
      totalDebtors,
      totalCreditors,
      totalSettled,
    };
  }, [groups, groupFilter, allSettlementPlans]);

  // Filtered suggested settlements
  const filteredSuggestions = useMemo(() => {
    if (statusFilter === 'completed' || statusFilter === 'partial') return [];

    const list: (SuggestedSettlement & { currency: CurrencyCode; groupName: string })[] =
      [];

    for (const g of groups) {
      if (groupFilter !== 'ALL' && g.id !== groupFilter) continue;
      const plan = allSettlementPlans[g.id];
      if (!plan || !plan.verified) continue;
      for (const t of plan.transfers) {
        if (payerFilter !== 'ALL' && t.fromMemberId !== payerFilter) continue;
        if (receiverFilter !== 'ALL' && t.toMemberId !== receiverFilter) continue;
        list.push({
          ...t,
          currency: g.currency,
          groupName: `${g.icon} ${g.name}`,
        });
      }
    }
    return list;
  }, [groups, groupFilter, payerFilter, receiverFilter, statusFilter, allSettlementPlans]);

  // Filtered settlement history
  const filteredHistory = useMemo(() => {
    if (statusFilter === 'pending') return [];

    return settlements
      .filter((s) => {
        if (groupFilter !== 'ALL' && s.groupId !== groupFilter) return false;
        if (payerFilter !== 'ALL' && s.fromMemberId !== payerFilter) return false;
        if (receiverFilter !== 'ALL' && s.toMemberId !== receiverFilter) return false;
        if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
        const dateRef = s.settledAt ?? s.createdAt;
        if (!isWithinDateRange(dateRef, startDate || undefined, endDate || undefined)) {
          return false;
        }
        return true;
      })
      .sort((a, b) =>
        (b.settledAt ?? b.createdAt).localeCompare(a.settledAt ?? a.createdAt)
      );
  }, [
    settlements,
    groupFilter,
    payerFilter,
    receiverFilter,
    statusFilter,
    startDate,
    endDate,
  ]);

  if (groups.length === 0) {
    return (
      <EmptyState
        icon={<ArrowLeftRight className="w-6 h-6" />}
        title="No groups to settle yet"
        description="Create a group and add shared expenses to generate simplified settlement suggestions."
        primaryAction={{ label: 'Create Your First Group', onClick: onCreateGroup }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
          Simplified Settlements
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Consolidates outstanding balances into direct payer-to-receiver transfers using deterministic greedy matching.
        </p>
      </div>

      {/* Summary Cards */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl col-span-2 sm:col-span-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Total to Settle
          </p>
          <div className="mt-1 space-y-0.5">
            {summaryStats.totalsByCurrency.length === 0 ? (
              <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                0
              </p>
            ) : (
              summaryStats.totalsByCurrency.map((item) => (
                <p
                  key={item.currency}
                  className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100"
                >
                  {formatCurrency(item.amount, item.currency)}
                </p>
              ))
            )}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Suggested Payments
          </p>
          <p className="text-lg font-bold font-mono tabular-nums text-[#356AE6] dark:text-blue-400 mt-1">
            {summaryStats.totalTransfers}
          </p>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <p className="text-xs text-slate-500 dark:text-slate-400">Debtors</p>
          <p className="text-lg font-bold font-mono tabular-nums text-red-600 dark:text-red-400 mt-1">
            {summaryStats.totalDebtors}
          </p>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <p className="text-xs text-slate-500 dark:text-slate-400">Creditors</p>
          <p className="text-lg font-bold font-mono tabular-nums text-[#16A36A] dark:text-emerald-400 mt-1">
            {summaryStats.totalCreditors}
          </p>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Fully Settled
          </p>
          <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
            {summaryStats.totalSettled}
          </p>
        </div>
      </section>

      {/* Filters */}
      <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3 items-center">
        <select
          value={groupFilter}
          onChange={(e) => {
            setGroupFilter(e.target.value);
            setPayerFilter('ALL');
            setReceiverFilter('ALL');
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
          value={payerFilter}
          onChange={(e) => setPayerFilter(e.target.value)}
          aria-label="Filter by payer"
          className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
        >
          <option value="ALL">All Payers</option>
          {memberOptions.map((m) => (
            <option key={m.id} value={m.id}>
              Payer: {m.name}
            </option>
          ))}
        </select>

        <select
          value={receiverFilter}
          onChange={(e) => setReceiverFilter(e.target.value)}
          aria-label="Filter by receiver"
          className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
        >
          <option value="ALL">All Receivers</option>
          {memberOptions.map((m) => (
            <option key={m.id} value={m.id}>
              Receiver: {m.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(
              e.target.value as 'ALL' | 'pending' | 'partial' | 'completed'
            )
          }
          aria-label="Filter by status"
          className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
        >
          <option value="ALL">All Statuses</option>
          <option value="pending">Suggested (Pending)</option>
          <option value="partial">Partial History</option>
          <option value="completed">Completed History</option>
        </select>

        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          aria-label="History start date"
          className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
        />

        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          aria-label="History end date"
          className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
        />

        <button
          type="button"
          onClick={clearFilters}
          disabled={!hasFilters}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Clear Filters
        </button>
      </div>

      {/* Section 1: Suggested Settlements */}
      {statusFilter !== 'completed' && statusFilter !== 'partial' && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Suggested Simplified Payments ({filteredSuggestions.length})
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Practical simplified settlement plan verified to bring every member&apos;s balance to zero. Suggestions are recommendations until marked settled.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#16A36A] dark:text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
              Verified plans
            </span>
          </div>

          {filteredSuggestions.length === 0 ? (
            <div className="p-10 text-center">
              <CheckCircle2 className="w-9 h-9 text-[#16A36A] dark:text-emerald-400 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                No pending settlements
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {hasFilters
                  ? 'No suggested transfers match your current filters.'
                  : 'All group balances are currently settled to zero.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredSuggestions.map((item) => {
                const fromM = members.find((m) => m.id === item.fromMemberId);
                const toM = members.find((m) => m.id === item.toMemberId);
                return (
                  <div
                    key={item.id}
                    className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <div className="space-y-2 min-w-0">
                      <button
                        type="button"
                        onClick={() => onOpenGroup(item.groupId)}
                        className="text-xs font-medium text-[#356AE6] dark:text-blue-400 hover:underline"
                      >
                        {item.groupName}
                      </button>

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

                        <ArrowRight className="w-5 h-5 text-slate-400 shrink-0" />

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
                    </div>

                    <div className="flex items-center justify-between md:justify-end gap-4 shrink-0">
                      <div className="md:text-right">
                        <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                          {formatCurrency(item.amount, item.currency)}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {fromM?.name} pays {toM?.name} · Pending
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setActiveSuggestion(item)}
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
        </section>
      )}

      {/* Section 2: Settlement History */}
      {statusFilter !== 'pending' && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Settlement History ({filteredHistory.length})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Completed and partial local settlement logs. Original group expenses remain unchanged.
            </p>
          </div>

          {filteredHistory.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No completed or partial settlements match your filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Group</th>
                    <th className="py-3 px-4">Payer</th>
                    <th className="py-3 px-4">Receiver</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Amount Paid</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                  {filteredHistory.map((stl) => {
                    const group = groups.find((g) => g.id === stl.groupId);
                    const fromM = members.find((m) => m.id === stl.fromMemberId);
                    const toM = members.find((m) => m.id === stl.toMemberId);
                    const currency = group?.currency ?? 'INR';
                    return (
                      <tr
                        key={stl.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {formatDisplayDate(stl.settledAt ?? stl.createdAt)}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => group && onOpenGroup(group.id)}
                            className="text-xs font-medium text-[#356AE6] dark:text-blue-400 hover:underline"
                          >
                            {group ? `${group.icon} ${group.name}` : 'Group'}
                          </button>
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {fromM?.name ?? 'Member'}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {toM?.name ?? 'Member'}
                        </td>
                        <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                          {stl.status === 'partial' ? (
                            <span className="font-medium text-amber-600 dark:text-amber-400">
                              Partial ({formatCurrency(stl.paidAmount, currency)} of{' '}
                              {formatCurrency(stl.amount, currency)})
                            </span>
                          ) : (
                            <span className="font-medium text-[#16A36A] dark:text-emerald-400">
                              Completed
                            </span>
                          )}
                          {stl.note && (
                            <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[180px]">
                              {stl.note}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {formatCurrency(stl.paidAmount, currency)}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSettlementToDelete(stl.id)}
                            title="Undo settlement entry"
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
        </section>
      )}

      <SettleUpModal
        suggestion={activeSuggestion}
        onClose={() => setActiveSuggestion(null)}
      />

      <ConfirmDialog
        open={Boolean(settlementToDelete)}
        onClose={() => setSettlementToDelete(null)}
        onConfirm={() => {
          if (settlementToDelete) deleteSettlement(settlementToDelete);
        }}
        title="Remove Settlement Entry?"
        message="Undo this recorded settlement?"
        details="Outstanding group balances and simplified payment suggestions will be recalculated automatically."
        confirmLabel="Remove Entry"
        variant="danger"
      />
    </div>
  );
};
