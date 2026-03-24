import { create } from 'zustand';
import { supabase } from '../services/supabase';
import { EmergencyFundRecord } from '../types';
import { useGamificationStore } from './gamificationStore';

// Milestone thresholds in GH₵
export const EMERGENCY_MILESTONES = [50, 100, 200, 300, 500, 1000];

export type DepositSource =
  | 'monthly_allocation'
  | 'guilt_check'
  | 'windfall'
  | 'extra_savings'
  | 'other';

interface EmergencyState {
  balance: number;
  goal: number;
  percentage: number;
  history: EmergencyFundRecord[];
  loading: boolean;
  lastMilestoneHit: number | null;

  loadFund: (userId: string, monthlyAllowance: number) => Promise<void>;
  deposit: (
    userId: string,
    amount: number,
    source: DepositSource,
    note?: string
  ) => Promise<{ newBalance: number; milestoneHit: number | null }>;
  withdraw: (
    userId: string,
    amount: number,
    reason: string,
    reasonCategory: string,
    isEmergency: boolean,
    aiApproved: boolean
  ) => Promise<void>;
  calculateGoal: (monthlyAllowance: number) => number;
  getSurvivalDays: (monthlyAllowance: number) => number;
  clearMilestone: () => void;
}

function computeBalance(records: EmergencyFundRecord[]): number {
  // Use last balance_after if available, otherwise compute from records
  if (records.length === 0) return 0;
  const sorted = [...records].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );
  return sorted[sorted.length - 1].balance_after;
}

function checkMilestone(oldBalance: number, newBalance: number): number | null {
  for (const m of EMERGENCY_MILESTONES) {
    if (oldBalance < m && newBalance >= m) return m;
  }
  return null;
}

export const useEmergencyStore = create<EmergencyState>((set, get) => ({
  balance: 0,
  goal: 0,
  percentage: 0,
  history: [],
  loading: false,
  lastMilestoneHit: null,

  calculateGoal: (monthlyAllowance: number) => monthlyAllowance * 3,

  getSurvivalDays: (monthlyAllowance: number) => {
    const { balance } = get();
    if (monthlyAllowance <= 0) return 0;
    const dailyRate = monthlyAllowance / 30;
    return Math.floor(balance / dailyRate);
  },

  clearMilestone: () => set({ lastMilestoneHit: null }),

  loadFund: async (userId: string, monthlyAllowance: number) => {
    set({ loading: true });
    try {
      const { data, error } = await supabase
        .from('emergency_fund')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      const records = (data || []) as EmergencyFundRecord[];
      const balance = computeBalance(records);
      const goal = monthlyAllowance * 3;
      const percentage = goal > 0 ? Math.min((balance / goal) * 100, 100) : 0;

      set({
        history: [...records].reverse(), // newest first for display
        balance,
        goal,
        percentage,
        loading: false,
      });
    } catch (e) {
      console.error('[emergencyStore] loadFund error:', e);
      set({ loading: false });
    }
  },

  deposit: async (userId, amount, source, note) => {
    const { balance, goal } = get();
    const newBalance = balance + amount;
    const percentage = goal > 0 ? Math.min((newBalance / goal) * 100, 100) : 0;

    const milestoneHit = checkMilestone(balance, newBalance);

    const record = {
      user_id: userId,
      amount,
      type: 'deposit' as const,
      reason: note || source,
      reason_category: source,
      is_emergency: false,
      balance_after: newBalance,
      ai_approved: null,
    };

    try {
      const { data, error } = await supabase
        .from('emergency_fund')
        .insert([record])
        .select()
        .single();

      if (error) throw error;

      const newRecord = data as EmergencyFundRecord;
      set(state => ({
        balance: newBalance,
        percentage,
        history: [newRecord, ...state.history],
        lastMilestoneHit: milestoneHit,
      }));

      // XP Award
      const gamification = useGamificationStore.getState();
      await gamification.awardXP(userId, 25, 'Building your emergency fund! 🛡️');
      if (milestoneHit) {
        await gamification.awardXP(userId, 50, `Hit emergency fund milestone: GH₵${milestoneHit}! 🏆`);
      }

      return { newBalance, milestoneHit };
    } catch (e) {
      console.error('[emergencyStore] deposit error:', e);
      return { newBalance: balance, milestoneHit: null };
    }
  },

  withdraw: async (userId, amount, reason, reasonCategory, isEmergency, aiApproved) => {
    const { balance, goal } = get();
    const newBalance = Math.max(0, balance - amount);
    const percentage = goal > 0 ? Math.min((newBalance / goal) * 100, 100) : 0;

    const record = {
      user_id: userId,
      amount,
      type: 'withdrawal' as const,
      reason,
      reason_category: reasonCategory,
      is_emergency: isEmergency,
      balance_after: newBalance,
      ai_approved: aiApproved,
    };

    try {
      const { data, error } = await supabase
        .from('emergency_fund')
        .insert([record])
        .select()
        .single();

      if (error) throw error;

      const newRecord = data as EmergencyFundRecord;
      set(state => ({
        balance: newBalance,
        percentage,
        history: [newRecord, ...state.history],
      }));

      // XP Deduction (if not a genuine emergency)
      if (!isEmergency) {
        await useGamificationStore.getState().deductXP(userId, 40, 'Withdrew from emergency fund (non-emergency) 🛑');
      }
    } catch (e) {
      console.error('[emergencyStore] withdraw error:', e);
    }
  },
}));
