import { AIPersonality } from '../types';

export interface GuiltCheckContent {
  headline: string;
  message: string;
  alternative: string;
  consequence: string;
  options: { text: string; action: 'proceed' | 'reduce' | 'cancel' | 'save' }[];
}

export function shouldTriggerGuiltCheck(params: {
  amount: number;
  category: string;
  isNeed: boolean;
  dailyBudget: number;
  dailyRemaining: number;
  monthRemaining: number;
  daysRemaining: number;
  guiltCheckThreshold: number;
  todaySpent: number;
}): { trigger: boolean; reason: string; severity: 'gentle' | 'moderate' | 'serious' } {
  const { amount, category, isNeed, dailyBudget, dailyRemaining, monthRemaining, daysRemaining, guiltCheckThreshold } = params;

  // NEVER trigger for these
  const safeCategories = ['health', 'school', 'tithe', 'debt'];
  if (safeCategories.includes(category)) return { trigger: false, reason: '', severity: 'gentle' };
  if (amount < 5) return { trigger: false, reason: '', severity: 'gentle' }; // Too small

  // 4. Amount > daily budget
  if (amount > dailyBudget) {
    return { trigger: true, reason: "This would put you over budget today", severity: 'serious' };
  }

  // 3. Category is a "want" AND daily remaining < 20
  if (!isNeed && dailyRemaining < 20) {
    return { trigger: true, reason: "You're spending on wants when budget is tight", severity: 'serious' };
  }

  // 1. Amount > guiltCheckThreshold
  if (amount > guiltCheckThreshold) {
    return { trigger: true, reason: "This is above your check threshold", severity: 'moderate' };
  }

  // 2. Amount > 50% of daily remaining
  if (amount > dailyRemaining * 0.5) {
    return { trigger: true, reason: "This is more than half of what you have left today", severity: 'moderate' };
  }

  // 5. Fun/Shopping when month is tight
  const isWantCategory = ['fun', 'shopping', 'hair_beauty'].includes(category);
  if (isWantCategory && monthRemaining < (10 * daysRemaining)) {
    return { trigger: true, reason: "Fun spending when the month is looking tight", severity: 'moderate' };
  }

  // 6. Repeated spending could be checked here if we passed an expense array, 
  // but keeping it simple for now based on atomic params.

  return { trigger: false, reason: '', severity: 'gentle' };
}

export function generateGuiltCheckMessage(params: {
  amount: number;
  category: string;
  reason: string;
  severity: string;
  personality: AIPersonality;
  dailyRemaining: number;
  daysRemaining: number;
  financialContext?: any;
}): GuiltCheckContent {
  const { amount, category, personality, dailyRemaining } = params;
  
  const fmtAmt = `GH₵${amount}`;
  const fmtRem = `GH₵${dailyRemaining}`;
  const newRem = dailyRemaining - amount;
  const fmtNew = `GH₵${newRem}`;

  const standardOptions: GuiltCheckContent['options'] = [
    { text: "Spend Anyway", action: 'proceed' },
    { text: "Reduce Amount", action: 'reduce' },
    { text: "Nah, I'll Skip It", action: 'cancel' },
    { text: "Save Instead!", action: 'save' }
  ];

  if (personality === 'ama') {
    return {
      headline: "Hold on, bestie! 💅🏾",
      message: `${fmtAmt} on ${category}? I love that for you, but... you only have ${fmtRem} left for today. If you do this, you might be drinking garri tomorrow. 😬`,
      alternative: `What if you wait until next week when the new budget unlocks? Same ${category}, zero stress! ✨`,
      consequence: `If you spend this now:\nToday's remaining: ${fmtNew} ${newRem < 0 ? '(OVER budget)' : ''}\nRest of week: Very tight`,
      options: standardOptions
    };
  }

  if (personality === 'auntie_akosua') {
    return {
      headline: "Stop. Think. 🛑",
      message: `${fmtAmt} for ${category}? Eii. You have ${fmtRem} left. The math doesn't work. You will go hungry tomorrow if you don't calculate well.`,
      alternative: `Wait until allowance day. Or find a cheaper option. Your ${category} can wait. Your stomach cannot wait.`,
      consequence: `If you spend this now:\nToday's remaining: ${fmtNew} ${newRem < 0 ? '(OVER budget)' : ''}\nTomorrow's budget: GH₵0`,
      options: standardOptions
    };
  }

  // Default: Coach Esi
  return {
    headline: "Let's think about this together 🤔",
    message: `I can see you want to spend on ${category} — that's totally valid! But right now, spending ${fmtAmt} leaves you with ${fmtNew} today.`,
    alternative: `Could we plan this for next week? I can help you set aside money so you get your ${category} without any stress.`,
    consequence: `If you spend this now:\nToday's remaining: ${fmtNew} ${newRem < 0 ? '(OVER budget)' : ''}\nRest of week: Tight`,
    options: standardOptions
  };
}
