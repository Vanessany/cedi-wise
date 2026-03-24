/**
 * Cedi Wise — Net Worth Calculator Utility
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 * Logic for summing assets and liabilities to find total wealth.
 */

interface NetWorthInput {
  cashBalances: { momo: number; bank: number; cash: number };
  portfolioTotal: number;
  emergencyBalance: number;
  physicalAssetTotal: number;
  businessAssetTotal: number;
  totalDebt: number;
}

export interface NetWorthResult {
  totalCash: number;
  totalInvestments: number;
  totalEmergencyFund: number;
  totalPhysicalAssets: number;
  totalBusinessAssets: number;
  totalAssets: number;
  totalLiabilities: number;
  netWorth: number;
}

/**
 * Calculates the complete financial picture.
 */
export function calculateNetWorth(data: NetWorthInput): NetWorthResult {
  const totalCash = (data.cashBalances.momo || 0) + (data.cashBalances.bank || 0) + (data.cashBalances.cash || 0);
  const totalInvestments = data.portfolioTotal || 0;
  const totalEmergencyFund = data.emergencyBalance || 0;
  const totalPhysicalAssets = data.physicalAssetTotal || 0;
  const totalBusinessAssets = data.businessAssetTotal || 0;

  const totalAssets = totalCash + totalInvestments + totalEmergencyFund + totalPhysicalAssets + totalBusinessAssets;
  const totalLiabilities = data.totalDebt || 0;

  return {
    totalCash,
    totalInvestments,
    totalEmergencyFund,
    totalPhysicalAssets,
    totalBusinessAssets,
    totalAssets,
    totalLiabilities,
    netWorth: totalAssets - totalLiabilities,
  };
}

/**
 * Compares current vs previous snapshots.
 */
export function calculateChange(current: number, previous: number) {
  const change = current - previous;
  const percentage = previous !== 0 ? (change / Math.abs(previous)) * 100 : 0;
  
  return {
    change,
    percentage,
    direction: change > 0 ? 'up' : change < 0 ? 'down' : 'flat' as const,
  };
}

/**
 * Friendly formatting for GH₵ values.
 */
export function formatCurrency(value: number): string {
  const formatter = new Intl.NumberFormat('en-GH', {
    style: 'currency',
    currency: 'GHS',
    minimumFractionDigits: 2,
  });
  
  // Use custom symbol placement commonly used in Ghana apps
  const formatted = formatter.format(Math.abs(value)).replace('GHS', 'GH₵');
  return value < 0 ? `-${formatted}` : formatted;
}
