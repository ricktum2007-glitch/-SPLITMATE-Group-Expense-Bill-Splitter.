import React, { useRef, useState } from 'react';
import { ArrowRight, ShieldCheck, Upload } from 'lucide-react';
import { CurrencyCode, SplitmateBackup } from '../../types';
import { CURRENCY_LIST } from '../../utils/currency';
import { useSplitmate } from '../../hooks/useSplitmate';
import { ConfirmDialog } from '../common/ConfirmDialog';

interface WelcomeSetupProps {
  onStartWithFirstGroup: () => void;
}

export const WelcomeSetup: React.FC<WelcomeSetupProps> = ({
  onStartWithFirstGroup,
}) => {
  const {
    settings,
    completeOnboarding,
    validateImportJson,
    applyImportedBackup,
    addToast,
  } = useSplitmate();

  const [name, setName] = useState(
    settings.currentUserName === 'You' ? '' : settings.currentUserName
  );
  const [currency, setCurrency] = useState<CurrencyCode>(
    settings.defaultCurrency
  );
  const [pendingImport, setPendingImport] = useState<SplitmateBackup | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = (e: React.FormEvent, openGroupModal = false) => {
    e.preventDefault();
    completeOnboarding({
      currentUserName: name.trim() || 'You',
      defaultCurrency: currency,
    });
    if (openGroupModal) {
      onStartWithFirstGroup();
    }
  };

  const handleImportSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const res = validateImportJson(text);
      if (!res.valid || !res.data) {
        addToast({
          type: 'error',
          title: 'Invalid Backup File',
          description: res.errors[0] ?? 'Could not validate the selected JSON file.',
        });
      } else {
        setPendingImport(res.data);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="min-h-screen bg-[#F5F7FB] dark:bg-[#0B1120] text-[#1E293B] dark:text-slate-100 flex flex-col justify-between px-4 py-8 sm:px-6 lg:px-8">
      <div className="w-full max-w-2xl mx-auto my-auto space-y-6">
        {/* Brand Header */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-[#14213D] text-white flex items-center justify-center font-bold text-sm tracking-tight">
              SM
            </span>
            <div>
              <p className="text-lg font-bold tracking-tight text-[#14213D] dark:text-white leading-tight">
                SPLITMATE
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Split Fair. Settle Easy.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            Restore Backup
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportSelect}
            className="hidden"
          />
        </div>

        {/* Main Onboarding Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-10 shadow-sm space-y-7">
          <div className="space-y-2.5">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Welcome to your fresh SPLITMATE workspace
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
              Set your display name and preferred currency to get started. Everything stays private and stored locally in this browser—no account required.
            </p>
          </div>

          <form onSubmit={(e) => handleSubmit(e, false)} className="space-y-6">
            <div>
              <label
                htmlFor="onboarding-name"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5"
              >
                Your Name
              </label>
              <input
                id="onboarding-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Alex, Priya, Sam (optional — defaults to You)"
                maxLength={60}
                autoFocus
                className="w-full px-4 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#356AE6]/30 focus:border-[#356AE6]"
              />
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                Automatically added as your profile whenever you create a new group.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-2">
                Default Currency
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {CURRENCY_LIST.map((cur) => {
                  const selected = currency === cur.code;
                  return (
                    <button
                      key={cur.code}
                      type="button"
                      onClick={() => setCurrency(cur.code)}
                      className={`p-3 rounded-xl border text-left transition-colors ${
                        selected
                          ? 'bg-[#EAF1FF] dark:bg-blue-950/50 border-[#356AE6] text-slate-900 dark:text-slate-100'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span className="text-base font-bold font-mono block">
                        {cur.symbol}
                      </span>
                      <span className="text-xs font-semibold block mt-0.5">
                        {cur.code}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                        {cur.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
              <button
                type="button"
                onClick={(e) => handleSubmit(e, true)}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold rounded-xl bg-[#356AE6] hover:bg-[#2956C4] text-white transition-colors whitespace-nowrap"
              >
                <span>Create Your First Group</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="submit"
                className="inline-flex items-center justify-center px-5 py-3 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                Go to Empty Dashboard
              </button>
            </div>
          </form>

          <div className="pt-5 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
            <ShieldCheck className="w-4 h-4 text-[#16A36A] dark:text-emerald-400 shrink-0" />
            <span>
              100% browser-local storage · No sign-up, no cloud tracking, and zero pre-filled data.
            </span>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingImport)}
        onClose={() => setPendingImport(null)}
        onConfirm={() => {
          if (pendingImport) {
            applyImportedBackup(pendingImport);
          }
        }}
        title="Restore SPLITMATE Backup?"
        message={`Import ${pendingImport?.groups.length ?? 0} group(s), ${
          pendingImport?.expenses.length ?? 0
        } expense(s), and ${pendingImport?.settlements.length ?? 0} settlement(s)?`}
        details="Your backup file passed schema and integrity checks and will open directly into your restored workspace."
        confirmLabel="Restore Workspace"
        variant="primary"
      />
    </div>
  );
};
