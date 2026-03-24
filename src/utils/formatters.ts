import { format, formatDistanceToNow } from 'date-fns';

/**
 * Formats a number as GH₵ currency
 * Example: 1234.56 -> GH₵ 1,234.56
 */
export const formatCurrency = (amount: number): string => {
  const formatter = new Intl.NumberFormat('en-GH', {
    style: 'currency',
    currency: 'GHS',
    minimumFractionDigits: 2,
  });
  
  let formatted = formatter.format(Math.abs(amount)).replace('GHS', 'GH₵');
  return amount < 0 ? `-${formatted}` : formatted;
};

/**
 * Formats a number as GH₵ currency (short version, no decimals)
 * Example: 1234.56 -> ₵1,234
 */
export const formatCurrencyShort = (amount: number): string => {
  const formatter = new Intl.NumberFormat('en-GH', {
    style: 'currency',
    currency: 'GHS',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
  
  let formatted = formatter.format(Math.abs(amount)).replace('GHS', '₵');
  return amount < 0 ? `-${formatted}` : formatted;
};

/**
 * Formats a date as "Mar 19, 2026"
 */
export const formatDate = (date: string | Date): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  return format(d, 'MMM d, yyyy');
};

/**
 * Formats a date as "Mar 19"
 */
export const formatDateShort = (date: string | Date): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  return format(d, 'MMM d');
};

/**
 * Formats a date as time ago (e.g., "2 hours ago")
 */
export const formatTimeAgo = (date: string | Date): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  return formatDistanceToNow(d, { addSuffix: true });
};

/**
 * Formats a number as percentage (e.g., 0.452 -> "45.2%")
 */
export const formatPercentage = (value: number): string => {
  return `${(value * 100).toFixed(1)}%`;
};

/**
 * Formats an ordinal number (e.g., 1 -> "1st")
 */
export const formatOrdinal = (n: number): string => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

/**
 * Compacts large numbers (e.g., 1234 -> "1.2K")
 */
export const formatCompact = (n: number): string => {
  return Intl.NumberFormat('en-US', {
    notation: "compact",
    maximumFractionDigits: 1
  }).format(n);
};

/**
 * Returns a time-based greeting
 */
export const getGreeting = (): string => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
};

export const getDayOfMonth = () => new Date().getDate();
export const getDaysInMonth = () => new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
export const getDaysRemaining = () => {
  const today = new Date();
  const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  return lastDay.getDate() - today.getDate();
};

export const getCurrentMonth = () => format(new Date(), 'yyyy-MM');
export const getCurrentWeek = () => {
  const day = new Date().getDate();
  return Math.ceil(day / 7);
};

/**
 * Formats a number with commas and set decimals
 */
export const formatNumber = (n: number, decimals: number = 0): string => {
  return n.toLocaleString('en-GH', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
};
