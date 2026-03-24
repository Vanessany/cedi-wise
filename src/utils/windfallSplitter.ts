import { WindfallSplit, SplitOption, AIPersonality } from '../types';

export interface FinancialContext {
  totalOwed: number;
  emergencyFundBalance: number;
  emergencyGoal: number;
  dailyBudget: number;
  daysRemaining: number;
  isBudgetTight: boolean;
}

export type IncomeSource = 
  | 'parents' | 'debt_repaid' | 'birthday' | 'prize' | 'allowance'
  | 'side_hustle' | 'investment_return' | 'church' | 'gift' | 'other';

export const INCOME_SOURCES: { id: IncomeSource, name: string, emoji: string, color: string }[] = [
  { id: 'allowance', name: 'Allowance', emoji: '📅', color: '#2D8A4E' },
  { id: 'parents', name: 'Parents/Family', emoji: '👩‍👦', color: '#FF9800' },
  { id: 'debt_repaid', name: 'Debt Repaid', emoji: '💸', color: '#4CAF50' },
  { id: 'birthday', name: 'Birthday', emoji: '🎂', color: '#E91E63' },
  { id: 'prize', name: 'Prize', emoji: '🏆', color: '#FFC107' },
  { id: 'side_hustle', name: 'Side Hustle', emoji: '💼', color: '#2196F3' },
  { id: 'investment_return', name: 'Investment Return', emoji: '💰', color: '#9C27B0' },
  { id: 'church', name: 'Church', emoji: '🙏', color: '#673AB7' },
  { id: 'gift', name: 'Other Gift', emoji: '🎁', color: '#00BCD4' },
  { id: 'other', name: 'Other', emoji: '❓', color: '#607D8B' },
];

export const getSourceBehavior = (sourceId: string, amount: number) => {
  const source = INCOME_SOURCES.find(s => s.id === sourceId) || INCOME_SOURCES[8];
  
  let tone: 'excited' | 'praise' | 'serious' = 'praise';
  let funAllocation = 0.1; // 10% default fun

  switch (sourceId) {
    case 'birthday':
      tone = 'excited';
      funAllocation = 0.4; // Birthdays are for enjoyment
      break;
    case 'debt_repaid':
      tone = 'serious';
      funAllocation = 0.0; // Foundation building
      break;
    case 'side_hustle':
      tone = 'praise';
      funAllocation = 0.15;
      break;
    case 'investment_return':
      tone = 'praise';
      funAllocation = 0.05;
      break;
  }

  return {
    sourceName: source.name,
    sourceEmoji: source.emoji,
    tone,
    funAllocation,
    isLarge: amount >= 500
  };
};

export const generateSplitOptions = (
  amount: number, 
  sourceId: string, 
  context: FinancialContext,
  personality: AIPersonality
): SplitOption[] => {
  const behavior = getSourceBehavior(sourceId, amount);
  
  // Default Empty Split
  const emptySplit: WindfallSplit = {
    debt: 0, emergency: 0, investment: 0, living: 0, tithe: 0, fun: 0, business: 0, savings_goal: 0
  };

  // ─── A: THE SMART SPLIT (AI RECOMMENDED) ───────────────────────
  const smartSplit = { ...emptySplit };
  let remaining = amount;

  // 1. Tithe (if applicable)
  const titheAmt = Math.round(amount * 0.1); 
  smartSplit.tithe = titheAmt;
  remaining -= titheAmt;

  // 2. Debt Priority
  if (context.totalOwed > 0) {
    const debtAmt = Math.min(remaining * 0.4, context.totalOwed);
    smartSplit.debt = debtAmt;
    remaining -= debtAmt;
  }

  // 3. Emergency Fund
  if (context.emergencyFundBalance < context.emergencyGoal) {
    const emgAmt = Math.round(remaining * 0.4);
    smartSplit.emergency = emgAmt;
    remaining -= emgAmt;
  }

  // 4. Investment
  const invAmt = Math.round(remaining * (behavior.funAllocation > 0 ? 0.3 : 0.6));
  smartSplit.investment = invAmt;
  remaining -= invAmt;

  // 5. Fun / Living
  const funAmt = Math.round(remaining * (behavior.funAllocation || 0.1));
  smartSplit.fun = funAmt;
  remaining -= funAmt;
  
  smartSplit.living = Math.max(0, remaining);

  const smartQuote = personality === 'coach_esi' 
    ? "This split balances your future needs with a little reward. Discipline today, freedom tomorrow!"
    : personality === 'auntie_akosua'
    ? "My child, it is good to set aside for the future while paying what you owe. Very wise."
    : "I've optimized this to crush your debt while keeping your emergency fund healthy. You're doing great!";

  // ─── B: THE SAVER ──────────────────────────────────────────────
  const saverSplit = { ...emptySplit };
  remaining = amount;
  
  const sTithe = Math.round(amount * 0.1);
  saverSplit.tithe = sTithe;
  remaining -= sTithe;
  
  saverSplit.debt = Math.min(remaining * 0.5, context.totalOwed);
  remaining -= saverSplit.debt;
  
  saverSplit.emergency = Math.round(remaining * 0.6);
  remaining -= saverSplit.emergency;
  
  saverSplit.investment = remaining;

  // ─── C: THE BREATHER ───────────────────────────────────────────
  const breatherSplit = { ...emptySplit };
  remaining = amount;
  
  const bTithe = Math.round(amount * 0.1);
  breatherSplit.tithe = bTithe;
  remaining -= bTithe;
  
  breatherSplit.debt = Math.min(remaining * 0.2, context.totalOwed);
  remaining -= breatherSplit.debt;
  
  breatherSplit.living = Math.round(remaining * 0.6);
  remaining -= breatherSplit.living;
  
  breatherSplit.fun = remaining;

  // ─── D: YOLO ───────────────────────────────────────────────────
  const yoloSplit = { ...emptySplit, fun: amount };

  return [
    {
      id: 'smart',
      name: 'The Smart Split',
      emoji: '🌟',
      description: 'Balanced for health and growth.',
      splits: smartSplit,
      aiQuote: smartQuote,
      recommended: true
    },
    {
      id: 'saver',
      name: 'The Saver',
      emoji: '💰',
      description: 'Maximum impact on your goals.',
      splits: saverSplit,
      aiQuote: "Full focus on the future. I love the intensity!",
      recommended: false
    },
    {
      id: 'breather',
      name: 'The Breather',
      emoji: '😮‍💨',
      description: 'Eases daily pressure + some fun.',
      splits: breatherSplit,
      aiQuote: "A little more for now, a little less for later. It is okay if you are stressed.",
      recommended: false
    },
    {
      id: 'yolo',
      name: 'YOLO',
      emoji: '🎉',
      description: 'All for today. Treat yourself!',
      splits: yoloSplit,
      aiQuote: "Chale! Once in a while... but don't make it a habit or we will talk! 😬",
      recommended: false
    }
  ];
};

export const calculateImpact = (amount: number, context: FinancialContext) => {
  const oldDailyBudget = context.dailyBudget;
  const newLivingTotal = (context.dailyBudget * context.daysRemaining) + amount;
  const newDailyBudget = context.daysRemaining > 0 ? newLivingTotal / context.daysRemaining : oldDailyBudget + amount;

  return {
    oldDaily: oldDailyBudget,
    newDaily: newDailyBudget,
    increase: newDailyBudget - oldDailyBudget
  };
};
