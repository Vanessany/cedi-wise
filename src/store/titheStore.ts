import { create } from 'zustand';
import { supabase } from '../services/supabase';
import { TitheRecord } from '../types';
import { useGamificationStore } from './gamificationStore';

// ─── Helpers ─────────────────────────────────────────────────
function getMonthKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
function getCurrentWeekOfMonth(d = new Date()) {
  return Math.ceil(d.getDate() / 7);
}
function getYearKey(d = new Date()) {
  return String(d.getFullYear());
}

export interface WeekStatus {
  weekNumber: number;
  target: number;
  paid: number;
  records: TitheRecord[];
  status: 'paid' | 'partial' | 'unpaid' | 'locked';
}

interface TitheState {
  monthlyTarget: number;
  totalPaid: number;
  records: TitheRecord[];
  weeklyStatus: WeekStatus[];
  currentStreak: number;
  bestStreak: number;
  yearlyTotal: number;
  faithfulnessScore: number; // 0-100
  loading: boolean;

  loadTitheData: (userId: string, monthlyAllowance: number, tithePercentage: number) => Promise<void>;
  recordTithe: (userId: string, params: {
    amount: number;
    type: 'tithe' | 'offering' | 'seed' | 'special';
    description?: string;
    weekNumber: number;
  }) => Promise<void>;
  getWeeklyStatus: (monthlyTarget: number, records: TitheRecord[]) => WeekStatus[];
  getYearlyTotal: (records: TitheRecord[]) => number;
}

function computeWeeklyStatus(monthlyTarget: number, records: TitheRecord[]): WeekStatus[] {
  const now = new Date();
  const currentWeek = getCurrentWeekOfMonth(now);
  const monthKey = getMonthKey(now);
  const weeklyTarget = monthlyTarget / 4;

  const thisMonthRecords = records.filter(r => r.month === monthKey);

  return [1, 2, 3, 4].map(wk => {
    const weekRecords = thisMonthRecords.filter(r => r.week_number === wk);
    const paid = weekRecords.reduce((s, r) => s + r.amount, 0);

    let status: WeekStatus['status'];
    if (wk > currentWeek) {
      status = 'locked';
    } else if (paid >= weeklyTarget) {
      status = 'paid';
    } else if (paid > 0) {
      status = 'partial';
    } else {
      status = 'unpaid';
    }

    return { weekNumber: wk, target: weeklyTarget, paid, records: weekRecords, status };
  });
}

function computeStreak(records: TitheRecord[]): { current: number; best: number } {
  // Group by month-week pairs, check consecutive weeks paid
  const paid = new Set(records.filter(r => r.amount > 0).map(r => `${r.month}-${r.week_number}`));
  const now = new Date();
  let current = 0;
  let best = 0;

  // Walk backwards week by week
  const d = new Date(now);
  for (let i = 0; i < 52; i++) {
    const month = getMonthKey(d);
    const week = Math.ceil(d.getDate() / 7);
    if (paid.has(`${month}-${week}`)) {
      current++;
      best = Math.max(best, current);
      d.setDate(d.getDate() - 7);
    } else {
      break;
    }
  }

  // Also calculate all-time best
  const sortedKeys = Array.from(paid).sort();
  let streak = 0;
  let maxStreak = 0;
  for (let i = 0; i < sortedKeys.length; i++) {
    streak++;
    maxStreak = Math.max(maxStreak, streak);
  }

  return { current, best: Math.max(best, maxStreak) };
}

function computeFaithfulness(records: TitheRecord[]): number {
  if (records.length === 0) return 0;
  // Count weeks where something was paid
  const paidWeeks = new Set(records.filter(r => r.amount > 0).map(r => `${r.month}-${r.week_number}`)).size;
  // Total weeks since first record
  if (paidWeeks === 0) return 0;
  const sorted = [...records].sort((a, b) => a.paid_at.localeCompare(b.paid_at));
  const first = new Date(sorted[0].paid_at);
  const now = new Date();
  const totalWeeks = Math.max(1, Math.ceil((now.getTime() - first.getTime()) / (7 * 24 * 60 * 60 * 1000)));
  return Math.min(100, Math.round((paidWeeks / totalWeeks) * 100));
}

export const useTitheStore = create<TitheState>((set, get) => ({
  monthlyTarget: 0,
  totalPaid: 0,
  records: [],
  weeklyStatus: [],
  currentStreak: 0,
  bestStreak: 0,
  yearlyTotal: 0,
  faithfulnessScore: 0,
  loading: false,

  loadTitheData: async (userId, monthlyAllowance, tithePercentage) => {
    set({ loading: true });
    try {
      const monthlyTarget = (monthlyAllowance * tithePercentage) / 100;
      const monthKey = getMonthKey();
      const yearKey = getYearKey();

      // Fetch all records for this year
      const { data, error } = await supabase
        .from('tithe_records')
        .select('*')
        .eq('user_id', userId)
        .gte('paid_at', `${yearKey}-01-01`)
        .order('paid_at', { ascending: false });

      if (error) throw error;

      const records = (data || []) as TitheRecord[];
      const thisMonthRecords = records.filter(r => r.month === monthKey);
      const totalPaid = thisMonthRecords.reduce((s, r) => s + r.amount, 0);
      const yearlyTotal = records.reduce((s, r) => s + r.amount, 0);
      const weeklyStatus = computeWeeklyStatus(monthlyTarget, records);
      const { current, best } = computeStreak(records);
      const faithfulnessScore = computeFaithfulness(records);

      set({
        monthlyTarget,
        totalPaid,
        records,
        weeklyStatus,
        currentStreak: current,
        bestStreak: best,
        yearlyTotal,
        faithfulnessScore,
        loading: false,
      });
    } catch (e) {
      console.error('[titheStore] loadTitheData error:', e);
      set({ loading: false });
    }
  },

  recordTithe: async (userId, params) => {
    try {
      const now = new Date();
      const monthKey = getMonthKey(now);
      const { amount, type, description, weekNumber } = params;

      const { data, error } = await supabase
        .from('tithe_records')
        .insert([{
          user_id: userId,
          amount,
          type,
          week_number: weekNumber,
          month: monthKey,
          description: description || null,
          paid_at: now.toISOString(),
        }])
        .select()
        .single();

      if (error) throw error;

      const { monthlyTarget } = get();
      const newRecords = [data as TitheRecord, ...get().records];
      const thisMonthRecords = newRecords.filter(r => r.month === monthKey);
      const totalPaid = thisMonthRecords.reduce((s, r) => s + r.amount, 0);
      const yearlyTotal = newRecords.reduce((s, r) => s + r.amount, 0);
      const weeklyStatus = computeWeeklyStatus(monthlyTarget, newRecords);
      const { current, best } = computeStreak(newRecords);
      const faithfulnessScore = computeFaithfulness(newRecords);

      set({
        records: newRecords,
        totalPaid,
        yearlyTotal,
        weeklyStatus,
        currentStreak: current,
        bestStreak: best,
        faithfulnessScore,
      });

      // Award XP
      const gamification = useGamificationStore.getState();
      await gamification.awardXP(userId, 30, 'Faithful tithing! 🙏');
      if (current > get().currentStreak) {
        await gamification.awardXP(userId, 50, 'Tithe streak milestone! ❤️');
      }
    } catch (e) {
      console.error('[titheStore] recordTithe error:', e);
    }
  },

  getWeeklyStatus: (monthlyTarget, records) => computeWeeklyStatus(monthlyTarget, records),
  getYearlyTotal: (records) => records.reduce((s, r) => s + r.amount, 0),
}));
