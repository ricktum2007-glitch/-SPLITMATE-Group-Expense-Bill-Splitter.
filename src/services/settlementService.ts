import {
  CurrencyCode,
  MemberBalance,
  SettlementPlanResult,
  SuggestedSettlement,
} from '../types';
import { fromMinorUnits } from '../utils/currency';

interface BalanceNode {
  memberId: string;
  amountMinor: number; // strictly positive magnitude
  orderIndex: number;
}

/**
 * Intelligent Simplified Settlement Algorithm (Deterministic Greedy Matching)
 *
 * Consolidates group outstanding balances into a practical simplified set of direct
 * transfers using integer minor units (e.g., paise/cents).
 *
 * Guarantees:
 * - Never generates payments between two debtors or two creditors.
 * - Never generates zero-value or duplicate transfers.
 * - Deterministic tie-breaking for repeatable plans.
 * - Practical upper bound: <= (Debtors + Creditors - 1) transfers, lower bound >= max(D, C).
 * - Internal 6-point verification before marking the plan valid.
 */
export function generateSimplifiedSettlements(
  groupId: string,
  currency: CurrencyCode,
  balances: MemberBalance[]
): SettlementPlanResult {
  const sumOfBalancesMinor = balances.reduce(
    (acc, b) => acc + b.outstandingBalanceMinor,
    0
  );

  const creditors: BalanceNode[] = [];
  const debtors: BalanceNode[] = [];
  let settledCount = 0;

  balances.forEach((b, index) => {
    if (b.outstandingBalanceMinor > 0) {
      creditors.push({
        memberId: b.memberId,
        amountMinor: b.outstandingBalanceMinor,
        orderIndex: index,
      });
    } else if (b.outstandingBalanceMinor < 0) {
      debtors.push({
        memberId: b.memberId,
        amountMinor: -b.outstandingBalanceMinor,
        orderIndex: index,
      });
    } else {
      settledCount += 1;
    }
  });

  const initialCreditorCount = creditors.length;
  const initialDebtorCount = debtors.length;
  const totalDebtMinor = debtors.reduce((acc, d) => acc + d.amountMinor, 0);
  const totalCreditMinor = creditors.reduce((acc, c) => acc + c.amountMinor, 0);

  const minPossibleTransfers = Math.max(initialDebtorCount, initialCreditorCount);
  const upperBoundTransfers =
    initialDebtorCount + initialCreditorCount > 0
      ? initialDebtorCount + initialCreditorCount - 1
      : 0;

  // Integrity check: total debtor balances must equal total creditor balances
  if (sumOfBalancesMinor !== 0 || totalDebtMinor !== totalCreditMinor) {
    return {
      groupId,
      transfers: [],
      verified: false,
      verificationError:
        'Group balances do not sum to zero. Please inspect group expenses before settling.',
      totalToSettleMinor: totalDebtMinor,
      totalToSettle: fromMinorUnits(totalDebtMinor, currency),
      transferCount: 0,
      debtorCount: initialDebtorCount,
      creditorCount: initialCreditorCount,
      settledCount,
      minPossibleTransfers,
      upperBoundTransfers,
      sumOfBalancesMinor,
    };
  }

  // Already settled
  if (initialDebtorCount === 0 && initialCreditorCount === 0) {
    return {
      groupId,
      transfers: [],
      verified: true,
      totalToSettleMinor: 0,
      totalToSettle: 0,
      transferCount: 0,
      debtorCount: 0,
      creditorCount: 0,
      settledCount,
      minPossibleTransfers: 0,
      upperBoundTransfers: 0,
      sumOfBalancesMinor: 0,
    };
  }

  // Clone working lists for deterministic greedy matching
  const workingDebtors = debtors.map((d) => ({ ...d }));
  const workingCreditors = creditors.map((c) => ({ ...c }));

  const compareNodes = (a: BalanceNode, b: BalanceNode): number => {
    if (b.amountMinor !== a.amountMinor) {
      return b.amountMinor - a.amountMinor; // Largest amount first
    }
    if (a.orderIndex !== b.orderIndex) {
      return a.orderIndex - b.orderIndex; // Deterministic member order tie-breaker
    }
    return a.memberId.localeCompare(b.memberId);
  };

  const transfers: SuggestedSettlement[] = [];
  const seenPairs = new Set<string>();
  const maxIterations = (initialDebtorCount + initialCreditorCount) * 2 + 10;
  let iterations = 0;

  while (workingDebtors.length > 0 && workingCreditors.length > 0) {
    iterations += 1;
    if (iterations > maxIterations) {
      break;
    }

    workingDebtors.sort(compareNodes);
    workingCreditors.sort(compareNodes);

    const largestDebtor = workingDebtors[0];
    const largestCreditor = workingCreditors[0];

    const transferMinor = Math.min(
      largestDebtor.amountMinor,
      largestCreditor.amountMinor
    );

    if (transferMinor <= 0) {
      break;
    }

    const pairKey = `${groupId}:${largestDebtor.memberId}:${largestCreditor.memberId}`;
    if (!seenPairs.has(pairKey)) {
      seenPairs.add(pairKey);
      transfers.push({
        id: pairKey,
        groupId,
        fromMemberId: largestDebtor.memberId,
        toMemberId: largestCreditor.memberId,
        amountMinor: transferMinor,
        amount: fromMinorUnits(transferMinor, currency),
      });
    } else {
      // Consolidate defensively if a pair were ever encountered twice
      const existing = transfers.find((t) => t.id === pairKey);
      if (existing) {
        existing.amountMinor += transferMinor;
        existing.amount = fromMinorUnits(existing.amountMinor, currency);
      }
    }

    largestDebtor.amountMinor -= transferMinor;
    largestCreditor.amountMinor -= transferMinor;

    if (largestDebtor.amountMinor === 0) {
      workingDebtors.shift();
    }
    if (largestCreditor.amountMinor === 0) {
      workingCreditors.shift();
    }
  }

  const verification = verifySettlementPlan(balances, transfers, totalDebtMinor);

  return {
    groupId,
    transfers: verification.valid ? transfers : [],
    verified: verification.valid,
    verificationError: verification.error,
    totalToSettleMinor: totalDebtMinor,
    totalToSettle: fromMinorUnits(totalDebtMinor, currency),
    transferCount: verification.valid ? transfers.length : 0,
    debtorCount: initialDebtorCount,
    creditorCount: initialCreditorCount,
    settledCount,
    minPossibleTransfers,
    upperBoundTransfers,
    sumOfBalancesMinor,
  };
}

/**
 * Internal 6-point verification of the generated settlement plan:
 * 1. Every debtor's outstanding amount is fully covered.
 * 2. Every creditor receives the exact amount owed.
 * 3. Total money transferred equals total outstanding debt.
 * 4. No member pays more than their debt.
 * 5. No member receives more than their credit.
 * 6. The final simulated balance of every member equals zero.
 */
export function verifySettlementPlan(
  balances: MemberBalance[],
  transfers: SuggestedSettlement[],
  expectedTotalDebtMinor: number
): { valid: boolean; error?: string } {
  const initialMap = new Map<string, number>();
  const simulatedMap = new Map<string, number>();
  const outgoingMap = new Map<string, number>();
  const incomingMap = new Map<string, number>();

  for (const b of balances) {
    initialMap.set(b.memberId, b.outstandingBalanceMinor);
    simulatedMap.set(b.memberId, b.outstandingBalanceMinor);
    outgoingMap.set(b.memberId, 0);
    incomingMap.set(b.memberId, 0);
  }

  let totalTransferredMinor = 0;
  const seenPairs = new Set<string>();

  for (const t of transfers) {
    if (t.amountMinor <= 0) {
      return { valid: false, error: 'Settlement plan contained a zero or negative payment.' };
    }
    if (t.fromMemberId === t.toMemberId) {
      return { valid: false, error: 'Settlement plan attempted a self-payment.' };
    }
    const pairKey = `${t.fromMemberId}->${t.toMemberId}`;
    if (seenPairs.has(pairKey)) {
      return { valid: false, error: 'Settlement plan contained duplicate instructions.' };
    }
    seenPairs.add(pairKey);

    const fromInitial = initialMap.get(t.fromMemberId);
    const toInitial = initialMap.get(t.toMemberId);

    if (fromInitial === undefined || toInitial === undefined) {
      return { valid: false, error: 'Settlement references an unknown group member.' };
    }
    if (fromInitial >= 0) {
      return { valid: false, error: 'A non-debtor was scheduled to pay.' };
    }
    if (toInitial <= 0) {
      return { valid: false, error: 'A non-creditor was scheduled to receive payment.' };
    }

    outgoingMap.set(t.fromMemberId, (outgoingMap.get(t.fromMemberId) ?? 0) + t.amountMinor);
    incomingMap.set(t.toMemberId, (incomingMap.get(t.toMemberId) ?? 0) + t.amountMinor);

    simulatedMap.set(t.fromMemberId, (simulatedMap.get(t.fromMemberId) ?? 0) + t.amountMinor);
    simulatedMap.set(t.toMemberId, (simulatedMap.get(t.toMemberId) ?? 0) - t.amountMinor);

    totalTransferredMinor += t.amountMinor;
  }

  if (totalTransferredMinor !== expectedTotalDebtMinor) {
    return {
      valid: false,
      error: 'Total transferred amount does not match total outstanding group debt.',
    };
  }

  for (const b of balances) {
    const initial = b.outstandingBalanceMinor;
    const paid = outgoingMap.get(b.memberId) ?? 0;
    const received = incomingMap.get(b.memberId) ?? 0;
    const finalBalance = simulatedMap.get(b.memberId) ?? 0;

    if (initial < 0) {
      const debt = -initial;
      if (paid > debt) {
        return { valid: false, error: `${b.memberName} was scheduled to overpay their debt.` };
      }
      if (paid < debt) {
        return { valid: false, error: `${b.memberName}'s debt was not fully covered.` };
      }
    } else if (initial > 0) {
      if (received > initial) {
        return { valid: false, error: `${b.memberName} was scheduled to receive more than owed.` };
      }
      if (received < initial) {
        return { valid: false, error: `${b.memberName} did not receive full credit.` };
      }
    }

    if (finalBalance !== 0) {
      return {
        valid: false,
        error: `Final simulated balance for ${b.memberName} did not settle to zero.`,
      };
    }
  }

  return { valid: true };
}
