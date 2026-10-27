import { create } from 'zustand';
import { supabase } from '../services/supabase';
import { IncomeLog, WindfallSplit } from '../types';
import { useBudgetStore } from './budgetStore';
import { useEmergencyStore } from './emergencyStore';
import { usePortfolioStore } from './portfolioStore';
import { useDebtStore } from './debtStore';
import { useTitheStore } from './titheStore';

interface IncomeState {
  history: IncomeLog[];
  loading: boolean;
  totalUnexpected: number;
  
  loadHistory: (userId: string) => Promise<void>;
  logIncome: (userId: string, data: {
    amount: number;
    source: string;
    sourcePerson: string | null;
    splits: WindfallSplit;
    aiRecommendation?: string;
    userChoice?: string;
    discussedWithAi: boolean;
    description?: string | null;
  }) => Promise<{ xpEarned: number }>;
}

export const useIncomeStore = create<IncomeState>((set, get) => ({
  history: [],
  loading: false,
  totalUnexpected: 0,

  loadHistory: async (userId: string) => {
    set({ loading: true });
    const { data, error } = await supabase
      .from('income_log')
      .select('*')
      .eq('user_id', userId)
      .order('income_date', { ascending: false });

    if (!error && data) {
      set({ 
        history: data as IncomeLog[],
        totalUnexpected: data.reduce((sum, item) => sum + item.amount, 0),
        loading: false 
      });
    } else {
      set({ loading: false });
    }
  },

  logIncome: async (userId, data) => {
    set({ loading: true });
    
    const now = new Date().toISOString();
    const { amount, source, sourcePerson, splits, aiRecommendation, userChoice, discussedWithAi, description } = data;

    const incomeRecord = {
      user_id: userId,
      amount,
      source,
      source_person: sourcePerson,
      description: description || null,
      to_debt: splits.debt,
      to_emergency: splits.emergency,
      to_investment: splits.investment,
      to_living: splits.living,
      to_tithe: splits.tithe,
      to_fun: splits.fun,
      to_business: splits.business,
      to_savings_goal: splits.savings_goal,
      ai_recommendation: aiRecommendation || null,
      user_choice: userChoice || null,
      discussed_with_ai: discussedWithAi,
      income_date: now
    };

    const { data: savedRecord, error } = await supabase
      .from('income_log')
      .insert([incomeRecord])
      .select()
      .single();

    if (error) {
      set({ loading: false });
      throw error;
    }

    // ─── CROSS-STORE UPDATES (Atomic-ish) ──────────────────────────
    
    // 1. Budget (Living money)
    if (splits.living > 0 || splits.fun > 0) {
      // Treating 'fun' as immediate spending or adding to living? 
      // User says: to_living → budgetStoreRecalculate. fun → spending.
      // Usually windfall 'fun' is for immediate reward, but let's add it to living for simplified daily budget boost
      await useBudgetStore.getState().addWindfallToLiving(splits.living + splits.fun, userId);
    }

    // 2. Emergency Fund
    if (splits.emergency > 0) {
      await useEmergencyStore.getState().deposit(userId, splits.emergency, 'windfall', `From ${source}`);
    }

    // 3. Debt (Pay down active debts)
    if (splits.debt > 0) {
      const debtStore = useDebtStore.getState();
      const activeDebts = debtStore.debts.filter(d => d.type === 'i_owe' && d.status === 'active');
      let remainingToApply = splits.debt;

      for (const debt of activeDebts) {
        if (remainingToApply <= 0) break;
        const toPay = Math.min(debt.amount - debt.amount_paid, remainingToApply);
        await debtStore.markPaid(debt.id, toPay);
        remainingToApply -= toPay;
      }
    }

    // 4. Investment / Portfolio
    if (splits.investment > 0) {
      await usePortfolioStore.getState().addItem(userId, {
        type: 'momo', // Default to momo for simplicity in windfall
        name: `Windfall Invest (${source})`,
        amountInvested: splits.investment,
        expectedRate: 20, // Avg momo/market rate
        startDate: now,
        isAutoReinvest: true,
        notes: `Automated reinvest from windfall record ${savedRecord.id}`
      });
    }

    // 5. Tithe
    if (splits.tithe > 0) {
      await useTitheStore.getState().recordTithe(userId, {
        amount: splits.tithe,
        type: 'tithe',
        description: `Tithe from ${source} windfall`,
        weekNumber: Math.ceil(new Date().getDate() / 7)
      });
    }

    // ─── CALCULATE XP ─────────────────────────────────────────────
    let xpEarned = 20; // Base for logging
    if (userChoice === 'smart') xpEarned += 30;
    if (discussedWithAi) xpEarned += 20;
    if (splits.debt > 0) xpEarned += 50; // Debt clearing bonus
    const toGoals = splits.debt + splits.emergency + splits.investment;
    if (toGoals > amount * 0.5) xpEarned += 40; // Saver bonus

    set(state => ({
      history: [savedRecord as IncomeLog, ...state.history],
      totalUnexpected: state.totalUnexpected + amount,
      loading: false
    }));

    return { xpEarned };
  }
}));
