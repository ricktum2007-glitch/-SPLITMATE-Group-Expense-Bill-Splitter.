import React, { useRef, useState } from 'react';
import {
  Check,
  Download,
  Moon,
  Sparkles,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { CurrencyCode, SplitmateBackup } from '../types';
import { CURRENCY_LIST } from '../utils/currency';
import { useSplitmate } from '../hooks/useSplitmate';
import { ConfirmDialog } from '../components/common/ConfirmDialog';

export const Settings: React.FC = () => {
  const {
    groups,
    members,
    expenses,
    settlements,
    settings,
    updateSettings,
    exportBackup,
    validateImportJson,
    applyImportedBackup,
    clearAllData,
    loadSampleData,
    clearSampleData,
    addToast,
  } = useSplitmate();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [profileName, setProfileName] = useState(settings.currentUserName);
  const [pendingImport, setPendingImport] = useState<SplitmateBackup | null>(null);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const hasSampleGroups = groups.some((g) => g.id.startsWith('grp_sample_'));

  const handleSaveProfileName = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = profileName.trim();
    if (!trimmed) {
      addToast({
        type: 'error',
        title: 'Invalid Name',
        description: 'Display name cannot be blank.',
      });
      return;
    }
    updateSettings({ currentUserName: trimmed });
    addToast({
      type: 'success',
      title: 'Profile Name Saved',
      description: `New groups will automatically add "${trimmed}" as the creator member.`,
    });
  };

  const handleCurrencyChange = (code: CurrencyCode) => {
    updateSettings({ defaultCurrency: code });
    addToast({
      type: 'success',
      title: 'Default Currency Updated',
      description: `New groups will default to ${code}. Existing groups retain their own currency.`,
    });
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = validateImportJson(text);
      if (!result.valid || !result.data) {
        setImportErrors(result.errors);
        setPendingImport(null);
        addToast({
          type: 'error',
          title: 'Invalid Backup File',
          description: result.errors[0] ?? 'Could not validate backup structure.',
        });
      } else {
        setImportErrors([]);
        setPendingImport(result.data);
      }
    };
    reader.onerror = () => {
      setImportErrors(['Failed to read the selected file.']);
    };
    reader.readAsText(file);
    // Reset input so choosing the same file again triggers onChange
    e.target.value = '';
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
          Settings & Data Management
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          All preferences, groups, expenses, and settlements are stored exclusively in this browser&apos;s LocalStorage.
        </p>
      </div>

      {/* Profile Name */}
      <section className="p-5 sm:p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Your Profile Name
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Automatically used as your member name when creating a new group.
          </p>
        </div>

        <form onSubmit={handleSaveProfileName} className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={profileName}
            onChange={(e) => setProfileName(e.target.value)}
            maxLength={60}
            placeholder="Your name (e.g., Rahul)"
            className="flex-1 min-w-[220px] max-w-sm px-3.5 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#356AE6]/30 focus:border-[#356AE6]"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-[#356AE6] hover:bg-[#2956C4] text-white transition-colors whitespace-nowrap"
          >
            <Check className="w-4 h-4" />
            Save Name
          </button>
        </form>
      </section>

      {/* Currency Settings */}
      <section className="p-5 sm:p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Default Currency
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Applies to newly created groups. Each existing group retains its own currency independently—SPLITMATE never mixes or auto-converts across currencies.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {CURRENCY_LIST.map((cur) => {
            const active = settings.defaultCurrency === cur.code;
            return (
              <button
                key={cur.code}
                type="button"
                onClick={() => handleCurrencyChange(cur.code)}
                className={`p-3.5 rounded-xl border text-left transition-colors ${
                  active
                    ? 'bg-[#EAF1FF] dark:bg-blue-950/50 border-[#356AE6] text-slate-900 dark:text-slate-100'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <p className="text-lg font-bold font-mono">{cur.symbol}</p>
                <p className="text-sm font-semibold mt-1">{cur.code}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {cur.name}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Appearance Settings */}
      <section className="p-5 sm:p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Appearance
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Choose between Light Mode and Dark Mode. Your preference is saved locally.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md">
          <button
            type="button"
            onClick={() => updateSettings({ theme: 'light' })}
            className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-colors ${
              settings.theme === 'light'
                ? 'bg-[#EAF1FF] dark:bg-blue-950/50 border-[#356AE6] text-slate-900 dark:text-slate-100'
                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <Sun className="w-5 h-5 text-amber-500 shrink-0" />
            <div>
              <p className="text-sm font-semibold">Light Mode</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Crisp slate canvas
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => updateSettings({ theme: 'dark' })}
            className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-colors ${
              settings.theme === 'dark'
                ? 'bg-[#EAF1FF] dark:bg-blue-950/50 border-[#356AE6] text-slate-900 dark:text-slate-100'
                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <Moon className="w-5 h-5 text-[#356AE6] dark:text-blue-400 shrink-0" />
            <div>
              <p className="text-sm font-semibold">Dark Mode</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Low-glare dark navy
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* Sample Data Mode */}
      <section className="p-5 sm:p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-xl">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Demonstration Sample Data
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
            Optionally populate realistic sample groups (including the 4-member Goa Weekend scenario) to test balance math, charts, and simplified settlements.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {hasSampleGroups ? (
            <button
              type="button"
              onClick={clearSampleData}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-4 h-4" />
              Remove Sample Data
            </button>
          ) : (
            <button
              type="button"
              onClick={loadSampleData}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4 text-[#356AE6] dark:text-blue-400" />
              Load Sample Data
            </button>
          )}
        </div>
      </section>

      {/* Data Management: Export, Import, Clear */}
      <section className="p-5 sm:p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl space-y-5">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Local Backup & Data Management
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
            Stored locally: {groups.length} group(s) · {members.length} member(s) ·{' '}
            {expenses.length} expense(s) · {settlements.length} settlement(s)
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Export */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Export Data
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Download all groups, members, expenses, settlements, and settings as a JSON backup file.
              </p>
            </div>
            <button
              type="button"
              onClick={exportBackup}
              className="inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg bg-[#356AE6] hover:bg-[#2956C4] text-white transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              Export JSON Backup
            </button>
          </div>

          {/* Import */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Import Data
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Restore from a previously exported SPLITMATE backup. Validates schema, IDs, and relationships before replacing data.
              </p>
            </div>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileSelect}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <Upload className="w-4 h-4" />
                Select Backup JSON
              </button>
            </div>
          </div>

          {/* Clear All */}
          <div className="p-4 rounded-xl bg-red-50/50 dark:bg-red-950/20 border border-red-200/80 dark:border-red-900/50 flex flex-col justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-red-700 dark:text-red-400">
                Clear All Data
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                Permanently remove all SPLITMATE groups, expenses, settlements, and settings from LocalStorage.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setClearConfirmOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg bg-red-600 hover:bg-red-700 text-white transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-4 h-4" />
              Clear All Data
            </button>
          </div>
        </div>

        {importErrors.length > 0 && (
          <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 space-y-1">
            <p className="font-semibold">Import validation failed:</p>
            <ul className="list-disc pl-4 space-y-0.5">
              {importErrors.map((err, idx) => (
                <li key={idx}>{err}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Import Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(pendingImport)}
        onClose={() => setPendingImport(null)}
        onConfirm={() => {
          if (pendingImport) {
            applyImportedBackup(pendingImport);
            setProfileName(pendingImport.settings.currentUserName);
          }
        }}
        title="Restore SPLITMATE Backup?"
        message={`Replace your current browser data with this backup (${
          pendingImport?.groups.length ?? 0
        } group(s), ${pendingImport?.expenses.length ?? 0} expense(s), ${
          pendingImport?.settlements.length ?? 0
        } settlement(s))?`}
        details="All schema checks, unique IDs, and group-member-expense references passed validation. Your existing local data will be overwritten."
        confirmLabel="Replace & Restore Data"
        variant="primary"
      />

      {/* Clear All Data Confirmation Dialog */}
      <ConfirmDialog
        open={clearConfirmOpen}
        onClose={() => setClearConfirmOpen(false)}
        onConfirm={() => {
          clearAllData();
          setProfileName('You');
        }}
        title="Clear All SPLITMATE Data?"
        message="This will permanently erase all groups, members, expenses, settlement records, and settings stored in this browser."
        details="Consider exporting a JSON backup first if you may want to restore your records later."
        confirmLabel="Yes, Clear Everything"
        variant="danger"
      />
    </div>
  );
};
