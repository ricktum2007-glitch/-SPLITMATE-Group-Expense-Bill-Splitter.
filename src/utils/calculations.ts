import { CurrencyCode } from '../types';
import { fromMinorUnits, toMinorUnits } from './currency';

export interface EqualSplitResult {
  sharesMinor: Record<string, number>;
  shares: Record<string, number>;
  totalMinor: number;
  baseShareMinor: number;
  remainderMinor: number;
}

/**
 * Splits a monetary amount equally across selected participants using integer minor units.
 *
 * Any indivisible remainder minor units (e.g. 1 paise when splitting ₹100 by 3) are
 * distributed deterministically (+1 minor unit each) across participants ordered by
 * participantId ascending so that:
 *   sum(sharesMinor) === totalMinor (exact zero-drift guarantee).
 */
export function calculateEqualSplit(
  amount: number,
  participantIds: string[],
  currency: CurrencyCode = 'INR'
): EqualSplitResult {
  const uniqueIds = Array.from(new Set(participantIds));
  const totalMinor = toMinorUnits(amount, currency);

  if (uniqueIds.length === 0 || totalMinor <= 0) {
    return {
      sharesMinor: {},
      shares: {},
      totalMinor: Math.max(0, totalMinor),
      baseShareMinor: 0,
      remainderMinor: 0,
    };
  }

  // Deterministic ordering ensures repeated calls produce identical shares.
  const orderedIds = [...uniqueIds].sort((a, b) => a.localeCompare(b));
  const count = orderedIds.length;
  const baseShareMinor = Math.floor(totalMinor / count);
  const remainderMinor = totalMinor - baseShareMinor * count;

  const sharesMinor: Record<string, number> = {};
  const shares: Record<string, number> = {};

  orderedIds.forEach((id, idx) => {
    const minorShare = baseShareMinor + (idx < remainderMinor ? 1 : 0);
    sharesMinor[id] = minorShare;
    shares[id] = fromMinorUnits(minorShare, currency);
  });

  return {
    sharesMinor,
    shares,
    totalMinor,
    baseShareMinor,
    remainderMinor,
  };
}

/**
 * Verifies that the sum of expense shares equals the original expense amount in minor units.
 */
export function verifySharesMatchTotal(
  amount: number,
  shares: Record<string, number>,
  currency: CurrencyCode = 'INR'
): boolean {
  const totalMinor = toMinorUnits(amount, currency);
  const sumSharesMinor = Object.values(shares).reduce(
    (acc, val) => acc + toMinorUnits(val, currency),
    0
  );
  return totalMinor === sumSharesMinor;
}
