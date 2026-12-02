import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, CheckSquare, Square } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  Expense,
  ExpenseCategory,
} from '../../types';
import { calculateEqualSplit } from '../../utils/calculations';
import {
  CURRENCIES,
  formatCurrency,
  parseAmountInput,
} from '../../utils/currency';
import { formatDisplayDate, getTodayISO } from '../../utils/dateUtils';
import { validateExpenseInput } from '../../utils/validation';
import { useSplitmate } from '../../hooks/useSplitmate';
import { Avatar } from '../common/Avatar';
import { Modal } from '../common/Modal';

interface ExpenseFormModalProps {
  open: boolean;
  onClose: () => void;
  defaultGroupId?: string;
  lockGroup?: boolean;
  editingExpense?: Expense | null;
}

export const ExpenseFormModal: React.FC<ExpenseFormModalProps> = ({
  open,
  onClose,
  defaultGroupId,
  lockGroup = false,
  editingExpense,
}) => {
  const { groups, members, addExpense, updateExpense } = useSplitmate();

  const [step, setStep] = useState<'form' | 'confirm'>('form');
  const [groupId, setGroupId] = useState<string>('');
  const [title, setTitle] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Food & Dining');
  const [date, setDate] = useState(getTodayISO());
  const [paidBy, setPaidBy] = useState('');
  const [participantIds, setParticipantIds] = useState<string[]>([]);
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<string[]>([]);

  const selectedGroup = useMemo(
    () => groups.find((g) => g.id === groupId) ?? null,
    [groups, groupId]
  );

  const groupMembers = useMemo(
    () => members.filter((m) => m.groupId === groupId),
    [members, groupId]
  );

  useEffect(() => {
    if (!open) return;
    setStep('form');
    setErrors([]);

    if (editingExpense) {
      setGroupId(editingExpense.groupId);
      setTitle(editingExpense.title);
      setAmountStr(String(editingExpense.amount));
      setCategory(editingExpense.category);
      setDate(editingExpense.date);
      setPaidBy(editingExpense.paidBy);
      setParticipantIds([...editingExpense.participantIds]);
      setDescription(editingExpense.description ?? '');
      return;
    }

    const initialGroupId =
      defaultGroupId || (groups.length > 0 ? groups[0].id : '');
    setGroupId(initialGroupId);
    setTitle('');
    setAmountStr('');
    setCategory('Food & Dining');
    setDate(getTodayISO());
    setDescription('');

    const initialMembers = members.filter((m) => m.groupId === initialGroupId);
    const currentUser =
      initialMembers.find((m) => m.isCurrentUser) ?? initialMembers[0];
    setPaidBy(currentUser?.id ?? '');
    setParticipantIds(initialMembers.map((m) => m.id));
  }, [open, editingExpense, defaultGroupId, groups, members]);

  const handleGroupChange = (nextGroupId: string) => {
    setGroupId(nextGroupId);
    const nextMembers = members.filter((m) => m.groupId === nextGroupId);
    const currentUser =
      nextMembers.find((m) => m.isCurrentUser) ?? nextMembers[0];
    setPaidBy(currentUser?.id ?? '');
    setParticipantIds(nextMembers.map((m) => m.id));
  };

  const toggleParticipant = (memberId: string) => {
    setParticipantIds((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId]
    );
  };

  const parsedAmount = parseAmountInput(amountStr);
  const currency = selectedGroup?.currency ?? 'INR';

  const splitPreview = useMemo(() => {
    if (!parsedAmount || participantIds.length === 0) return null;
    return calculateEqualSplit(parsedAmount, participantIds, currency);
  }, [parsedAmount, participantIds, currency]);

  const handleProceedToReview = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateExpenseInput({
      title,
      amount: parsedAmount,
      category,
      date,
      paidBy,
      participantIds,
      validMemberIds: groupMembers.map((m) => m.id),
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors([]);
    setStep('confirm');
  };

  const handleConfirmSave = () => {
    if (!parsedAmount || !selectedGroup) return;

    const payload = {
      groupId: selectedGroup.id,
      title,
      amount: parsedAmount,
      category,
      date,
      paidBy,
      participantIds,
      description,
    };

    if (editingExpense) {
      updateExpense(editingExpense.id, payload);
    } else {
      addExpense(payload);
    }
    onClose();
  };

  const payerMember = groupMembers.find((m) => m.id === paidBy);
  const payerIncluded = participantIds.includes(paidBy);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        step === 'confirm'
          ? 'Review & Confirm Expense'
          : editingExpense
          ? 'Edit Expense'
          : 'Add Shared Expense'
      }
      subtitle={
        step === 'confirm'
          ? 'Verify payer, selected participants, and individual shares before saving.'
          : selectedGroup
          ? `${selectedGroup.icon} ${selectedGroup.name} · ${selectedGroup.currency}`
          : 'Select a group to record a shared expense.'
      }
      maxWidthClass="max-w-xl"
    >
      {groups.length === 0 ? (
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Create a group before adding expenses.
        </p>
      ) : step === 'form' ? (
        <form onSubmit={handleProceedToReview} className="space-y-4">
          {errors.length > 0 && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-sm text-red-700 dark:text-red-300">
              <ul className="list-disc pl-4 space-y-1">
                {errors.map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {!lockGroup && !editingExpense && (
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Group <span className="text-red-500">*</span>
              </label>
              <select
                value={groupId}
                onChange={(e) => handleGroupChange(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#356AE6]/30 focus:border-[#356AE6]"
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.icon} {g.name} ({g.currency})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Expense Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Dinner at Coastal Kitchen"
                maxLength={100}
                autoFocus
                className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#356AE6]/30 focus:border-[#356AE6]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Amount ({CURRENCIES[currency].symbol}) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                inputMode="decimal"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="0.00"
                className="w-full px-3.5 py-2.5 text-sm tabular-nums rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#356AE6]/30 focus:border-[#356AE6]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full px-3 py-2.5 text-sm rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#356AE6]/30 focus:border-[#356AE6]"
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2.5 text-sm tabular-nums rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#356AE6]/30 focus:border-[#356AE6]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Paid By <span className="text-red-500">*</span>
              </label>
              <select
                value={paidBy}
                onChange={(e) => setPaidBy(e.target.value)}
                className="w-full px-3 py-2.5 text-sm rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#356AE6]/30 focus:border-[#356AE6]"
              >
                {groupMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                    {m.isCurrentUser ? ' (You)' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Participants selector */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Participants ({participantIds.length} of {groupMembers.length} selected)
              </label>
              <div className="flex items-center gap-3 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setParticipantIds(groupMembers.map((m) => m.id))}
                  className="text-[#356AE6] dark:text-blue-400 hover:underline"
                >
                  Select all
                </button>
                <span className="text-slate-300 dark:text-slate-700">·</span>
                <button
                  type="button"
                  onClick={() => setParticipantIds([])}
                  className="text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:underline"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
              {groupMembers.map((m) => {
                const isSelected = participantIds.includes(m.id);
                const memberShare = splitPreview?.shares[m.id];
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggleParticipant(m.id)}
                    className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg border text-left transition-colors ${
                      isSelected
                        ? 'bg-[#EAF1FF]/70 dark:bg-blue-950/40 border-[#356AE6] text-slate-900 dark:text-slate-100'
                        : 'bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {isSelected ? (
                        <CheckSquare className="w-4 h-4 text-[#356AE6] dark:text-blue-400 shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <Avatar name={m.name} color={m.color} size="xs" />
                      <span className="text-sm font-medium truncate">
                        {m.name}
                        {m.id === paidBy ? ' · Payer' : ''}
                      </span>
                    </div>
                    {isSelected && memberShare !== undefined && (
                      <span className="text-xs font-mono font-semibold tabular-nums text-[#356AE6] dark:text-blue-300 shrink-0">
                        {formatCurrency(memberShare, currency)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {!payerIncluded && payerMember && participantIds.length > 0 && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                Note: {payerMember.name} paid the bill and is not sharing the cost, so their full payment counts as credit.
              </p>
            )}
          </div>

          <div className="flex items-center justify-between gap-4 px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-xs">
            <span className="text-slate-600 dark:text-slate-300">
              Split Method: <strong className="text-slate-900 dark:text-slate-100">Equal Split</strong>
            </span>
            <span className="font-mono font-medium tabular-nums text-slate-700 dark:text-slate-200">
              {splitPreview
                ? `~${formatCurrency(
                    splitPreview.baseShareMinor / 100,
                    currency
                  )} / person`
                : 'Enter amount & participants'}
            </span>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Description / Notes (Optional)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Receipt note, venue details, or context..."
              rows={2}
              maxLength={260}
              className="w-full px-3.5 py-2 text-sm rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#356AE6]/30 focus:border-[#356AE6] resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium rounded-lg bg-[#356AE6] hover:bg-[#2956C4] text-white transition-colors whitespace-nowrap"
            >
              Review Expense
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {category} · {formatDisplayDate(date)} · Equal Split
                </p>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                  {title.trim()}
                </h3>
              </div>
              <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 shrink-0">
                {formatCurrency(parsedAmount ?? 0, currency)}
              </p>
            </div>

            <div className="pt-2.5 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-sm">
              <span className="text-slate-500 dark:text-slate-400">Paid by</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                {payerMember && (
                  <Avatar name={payerMember.name} color={payerMember.color} size="xs" />
                )}
                {payerMember?.name ?? 'Unknown'}
              </span>
            </div>

            {description.trim() && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300">
                {description.trim()}
              </div>
            )}
          </div>

          <div>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2">
              Individual Shares ({participantIds.length} participants)
            </h4>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              {participantIds.map((pid) => {
                const m = groupMembers.find((gm) => gm.id === pid);
                const share = splitPreview?.shares[pid] ?? 0;
                const isPayer = pid === paidBy;
                const netEffect = isPayer ? (parsedAmount ?? 0) - share : -share;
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
                        {m?.name ?? 'Member'}
                        {isPayer && (
                          <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                            {' '}
                            · Payer
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {formatCurrency(share, currency)}
                      </p>
                      <p
                        className={`text-[11px] font-mono tabular-nums ${
                          netEffect > 0
                            ? 'text-[#16A36A] dark:text-emerald-400'
                            : netEffect < 0
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-slate-500'
                        }`}
                      >
                        {netEffect > 0
                          ? `Net credit ${formatCurrency(netEffect, currency, { showSign: true })}`
                          : netEffect < 0
                          ? `Net owes ${formatCurrency(Math.abs(netEffect), currency)}`
                          : 'Settled'}
                      </p>
                    </div>
                  </div>
                );
              })}

              {!payerIncluded && payerMember && (
                <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-[#E8F7EF]/60 dark:bg-emerald-950/30 text-sm">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar
                      name={payerMember.name}
                      color={payerMember.color}
                      size="xs"
                    />
                    <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                      {payerMember.name}{' '}
                      <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                        · Payer (non-participant)
                      </span>
                    </span>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                      {formatCurrency(0, currency)} share
                    </p>
                    <p className="text-[11px] font-mono tabular-nums text-[#16A36A] dark:text-emerald-400">
                      Net credit {formatCurrency(parsedAmount ?? 0, currency, { showSign: true })}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setStep('form')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Edit
            </button>
            <button
              type="button"
              onClick={handleConfirmSave}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-[#16A36A] hover:bg-[#138959] text-white transition-colors whitespace-nowrap"
            >
              <Check className="w-4 h-4" />
              {editingExpense ? 'Save Updated Expense' : 'Confirm & Save Expense'}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
};
