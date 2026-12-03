import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  AppSettings,
  CurrencyCode,
  CurrencyTotals,
  Expense,
  ExpenseCategory,
  Group,
  GroupType,
  MEMBER_COLORS,
  Member,
  MemberBalance,
  Settlement,
  SettlementPlanResult,
  SplitmateBackup,
  ToastMessage,
} from '../types';
import { calculateEqualSplit } from '../utils/calculations';
import { fromMinorUnits, toMinorUnits } from '../utils/currency';
import {
  GroupSummaryMetrics,
  calculateDashboardTotalsByCurrency,
  calculateGroupBalances,
  calculateGroupSummary,
  checkMemberRemovalEligibility,
} from '../services/balanceService';
import { buildSampleDataset } from '../services/sampleDataService';
import { generateSimplifiedSettlements } from '../services/settlementService';
import {
  DEFAULT_SETTINGS,
  buildBackupPayload,
  clearAllStorage,
  downloadBackupFile,
  generateId,
  loadAllData,
  saveExpenses,
  saveGroups,
  saveMembers,
  saveSettings,
  saveSettlements,
} from '../services/storageService';
import { validateBackupPayload } from '../utils/validation';

export interface CreateGroupInput {
  name: string;
  description: string;
  type: GroupType;
  icon: string;
  currency: CurrencyCode;
}

export interface CreateMemberInput {
  groupId: string;
  name: string;
  email?: string;
  phone?: string;
  color: string;
}

export interface CreateExpenseInput {
  groupId: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  date: string;
  paidBy: string;
  participantIds: string[];
  description?: string;
}

export interface RecordSettlementInput {
  groupId: string;
  fromMemberId: string;
  toMemberId: string;
  suggestedAmount: number;
  paidAmount: number;
  note?: string;
}

interface SplitmateContextValue {
  groups: Group[];
  members: Member[];
  expenses: Expense[];
  settlements: Settlement[];
  settings: AppSettings;
  isDemoMode: boolean;
  toasts: ToastMessage[];
  dashboardTotalsByCurrency: CurrencyTotals[];
  allSettlementPlans: Record<string, SettlementPlanResult>;
  groupBalancesMap: Record<string, MemberBalance[]>;
  groupSummariesMap: Record<string, GroupSummaryMetrics>;

  // Toast actions
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;

  // Onboarding & Session actions
  completeOnboarding: (input: {
    currentUserName: string;
    defaultCurrency: CurrencyCode;
  }) => void;
  startFreshSession: () => void;

  // Group actions
  createGroup: (input: CreateGroupInput) => Group;
  updateGroup: (groupId: string, input: CreateGroupInput) => void;
  deleteGroup: (groupId: string) => void;

  // Member actions
  addMember: (input: CreateMemberInput) => Member;
  updateMember: (
    memberId: string,
    updates: { name: string; email?: string; phone?: string; color: string }
  ) => void;
  removeMember: (memberId: string) => { success: boolean; reason?: string };
  canRemoveMember: (memberId: string) => { canRemove: boolean; reason?: string };
  setCurrentUserInGroup: (groupId: string, memberId: string) => void;

  // Expense actions
  addExpense: (input: CreateExpenseInput) => Expense;
  updateExpense: (expenseId: string, input: CreateExpenseInput) => void;
  deleteExpense: (expenseId: string) => void;

  // Settlement actions
  recordSettlement: (input: RecordSettlementInput) => Settlement;
  deleteSettlement: (settlementId: string) => void;

  // Settings & Data management
  updateSettings: (partial: Partial<AppSettings>) => void;
  exportBackup: () => void;
  validateImportJson: (jsonText: string) => {
    valid: boolean;
    errors: string[];
    data?: SplitmateBackup;
  };
  applyImportedBackup: (backup: SplitmateBackup) => void;
  clearAllData: () => void;
  loadSampleData: () => void;
  clearSampleData: () => void;
}

const SplitmateContext = createContext<SplitmateContextValue | null>(null);

export const SplitmateProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [initial] = useState(() => loadAllData());
  const [groups, setGroups] = useState<Group[]>(initial.groups);
  const [members, setMembers] = useState<Member[]>(initial.members);
  const [expenses, setExpenses] = useState<Expense[]>(initial.expenses);
  const [settlements, setSettlements] = useState<Settlement[]>(initial.settlements);
  const [settings, setSettings] = useState<AppSettings>(initial.settings);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = generateId('toast');
    setToasts((prev) => [...prev, { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Warn once if corrupted data was recovered on boot
  useEffect(() => {
    if (initial.recoveredFromCorruption) {
      addToast({
        type: 'warning',
        title: 'Recovered Local Data',
        description:
          'Some unreadable entries in browser storage were safely skipped while preserving valid records.',
      });
    }
  }, [initial.recoveredFromCorruption, addToast]);

  // Persist to LocalStorage whenever real user collections change (never persist temporary demo data)
  useEffect(() => {
    if (!isDemoMode) saveGroups(groups);
  }, [groups, isDemoMode]);

  useEffect(() => {
    if (!isDemoMode) saveMembers(members);
  }, [members, isDemoMode]);

  useEffect(() => {
    if (!isDemoMode) saveExpenses(expenses);
  }, [expenses, isDemoMode]);

  useEffect(() => {
    if (!isDemoMode) saveSettlements(settlements);
  }, [settlements, isDemoMode]);

  useEffect(() => {
    if (!isDemoMode) saveSettings(settings);
  }, [settings, isDemoMode]);

  // Apply light/dark theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  // Derived balances, summaries, and settlement plans per group
  const groupBalancesMap = useMemo(() => {
    const map: Record<string, MemberBalance[]> = {};
    for (const group of groups) {
      map[group.id] = calculateGroupBalances(group, members, expenses, settlements);
    }
    return map;
  }, [groups, members, expenses, settlements]);

  const groupSummariesMap = useMemo(() => {
    const map: Record<string, GroupSummaryMetrics> = {};
    for (const group of groups) {
      map[group.id] = calculateGroupSummary(group, members, expenses, settlements);
    }
    return map;
  }, [groups, members, expenses, settlements]);

  const allSettlementPlans = useMemo(() => {
    const map: Record<string, SettlementPlanResult> = {};
    for (const group of groups) {
      const balances = groupBalancesMap[group.id] ?? [];
      map[group.id] = generateSimplifiedSettlements(
        group.id,
        group.currency,
        balances
      );
    }
    return map;
  }, [groups, groupBalancesMap]);

  const dashboardTotalsByCurrency = useMemo(
    () => calculateDashboardTotalsByCurrency(groups, members, expenses, settlements),
    [groups, members, expenses, settlements]
  );

  // --- Group CRUD ---
  const createGroup = useCallback(
    (input: CreateGroupInput): Group => {
      const now = new Date().toISOString();
      const groupId = generateId('grp');
      const creatorMemberId = generateId('mem');

      const creatorMember: Member = {
        id: creatorMemberId,
        groupId,
        name: settings.currentUserName.trim() || 'You',
        color: MEMBER_COLORS[0],
        isCurrentUser: true,
        createdAt: now,
      };

      const newGroup: Group = {
        id: groupId,
        name: input.name.trim(),
        description: input.description.trim(),
        type: input.type,
        icon: input.icon || '✈️',
        currency: input.currency,
        memberIds: [creatorMemberId],
        createdAt: now,
        updatedAt: now,
      };

      setGroups((prev) => [newGroup, ...prev]);
      setMembers((prev) => [...prev, creatorMember]);
      addToast({
        type: 'success',
        title: 'Group Created',
        description: `"${newGroup.name}" is ready. Add members or log your first expense.`,
      });
      return newGroup;
    },
    [settings.currentUserName, addToast]
  );

  const updateGroup = useCallback(
    (groupId: string, input: CreateGroupInput) => {
      const now = new Date().toISOString();
      setGroups((prev) =>
        prev.map((g) =>
          g.id === groupId
            ? {
                ...g,
                name: input.name.trim(),
                description: input.description.trim(),
                type: input.type,
                icon: input.icon || g.icon,
                currency: input.currency,
                updatedAt: now,
              }
            : g
        )
      );
      addToast({
        type: 'success',
        title: 'Group Updated',
        description: `Saved changes to "${input.name.trim()}".`,
      });
    },
    [addToast]
  );

  const deleteGroup = useCallback(
    (groupId: string) => {
      const target = groups.find((g) => g.id === groupId);
      setGroups((prev) => prev.filter((g) => g.id !== groupId));
      setMembers((prev) => prev.filter((m) => m.groupId !== groupId));
      setExpenses((prev) => prev.filter((e) => e.groupId !== groupId));
      setSettlements((prev) => prev.filter((s) => s.groupId !== groupId));
      addToast({
        type: 'info',
        title: 'Group Deleted',
        description: target
          ? `"${target.name}" and its associated records were removed.`
          : 'Group removed.',
      });
    },
    [groups, addToast]
  );

  // --- Member CRUD ---
  const addMember = useCallback(
    (input: CreateMemberInput): Member => {
      const now = new Date().toISOString();
      const newMember: Member = {
        id: generateId('mem'),
        groupId: input.groupId,
        name: input.name.trim(),
        email: input.email?.trim() || undefined,
        phone: input.phone?.trim() || undefined,
        color: input.color,
        isCurrentUser: false,
        createdAt: now,
      };

      setMembers((prev) => [...prev, newMember]);
      setGroups((prev) =>
        prev.map((g) =>
          g.id === input.groupId
            ? {
                ...g,
                memberIds: [...g.memberIds, newMember.id],
                updatedAt: now,
              }
            : g
        )
      );
      addToast({
        type: 'success',
        title: 'Member Added',
        description: `${newMember.name} joined the group.`,
      });
      return newMember;
    },
    [addToast]
  );

  const updateMember = useCallback(
    (
      memberId: string,
      updates: { name: string; email?: string; phone?: string; color: string }
    ) => {
      setMembers((prev) =>
        prev.map((m) =>
          m.id === memberId
            ? {
                ...m,
                name: updates.name.trim(),
                email: updates.email?.trim() || undefined,
                phone: updates.phone?.trim() || undefined,
                color: updates.color,
              }
            : m
        )
      );
      addToast({
        type: 'success',
        title: 'Member Updated',
        description: `Updated details for ${updates.name.trim()}.`,
      });
    },
    [addToast]
  );

  const canRemoveMember = useCallback(
    (memberId: string) => {
      const member = members.find((m) => m.id === memberId);
      if (!member) return { canRemove: false, reason: 'Member not found.' };
      const group = groups.find((g) => g.id === member.groupId);
      if (!group) return { canRemove: false, reason: 'Parent group not found.' };
      return checkMemberRemovalEligibility(
        memberId,
        group,
        members,
        expenses,
        settlements
      );
    },
    [groups, members, expenses, settlements]
  );

  const removeMember = useCallback(
    (memberId: string): { success: boolean; reason?: string } => {
      const check = canRemoveMember(memberId);
      if (!check.canRemove) {
        addToast({
          type: 'error',
          title: 'Cannot Remove Member',
          description: check.reason,
        });
        return { success: false, reason: check.reason };
      }

      const member = members.find((m) => m.id === memberId);
      const now = new Date().toISOString();
      setMembers((prev) => prev.filter((m) => m.id !== memberId));
      setGroups((prev) =>
        prev.map((g) =>
          g.id === member?.groupId
            ? {
                ...g,
                memberIds: g.memberIds.filter((id) => id !== memberId),
                updatedAt: now,
              }
            : g
        )
      );
      addToast({
        type: 'info',
        title: 'Member Removed',
        description: `${member?.name ?? 'Member'} was removed from the group.`,
      });
      return { success: true };
    },
    [canRemoveMember, members, addToast]
  );

  const setCurrentUserInGroup = useCallback(
    (groupId: string, memberId: string) => {
      setMembers((prev) =>
        prev.map((m) =>
          m.groupId === groupId ? { ...m, isCurrentUser: m.id === memberId } : m
        )
      );
      const chosen = members.find((m) => m.id === memberId);
      addToast({
        type: 'info',
        title: 'Active Profile Updated',
        description: chosen
          ? `Your dashboard balance in this group now tracks ${chosen.name}.`
          : 'Updated your profile in this group.',
      });
    },
    [members, addToast]
  );

  // --- Expense CRUD ---
  const addExpense = useCallback(
    (input: CreateExpenseInput): Expense => {
      const group = groups.find((g) => g.id === input.groupId);
      const currency: CurrencyCode = group?.currency ?? 'INR';
      const uniqueParticipants = Array.from(new Set(input.participantIds));
      const split = calculateEqualSplit(input.amount, uniqueParticipants, currency);
      const now = new Date().toISOString();

      const newExpense: Expense = {
        id: generateId('exp'),
        groupId: input.groupId,
        title: input.title.trim(),
        amount: fromMinorUnits(split.totalMinor, currency),
        category: input.category,
        paidBy: input.paidBy,
        participantIds: uniqueParticipants,
        splitType: 'equal',
        shares: split.shares,
        date: input.date,
        description: input.description?.trim() || undefined,
        createdAt: now,
        updatedAt: now,
      };

      setExpenses((prev) => [newExpense, ...prev]);
      setGroups((prev) =>
        prev.map((g) => (g.id === input.groupId ? { ...g, updatedAt: now } : g))
      );
      addToast({
        type: 'success',
        title: 'Expense Recorded',
        description: `"${newExpense.title}" split across ${uniqueParticipants.length} participant${
          uniqueParticipants.length === 1 ? '' : 's'
        }.`,
      });
      return newExpense;
    },
    [groups, addToast]
  );

  const updateExpense = useCallback(
    (expenseId: string, input: CreateExpenseInput) => {
      const group = groups.find((g) => g.id === input.groupId);
      const currency: CurrencyCode = group?.currency ?? 'INR';
      const uniqueParticipants = Array.from(new Set(input.participantIds));
      const split = calculateEqualSplit(input.amount, uniqueParticipants, currency);
      const now = new Date().toISOString();

      // Replacing the expense record cleanly reverses its previous effect because
      // all balances and settlement suggestions are derived directly from state.
      setExpenses((prev) =>
        prev.map((e) =>
          e.id === expenseId
            ? {
                ...e,
                groupId: input.groupId,
                title: input.title.trim(),
                amount: fromMinorUnits(split.totalMinor, currency),
                category: input.category,
                paidBy: input.paidBy,
                participantIds: uniqueParticipants,
                splitType: 'equal',
                shares: split.shares,
                date: input.date,
                description: input.description?.trim() || undefined,
                updatedAt: now,
              }
            : e
        )
      );
      setGroups((prev) =>
        prev.map((g) => (g.id === input.groupId ? { ...g, updatedAt: now } : g))
      );
      addToast({
        type: 'success',
        title: 'Expense Updated',
        description: `Balances and simplified settlements recalculated for "${input.title.trim()}".`,
      });
    },
    [groups, addToast]
  );

  const deleteExpense = useCallback(
    (expenseId: string) => {
      const target = expenses.find((e) => e.id === expenseId);
      const now = new Date().toISOString();
      setExpenses((prev) => prev.filter((e) => e.id !== expenseId));
      if (target) {
        setGroups((prev) =>
          prev.map((g) => (g.id === target.groupId ? { ...g, updatedAt: now } : g))
        );
      }
      addToast({
        type: 'info',
        title: 'Expense Deleted',
        description: target
          ? `"${target.title}" was removed and balances were recalculated.`
          : 'Expense removed.',
      });
    },
    [expenses, addToast]
  );

  // --- Settlement Recording ---
  const recordSettlement = useCallback(
    (input: RecordSettlementInput): Settlement => {
      const group = groups.find((g) => g.id === input.groupId);
      const currency: CurrencyCode = group?.currency ?? 'INR';
      const suggestedMinor = toMinorUnits(input.suggestedAmount, currency);
      const paidMinor = Math.min(
        suggestedMinor,
        Math.max(1, toMinorUnits(input.paidAmount, currency))
      );
      const isPartial = paidMinor < suggestedMinor;
      const now = new Date().toISOString();

      const newSettlement: Settlement = {
        id: generateId('stl'),
        groupId: input.groupId,
        fromMemberId: input.fromMemberId,
        toMemberId: input.toMemberId,
        amount: fromMinorUnits(suggestedMinor, currency),
        paidAmount: fromMinorUnits(paidMinor, currency),
        status: isPartial ? 'partial' : 'completed',
        createdAt: now,
        settledAt: now,
        note: input.note?.trim() || undefined,
      };

      setSettlements((prev) => [newSettlement, ...prev]);
      setGroups((prev) =>
        prev.map((g) => (g.id === input.groupId ? { ...g, updatedAt: now } : g))
      );

      addToast({
        type: 'success',
        title: isPartial ? 'Partial Settlement Recorded' : 'Settlement Recorded',
        description: isPartial
          ? 'Partial payment saved locally. Remaining balance has been updated.'
          : 'Payment marked as settled locally. Group balances are updated.',
      });

      return newSettlement;
    },
    [groups, addToast]
  );

  const deleteSettlement = useCallback(
    (settlementId: string) => {
      setSettlements((prev) => prev.filter((s) => s.id !== settlementId));
      addToast({
        type: 'info',
        title: 'Settlement Entry Removed',
        description: 'Balances and pending suggestions have been recalculated.',
      });
    },
    [addToast]
  );

  // --- Settings & Data Management ---
  const updateSettings = useCallback(
    (partial: Partial<AppSettings>) => {
      setSettings((prev) => ({ ...prev, ...partial }));
    },
    []
  );

  const exportBackup = useCallback(() => {
    const payload = buildBackupPayload({
      groups,
      members,
      expenses,
      settlements,
      settings,
    });
    downloadBackupFile(payload);
    addToast({
      type: 'success',
      title: 'Backup Exported',
      description: 'Downloaded your SPLITMATE JSON backup file.',
    });
  }, [groups, members, expenses, settlements, settings, addToast]);

  const validateImportJson = useCallback((jsonText: string) => {
    try {
      const parsed = JSON.parse(jsonText);
      return validateBackupPayload(parsed);
    } catch {
      return {
        valid: false,
        errors: ['The selected file is not valid JSON.'],
      };
    }
  }, []);

  const completeOnboarding = useCallback(
    (input: { currentUserName: string; defaultCurrency: CurrencyCode }) => {
      setIsDemoMode(false);
      setSettings((prev) => ({
        ...prev,
        currentUserName: input.currentUserName.trim() || 'You',
        defaultCurrency: input.defaultCurrency,
        hasCompletedOnboarding: true,
        isSampleData: false,
      }));
    },
    []
  );

  const applyImportedBackup = useCallback(
    (backup: SplitmateBackup) => {
      setIsDemoMode(false);
      setGroups(backup.groups);
      setMembers(backup.members);
      setExpenses(backup.expenses);
      setSettlements(backup.settlements);
      setSettings({
        ...backup.settings,
        hasCompletedOnboarding: true,
        isSampleData: false,
      });
      addToast({
        type: 'success',
        title: 'Backup Restored',
        description: `Imported ${backup.groups.length} group(s), ${backup.expenses.length} expense(s), and ${backup.settlements.length} settlement(s).`,
      });
    },
    [addToast]
  );

  const clearAllData = useCallback(() => {
    clearAllStorage();
    setIsDemoMode(false);
    setGroups([]);
    setMembers([]);
    setExpenses([]);
    setSettlements([]);
    setSettings({ ...DEFAULT_SETTINGS, hasCompletedOnboarding: false });
    addToast({
      type: 'info',
      title: 'Fresh Workspace Ready',
      description: 'All local SPLITMATE data was cleared.',
    });
  }, [addToast]);

  const startFreshSession = useCallback(() => {
    clearAllStorage();
    setIsDemoMode(false);
    setGroups([]);
    setMembers([]);
    setExpenses([]);
    setSettlements([]);
    setSettings({ ...DEFAULT_SETTINGS, hasCompletedOnboarding: false });
    addToast({
      type: 'info',
      title: 'Started Fresh Session',
      description: 'You are now in a clean new-user workspace.',
    });
  }, [addToast]);

  const loadSampleData = useCallback(() => {
    const sample = buildSampleDataset();
    setIsDemoMode(true);
    setGroups(sample.groups);
    setMembers(sample.members);
    setExpenses(sample.expenses);
    setSettlements(sample.settlements);
    setSettings((prev) => ({
      ...prev,
      currentUserName: 'Rahul',
      hasCompletedOnboarding: true,
      isSampleData: true,
    }));
    addToast({
      type: 'info',
      title: 'Temporary Demo Mode Active',
      description:
        'Sample data is loaded in memory only and will never be saved to LocalStorage.',
    });
  }, [addToast]);

  const clearSampleData = useCallback(() => {
    const restored = loadAllData();
    setIsDemoMode(false);
    setGroups(restored.groups);
    setMembers(restored.members);
    setExpenses(restored.expenses);
    setSettlements(restored.settlements);
    setSettings({
      ...restored.settings,
      isSampleData: false,
    });
    addToast({
      type: 'info',
      title: 'Exited Demo Mode',
      description: 'Returned to your clean workspace.',
    });
  }, [addToast]);

  const value = useMemo<SplitmateContextValue>(
    () => ({
      groups,
      members,
      expenses,
      settlements,
      settings,
      isDemoMode,
      toasts,
      dashboardTotalsByCurrency,
      allSettlementPlans,
      groupBalancesMap,
      groupSummariesMap,
      addToast,
      dismissToast,
      completeOnboarding,
      startFreshSession,
      createGroup,
      updateGroup,
      deleteGroup,
      addMember,
      updateMember,
      removeMember,
      canRemoveMember,
      setCurrentUserInGroup,
      addExpense,
      updateExpense,
      deleteExpense,
      recordSettlement,
      deleteSettlement,
      updateSettings,
      exportBackup,
      validateImportJson,
      applyImportedBackup,
      clearAllData,
      loadSampleData,
      clearSampleData,
    }),
    [
      groups,
      members,
      expenses,
      settlements,
      settings,
      isDemoMode,
      toasts,
      dashboardTotalsByCurrency,
      allSettlementPlans,
      groupBalancesMap,
      groupSummariesMap,
      addToast,
      dismissToast,
      completeOnboarding,
      startFreshSession,
      createGroup,
      updateGroup,
      deleteGroup,
      addMember,
      updateMember,
      removeMember,
      canRemoveMember,
      setCurrentUserInGroup,
      addExpense,
      updateExpense,
      deleteExpense,
      recordSettlement,
      deleteSettlement,
      updateSettings,
      exportBackup,
      validateImportJson,
      applyImportedBackup,
      clearAllData,
      loadSampleData,
      clearSampleData,
    ]
  );

  return (
    <SplitmateContext.Provider value={value}>{children}</SplitmateContext.Provider>
  );
};

export function useSplitmate(): SplitmateContextValue {
  const ctx = useContext(SplitmateContext);
  if (!ctx) {
    throw new Error('useSplitmate must be used within a SplitmateProvider');
  }
  return ctx;
}
