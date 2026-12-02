import React, { useEffect, useState } from 'react';
import { MEMBER_COLORS, Member } from '../../types';
import { validateMemberInput } from '../../utils/validation';
import { useSplitmate } from '../../hooks/useSplitmate';
import { Avatar } from '../common/Avatar';
import { Modal } from '../common/Modal';

interface MemberFormModalProps {
  open: boolean;
  onClose: () => void;
  groupId: string;
  editingMember?: Member | null;
}

export const MemberFormModal: React.FC<MemberFormModalProps> = ({
  open,
  onClose,
  groupId,
  editingMember,
}) => {
  const { members, addMember, updateMember } = useSplitmate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [color, setColor] = useState(MEMBER_COLORS[0]);
  const [errors, setErrors] = useState<string[]>([]);

  const groupMembers = members.filter((m) => m.groupId === groupId);

  useEffect(() => {
    if (!open) return;
    if (editingMember) {
      setName(editingMember.name);
      setEmail(editingMember.email ?? '');
      setPhone(editingMember.phone ?? '');
      setColor(editingMember.color);
    } else {
      setName('');
      setEmail('');
      setPhone('');
      const nextColor = MEMBER_COLORS[groupMembers.length % MEMBER_COLORS.length];
      setColor(nextColor);
    }
    setErrors([]);
  }, [open, editingMember, groupMembers.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const otherNames = groupMembers
      .filter((m) => m.id !== editingMember?.id)
      .map((m) => m.name);

    const validation = validateMemberInput({ name, email, phone }, otherNames);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    if (editingMember) {
      updateMember(editingMember.id, { name, email, phone, color });
    } else {
      addMember({ groupId, name, email, phone, color });
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingMember ? 'Edit Member' : 'Add Group Member'}
      subtitle="Contact details are stored locally for reference only."
      maxWidthClass="max-w-md"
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

        <div className="flex items-center gap-3.5 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
          <Avatar name={name || 'New Member'} color={color} size="lg" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {name.trim() || 'Member Preview'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {email.trim() || phone.trim() || 'Avatar initials & badge color'}
            </p>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
            Member Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Priya Sharma"
            maxLength={60}
            autoFocus
            className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#356AE6]/30 focus:border-[#356AE6]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Email (Optional)
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#356AE6]/30 focus:border-[#356AE6]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Phone (Optional)
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#356AE6]/30 focus:border-[#356AE6]"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-2">
            Avatar Color
          </label>
          <div className="flex flex-wrap gap-2">
            {MEMBER_COLORS.map((swatch) => (
              <button
                key={swatch}
                type="button"
                onClick={() => setColor(swatch)}
                aria-label={`Select color ${swatch}`}
                className={`w-8 h-8 rounded-full transition-transform ${
                  color === swatch
                    ? 'ring-2 ring-offset-2 ring-[#356AE6] dark:ring-offset-slate-900 scale-105'
                    : 'hover:scale-105'
                }`}
                style={{ backgroundColor: swatch }}
              />
            ))}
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
            {editingMember ? 'Save Member' : 'Add Member'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
