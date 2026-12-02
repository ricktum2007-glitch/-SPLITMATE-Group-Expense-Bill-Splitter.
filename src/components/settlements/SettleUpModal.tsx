import React, { useEffect, useState } from 'react';
import { ArrowRight, Info } from 'lucide-react';
import { SuggestedSettlement } from '../../types';
import {
  CURRENCIES,
  formatCurrency,
  fromMinorUnits,
  parseAmountInput,
  toMinorUnits,
} from '../../utils/currency';
import { useSplitmate } from '../../hooks/useSplitmate';
import { Avatar } from '../common/Avatar';
import { Modal } from '../common/Modal';

interface SettleUpModalProps {
  suggestion: SuggestedSettlement | null;
  onClose: () => void;
}

export const SettleUpModal: React.FC<SettleUpModalProps> = ({
  suggestion,
  onClose,
}) => {
  const { groups, members, recordSettlement } = useSplitmate();

  const [paymentMode, setPaymentMode] = useState<'full' | 'partial'>('full');
  const [partialAmountStr, setPartialAmountStr] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const group = suggestion
    ? groups.find((g) => g.id === suggestion.groupId) ?? null
    : null;
  const currency = group?.currency ?? 'INR';
  const fromMember = suggestion
    ? members.find((m) => m.id === suggestion.fromMemberId) ?? null
    : null;
  const toMember = suggestion
    ? members.find((m) => m.id === suggestion.toMemberId) ?? null
    : null;

  useEffect(() => {
    if (!suggestion) return;
    setPaymentMode('full');
    setPartialAmountStr(String(suggestion.amount));
    setNote('');
    setError(null);
  }, [suggestion]);

  if (!suggestion || !group || !fromMember || !toMember) return null;

  const suggestedMinor = toMinorUnits(suggestion.amount, currency);
  const parsedPartial = parseAmountInput(partialAmountStr);
  const effectivePaidMinor =
    paymentMode === 'full'
      ? suggestedMinor
      : parsedPartial !== null
      ? toMinorUnits(parsedPartial, currency)
      : 0;
  const remainingMinor = Math.max(0, suggestedMinor - effectivePaidMinor);

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (paymentMode === 'partial') {
      if (parsedPartial === null || effectivePaidMinor <= 0) {
        setError('Enter a valid partial payment amount greater than zero.');
        return;
      }
      if (effectivePaidMinor > suggestedMinor) {
        setError(
          `Payment cannot exceed the suggested settlement of ${formatCurrency(
            suggestion.amount,
            currency
          )}.`
        );
        return;
      }
    }

    recordSettlement({
      groupId: suggestion.groupId,
      fromMemberId: suggestion.fromMemberId,
      toMemberId: suggestion.toMemberId,
      suggestedAmount: suggestion.amount,
      paidAmount: fromMinorUnits(effectivePaidMinor, currency),
      note,
    });
    onClose();
  };

  return (
    <Modal
      open={Boolean(suggestion)}
      onClose={onClose}
      title="Confirm Settlement"
      subtitle={`${group.icon} ${group.name}`}
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleConfirm} className="space-y-4">
        {/* Payer -> Receiver visual card */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Avatar name={fromMember.name} color={fromMember.color} size="sm" />
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-red-600 dark:text-red-400">
                  Payer
                </p>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {fromMember.name}
                </p>
              </div>
            </div>

            <ArrowRight className="w-5 h-5 text-slate-400 shrink-0" />

            <div className="flex items-center gap-2 min-w-0 justify-end text-right">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#16A36A] dark:text-emerald-400">
                  Receiver
                </p>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {toMember.name}
                </p>
              </div>
              <Avatar name={toMember.name} color={toMember.color} size="sm" />
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-sm">
            <span className="text-slate-500 dark:text-slate-400">
              Suggested settlement
            </span>
            <span className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {formatCurrency(suggestion.amount, currency)}
            </span>
          </div>
        </div>

        {/* Full vs Partial mode toggle */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => {
              setPaymentMode('full');
              setError(null);
            }}
            className={`py-2 text-xs font-semibold rounded-md transition-colors ${
              paymentMode === 'full'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Full Settlement
          </button>
          <button
            type="button"
            onClick={() => {
              setPaymentMode('partial');
              setPartialAmountStr(
                String(
                  fromMinorUnits(Math.max(1, Math.floor(suggestedMinor / 2)), currency)
                )
              );
              setError(null);
            }}
            className={`py-2 text-xs font-semibold rounded-md transition-colors ${
              paymentMode === 'partial'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Partial Payment
          </button>
        </div>

        {paymentMode === 'partial' && (
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Amount Paid ({CURRENCIES[currency].symbol})
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              max={suggestion.amount}
              value={partialAmountStr}
              onChange={(e) => {
                setPartialAmountStr(e.target.value);
                setError(null);
              }}
              className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#356AE6]/30 focus:border-[#356AE6]"
            />
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Remaining outstanding after payment:</span>
              <span className="font-mono font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                {formatCurrency(fromMinorUnits(remainingMinor, currency), currency)}
              </span>
            </div>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
            Reference Note (Optional)
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g., Paid via UPI / Cash / Bank transfer"
            maxLength={120}
            className="w-full px-3.5 py-2 text-sm rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#356AE6]/30 focus:border-[#356AE6]"
          />
        </div>

        {error && (
          <p className="text-xs text-red-600 dark:text-red-400 font-medium">{error}</p>
        )}

        {/* Mandatory local-only notice */}
        <div className="flex items-start gap-2.5 p-3 rounded-lg bg-[#EAF1FF]/70 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-900 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
          <Info className="w-4 h-4 text-[#356AE6] dark:text-blue-400 shrink-0 mt-0.5" />
          <span>
            SPLITMATE records this settlement locally in your browser to update group balances. It does not transfer actual money or connect to payment services.
          </span>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium rounded-lg bg-[#16A36A] hover:bg-[#138959] text-white transition-colors whitespace-nowrap"
          >
            {paymentMode === 'partial'
              ? 'Record Partial Settlement'
              : 'Mark as Settled'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
