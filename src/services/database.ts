/**
 * Cedi Wise — Database Service
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 * CRUD helpers for all 25 tables.
 * Every function returns { data, error } — never throws.
 * Import what you need in screens and Zustand stores.
 *
 * Usage:
 *   import { db } from '../services/database';
 *   const { data, error } = await db.expenses.add({ ... });
 */

import { supabase } from './supabase';
import type {
  User, Expense, MonthlyBudget, WeeklyEnvelope,
  EmergencyFundRecord, TitheRecord, Investment, Debt,
  GameSession, QuizProgress, DailyQuizAnswer, UserBadge,
  Challenge, Buddy, ChatMessage, DailyCheckin, SavingsGoal,
  MealLog, IncomeLog, PortfolioItem, Asset, NetWorthSnapshot,
  WealthGoal, BusinessTracker, BusinessTransaction,
} from '../types/index';

// ─────────────────────────────────────────────
// HELPER TYPE
// ─────────────────────────────────────────────
type DbResult<T> = Promise<{ data: T | null; error: string | null }>;

// ─────────────────────────────────────────────
// FORMAT CURRENT MONTH
// ─────────────────────────────────────────────
function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

// ══════════════════════════════════════════════════════════════
// USER
// ══════════════════════════════════════════════════════════════
export const userDb = {

  async create(userId: string, data: Partial<User>): DbResult<User> {
    try {
      const { data: result, error } = await supabase
        .from('users')
        .insert({ id: userId, ...data })
        .select()
        .single();
      if (error) throw error;
      return { data: result, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async get(userId: string): DbResult<User> {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();
      if (error) throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async update(userId: string, updates: Partial<User>): DbResult<User> {
    try {
      const { data, error } = await supabase
        .from('users')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', userId)
        .select()
        .single();
      if (error) throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },
};

// ══════════════════════════════════════════════════════════════
// EXPENSES
// ══════════════════════════════════════════════════════════════
export const expensesDb = {

  async add(userId: string, expense: Omit<Expense, 'id' | 'user_id' | 'created_at'>): DbResult<Expense> {
    try {
      const { data, error } = await supabase
        .from('expenses')
        .insert({ ...expense, user_id: userId })
        .select()
        .single();
      if (error) throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async getByDate(userId: string, date: string): DbResult<Expense[]> {
    try {
      const { data, error } = await supabase
        .from('expenses')
        .select('*')
        .eq('user_id', userId)
        .eq('expense_date', date)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return { data: data ?? [], error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async getByDateRange(userId: string, startDate: string, endDate: string): DbResult<Expense[]> {
    try {
      const { data, error } = await supabase
        .from('expenses')
        .select('*')
        .eq('user_id', userId)
        .gte('expense_date', startDate)
        .lte('expense_date', endDate)
        .order('expense_date', { ascending: false });
      if (error) throw error;
      return { data: data ?? [], error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async getMonthlyTotal(userId: string, month: string): DbResult<number> {
    try {
      const startDate = `${month}-01`;
      const endDate = `${month}-31`;
      const { data, error } = await supabase
        .from('expenses')
        .select('amount')
        .eq('user_id', userId)
        .gte('expense_date', startDate)
        .lte('expense_date', endDate);
      if (error) throw error;
      const total = (data ?? []).reduce((sum, e) => sum + Number(e.amount), 0);
      return { data: total, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async getByCategory(userId: string, month: string): DbResult<Record<string, number>> {
    try {
      const startDate = `${month}-01`;
      const endDate = `${month}-31`;
      const { data, error } = await supabase
        .from('expenses')
        .select('category, amount')
        .eq('user_id', userId)
        .gte('expense_date', startDate)
        .lte('expense_date', endDate);
      if (error) throw error;
      const grouped: Record<string, number> = {};
      (data ?? []).forEach((e) => {
        grouped[e.category] = (grouped[e.category] ?? 0) + Number(e.amount);
      });
      return { data: grouped, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async delete(expenseId: string): DbResult<null> {
    try {
      const { error } = await supabase
        .from('expenses')
        .delete()
        .eq('id', expenseId);
      if (error) throw error;
      return { data: null, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },
};

// ══════════════════════════════════════════════════════════════
// MONTHLY BUDGET
// ══════════════════════════════════════════════════════════════
export const budgetDb = {

  async get(userId: string, month?: string): DbResult<MonthlyBudget> {
    try {
      const { data, error } = await supabase
        .from('monthly_budgets')
        .select('*')
        .eq('user_id', userId)
        .eq('month', month ?? currentMonth())
        .single();
      if (error) throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async create(userId: string, budget: Omit<MonthlyBudget, 'id' | 'user_id' | 'created_at'>): DbResult<MonthlyBudget> {
    try {
      const { data, error } = await supabase
        .from('monthly_budgets')
        .upsert({ ...budget, user_id: userId }, { onConflict: 'user_id,month' })
        .select()
        .single();
      if (error) throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async update(userId: string, month: string, updates: Partial<MonthlyBudget>): DbResult<MonthlyBudget> {
    try {
      const { data, error } = await supabase
        .from('monthly_budgets')
        .update(updates)
        .eq('user_id', userId)
        .eq('month', month)
        .select()
        .single();
      if (error) throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },
};

// ══════════════════════════════════════════════════════════════
// WEEKLY ENVELOPES
// ══════════════════════════════════════════════════════════════
export const envelopesDb = {

  async get(userId: string, month?: string): DbResult<WeeklyEnvelope[]> {
    try {
      const { data, error } = await supabase
        .from('weekly_envelopes')
        .select('*')
        .eq('user_id', userId)
        .eq('month', month ?? currentMonth())
        .order('week_number');
      if (error) throw error;
      return { data: data ?? [], error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async create(userId: string, envelopes: Omit<WeeklyEnvelope, 'id' | 'user_id'>[]): DbResult<WeeklyEnvelope[]> {
    try {
      const rows = envelopes.map((e) => ({ ...e, user_id: userId }));
      const { data, error } = await supabase
        .from('weekly_envelopes')
        .upsert(rows, { onConflict: 'user_id,month,week_number' })
        .select();
      if (error) throw error;
      return { data: data ?? [], error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async update(envelopeId: string, updates: Partial<WeeklyEnvelope>): DbResult<WeeklyEnvelope> {
    try {
      const { data, error } = await supabase
        .from('weekly_envelopes')
        .update(updates)
        .eq('id', envelopeId)
        .select()
        .single();
      if (error) throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },
};

// ══════════════════════════════════════════════════════════════
// EMERGENCY FUND
// ══════════════════════════════════════════════════════════════
export const emergencyDb = {

  async add(userId: string, record: Omit<EmergencyFundRecord, 'id' | 'user_id' | 'created_at'>): DbResult<EmergencyFundRecord> {
    try {
      const { data, error } = await supabase
        .from('emergency_fund')
        .insert({ ...record, user_id: userId })
        .select()
        .single();
      if (error) throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async getHistory(userId: string, limit = 20): DbResult<EmergencyFundRecord[]> {
    try {
      const { data, error } = await supabase
        .from('emergency_fund')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);
      if (error) throw error;
      return { data: data ?? [], error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async getBalance(userId: string): DbResult<number> {
    try {
      const { data, error } = await supabase
        .from('emergency_fund')
        .select('balance_after')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();
      if (error && error.code !== 'PGRST116') throw error;
      return { data: data?.balance_after ?? 0, error: null };
    } catch (e: any) {
      return { data: 0, error: null }; // No records = balance 0
    }
  },
};

// ══════════════════════════════════════════════════════════════
// TITHE
// ══════════════════════════════════════════════════════════════
export const titheDb = {

  async add(userId: string, record: Omit<TitheRecord, 'id' | 'user_id'>): DbResult<TitheRecord> {
    try {
      const { data, error } = await supabase
        .from('tithe_records')
        .insert({ ...record, user_id: userId })
        .select()
        .single();
      if (error) throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async getRecords(userId: string, month?: string): DbResult<TitheRecord[]> {
    try {
      let query = supabase.from('tithe_records').select('*').eq('user_id', userId);
      if (month) query = query.eq('month', month);
      const { data, error } = await query.order('paid_at', { ascending: false });
      if (error) throw error;
      return { data: data ?? [], error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async getTotal(userId: string, month: string): DbResult<number> {
    try {
      const { data, error } = await supabase
        .from('tithe_records')
        .select('amount')
        .eq('user_id', userId)
        .eq('month', month);
      if (error) throw error;
      const total = (data ?? []).reduce((sum, t) => sum + Number(t.amount), 0);
      return { data: total, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },
};

// ══════════════════════════════════════════════════════════════
// DEBTS
// ══════════════════════════════════════════════════════════════
export const debtsDb = {

  async add(userId: string, debt: Omit<Debt, 'id' | 'user_id' | 'created_at'>): DbResult<Debt> {
    try {
      const { data, error } = await supabase
        .from('debts')
        .insert({ ...debt, user_id: userId })
        .select()
        .single();
      if (error) throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async get(userId: string, filter?: 'i_owe' | 'owed_to_me' | 'active'): DbResult<Debt[]> {
    try {
      let query = supabase.from('debts').select('*').eq('user_id', userId);
      if (filter === 'i_owe') query = query.eq('type', 'i_owe');
      if (filter === 'owed_to_me') query = query.eq('type', 'owed_to_me');
      if (filter === 'active') query = query.eq('status', 'active');
      const { data, error } = await query.order('created_at', { ascending: false });
      if (error) throw error;
      return { data: data ?? [], error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async update(debtId: string, updates: Partial<Debt>): DbResult<Debt> {
    try {
      const { data, error } = await supabase
        .from('debts')
        .update(updates)
        .eq('id', debtId)
        .select()
        .single();
      if (error) throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async getTotalDebt(userId: string): DbResult<number> {
    try {
      const { data, error } = await supabase
        .from('debts')
        .select('amount, amount_paid')
        .eq('user_id', userId)
        .eq('type', 'i_owe')
        .eq('status', 'active');
      if (error) throw error;
      const total = (data ?? []).reduce(
        (sum, d) => sum + (Number(d.amount) - Number(d.amount_paid)), 0
      );
      return { data: total, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },
};

// ══════════════════════════════════════════════════════════════
// INCOME LOG
// ══════════════════════════════════════════════════════════════
export const incomeDb = {

  async add(userId: string, income: Omit<IncomeLog, 'id' | 'user_id' | 'created_at'>): DbResult<IncomeLog> {
    try {
      const { data, error } = await supabase
        .from('income_log')
        .insert({ ...income, user_id: userId })
        .select()
        .single();
      if (error) throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async getHistory(userId: string, limit = 20): DbResult<IncomeLog[]> {
    try {
      const { data, error } = await supabase
        .from('income_log')
        .select('*')
        .eq('user_id', userId)
        .order('income_date', { ascending: false })
        .limit(limit);
      if (error) throw error;
      return { data: data ?? [], error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async getMonthTotal(userId: string, month: string): DbResult<number> {
    try {
      const { data, error } = await supabase
        .from('income_log')
        .select('amount')
        .eq('user_id', userId)
        .gte('income_date', `${month}-01`)
        .lte('income_date', `${month}-31`);
      if (error) throw error;
      const total = (data ?? []).reduce((sum, i) => sum + Number(i.amount), 0);
      return { data: total, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },
};

// ══════════════════════════════════════════════════════════════
// GAME SESSIONS
// ══════════════════════════════════════════════════════════════
export const gameDb = {

  async save(userId: string, session: Omit<GameSession, 'id' | 'user_id'>): DbResult<GameSession> {
    try {
      const { data, error } = await supabase
        .from('game_sessions')
        .insert({ ...session, user_id: userId })
        .select()
        .single();
      if (error) throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async getHistory(userId: string, limit = 10): DbResult<GameSession[]> {
    try {
      const { data, error } = await supabase
        .from('game_sessions')
        .select('*')
        .eq('user_id', userId)
        .order('played_at', { ascending: false })
        .limit(limit);
      if (error) throw error;
      return { data: data ?? [], error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },
};

// ══════════════════════════════════════════════════════════════
// QUIZ
// ══════════════════════════════════════════════════════════════
export const quizDb = {

  async getProgress(userId: string): DbResult<QuizProgress[]> {
    try {
      const { data, error } = await supabase
        .from('quiz_progress')
        .select('*')
        .eq('user_id', userId)
        .order('level');
      if (error) throw error;
      return { data: data ?? [], error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async updateProgress(userId: string, level: number, updates: Partial<QuizProgress>): DbResult<QuizProgress> {
    try {
      const { data, error } = await supabase
        .from('quiz_progress')
        .upsert({ user_id: userId, level, ...updates }, { onConflict: 'user_id,level' })
        .select()
        .single();
      if (error) throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },
};

// ══════════════════════════════════════════════════════════════
// BADGES
// ══════════════════════════════════════════════════════════════
export const badgesDb = {

  async award(userId: string, badgeName: string, badgeType: UserBadge['badge_type']): DbResult<UserBadge> {
    try {
      const { data, error } = await supabase
        .from('user_badges')
        .upsert(
          { user_id: userId, badge_name: badgeName, badge_type: badgeType },
          { onConflict: 'user_id,badge_name', ignoreDuplicates: true }
        )
        .select()
        .single();
      if (error && error.code !== '23505') throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async getUserBadges(userId: string): DbResult<UserBadge[]> {
    try {
      const { data, error } = await supabase
        .from('user_badges')
        .select('*')
        .eq('user_id', userId)
        .order('earned_at', { ascending: false });
      if (error) throw error;
      return { data: data ?? [], error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async hasBadge(userId: string, badgeName: string): DbResult<boolean> {
    try {
      const { data, error } = await supabase
        .from('user_badges')
        .select('id')
        .eq('user_id', userId)
        .eq('badge_name', badgeName)
        .single();
      if (error && error.code !== 'PGRST116') throw error;
      return { data: !!data, error: null };
    } catch (e: any) {
      return { data: false, error: null };
    }
  },
};

// ══════════════════════════════════════════════════════════════
// CHALLENGES
// ══════════════════════════════════════════════════════════════
export const challengesDb = {

  async getCurrent(userId: string): DbResult<Challenge> {
    try {
      const { data, error } = await supabase
        .from('challenges')
        .select('*')
        .eq('user_id', userId)
        .eq('month', currentMonth())
        .single();
      if (error && error.code !== 'PGRST116') throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async create(userId: string, challenge: Omit<Challenge, 'id' | 'user_id'>): DbResult<Challenge> {
    try {
      const { data, error } = await supabase
        .from('challenges')
        .upsert({ ...challenge, user_id: userId }, { onConflict: 'user_id,month' })
        .select()
        .single();
      if (error) throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async updateProgress(challengeId: string, progress: number, completed: boolean): DbResult<Challenge> {
    try {
      const { data, error } = await supabase
        .from('challenges')
        .update({ progress, completed, completed_at: completed ? new Date().toISOString() : null })
        .eq('id', challengeId)
        .select()
        .single();
      if (error) throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },
};

// ══════════════════════════════════════════════════════════════
// DAILY CHECKINS
// ══════════════════════════════════════════════════════════════
export const checkinsDb = {

  async getToday(userId: string): DbResult<DailyCheckin> {
    try {
      const today = new Date().toISOString().split('T')[0];
      const { data, error } = await supabase
        .from('daily_checkins')
        .select('*')
        .eq('user_id', userId)
        .eq('checkin_date', today)
        .single();
      if (error && error.code !== 'PGRST116') throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async upsert(userId: string, checkin: Partial<DailyCheckin>): DbResult<DailyCheckin> {
    try {
      const today = new Date().toISOString().split('T')[0];
      const { data, error } = await supabase
        .from('daily_checkins')
        .upsert(
          { ...checkin, user_id: userId, checkin_date: today },
          { onConflict: 'user_id,checkin_date' }
        )
        .select()
        .single();
      if (error) throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },
};

// ══════════════════════════════════════════════════════════════
// CHAT HISTORY
// ══════════════════════════════════════════════════════════════
export const chatDb = {

  async save(userId: string, message: Omit<ChatMessage, 'id' | 'user_id' | 'created_at'>): DbResult<ChatMessage> {
    try {
      const { data, error } = await supabase
        .from('chat_history')
        .insert({ ...message, user_id: userId })
        .select()
        .single();
      if (error) throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async getHistory(userId: string, limit = 50): DbResult<ChatMessage[]> {
    try {
      const { data, error } = await supabase
        .from('chat_history')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true })
        .limit(limit);
      if (error) throw error;
      return { data: data ?? [], error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },
};

// ══════════════════════════════════════════════════════════════
// PORTFOLIO
// ══════════════════════════════════════════════════════════════
export const portfolioDb = {

  async add(userId: string, item: Omit<PortfolioItem, 'id' | 'user_id' | 'created_at' | 'updated_at'>): DbResult<PortfolioItem> {
    try {
      const { data, error } = await supabase
        .from('portfolio')
        .insert({ ...item, user_id: userId })
        .select()
        .single();
      if (error) throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async get(userId: string): DbResult<PortfolioItem[]> {
    try {
      const { data, error } = await supabase
        .from('portfolio')
        .select('*')
        .eq('user_id', userId)
        .eq('status', 'active')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return { data: data ?? [], error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async update(itemId: string, updates: Partial<PortfolioItem>): DbResult<PortfolioItem> {
    try {
      const { data, error } = await supabase
        .from('portfolio')
        .update(updates)
        .eq('id', itemId)
        .select()
        .single();
      if (error) throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },
};

// ══════════════════════════════════════════════════════════════
// ASSETS
// ══════════════════════════════════════════════════════════════
export const assetsDb = {

  async add(userId: string, asset: Omit<Asset, 'id' | 'user_id' | 'created_at' | 'updated_at'>): DbResult<Asset> {
    try {
      const { data, error } = await supabase
        .from('assets')
        .insert({ ...asset, user_id: userId })
        .select()
        .single();
      if (error) throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async get(userId: string): DbResult<Asset[]> {
    try {
      const { data, error } = await supabase
        .from('assets')
        .select('*')
        .eq('user_id', userId)
        .order('current_value', { ascending: false });
      if (error) throw error;
      return { data: data ?? [], error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async update(assetId: string, updates: Partial<Asset>): DbResult<Asset> {
    try {
      const { data, error } = await supabase
        .from('assets')
        .update(updates)
        .eq('id', assetId)
        .select()
        .single();
      if (error) throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },
};

// ══════════════════════════════════════════════════════════════
// NET WORTH
// ══════════════════════════════════════════════════════════════
export const netWorthDb = {

  async save(userId: string, snapshot: Omit<NetWorthSnapshot, 'id' | 'user_id' | 'created_at'>): DbResult<NetWorthSnapshot> {
    try {
      const { data, error } = await supabase
        .from('net_worth_history')
        .upsert(
          { ...snapshot, user_id: userId },
          { onConflict: 'user_id,snapshot_date' }
        )
        .select()
        .single();
      if (error) throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async getHistory(userId: string, limit = 12): DbResult<NetWorthSnapshot[]> {
    try {
      const { data, error } = await supabase
        .from('net_worth_history')
        .select('*')
        .eq('user_id', userId)
        .order('snapshot_date', { ascending: true })
        .limit(limit);
      if (error) throw error;
      return { data: data ?? [], error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },
};

// ══════════════════════════════════════════════════════════════
// WEALTH GOALS
// ══════════════════════════════════════════════════════════════
export const wealthGoalsDb = {

  async add(userId: string, goal: Omit<WealthGoal, 'id' | 'user_id' | 'created_at'>): DbResult<WealthGoal> {
    try {
      const { data, error } = await supabase
        .from('wealth_goals')
        .insert({ ...goal, user_id: userId })
        .select()
        .single();
      if (error) throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async get(userId: string): DbResult<WealthGoal[]> {
    try {
      const { data, error } = await supabase
        .from('wealth_goals')
        .select('*')
        .eq('user_id', userId)
        .eq('status', 'active')
        .order('priority');
      if (error) throw error;
      return { data: data ?? [], error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async update(goalId: string, updates: Partial<WealthGoal>): DbResult<WealthGoal> {
    try {
      const { data, error } = await supabase
        .from('wealth_goals')
        .update(updates)
        .eq('id', goalId)
        .select()
        .single();
      if (error) throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },
};

// ══════════════════════════════════════════════════════════════
// BUSINESS
// ══════════════════════════════════════════════════════════════
export const businessDb = {

  async add(userId: string, business: Omit<BusinessTracker, 'id' | 'user_id' | 'created_at'>): DbResult<BusinessTracker> {
    try {
      const { data, error } = await supabase
        .from('business_tracker')
        .insert({ ...business, user_id: userId })
        .select()
        .single();
      if (error) throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async get(userId: string): DbResult<BusinessTracker[]> {
    try {
      const { data, error } = await supabase
        .from('business_tracker')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return { data: data ?? [], error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async addTransaction(userId: string, tx: Omit<BusinessTransaction, 'id' | 'user_id' | 'created_at'>): DbResult<BusinessTransaction> {
    try {
      const { data, error } = await supabase
        .from('business_transactions')
        .insert({ ...tx, user_id: userId })
        .select()
        .single();
      if (error) throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async getTransactions(businessId: string): DbResult<BusinessTransaction[]> {
    try {
      const { data, error } = await supabase
        .from('business_transactions')
        .select('*')
        .eq('business_id', businessId)
        .order('transaction_date', { ascending: false });
      if (error) throw error;
      return { data: data ?? [], error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },
};

// ══════════════════════════════════════════════════════════════
// BUDDIES
// ══════════════════════════════════════════════════════════════
export const buddiesDb = {

  async sendRequest(userId: string, buddyId: string): DbResult<Buddy> {
    try {
      const { data, error } = await supabase
        .from('buddies')
        .upsert(
          { user_id: userId, buddy_id: buddyId, status: 'pending' },
          { onConflict: 'user_id,buddy_id' }
        )
        .select()
        .single();
      if (error) throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async accept(buddyRelationshipId: string): DbResult<Buddy> {
    try {
      const { data, error } = await supabase
        .from('buddies')
        .update({ status: 'active' })
        .eq('id', buddyRelationshipId)
        .select()
        .single();
      if (error) throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async get(userId: string): DbResult<Buddy[]> {
    try {
      const { data, error } = await supabase
        .from('buddies')
        .select('*')
        .or(`user_id.eq.${userId},buddy_id.eq.${userId}`)
        .eq('status', 'active');
      if (error) throw error;
      return { data: data ?? [], error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },
};

// ══════════════════════════════════════════════════════════════
// SAVINGS GOALS
// ══════════════════════════════════════════════════════════════
export const savingsGoalsDb = {

  async add(userId: string, goal: Omit<SavingsGoal, 'id' | 'user_id' | 'created_at'>): DbResult<SavingsGoal> {
    try {
      const { data, error } = await supabase
        .from('savings_goals')
        .insert({ ...goal, user_id: userId })
        .select()
        .single();
      if (error) throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async get(userId: string): DbResult<SavingsGoal[]> {
    try {
      const { data, error } = await supabase
        .from('savings_goals')
        .select('*')
        .eq('user_id', userId)
        .eq('status', 'active')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return { data: data ?? [], error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async update(goalId: string, updates: Partial<SavingsGoal>): DbResult<SavingsGoal> {
    try {
      const { data, error } = await supabase
        .from('savings_goals')
        .update(updates)
        .eq('id', goalId)
        .select()
        .single();
      if (error) throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },
};

// ══════════════════════════════════════════════════════════════
// MEALS
// ══════════════════════════════════════════════════════════════
export const mealsDb = {

  async add(userId: string, meal: Omit<MealLog, 'id' | 'user_id' | 'created_at'>): DbResult<MealLog> {
    try {
      const { data, error } = await supabase
        .from('meal_logs')
        .insert({ ...meal, user_id: userId })
        .select()
        .single();
      if (error) throw error;
      return { data, error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },

  async get(userId: string, date?: string): DbResult<MealLog[]> {
    try {
      let query = supabase.from('meal_logs').select('*').eq('user_id', userId);
      if (date) query = query.eq('meal_date', date);
      const { data, error } = await query.order('created_at', { ascending: false });
      if (error) throw error;
      return { data: data ?? [], error: null };
    } catch (e: any) {
      return { data: null, error: e.message };
    }
  },
};

// ══════════════════════════════════════════════════════════════
// NAMED EXPORT — single import for everything
// ══════════════════════════════════════════════════════════════
export const db = {
  users: userDb,
  expenses: expensesDb,
  budget: budgetDb,
  envelopes: envelopesDb,
  emergency: emergencyDb,
  tithe: titheDb,
  debts: debtsDb,
  income: incomeDb,
  game: gameDb,
  quiz: quizDb,
  badges: badgesDb,
  challenges: challengesDb,
  checkins: checkinsDb,
  chat: chatDb,
  portfolio: portfolioDb,
  assets: assetsDb,
  netWorth: netWorthDb,
  wealthGoals: wealthGoalsDb,
  business: businessDb,
  buddies: buddiesDb,
  savingsGoals: savingsGoalsDb,
  meals: mealsDb,
};

export default db;