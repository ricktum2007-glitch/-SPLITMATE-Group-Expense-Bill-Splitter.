import React from 'react';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  details?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary' | 'success';
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  onClose,
  onConfirm,
  title,
  message,
  details,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
}) => {
  const confirmButtonClass =
    variant === 'danger'
      ? 'bg-red-600 hover:bg-red-700 text-white'
      : variant === 'success'
      ? 'bg-[#16A36A] hover:bg-[#138959] text-white'
      : 'bg-[#356AE6] hover:bg-[#2956C4] text-white';

  const Icon =
    variant === 'danger'
      ? AlertTriangle
      : variant === 'success'
      ? CheckCircle2
      : Info;

  const iconWrapClass =
    variant === 'danger'
      ? 'bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400'
      : variant === 'success'
      ? 'bg-[#E8F7EF] text-[#16A36A] dark:bg-emerald-950/50 dark:text-emerald-400'
      : 'bg-[#EAF1FF] text-[#356AE6] dark:bg-blue-950/50 dark:text-blue-400';

  return (
    <Modal open={open} onClose={onClose} title={title} maxWidthClass="max-w-md">
      <div className="space-y-4">
        <div className="flex items-start gap-3.5">
          <div className={`p-2.5 rounded-lg shrink-0 ${iconWrapClass}`}>
            <Icon className="w-5 h-5" />
          </div>
          <div className="space-y-1.5 text-sm">
            <p className="text-slate-800 dark:text-slate-200 leading-relaxed">
              {message}
            </p>
            {details && (
              <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                {details}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${confirmButtonClass}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
};
