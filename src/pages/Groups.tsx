import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Edit3,
  FolderPlus,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { GROUP_TYPES, Group, GroupType } from '../types';
import { formatCurrency } from '../utils/currency';
import { formatDisplayDate } from '../utils/dateUtils';
import { useSplitmate } from '../hooks/useSplitmate';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { EmptyState } from '../components/common/EmptyState';

interface GroupsProps {
  onOpenGroup: (groupId: string) => void;
  onCreateGroup: () => void;
  onEditGroup: (group: Group) => void;
}

export const Groups: React.FC<GroupsProps> = ({
  onOpenGroup,
  onCreateGroup,
  onEditGroup,
}) => {
  const { groups, groupSummariesMap, deleteGroup } = useSplitmate();

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | GroupType>('ALL');
  const [dateFilter, setDateFilter] = useState<'all' | '7d' | '30d'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'name'>('newest');
  const [groupToDelete, setGroupToDelete] = useState<Group | null>(null);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    typeFilter !== 'ALL' ||
    dateFilter !== 'all' ||
    sortBy !== 'newest';

  const clearFilters = () => {
    setSearchQuery('');
    setTypeFilter('ALL');
    setDateFilter('all');
    setSortBy('newest');
  };

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const now = Date.now();

    return groups
      .filter((g) => {
        if (q) {
          const matchesName = g.name.toLowerCase().includes(q);
          const matchesDesc = g.description.toLowerCase().includes(q);
          if (!matchesName && !matchesDesc) return false;
        }
        if (typeFilter !== 'ALL' && g.type !== typeFilter) return false;
        if (dateFilter !== 'all') {
          const createdTs = new Date(g.createdAt).getTime();
          const daysLimit = dateFilter === '7d' ? 7 : 30;
          if (now - createdTs > daysLimit * 86400000) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'oldest') return a.createdAt.localeCompare(b.createdAt);
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [groups, searchQuery, typeFilter, dateFilter, sortBy]);

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            My Expense Groups
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Organize trips, roommates, friends, and events with independent currencies.
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateGroup}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-[#356AE6] hover:bg-[#2956C4] text-white transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Create New Group
        </button>
      </div>

      {/* Filters */}
      {groups.length > 0 && (
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
          <div className="lg:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search groups by name..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#356AE6]/30 focus:border-[#356AE6]"
            />
          </div>

          <div className="lg:col-span-3">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'ALL' | GroupType)}
              aria-label="Filter by group type"
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#356AE6]/30"
            >
              <option value="ALL">All Group Types</option>
              {GROUP_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as 'all' | '7d' | '30d')}
              aria-label="Filter by creation date"
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#356AE6]/30"
            >
              <option value="all">Created Any Time</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'newest' | 'oldest' | 'name')
              }
              aria-label="Sort groups"
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#356AE6]/30"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="name">Name (A–Z)</option>
            </select>
          </div>

          <div className="lg:col-span-1 flex justify-end">
            <button
              type="button"
              onClick={clearFilters}
              disabled={!hasActiveFilters}
              title="Clear filters"
              className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap w-full sm:w-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="lg:hidden">Clear Filters</span>
            </button>
          </div>
        </div>
      )}

      {/* Groups Grid */}
      {groups.length === 0 ? (
        <EmptyState
          icon={<FolderPlus className="w-6 h-6" />}
          title="No expense groups yet"
          description="Create your first group to start recording shared expenses, tracking member balances, and generating simplified settlements."
          primaryAction={{
            label: 'Create Your First Group',
            onClick: onCreateGroup,
          }}
        />
      ) : filteredGroups.length === 0 ? (
        <EmptyState
          icon={<Users className="w-6 h-6" />}
          title="No matching groups"
          description="Try adjusting your search query or clearing your active filters."
          primaryAction={{
            label: 'Clear Filters',
            onClick: clearFilters,
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredGroups.map((group) => {
            const summary = groupSummariesMap[group.id];
            const userBalMinor = summary?.currentUserBalanceMinor ?? 0;

            return (
              <div
                key={group.id}
                className="flex flex-col justify-between bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenGroup(group.id)}
                      className="flex items-center gap-3 text-left min-w-0 group"
                    >
                      <span className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xl shrink-0">
                        {group.icon}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 group-hover:text-[#356AE6] dark:group-hover:text-blue-400 transition-colors truncate">
                          {group.name}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {group.type} · {group.currency} · {group.memberIds.length} member
                          {group.memberIds.length === 1 ? '' : 's'}
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEditGroup(group)}
                        aria-label={`Edit ${group.name}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setGroupToDelete(group)}
                        aria-label={`Delete ${group.name}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {group.description && (
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-3 line-clamp-2 leading-relaxed">
                      {group.description}
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                    <div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Total Spent
                      </p>
                      <p className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                        {formatCurrency(summary?.totalExpenses ?? 0, group.currency)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Your Balance
                      </p>
                      <p
                        className={`text-sm font-bold font-mono tabular-nums mt-0.5 ${
                          userBalMinor > 0
                            ? 'text-[#16A36A] dark:text-emerald-400'
                            : userBalMinor < 0
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {userBalMinor === 0
                          ? 'Settled'
                          : formatCurrency(summary?.currentUserBalance ?? 0, group.currency, {
                              showSign: true,
                            })}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Created {formatDisplayDate(group.createdAt)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenGroup(group.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#356AE6] dark:text-blue-400 hover:underline whitespace-nowrap"
                  >
                    <span>Open Group</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(groupToDelete)}
        onClose={() => setGroupToDelete(null)}
        onConfirm={() => {
          if (groupToDelete) deleteGroup(groupToDelete.id);
        }}
        title="Delete Expense Group?"
        message={`Are you sure you want to delete "${groupToDelete?.name ?? ''}"?`}
        details="This will permanently delete all members, shared expenses, and settlement history belonging to this group from your browser storage."
        confirmLabel="Delete Group"
        variant="danger"
      />
    </div>
  );
};
