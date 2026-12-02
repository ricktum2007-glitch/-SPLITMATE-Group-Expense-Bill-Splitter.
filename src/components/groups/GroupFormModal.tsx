import React, { useEffect, useState } from 'react';
import {
  CurrencyCode,
  GROUP_ICONS,
  GROUP_TYPES,
  Group,
  GroupType,
} from '../../types';
import { CURRENCY_LIST } from '../../utils/currency';
import { validateGroupInput } from '../../utils/validation';
import { useSplitmate } from '../../hooks/useSplitmate';
import { Modal } from '../common/Modal';

interface GroupFormModalProps {
  open: boolean;
  onClose: () => void;
  editingGroup?: Group | null;
  onCreated?: (group: Group) => void;
}

export const GroupFormModal: React.FC<GroupFormModalProps> = ({
  open,
  onClose,
  editingGroup,
  onCreated,
}) => {
  const { settings, createGroup, updateGroup } = useSplitmate();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<GroupType>('Trip');
  const [icon, setIcon] = useState<string>(GROUP_ICONS[0]);
  const [currency, setCurrency] = useState<CurrencyCode>(settings.defaultCurrency);
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    if (editingGroup) {
      setName(editingGroup.name);
      setDescription(editingGroup.description);
      setType(editingGroup.type);
      setIcon(editingGroup.icon);
      setCurrency(editingGroup.currency);
    } else {
      setName('');
      setDescription('');
      setType('Trip');
      setIcon(GROUP_ICONS[0]);
      setCurrency(settings.defaultCurrency);
    }
    setErrors([]);
  }, [open, editingGroup, settings.defaultCurrency]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateGroupInput({ name, currency, type });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    if (editingGroup) {
      updateGroup(editingGroup.id, {
        name,
        description,
        type,
        icon,
        currency,
      });
      onClose();
    } else {
      const created = createGroup({
        name,
        description,
        type,
        icon,
        currency,
      });
      onClose();
      onCreated?.(created);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingGroup ? 'Edit Group' : 'Create New Group'}
      subtitle={
        editingGroup
          ? 'Update group settings. Existing expenses and balances stay intact.'
          : 'You will automatically be added as the first group member.'
      }
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errors.length > 0 && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-sm text-red-700 dark:text-red-300">
            <ul className="list-disc pl-4 space-y-1">
              {errors.map((err, idx) => (
                <li key={idx}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
            Group Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Goa Beach Weekend, Flat 4B Roommates"
            maxLength={80}
            autoFocus
            className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#356AE6]/30 focus:border-[#356AE6]"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
            Description
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional note about what expenses this group tracks"
            rows={2}
            maxLength={220}
            className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#356AE6]/30 focus:border-[#356AE6] resize-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Group Type
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as GroupType)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#356AE6]/30 focus:border-[#356AE6]"
            >
              {GROUP_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Currency <span className="text-red-500">*</span>
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#356AE6]/30 focus:border-[#356AE6]"
            >
              {CURRENCY_LIST.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.symbol} {c.code} — {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-2">
            Group Icon
          </label>
          <div className="grid grid-cols-6 gap-2">
            {GROUP_ICONS.map((emoji) => {
              const selected = icon === emoji;
              return (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setIcon(emoji)}
                  className={`h-10 rounded-lg text-lg flex items-center justify-center border transition-colors ${
                    selected
                      ? 'bg-[#EAF1FF] dark:bg-blue-950/60 border-[#356AE6] ring-1 ring-[#356AE6]'
                      : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {emoji}
                </button>
              );
            })}
          </div>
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
            {editingGroup ? 'Save Changes' : 'Create Group'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
