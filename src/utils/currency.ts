import { CurrencyCode } from '../types';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  name: string;
  locale: string;
  decimals: number;
  minorFactor: number;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  INR: {
    code: 'INR',
    symbol: '₹',
    name: 'Indian Rupee',
    locale: 'en-IN',
    decimals: 2,
    minorFactor: 100,
  },
  USD: {
    code: 'USD',
    symbol: '$',
    name: 'US Dollar',
    locale: 'en-US',
    decimals: 2,
    minorFactor: 100,
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    name: 'Euro',
    locale: 'en-IE',
    decimals: 2,
    minorFactor: 100,
  },
  GBP: {
    code: 'GBP',
    symbol: '£',
    name: 'British Pound',
    locale: 'en-GB',
    decimals: 2,
    minorFactor: 100,
  },
};

export const CURRENCY_LIST: CurrencyConfig[] = Object.values(CURRENCIES);

export function isValidCurrency(code: string): code is CurrencyCode {
  return code === 'INR' || code === 'USD' || code === 'EUR' || code === 'GBP';
}

/**
 * Converts a major-unit monetary value (e.g. 1200.50) to integer minor units (120050).
 */
export function toMinorUnits(amount: number, currency: CurrencyCode = 'INR'): number {
  const factor = CURRENCIES[currency]?.minorFactor ?? 100;
  if (!Number.isFinite(amount)) return 0;
  return Math.round(amount * factor);
}

/**
 * Converts integer minor units (e.g. 120050) to a major-unit monetary value (1200.5).
 */
export function fromMinorUnits(minor: number, currency: CurrencyCode = 'INR'): number {
  const factor = CURRENCIES[currency]?.minorFactor ?? 100;
  if (!Number.isFinite(minor)) return 0;
  return Math.round(minor) / factor;
}

/**
 * Formats a major-unit amount in the given currency using exact minor-unit rounding.
 */
export function formatCurrency(
  amount: number,
  currency: CurrencyCode = 'INR',
  options?: { showSign?: boolean; compact?: boolean }
): string {
  const cfg = CURRENCIES[currency] ?? CURRENCIES.INR;
  const minor = toMinorUnits(amount, currency);
  const absMajor = fromMinorUnits(Math.abs(minor), currency);

  const hasFraction = Math.abs(minor) % cfg.minorFactor !== 0;

  let formattedNumber: string;
  try {
    formattedNumber = new Intl.NumberFormat(cfg.locale, {
      minimumFractionDigits: hasFraction ? cfg.decimals : 0,
      maximumFractionDigits: cfg.decimals,
      ...(options?.compact
        ? { notation: 'compact', maximumFractionDigits: 1 }
        : {}),
    }).format(absMajor);
  } catch {
    formattedNumber = hasFraction ? absMajor.toFixed(cfg.decimals) : String(absMajor);
  }

  const sign =
    minor < 0 ? '-' : options?.showSign && minor > 0 ? '+' : '';

  return `${sign}${cfg.symbol}${formattedNumber}`;
}

/**
 * Formats integer minor units directly into a currency string.
 */
export function formatMinorCurrency(
  minor: number,
  currency: CurrencyCode = 'INR',
  options?: { showSign?: boolean; compact?: boolean }
): string {
  return formatCurrency(fromMinorUnits(minor, currency), currency, options);
}

/**
 * Parses a numeric input string into a rounded major-unit number, or null if invalid.
 */
export function parseAmountInput(raw: string): number | null {
  const cleaned = raw.trim().replace(/,/g, '');
  if (!cleaned) return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.round(num * 100) / 100;
}
