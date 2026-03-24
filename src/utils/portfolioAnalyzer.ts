export type InvestmentType = 't-bill' | 'momo' | 'susu' | 'fixed_deposit' | 'business' | 'other' | 'bfund' | 'epack' | 'arkfund' | 'mfund2' | 'edifundt2';

export interface PortfolioItem {
  id: string;
  userId: string;
  type: InvestmentType;
  name: string;
  amountInvested: number;
  expectedRate: number; // annual percentage, e.g., 28 for 28%
  startDate: string; // ISO string
  maturityDate?: string; // ISO string
  isAutoReinvest: boolean;
  status: 'active' | 'matured' | 'withdrawn';
  notes?: string;
  createdAt: string;
}

export interface PortfolioSummary {
  totalInvested: number;
  currentValue: number;
  totalReturns: number;
  percentageReturn: number;
  monthlyGrowthAmount: number;
}

export interface AllocationData {
  type: InvestmentType;
  label: string;
  amount: number;
  percentage: number;
  color: string;
}

export interface ReturnInfo {
  dailyInterest: number;
  earnedSoFar: number;
  currentValue: number;
  daysActive: number;
}

const TYPE_COLORS: Record<InvestmentType, string> = {
  't-bill': '#2D8A4E',
  'momo': '#FFD54F',
  'susu': '#9C27B0',
  'fixed_deposit': '#1976D2',
  'business': '#FF7043',
  'other': '#9E9E9E',
  'bfund': '#009688',
  'epack': '#E91E63',
  'arkfund': '#00BCD4',
  'mfund2': '#9C27B0',
  'edifundt2': '#795548',
};

const TYPE_LABELS: Record<InvestmentType, string> = {
  't-bill': 'T-Bills',
  'momo': 'MoMo Invest',
  'susu': 'Susu',
  'fixed_deposit': 'Fixed Deposit',
  'business': 'Side Business',
  'other': 'Other',
  'bfund': 'Databank BFund',
  'epack': 'Databank Epack',
  'arkfund': 'Databank ArkFund',
  'mfund2': 'Databank MFund II',
  'edifundt2': 'Databank EdIFund T2',
};

// Pure function to calculate returns for a single item based on its start date
export function calculateReturns(item: PortfolioItem): ReturnInfo {
  if (item.status === 'withdrawn') {
    return { dailyInterest: 0, earnedSoFar: 0, currentValue: 0, daysActive: 0 };
  }

  const start = new Date(item.startDate).getTime();
  const now = new Date().getTime();
  // If maturity exists and is past, cap the "now" at maturity date (unless auto-reinvest logic applies, 
  // but for simplicity we assume it stops earning basic interest or is 'matured')
  let end = now;
  if (item.status === 'matured' || (item.maturityDate && new Date(item.maturityDate).getTime() < now)) {
    if (item.maturityDate && !item.isAutoReinvest) {
      end = new Date(item.maturityDate).getTime();
    }
  }

  const msActive = Math.max(0, end - start);
  const daysActive = msActive / (1000 * 60 * 60 * 24);
  
  // Rate is annual, e.g. 28%. Convert to daily rate
  const annualRateDecimal = item.expectedRate / 100;
  const dailyRate = annualRateDecimal / 365;

  const earnedSoFar = item.amountInvested * dailyRate * daysActive;
  const currentValue = item.amountInvested + earnedSoFar;
  const dailyInterest = item.amountInvested * dailyRate;

  return { dailyInterest, earnedSoFar, currentValue, daysActive: Math.floor(daysActive) };
}

// Calculate the total summary of a list of active investments
export function calculatePortfolioValue(items: PortfolioItem[]): PortfolioSummary {
  let totalInvested = 0;
  let currentValue = 0;
  let monthlyGrowthAmount = 0; // 30 days of daily interest

  items.forEach(item => {
    if (item.status === 'withdrawn') return;
    
    totalInvested += item.amountInvested;
    const { currentValue: cv, dailyInterest } = calculateReturns(item);
    currentValue += cv;
    monthlyGrowthAmount += (dailyInterest * 30);
  });

  const totalReturns = currentValue - totalInvested;
  const percentageReturn = totalInvested > 0 ? (totalReturns / totalInvested) * 100 : 0;

  return {
    totalInvested,
    currentValue,
    totalReturns,
    percentageReturn,
    monthlyGrowthAmount,
  };
}

// Calculate slice allocations for a pie chart
export function calculateAllocation(items: PortfolioItem[]): AllocationData[] {
  const sums: Record<string, number> = {};
  let total = 0;

  items.forEach(item => {
    if (item.status === 'withdrawn') return;
    const cv = calculateReturns(item).currentValue;
    sums[item.type] = (sums[item.type] || 0) + cv;
    total += cv;
  });

  if (total === 0) return [];

  return Object.keys(sums).map(type => ({
    type: type as InvestmentType,
    label: TYPE_LABELS[type as InvestmentType],
    amount: sums[type],
    percentage: (sums[type] / total) * 100,
    color: TYPE_COLORS[type as InvestmentType],
  })).sort((a, b) => b.amount - a.amount);
}

// Project growth over N months
export function projectGrowth(amount: number, annualRate: number, months: number): number[] {
  const results = [];
  const monthlyRate = (annualRate / 100) / 12;
  let current = amount;

  for (let m = 0; m <= months; m++) {
    results.push(current);
    current = current * (1 + monthlyRate); // Compound monthly
  }
  return results;
}

// Rebalancing logic (Simple)
export function getRebalancingSuggestions(items: PortfolioItem[], riskProfile: 'conservative' | 'moderate' | 'aggressive' = 'moderate'): string[] {
  const alloc = calculateAllocation(items);
  const suggestions: string[] = [];
  
  if (alloc.length === 0) return ["Start your portfolio by investing in a low-risk T-Bill or MoMo investment."];

  const tBillPct = alloc.find(a => a.type === 't-bill')?.percentage || 0;
  const businessPct = alloc.find(a => a.type === 'business')?.percentage || 0;

  if (riskProfile === 'conservative' && tBillPct < 50) {
    suggestions.push(`As a conservative investor, try to keep at least 50% of your portfolio in secure T-Bills. Currently you're at ${Math.round(tBillPct)}%.`);
  }
  
  if (items.some(i => i.type === 'susu' && i.expectedRate === 0)) {
    suggestions.push("You have money in traditional Susu which doesn't earn against inflation. Consider moving some to a MoMo investment for better returns.");
  }

  if (alloc.length === 1) {
    suggestions.push("Your risk is entirely in one asset. Consider diversifying into at least one other type of investment.");
  }

  return suggestions.length ? suggestions : ["Your portfolio is well-balanced according to your profile!"];
}
