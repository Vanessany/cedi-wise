import { create } from 'zustand';
import { supabase } from '../services/supabase';
import { useBudgetStore } from './budgetStore';
import { shouldTriggerGuiltCheck, generateGuiltCheckMessage, GuiltCheckContent } from '../utils/guiltCheckLogic';
import { useUserStore } from './userStore';
import { useGamificationStore } from './gamificationStore';

export interface Expense {
  id: string;
  user_id: string;
  amount: number;
  category: string;
  description: string;
  expense_date: string;
  is_need: boolean;
  feeling: 'worth_it' | 'neutral' | 'regret' | 'necessary' | null;
  created_at: string;
}

export interface ExpenseInput {
  amount: number;
  category: string;
  description?: string;
  date?: Date;
  isNeed?: boolean;
  feeling?: 'worth_it' | 'neutral' | 'regret' | 'necessary';
  excludeFromBudget?: boolean;
}

export interface CategoryBreakdown {
  category: string;
  total: number;
  count: number;
}

interface ExpenseState {
  todayExpenses: Expense[];
  weekExpenses: Expense[];
  monthExpenses: Expense[];
  selectedDate: Date;
  categoryTotals: Record<string, number>;
  loading: boolean;
  
  pendingExpense: ExpenseInput | null;
  pendingGuiltContent: GuiltCheckContent | null;

  loadExpenses: (userId: string, date: Date) => Promise<void>;
  logExpense: (userId: string, expense: ExpenseInput, currentDailyRemaining: number, dailyBudget: number, monthRemaining: number, daysRemaining: number) => Promise<{ success: boolean; shouldTriggerGuiltCheck: boolean; guiltContent?: GuiltCheckContent | null }>;
  confirmExpense: (userId: string) => Promise<boolean>;
  cancelExpense: (userId: string) => void;
  saveToEmergency: (userId: string, amount: number) => Promise<boolean>;
  deleteExpense: (expense: Expense) => Promise<void>;
  getExpensesByDate: (date: Date) => Expense[];
  getCategoryBreakdown: (monthKey: string) => CategoryBreakdown[];
  setSelectedDate: (date: Date) => void;
}

const getStartOfDay = (date: Date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

const getEndOfDay = (date: Date) => {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
};

export const useExpenseStore = create<ExpenseState>((set, get) => ({
  todayExpenses: [],
  weekExpenses: [],
  monthExpenses: [],
  selectedDate: new Date(),
  categoryTotals: {},
  loading: false,
  pendingExpense: null,
  pendingGuiltContent: null,

  setSelectedDate: (date: Date) => {
    set({ selectedDate: date });
  },

  loadExpenses: async (userId: string, date: Date) => {
    set({ loading: true });
    try {
      const selectedStart = getStartOfDay(date).toISOString();
      const selectedEnd = getEndOfDay(date).toISOString();
      const monthStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}%`;

      // 1. Load exact day
      const { data: dayData } = await supabase
        .from('expenses')
        .select('*')
        .eq('user_id', userId)
        .gte('expense_date', selectedStart)
        .lte('expense_date', selectedEnd)
        .order('expense_date', { ascending: false });

      // 2. Load month for calculations
      const { data: monthData } = await supabase
        .from('expenses')
        .select('*')
        .eq('user_id', userId)
        .like('expense_date', monthStr);

      const expenses = (dayData || []) as Expense[];
      const monthExpensesList = (monthData || []) as Expense[];

      // Build category totals
      const totals: Record<string, number> = {};
      monthExpensesList.forEach(e => {
        totals[e.category] = (totals[e.category] || 0) + Number(e.amount);
      });

      set({ 
        todayExpenses: expenses,
        monthExpenses: monthExpensesList,
        categoryTotals: totals,
      });

    } catch (e) {
      console.error('Failed to load expenses', e);
    } finally {
      set({ loading: false });
    }
  },

  logExpense: async (userId: string, expense: ExpenseInput, currentDailyRemaining: number, dailyBudget: number, monthRemaining: number, daysRemaining: number) => {
    set({ loading: true });
    try {
      const user = useUserStore.getState().user;
      
      // 1. Calculate guilt check BEFORE saving (skip if user excluded from daily budget)
      if (!expense.excludeFromBudget) {
        const guiltCheck = shouldTriggerGuiltCheck({
          amount: expense.amount,
          category: expense.category,
          isNeed: expense.isNeed ?? true,
          dailyBudget,
          dailyRemaining: currentDailyRemaining,
          monthRemaining,
          daysRemaining,
          guiltCheckThreshold: user?.guilt_check_threshold || 30,
          todaySpent: dailyBudget - currentDailyRemaining
        });

        if (guiltCheck.trigger) {
          const guiltContent = generateGuiltCheckMessage({
            amount: expense.amount,
            category: expense.category,
            reason: guiltCheck.reason,
            severity: guiltCheck.severity,
            personality: user?.personality || 'coach_esi',
            dailyRemaining: currentDailyRemaining,
            daysRemaining
          });

          // Store pending logic
          set({ pendingExpense: expense, pendingGuiltContent: guiltContent, loading: false });
          return { success: false, shouldTriggerGuiltCheck: true, guiltContent };
        }
      }

      // If NO guilt check needed (or excluded from budget), save immediately
      set({ pendingExpense: expense });
      const saved = await get().confirmExpense(userId);
      return { success: saved, shouldTriggerGuiltCheck: false };

    } catch (e) {
      console.error('Failed to pre-log expense', e);
      set({ loading: false });
      return { success: false, shouldTriggerGuiltCheck: false };
    }
  },

  confirmExpense: async (userId: string) => {
    const { pendingExpense } = get();
    if (!pendingExpense) return false;
    
    set({ loading: true });
    try {
      const targetDate = pendingExpense.date || new Date();
      
      const newExp = {
        user_id: userId,
        amount: pendingExpense.amount,
        category: pendingExpense.category,
        description: pendingExpense.description || '',
        expense_date: targetDate.toISOString(),
        is_need: pendingExpense.isNeed ?? true,
        feeling: pendingExpense.feeling || null,
        guilt_check_shown: get().pendingGuiltContent !== null,
        guilt_check_passed: false
      };

      const { data, error } = await supabase
        .from('expenses')
        .insert(newExp)
        .select()
        .single();

      // Only deduct from budget if not excluded by user
      if (!pendingExpense.excludeFromBudget) {
        useBudgetStore.getState().addExpenseToBudget(pendingExpense.amount);
      }
      await get().loadExpenses(userId, targetDate);

      // Award XP
      const gamification = useGamificationStore.getState();
      await gamification.awardXP(userId, 10, 'Logged an expense 📝');
      
      // Update Streak (simplified: every expense logged counts towards "tracking" streak)
      await gamification.updateStreak(userId, true);

      // Check Badges
      await gamification.checkAllBadges(userId, {
        expensesCount: get().monthExpenses.length,
        totalSpent: get().monthExpenses.reduce((sum, e) => sum + e.amount, 0),
        hasLoggedToday: true
      });

      set({ pendingExpense: null, pendingGuiltContent: null });
      return true;
    } catch (e) {
      console.error('Failed to confirm expense', e);
      return false;
    } finally {
      set({ loading: false });
    }
  },

  cancelExpense: async (userId: string) => {
    // If they cancel a guilt check, they get huge XP!
    const gamification = useGamificationStore.getState();
    if (get().pendingExpense) {
      await gamification.awardXP(userId, 20, 'Saved money by canceling an expense! 🛡️');
      // Update user metadata for total saved if needed, or rely on AI report
    }
    set({ pendingExpense: null, pendingGuiltContent: null });
  },

  saveToEmergency: async (userId: string, amount: number) => {
    // Redirect money to emergency fund
    set({ loading: true });
    try {
      const { data: userData } = await supabase.from('users').select('current_xp, total_saved_from_guilt_checks').eq('id', userId).single();
      if (userData) {
        await supabase.from('users').update({
          current_xp: (userData.current_xp || 0) + 25,
          total_saved_from_guilt_checks: (userData.total_saved_from_guilt_checks || 0) + amount
        }).eq('id', userId);
      }
      
      // Update actual budget database record indicating +emergency and -living? 
      // Simplified: Just record cancel and tell user
      set({ pendingExpense: null, pendingGuiltContent: null });
      return true;
    } catch (e) {
      return false;
    } finally {
      set({ loading: false });
    }
  },

  deleteExpense: async (expense: Expense) => {
    try {
      set(state => ({
        todayExpenses: state.todayExpenses.filter(e => e.id !== expense.id),
      }));
      // Delete in DB
      await supabase.from('expenses').delete().eq('id', expense.id);
      
      // Update Budget Store negatively
      useBudgetStore.getState().addExpenseToBudget(-expense.amount);
      
      // Reload lists
      get().loadExpenses(expense.user_id, get().selectedDate || new Date());
    } catch (e) {
      console.error('Delete expense failed', e);
    }
  },

  getExpensesByDate: (date: Date) => {
    return get().todayExpenses; // Because loadExpenses auto-filters to selectedDate
  },

  getCategoryBreakdown: (monthKey: string) => {
    const list = get().monthExpenses; // Assuming they are already loaded for the current month
    const totals: Record<string, CategoryBreakdown> = {};
    
    list.forEach(e => {
      if (!totals[e.category]) {
        totals[e.category] = { category: e.category, total: 0, count: 0 };
      }
      totals[e.category].total += Number(e.amount);
      totals[e.category].count += 1;
    });

    return Object.values(totals).sort((a, b) => b.total - a.total);
  }
}));
