/**
 * Cedi Wise — Depreciation Utility
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 * Tracks how physical things (phones, laptops) lose value.
 */

import { differenceInMonths } from 'date-fns';
import { Asset } from '../types';

interface DepreciationResult {
  totalLost: number;
  percentLost: number;
  annualRate: number;
  monthlyRate: number;
  remainingLife: number | null;
}

/**
 * Calculates current depreciation status of an asset.
 */
export function calculateDepreciation(asset: Asset): DepreciationResult | null {
  if (!asset.purchase_price || !asset.current_value || !asset.purchase_date) {
    return null;
  }

  const cost = Number(asset.purchase_price);
  const current = Number(asset.current_value);
  const purchaseDate = new Date(asset.purchase_date);
  const now = new Date();

  const totalLost = Math.max(0, cost - current);
  const percentLost = cost > 0 ? (totalLost / cost) * 100 : 0;
  
  const monthsOwned = Math.max(1, differenceInMonths(now, purchaseDate));
  const monthlyRate = totalLost / monthsOwned;
  const annualRate = monthlyRate * 12;
  
  // Estimate when value hits 0 at this rate
  const remainingLife = monthlyRate > 0 ? Math.floor(current / monthlyRate) : null;

  return {
    totalLost,
    percentLost,
    annualRate,
    monthlyRate,
    remainingLife,
  };
}

/**
 * Typical depreciation profiles for Ghana university life.
 */
export function getDepreciationCategory(category: string) {
  switch (category) {
    case 'electronics':
      return {
        rate: 35,
        message: 'Electronics lose value fast in Ghana. Chale, hold them well! 📱',
      };
    case 'furniture':
      return {
        rate: 15,
        message: 'Furniture holds value okay. Good for student hostels. 🪑',
      };
    case 'vehicle':
      return {
        rate: 20,
        message: 'Trotro work or personal car? Either way, it sheds value. 🚗',
      };
    case 'jewelry':
      return {
        rate: 5,
        message: 'Gold and jewelry are almost like savings. Good pick! 💎',
      };
    default:
      return {
        rate: 25,
        message: 'Typical asset. Better than spending on waakye daily! 🤔',
      };
  }
}
