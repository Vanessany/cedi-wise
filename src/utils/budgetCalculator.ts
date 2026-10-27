import { BudgetSplit } from '../types';

export function calculateMonthlyBudget(params: {
  totalAllowance: number;
  tithes: boolean;
  tithePercentage?: number;
  titheAmount?: number;
  hasDebt: boolean;
  debtAmount?: number;
  emergencyPercentage?: number;
  emergencyAmount?: number;
  investmentPercentage?: number;
  investmentAmount?: number;
  customDeductiblesTotal?: number;
}): BudgetSplit {
  const tithe = params.tithes
    ? (params.titheAmount !== undefined ? params.titheAmount : params.totalAllowance * ((params.tithePercentage ?? 10) / 100))
    : 0;
  const remainingAfterTithe = params.totalAllowance - tithe;
  
  const emergencyPct = params.emergencyPercentage ?? 5;
  const investPct = params.investmentPercentage ?? 5;
  
  const emergency = params.emergencyAmount !== undefined
    ? params.emergencyAmount
    : remainingAfterTithe * (emergencyPct / 100);

  const investment = params.investmentAmount !== undefined
    ? params.investmentAmount
    : remainingAfterTithe * (investPct / 100);

  const debt = params.hasDebt
    ? (params.debtAmount !== undefined ? params.debtAmount : remainingAfterTithe * 0.05)
    : 0;

  const customTotal = params.customDeductiblesTotal ?? 0;
  
  // If no debt, the 5% that would have gone to debt is added to the buffer.
  const bufferAddition = params.hasDebt ? 0 : Math.max(0, remainingAfterTithe * 0.05);
  
  // Living money is everything remaining.
  const livingMoney = Math.max(0, remainingAfterTithe - emergency - investment - debt - customTotal);
  
  // Split living money based on exactly the prompt requirements.
  const food = livingMoney * 0.40;
  const transport = livingMoney * 0.15;
  const data = livingMoney * 0.10;
  const academic = livingMoney * 0.05;
  const personal = livingMoney * 0.15;
  const buffer = (livingMoney * 0.15) + bufferAddition;

  return {
    tithe,
    emergency,
    investment,
    debt,
    livingMoney,
    food,
    transport,
    data,
    academic,
    personal,
    buffer
  };
}

export function calculateDailyBudget(
  livingMoney: number, 
  daysInMonth: number,
  dayOfMonth: number, 
  totalSpent: number
): number {
  const remainingDays = daysInMonth - dayOfMonth + 1;
  if (remainingDays <= 0) return 0;
  return (livingMoney - totalSpent) / remainingDays;
}

export interface WeeklyBudgetInfo {
  weekNumber: number;
  startDate: string;
  endDate: string;
  budget: number;
  daysInWeek: number;
}

export function calculateWeeklyBudgets(livingMoney: number, month: Date): WeeklyBudgetInfo[] {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  
  const weeks: WeeklyBudgetInfo[] = [];
  
  const weekDefinitions = [
    { start: 1, end: 7 },
    { start: 8, end: 14 },
    { start: 15, end: 21 },
    { start: 22, end: daysInMonth }
  ];
  
  weekDefinitions.forEach((def, index) => {
    const daysInWeek = def.end - def.start + 1;
    const budget = (livingMoney / daysInMonth) * daysInWeek;
    
    weeks.push({
      weekNumber: index + 1,
      startDate: new Date(year, monthIndex, def.start).toISOString(),
      endDate: new Date(year, monthIndex, def.end).toISOString(),
      budget,
      daysInWeek
    });
  });
  
  return weeks;
}

export function getDaysRemainingInMonth(date: Date): number {
  const daysInMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  return daysInMonth - date.getDate() + 1;
}

export function getCurrentWeekOfMonth(date: Date): number {
  const day = date.getDate();
  if (day <= 7) return 1;
  if (day <= 14) return 2;
  if (day <= 21) return 3;
  return 4;
}

export function getMonthKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function recalculateDailyBudget(params: {
  livingMoney: number;
  totalSpent: number;
  daysRemaining: number;
  windfallAddedToLiving?: number;
}) {
  const effectiveLiving = params.livingMoney + (params.windfallAddedToLiving || 0);
  const remaining = effectiveLiving - params.totalSpent;
  const dailyBudget = params.daysRemaining > 0 ? remaining / Math.max(1, params.daysRemaining) : 0;
  
  return {
    dailyBudget,
    isStressed: dailyBudget < 15,
    isSurvival: dailyBudget < 5
  };
}

export function getBudgetStatus(dailyBudget: number, todaySpent: number): {
  remaining: number;
  percentage: number;
  status: 'great' | 'good' | 'warning' | 'danger' | 'over';
  color: string;
  message: string;
} {
  const percentage = dailyBudget > 0 ? (todaySpent / dailyBudget) * 100 : 100;
  const remaining = dailyBudget - todaySpent;
  
  if (percentage <= 50) {
    return { remaining, percentage, status: 'great', color: '#2D8A4E', message: 'Looking good! 💚' };
  } else if (percentage <= 75) {
    return { remaining, percentage, status: 'good', color: '#8BC34A', message: 'On track 👍' };
  } else if (percentage <= 90) {
    return { remaining, percentage, status: 'warning', color: '#FFCA28', message: 'Getting tight... 🤔' };
  } else if (percentage <= 100) {
    return { remaining, percentage, status: 'danger', color: '#FF9800', message: 'Almost at limit! 😰' };
  } else {
    return { remaining, percentage, status: 'over', color: '#F44336', message: 'Over budget today 🔴' };
  }
}
