import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../services/supabase';
import { MonthlyBudget, WeeklyEnvelope } from '../types';
import {
  calculateDailyBudget,
  calculateMonthlyBudget,
  calculateWeeklyBudgets,
  getDaysRemainingInMonth,
  getCurrentWeekOfMonth,
  getMonthKey,
  getBudgetStatus,
  recalculateDailyBudget
} from '../utils/budgetCalculator';
import { useGamificationStore } from './gamificationStore';
import { useUserStore } from './userStore';

export interface BudgetStatus {
  remaining: number;
  percentage: number;
  status: 'great' | 'good' | 'warning' | 'danger' | 'over';
  color: string;
  message: string;
}

export interface BudgetParams {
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
}

interface BudgetState {
  monthlyBudget: MonthlyBudget | null;
  weeklyEnvelopes: WeeklyEnvelope[];
  dailyBudget: number;
  todaySpent: number;
  weekSpent: number;
  monthSpent: number;
  monthRemaining: number;
  daysRemaining: number;
  currentWeek: number;
  budgetStatus: BudgetStatus | null;
  survivalMode: boolean;
  loading: boolean;
  
  initializeBudget: (userId: string) => Promise<void>;
  refreshBudget: () => Promise<void>;
  addExpenseToBudget: (amount: number) => void;
  addWindfallToLiving: (amount: number, userId?: string) => Promise<void>;
  createNewMonthBudget: (userId: string, params: BudgetParams) => Promise<void>;
  getWeekBudget: (weekNumber: number) => WeeklyEnvelope | null;
  getSpendingByCategory: () => Promise<any[]>;
}

export const useBudgetStore = create<BudgetState>((set, get) => ({
  monthlyBudget: null,
  weeklyEnvelopes: [],
  dailyBudget: 0,
  todaySpent: 0,
  weekSpent: 0,
  monthSpent: 0,
  monthRemaining: 0,
  daysRemaining: 0,
  currentWeek: 1,
  budgetStatus: null,
  survivalMode: false,
  loading: false,

  initializeBudget: async (userId: string) => {
    // 1. Instant Cache Hydration (<5ms UI render)
    try {
      const cached = await AsyncStorage.getItem(`@cediwise_budget_${userId}`);
      if (cached) {
        const parsed = JSON.parse(cached);
        set({ ...parsed, loading: false });
      }
    } catch {}

    set({ loading: !get().monthlyBudget });
    try {
      const now = new Date();
      const monthKey = getMonthKey(now);
      const daysRemaining = getDaysRemainingInMonth(now);
      const currentWeek = getCurrentWeekOfMonth(now);

      // Fetch monthly budget
      const { data: budgetData } = await supabase
        .from('monthly_budgets')
        .select('*')
        .eq('user_id', userId)
        .eq('month', monthKey)
        .single();

      // Fetch weekly envelopes
      const { data: envelopesData } = await supabase
        .from('weekly_envelopes')
        .select('*')
        .eq('user_id', userId)
        .eq('month', monthKey)
        .order('week_number', { ascending: true });

      if (!budgetData) {
        set({ loading: false });
        return; // Needs to create a budget
      }

      const envelopes = envelopesData || [];
      const currentEnvelope = envelopes.find((e: WeeklyEnvelope) => e.week_number === currentWeek);

      // We should ideally calculate spent today, week, month from expenses table.
      const todayString = now.toISOString().split('T')[0];
      
      const { data: todayExpenses } = await supabase
        .from('expenses')
        .select('amount')
        .eq('user_id', userId)
        .gte('expense_date', todayString + 'T00:00:00.000Z')
        .lte('expense_date', todayString + 'T23:59:59.999Z');
        
      const todaySpent = (todayExpenses || []).reduce((sum, e) => sum + Number(e.amount), 0);
      const weekSpent = currentEnvelope ? Number(currentEnvelope.spent) : 0;
      
      const { data: monthExpenses } = await supabase
        .from('expenses')
        .select('amount')
        .eq('user_id', userId)
        .like('expense_date', `${monthKey}%`);
        
      const monthSpent = (monthExpenses || []).reduce((sum, e) => sum + Number(e.amount), 0);
      
      const livingMoney = Number(budgetData.living_money);
      const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      
      const monthRemaining = livingMoney - monthSpent;
      const dailyBudget = calculateDailyBudget(livingMoney, daysInMonth, now.getDate(), monthSpent - todaySpent);
      const status = getBudgetStatus(dailyBudget, todaySpent);

      // Check for survival mode: remaining budget < GH₵5 × daysRemaining
      const survivalMode = monthRemaining < (5 * daysRemaining);

      const freshState = {
        monthlyBudget: budgetData as MonthlyBudget,
        weeklyEnvelopes: envelopes as WeeklyEnvelope[],
        dailyBudget,
        todaySpent,
        weekSpent,
        monthSpent,
        monthRemaining,
        daysRemaining,
        currentWeek,
        budgetStatus: status,
        survivalMode,
      };

      set(freshState);

      // Persist to local cache for instant next startup
      AsyncStorage.setItem(`@cediwise_budget_${userId}`, JSON.stringify(freshState)).catch(() => {});

    } catch (e) {
      console.error('Failed to initialize budget', e);
    } finally {
      set({ loading: false });
    }
  },

  refreshBudget: async () => {
    const { monthlyBudget } = get();
    if (!monthlyBudget?.user_id) return;
    await get().initializeBudget(monthlyBudget.user_id);
  },

  addExpenseToBudget: (amount: number) => {
    const state = get();
    if (!state.monthlyBudget) return;
    
    // Optimistic update
    const newTodaySpent = state.todaySpent + amount;
    const newWeekSpent = state.weekSpent + amount;
    const newMonthSpent = state.monthSpent + amount;
    const newMonthRemaining = state.monthRemaining - amount;
    
    const newStatus = getBudgetStatus(state.dailyBudget, newTodaySpent);
    
    set({
      todaySpent: newTodaySpent,
      weekSpent: newWeekSpent,
      monthSpent: newMonthSpent,
      monthRemaining: newMonthRemaining,
      budgetStatus: newStatus
    });
  },

  addWindfallToLiving: async (amount: number, userId?: string) => {
    const state = get();
    let currentBudget = state.monthlyBudget;
    const uid = userId || currentBudget?.user_id || useUserStore.getState().user?.id;

    if (!currentBudget && uid) {
      try {
        const now = new Date();
        const monthKey = getMonthKey(now);
        const { data } = await supabase
          .from('monthly_budgets')
          .select('*')
          .eq('user_id', uid)
          .eq('month', monthKey)
          .single();
        if (data) currentBudget = data as MonthlyBudget;
      } catch {}
    }

    if (!currentBudget) return;

    // Living money and total allowance increase, meaning daily budget recalculates up
    const newLivingMoney = Number(currentBudget.living_money || 0) + amount;
    const newTotalAllowance = Number(currentBudget.total_allowance || 0) + amount;

    const daysRemaining = state.daysRemaining || getDaysRemainingInMonth(new Date());
    const { dailyBudget } = recalculateDailyBudget({
      livingMoney: newLivingMoney,
      totalSpent: state.monthSpent || 0,
      daysRemaining: daysRemaining > 0 ? daysRemaining : 1,
    });

    const newStatus = getBudgetStatus(dailyBudget, state.todaySpent || 0);

    const updatedMonthlyBudget: MonthlyBudget = {
      ...currentBudget,
      living_money: newLivingMoney,
      total_allowance: newTotalAllowance,
      daily_budget: dailyBudget,
    };

    set({
      dailyBudget,
      monthRemaining: (state.monthRemaining || 0) + amount,
      budgetStatus: newStatus,
      monthlyBudget: updatedMonthlyBudget,
    });

    // 1. Permanently update Supabase so it NEVER reverts on reload or refresh
    try {
      if (currentBudget.id) {
        await supabase
          .from('monthly_budgets')
          .update({
            living_money: newLivingMoney,
            total_allowance: newTotalAllowance,
            daily_budget: dailyBudget,
          })
          .eq('id', currentBudget.id);
      }
    } catch (e) {
      console.warn('[budgetStore] Failed to update monthly_budgets in Supabase:', e);
    }

    // 2. Persist to AsyncStorage cache for instant next startup
    try {
      if (uid) {
        const cachePayload = {
          monthlyBudget: updatedMonthlyBudget,
          dailyBudget,
          todaySpent: state.todaySpent || 0,
          weekSpent: state.weekSpent || 0,
          monthSpent: state.monthSpent || 0,
          monthRemaining: (state.monthRemaining || 0) + amount,
          daysRemaining: daysRemaining,
          currentWeek: state.currentWeek || 1,
          budgetStatus: newStatus,
          survivalMode: state.survivalMode,
        };
        await AsyncStorage.setItem(`@cediwise_budget_${uid}`, JSON.stringify(cachePayload));
      }
    } catch (e) {}

    // Award XP
    if (uid) {
      useGamificationStore.getState().awardXP(uid, 15, 'Income added to budget! 🍀');
    }
  },

  createNewMonthBudget: async (userId: string, params: BudgetParams) => {
    set({ loading: true });
    try {
      const now = new Date();
      const monthStr = getMonthKey(now);
      
      const split = calculateMonthlyBudget(params);
      
      const living_money = split.food + split.transport + split.data + split.academic + split.personal + split.buffer;
      const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      const daily_budget = living_money / daysInMonth;
      const weekly_budget = living_money / 4;

      const newBudget = {
        user_id: userId,
        month: monthStr,
        total_allowance: params.totalAllowance,
        tithe_amount: split.tithe,
        emergency_amount: split.emergency,
        investment_amount: split.investment,
        debt_payment: split.debt,
        living_money,
        weekly_budget,
        daily_budget,
        food_budget: split.food,
        transport_budget: split.transport,
        data_budget: split.data,
        academic_budget: split.academic,
        personal_budget: split.personal,
        buffer_budget: split.buffer,
        grade: null,
        grade_points: null,
      };

      // Save to Supabase
      const { data: budgetData, error: budgetError } = await supabase
        .from('monthly_budgets')
        .upsert(newBudget, { onConflict: 'user_id, month' })
        .select()
        .single();
        
      if (budgetError) throw budgetError;

      const weeksInfo = calculateWeeklyBudgets(living_money, now);
      
      const envelopesObj = weeksInfo.map(info => ({
        user_id: userId,
        month: monthStr,
        week_number: info.weekNumber,
        budget: info.budget,
        spent: 0,
        unlocked: info.weekNumber === 1,
        leftover: 0,
        leftover_action: null,
      }));

      // In a real app we might delete old envelopes first if re-creating
      await supabase
        .from('weekly_envelopes')
        .delete()
        .eq('user_id', userId)
        .eq('month', monthStr);
        
      const { data: envData, error: envError } = await supabase
        .from('weekly_envelopes')
        .insert(envelopesObj)
        .select();
        
      if (envError) throw envError;

      // Reset local state to fresh start
      set({
        monthlyBudget: budgetData as MonthlyBudget,
        weeklyEnvelopes: (envData || []) as WeeklyEnvelope[],
        dailyBudget: daily_budget,
        todaySpent: 0,
        weekSpent: 0,
        monthSpent: 0,
        monthRemaining: living_money,
        daysRemaining: getDaysRemainingInMonth(now),
        currentWeek: getCurrentWeekOfMonth(now),
        budgetStatus: getBudgetStatus(daily_budget, 0),
      });

    } catch (e) {
      console.error('Failed to create new budget', e);
    } finally {
      set({ loading: false });
    }
  },

  getWeekBudget: (weekNumber: number) => {
    return get().weeklyEnvelopes.find(e => e.week_number === weekNumber) || null;
  },

  getSpendingByCategory: async () => {
    const { monthlyBudget } = get();
    if (!monthlyBudget) return [];
    
    const { data } = await supabase
      .from('expenses')
      .select('category, amount')
      .eq('user_id', monthlyBudget.user_id)
      .like('expense_date', `${monthlyBudget.month}%`);
      
    if (!data) return [];
    
    const categories: Record<string, number> = {};
    data.forEach(expense => {
      categories[expense.category] = (categories[expense.category] || 0) + Number(expense.amount);
    });
    
    return Object.keys(categories).map(key => ({
      category: key,
      spent: categories[key]
    }));
  }
}));
