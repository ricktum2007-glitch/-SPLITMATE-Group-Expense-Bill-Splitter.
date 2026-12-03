import {
  CurrencyCode,
  EXPENSE_CATEGORIES,
  Expense,
  ExpenseCategory,
  GROUP_TYPES,
  Group,
  GroupType,
  Member,
  Settlement,
  SplitmateBackup,
} from '../types';
import { isValidCurrency, toMinorUnits } from './currency';

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateGroupInput(input: {
  name: string;
  currency: string;
  type: string;
}): ValidationResult {
  const errors: string[] = [];
  if (!input.name || input.name.trim().length === 0) {
    errors.push('Group name is required and cannot be blank.');
  } else if (input.name.trim().length > 80) {
    errors.push('Group name must be 80 characters or fewer.');
  }
  if (!isValidCurrency(input.currency)) {
    errors.push('Please select a valid currency (INR, USD, EUR, or GBP).');
  }
  if (!GROUP_TYPES.includes(input.type as GroupType)) {
    errors.push('Please select a valid group type.');
  }
  return { valid: errors.length === 0, errors };
}

export function validateMemberInput(
  input: { name: string; email?: string; phone?: string },
  existingNamesInGroup: string[] = []
): ValidationResult {
  const errors: string[] = [];
  const trimmed = input.name.trim();
  if (!trimmed) {
    errors.push('Member name is required.');
  } else if (trimmed.length > 60) {
    errors.push('Member name must be 60 characters or fewer.');
  } else if (
    existingNamesInGroup.some((n) => n.trim().toLowerCase() === trimmed.toLowerCase())
  ) {
    errors.push('A member with this name already exists in the group.');
  }

  if (input.email && input.email.trim().length > 0) {
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(input.email.trim())) {
      errors.push('Please enter a valid email address or leave it blank.');
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateExpenseInput(input: {
  title: string;
  amount: number | null;
  category: string;
  date: string;
  paidBy: string;
  participantIds: string[];
  validMemberIds: string[];
}): ValidationResult {
  const errors: string[] = [];
  if (!input.title || input.title.trim().length === 0) {
    errors.push('Expense title is required.');
  }
  if (input.amount === null || !Number.isFinite(input.amount) || input.amount <= 0) {
    errors.push('Enter a valid expense amount greater than zero.');
  }
  if (!EXPENSE_CATEGORIES.includes(input.category as ExpenseCategory)) {
    errors.push('Select a valid expense category.');
  }
  if (!input.date || !/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    errors.push('Select a valid expense date.');
  }
  if (!input.paidBy || !input.validMemberIds.includes(input.paidBy)) {
    errors.push('Select a valid group member who paid for this expense.');
  }
  const uniqueParticipants = Array.from(new Set(input.participantIds));
  if (uniqueParticipants.length === 0) {
    errors.push('Select at least one participant for this expense.');
  } else if (uniqueParticipants.some((id) => !input.validMemberIds.includes(id))) {
    errors.push('All selected participants must belong to this group.');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates an imported JSON backup thoroughly:
 * - Structure, required properties, data types
 * - Unique IDs across collections
 * - Referential integrity across groups, members, expenses, and settlements
 */
export function validateBackupPayload(raw: unknown): {
  valid: boolean;
  errors: string[];
  data?: SplitmateBackup;
} {
  const errors: string[] = [];

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, errors: ['Backup file must contain a valid JSON object.'] };
  }

  const obj = raw as Record<string, unknown>;

  if (!Array.isArray(obj.groups)) errors.push('Missing or invalid "groups" array.');
  if (!Array.isArray(obj.members)) errors.push('Missing or invalid "members" array.');
  if (!Array.isArray(obj.expenses)) errors.push('Missing or invalid "expenses" array.');
  if (!Array.isArray(obj.settlements)) errors.push('Missing or invalid "settlements" array.');
  if (!obj.settings || typeof obj.settings !== 'object' || Array.isArray(obj.settings)) {
    errors.push('Missing or invalid "settings" object.');
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  const groups = obj.groups as Group[];
  const members = obj.members as Member[];
  const expenses = obj.expenses as Expense[];
  const settlements = obj.settlements as Settlement[];
  const settings = obj.settings as Record<string, unknown>;

  // Validate settings
  if (!isValidCurrency(String(settings.defaultCurrency ?? ''))) {
    errors.push('Settings contain an invalid default currency.');
  }
  if (settings.theme !== 'light' && settings.theme !== 'dark') {
    errors.push('Settings contain an invalid theme value.');
  }

  // Validate groups and unique IDs
  const groupIds = new Set<string>();
  const groupCurrencyMap = new Map<string, CurrencyCode>();
  groups.forEach((g, idx) => {
    if (!g || typeof g !== 'object') {
      errors.push(`Group at index ${idx} is invalid.`);
      return;
    }
    if (typeof g.id !== 'string' || !g.id.trim()) {
      errors.push(`Group at index ${idx} is missing a valid id.`);
    } else if (groupIds.has(g.id)) {
      errors.push(`Duplicate group id "${g.id}".`);
    } else {
      groupIds.add(g.id);
    }
    if (typeof g.name !== 'string' || !g.name.trim()) {
      errors.push(`Group "${g.id || idx}" is missing a name.`);
    }
    if (!isValidCurrency(String(g.currency ?? ''))) {
      errors.push(`Group "${g.name || idx}" has an unsupported currency.`);
    } else {
      groupCurrencyMap.set(g.id, g.currency);
    }
    if (!Array.isArray(g.memberIds)) {
      errors.push(`Group "${g.name || idx}" is missing memberIds array.`);
    }
  });

  // Validate members and group-member relationships
  const memberIds = new Set<string>();
  const memberGroupMap = new Map<string, string>();
  members.forEach((m, idx) => {
    if (!m || typeof m !== 'object') {
      errors.push(`Member at index ${idx} is invalid.`);
      return;
    }
    if (typeof m.id !== 'string' || !m.id.trim()) {
      errors.push(`Member at index ${idx} is missing a valid id.`);
    } else if (memberIds.has(m.id)) {
      errors.push(`Duplicate member id "${m.id}".`);
    } else {
      memberIds.add(m.id);
    }
    if (typeof m.name !== 'string' || !m.name.trim()) {
      errors.push(`Member "${m.id || idx}" is missing a name.`);
    }
    if (typeof m.groupId !== 'string' || !groupIds.has(m.groupId)) {
      errors.push(`Member "${m.name || m.id}" references a non-existent group.`);
    } else {
      memberGroupMap.set(m.id, m.groupId);
    }
  });

  // Verify group.memberIds refer to valid members in that group
  groups.forEach((g) => {
    if (Array.isArray(g.memberIds)) {
      g.memberIds.forEach((mid) => {
        if (!memberIds.has(mid) || memberGroupMap.get(mid) !== g.id) {
          errors.push(`Group "${g.name}" references invalid member id "${mid}".`);
        }
      });
    }
  });

  // Validate expenses
  const expenseIds = new Set<string>();
  expenses.forEach((e, idx) => {
    if (!e || typeof e !== 'object') {
      errors.push(`Expense at index ${idx} is invalid.`);
      return;
    }
    if (typeof e.id !== 'string' || !e.id.trim()) {
      errors.push(`Expense at index ${idx} is missing a valid id.`);
    } else if (expenseIds.has(e.id)) {
      errors.push(`Duplicate expense id "${e.id}".`);
    } else {
      expenseIds.add(e.id);
    }
    if (typeof e.title !== 'string' || !e.title.trim()) {
      errors.push(`Expense "${e.id || idx}" is missing a title.`);
    }
    if (typeof e.amount !== 'number' || !Number.isFinite(e.amount) || e.amount <= 0) {
      errors.push(`Expense "${e.title || idx}" has an invalid amount.`);
    }
    if (typeof e.groupId !== 'string' || !groupIds.has(e.groupId)) {
      errors.push(`Expense "${e.title || idx}" references a non-existent group.`);
    }
    if (typeof e.paidBy !== 'string' || memberGroupMap.get(e.paidBy) !== e.groupId) {
      errors.push(`Expense "${e.title || idx}" has an invalid payer for its group.`);
    }
    if (!Array.isArray(e.participantIds) || e.participantIds.length === 0) {
      errors.push(`Expense "${e.title || idx}" must have at least one participant.`);
    } else {
      e.participantIds.forEach((pid) => {
        if (memberGroupMap.get(pid) !== e.groupId) {
          errors.push(`Expense "${e.title || idx}" references an invalid participant.`);
        }
      });
    }
    if (!e.shares || typeof e.shares !== 'object' || Array.isArray(e.shares)) {
      errors.push(`Expense "${e.title || idx}" is missing shares mapping.`);
    } else {
      const currency = groupCurrencyMap.get(e.groupId) ?? 'INR';
      const totalMinor = toMinorUnits(e.amount, currency);
      const sumMinor = Object.values(e.shares).reduce(
        (acc, v) => acc + toMinorUnits(Number(v), currency),
        0
      );
      if (Math.abs(totalMinor - sumMinor) > 0) {
        errors.push(`Expense "${e.title || idx}" shares do not sum to total amount.`);
      }
    }
  });

  // Validate settlements
  const settlementIds = new Set<string>();
  settlements.forEach((s, idx) => {
    if (!s || typeof s !== 'object') {
      errors.push(`Settlement at index ${idx} is invalid.`);
      return;
    }
    if (typeof s.id !== 'string' || !s.id.trim()) {
      errors.push(`Settlement at index ${idx} is missing a valid id.`);
    } else if (settlementIds.has(s.id)) {
      errors.push(`Duplicate settlement id "${s.id}".`);
    } else {
      settlementIds.add(s.id);
    }
    if (typeof s.groupId !== 'string' || !groupIds.has(s.groupId)) {
      errors.push(`Settlement "${s.id || idx}" references a non-existent group.`);
    }
    if (
      typeof s.fromMemberId !== 'string' ||
      memberGroupMap.get(s.fromMemberId) !== s.groupId
    ) {
      errors.push(`Settlement "${s.id || idx}" has an invalid payer member.`);
    }
    if (
      typeof s.toMemberId !== 'string' ||
      memberGroupMap.get(s.toMemberId) !== s.groupId
    ) {
      errors.push(`Settlement "${s.id || idx}" has an invalid receiver member.`);
    }
    if (s.fromMemberId === s.toMemberId) {
      errors.push(`Settlement "${s.id || idx}" cannot have the same payer and receiver.`);
    }
    if (typeof s.amount !== 'number' || !Number.isFinite(s.amount) || s.amount <= 0) {
      errors.push(`Settlement "${s.id || idx}" has an invalid amount.`);
    }
    if (typeof s.paidAmount !== 'number' || !Number.isFinite(s.paidAmount) || s.paidAmount < 0) {
      errors.push(`Settlement "${s.id || idx}" has an invalid paidAmount.`);
    }
    if (s.status !== 'pending' && s.status !== 'partial' && s.status !== 'completed') {
      errors.push(`Settlement "${s.id || idx}" has an invalid status.`);
    }
  });

  if (errors.length > 0) {
    return { valid: false, errors: errors.slice(0, 10) };
  }

  const normalized: SplitmateBackup = {
    version: typeof obj.version === 'number' ? obj.version : 1,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    groups,
    members,
    expenses,
    settlements,
    settings: {
      defaultCurrency: settings.defaultCurrency as CurrencyCode,
      theme: settings.theme as 'light' | 'dark',
      currentUserName:
        typeof settings.currentUserName === 'string' && settings.currentUserName.trim()
          ? settings.currentUserName.trim()
          : 'You',
      hasCompletedOnboarding: true,
      isSampleData: false,
    },
  };

  return { valid: true, errors: [], data: normalized };
}
