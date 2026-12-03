import {
  AppSettings,
  Expense,
  Group,
  Member,
  Settlement,
  SplitmateBackup,
} from '../types';
import { isValidCurrency } from '../utils/currency';

export const STORAGE_KEYS = {
  GROUPS: 'splitmate_groups',
  MEMBERS: 'splitmate_members',
  EXPENSES: 'splitmate_expenses',
  SETTLEMENTS: 'splitmate_settlements',
  SETTINGS: 'splitmate_settings',
  SCHEMA_VERSION: 'splitmate_schema_version',
} as const;

export const CURRENT_SCHEMA_VERSION = '2';

export const DEFAULT_SETTINGS: AppSettings = {
  defaultCurrency: 'INR',
  theme: 'light',
  currentUserName: 'You',
  hasCompletedOnboarding: false,
  isSampleData: false,
};

export interface LoadedSplitmateData {
  groups: Group[];
  members: Member[];
  expenses: Expense[];
  settlements: Settlement[];
  settings: AppSettings;
  recoveredFromCorruption: boolean;
}

/**
 * Generates a collision-resistant unique ID with a readable prefix.
 */
export function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
  }
  const rand = Math.random().toString(36).slice(2, 10);
  const time = Date.now().toString(36);
  return `${prefix}_${time}_${rand}`;
}

function safeReadArray<T>(key: string): { data: T[]; corrupted: boolean } {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return { data: [], corrupted: false };
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return { data: [], corrupted: true };
    }
    return { data: parsed as T[], corrupted: false };
  } catch {
    return { data: [], corrupted: true };
  }
}

function safeReadSettings(): { data: AppSettings; corrupted: boolean } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (raw === null) return { data: { ...DEFAULT_SETTINGS }, corrupted: false };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { data: { ...DEFAULT_SETTINGS }, corrupted: true };
    }
    const defaultCurrency = isValidCurrency(String(parsed.defaultCurrency ?? ''))
      ? parsed.defaultCurrency
      : DEFAULT_SETTINGS.defaultCurrency;
    const theme = parsed.theme === 'dark' ? 'dark' : 'light';
    const currentUserName =
      typeof parsed.currentUserName === 'string' && parsed.currentUserName.trim()
        ? parsed.currentUserName.trim()
        : DEFAULT_SETTINGS.currentUserName;

    return {
      data: {
        defaultCurrency,
        theme,
        currentUserName,
        hasCompletedOnboarding: Boolean(parsed.hasCompletedOnboarding),
        isSampleData: false,
      },
      corrupted: false,
    };
  } catch {
    return { data: { ...DEFAULT_SETTINGS }, corrupted: true };
  }
}

function safeWrite(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error(`Failed to persist ${key} to LocalStorage:`, err);
  }
}

function checkFreshStartQueryParam(): boolean {
  try {
    const params = new URLSearchParams(window.location.search);
    const fresh = params.get('fresh') || params.get('reset');
    if (fresh === '1' || fresh === 'true') {
      params.delete('fresh');
      params.delete('reset');
      const remaining = params.toString();
      const nextUrl = `${window.location.pathname}${remaining ? `?${remaining}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', nextUrl);
      return true;
    }
  } catch {
    // Ignore history API restrictions in sandboxed environments
  }
  return false;
}

/**
 * Loads all SPLITMATE data from LocalStorage, handles missing/corrupted JSON safely,
 * guarantees a fresh start for new users or stale pre-v2 sessions, strips any leftover
 * sample data, deduplicates IDs, and reconciles referential integrity.
 */
export function loadAllData(): LoadedSplitmateData {
  const forceFresh = checkFreshStartQueryParam();
  const storedVersion = window.localStorage.getItem(STORAGE_KEYS.SCHEMA_VERSION);

  // Guarantee a clean fresh start for brand-new browsers, ?fresh=1 links,
  // or browsers that only held stale pre-v2 test/sample data.
  if (forceFresh || storedVersion !== CURRENT_SCHEMA_VERSION) {
    clearAllStorage();
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.SCHEMA_VERSION,
        CURRENT_SCHEMA_VERSION
      );
    } catch {
      // Ignore storage quota errors
    }
    const cleanSettings = { ...DEFAULT_SETTINGS };
    safeWrite(STORAGE_KEYS.SETTINGS, cleanSettings);
    return {
      groups: [],
      members: [],
      expenses: [],
      settlements: [],
      settings: cleanSettings,
      recoveredFromCorruption: false,
    };
  }

  const groupsRes = safeReadArray<Group>(STORAGE_KEYS.GROUPS);
  const membersRes = safeReadArray<Member>(STORAGE_KEYS.MEMBERS);
  const expensesRes = safeReadArray<Expense>(STORAGE_KEYS.EXPENSES);
  const settlementsRes = safeReadArray<Settlement>(STORAGE_KEYS.SETTLEMENTS);
  const settingsRes = safeReadSettings();

  const recoveredFromCorruption =
    groupsRes.corrupted ||
    membersRes.corrupted ||
    expensesRes.corrupted ||
    settlementsRes.corrupted ||
    settingsRes.corrupted;

  // Deduplicate and sanitize groups (never restore sample groups from LocalStorage)
  const seenGroupIds = new Set<string>();
  const validGroups: Group[] = [];
  for (const g of groupsRes.data) {
    if (
      g &&
      typeof g.id === 'string' &&
      g.id.trim() &&
      !g.id.startsWith('grp_sample_') &&
      !seenGroupIds.has(g.id) &&
      typeof g.name === 'string' &&
      g.name.trim() &&
      isValidCurrency(String(g.currency ?? ''))
    ) {
      seenGroupIds.add(g.id);
      validGroups.push({
        ...g,
        memberIds: Array.isArray(g.memberIds) ? Array.from(new Set(g.memberIds)) : [],
      });
    }
  }

  // Deduplicate and sanitize members belonging to valid groups
  const seenMemberIds = new Set<string>();
  const memberGroupMap = new Map<string, string>();
  const validMembers: Member[] = [];
  for (const m of membersRes.data) {
    if (
      m &&
      typeof m.id === 'string' &&
      m.id.trim() &&
      !m.id.startsWith('mem_sample_') &&
      !seenMemberIds.has(m.id) &&
      typeof m.groupId === 'string' &&
      seenGroupIds.has(m.groupId) &&
      typeof m.name === 'string' &&
      m.name.trim()
    ) {
      seenMemberIds.add(m.id);
      memberGroupMap.set(m.id, m.groupId);
      validMembers.push(m);
    }
  }

  // Reconcile group.memberIds with validMembers
  const reconciledGroups: Group[] = validGroups.map((g) => {
    const groupMemberIds = validMembers
      .filter((m) => m.groupId === g.id)
      .map((m) => m.id);
    return {
      ...g,
      memberIds: groupMemberIds,
    };
  });

  // Deduplicate and sanitize expenses
  const seenExpenseIds = new Set<string>();
  const validExpenses: Expense[] = [];
  for (const e of expensesRes.data) {
    if (
      e &&
      typeof e.id === 'string' &&
      e.id.trim() &&
      !e.id.startsWith('exp_sample_') &&
      !seenExpenseIds.has(e.id) &&
      seenGroupIds.has(e.groupId) &&
      memberGroupMap.get(e.paidBy) === e.groupId &&
      typeof e.amount === 'number' &&
      Number.isFinite(e.amount) &&
      e.amount > 0 &&
      Array.isArray(e.participantIds) &&
      e.participantIds.length > 0 &&
      e.participantIds.every((pid) => memberGroupMap.get(pid) === e.groupId) &&
      e.shares &&
      typeof e.shares === 'object'
    ) {
      seenExpenseIds.add(e.id);
      validExpenses.push(e);
    }
  }

  // Deduplicate and sanitize settlements
  const seenSettlementIds = new Set<string>();
  const validSettlements: Settlement[] = [];
  for (const s of settlementsRes.data) {
    if (
      s &&
      typeof s.id === 'string' &&
      s.id.trim() &&
      !s.id.startsWith('stl_sample_') &&
      !seenSettlementIds.has(s.id) &&
      seenGroupIds.has(s.groupId) &&
      memberGroupMap.get(s.fromMemberId) === s.groupId &&
      memberGroupMap.get(s.toMemberId) === s.groupId &&
      s.fromMemberId !== s.toMemberId &&
      typeof s.amount === 'number' &&
      s.amount > 0 &&
      typeof s.paidAmount === 'number' &&
      s.paidAmount >= 0
    ) {
      seenSettlementIds.add(s.id);
      validSettlements.push(s);
    }
  }

  // If user already has real groups, treat onboarding as completed
  const effectiveSettings: AppSettings = {
    ...settingsRes.data,
    hasCompletedOnboarding:
      settingsRes.data.hasCompletedOnboarding || reconciledGroups.length > 0,
  };

  if (window.localStorage.getItem(STORAGE_KEYS.SETTINGS) === null) {
    safeWrite(STORAGE_KEYS.SETTINGS, effectiveSettings);
  }

  return {
    groups: reconciledGroups,
    members: validMembers,
    expenses: validExpenses,
    settlements: validSettlements,
    settings: effectiveSettings,
    recoveredFromCorruption,
  };
}

export function saveGroups(groups: Group[]): void {
  safeWrite(STORAGE_KEYS.GROUPS, groups);
}

export function saveMembers(members: Member[]): void {
  safeWrite(STORAGE_KEYS.MEMBERS, members);
}

export function saveExpenses(expenses: Expense[]): void {
  safeWrite(STORAGE_KEYS.EXPENSES, expenses);
}

export function saveSettlements(settlements: Settlement[]): void {
  safeWrite(STORAGE_KEYS.SETTLEMENTS, settlements);
}

export function saveSettings(settings: AppSettings): void {
  safeWrite(STORAGE_KEYS.SETTINGS, settings);
}

export function clearAllStorage(): void {
  window.localStorage.removeItem(STORAGE_KEYS.GROUPS);
  window.localStorage.removeItem(STORAGE_KEYS.MEMBERS);
  window.localStorage.removeItem(STORAGE_KEYS.EXPENSES);
  window.localStorage.removeItem(STORAGE_KEYS.SETTLEMENTS);
  window.localStorage.removeItem(STORAGE_KEYS.SETTINGS);
  try {
    window.localStorage.setItem(
      STORAGE_KEYS.SCHEMA_VERSION,
      CURRENT_SCHEMA_VERSION
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function buildBackupPayload(data: {
  groups: Group[];
  members: Member[];
  expenses: Expense[];
  settlements: Settlement[];
  settings: AppSettings;
}): SplitmateBackup {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    groups: data.groups,
    members: data.members,
    expenses: data.expenses,
    settlements: data.settlements,
    settings: data.settings,
  };
}

export function downloadBackupFile(backup: SplitmateBackup): void {
  const json = JSON.stringify(backup, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const dateStamp = new Date().toISOString().slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `splitmate-backup-${dateStamp}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
