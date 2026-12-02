import React from 'react';
import { Calendar, Edit3, Tag, Trash2, Users } from 'lucide-react';
import { Expense } from '../../types';
import { formatCurrency } from '../../utils/currency';
import { formatDisplayDate } from '../../utils/dateUtils';
import { useSplitmate } from '../../hooks/useSplitmate';
import { Avatar } from '../common/Avatar';
import { Modal } from '../common/Modal';

interface ExpenseDetailModalProps {
  expense: Expense | null;
  onClose: () => void;
  onEdit: (expense: Expense) => void;
  onDelete: (expense: Expense) => void;
}

export const ExpenseDetailModal: React.FC<ExpenseDetailModalProps> = ({
  expense,
  onClose,
  onEdit,
  onDelete,
}) => {
  const { groups, members } = useSplitmate();

  if (!expense) return null;

  const group = groups.find((g) => g.id === expense.groupId);
  const currency = group?.currency ?? 'INR';
  const payer = members.find((m) => m.id === expense.paidBy);
  const payerInParticipants = expense.participantIds.includes(expense.paidBy);

  return (
    <Modal
      open={Boolean(expense)}
      onClose={onClose}
      title={expense.title}
      subtitle={group ? `${group.icon} ${group.name}` : undefined}
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-5">
        <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="space-y-1 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1">
                <Tag className="w-3.5 h-3.5" />
                {expense.category}
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                {formatDisplayDate(expense.date)}
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <Users className="w-3.5 h-3.5" />
                Equal Split ({expense.participantIds.length})
              </span>
            </div>
          </div>
          <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 shrink-0">
            {formatCurrency(expense.amount, currency)}
          </p>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-500 dark:text-slate-400">Paid by</span>
          <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
            {payer && <Avatar name={payer.name} color={payer.color} size="xs" />}
            <span>{payer?.name ?? 'Unknown Member'}</span>
          </div>
        </div>

        {expense.description && (
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            {expense.description}
          </div>
        )}

        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
            Share Breakdown
          </h3>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            {expense.participantIds.map((pid) => {
              const m = members.find((mem) => mem.id === pid);
              const share = expense.shares[pid] ?? 0;
              const isPayer = pid === expense.paidBy;
              return (
                <div
                  key={pid}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 bg-white dark:bg-slate-900 text-sm"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar
                      name={m?.name ?? '?'}
                      color={m?.color ?? '#64748B'}
                      size="xs"
                    />
                    <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                      {m?.name ?? 'Unknown'}
                      {isPayer && (
                        <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                          {' '}
                          · Paid bill
                        </span>
                      )}
                    </span>
                  </div>
                  <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {formatCurrency(share, currency)}
                  </span>
                </div>
              );
            })}
            {!payerInParticipants && payer && (
              <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-slate-50 dark:bg-slate-800/50 text-sm">
                <div className="flex items-center gap-2.5">
                  <Avatar name={payer.name} color={payer.color} size="xs" />
                  <span className="text-slate-700 dark:text-slate-300">
                    {payer.name}{' '}
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      · Paid full amount (non-participant)
                    </span>
                  </span>
                </div>
                <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {formatCurrency(0, currency)}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              onClose();
              onDelete(expense);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-4 h-4" />
            Delete
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(expense);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-[#356AE6] hover:bg-[#2956C4] text-white transition-colors whitespace-nowrap"
            >
              <Edit3 className="w-4 h-4" />
              Edit Expense
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
