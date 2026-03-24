/**
 * Cedi Wise — Wealth Goal Store
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 * Manages long-term wealth milestones.
 */

import { create } from 'zustand';
import { db } from '../services/database';
import { WealthGoal } from '../types';

interface WealthGoalState {
  goals: WealthGoal[];
  loading: boolean;
  error: string | null;

  // Actions
  loadGoals: (userId: string) => Promise<void>;
  addGoal: (userId: string, goalData: Omit<WealthGoal, 'id' | 'user_id' | 'created_at'>) => Promise<void>;
  updateGoal: (goalId: string, updates: Partial<WealthGoal>) => Promise<void>;
  addFunds: (goalId: string, amount: number) => Promise<void>;
}

export const useWealthGoalStore = create<WealthGoalState>((set, get) => ({
  goals: [],
  loading: false,
  error: null,

  loadGoals: async (userId) => {
    set({ loading: true, error: null });
    const { data, error } = await db.wealthGoals.get(userId);
    if (error) {
      set({ error, loading: false });
    } else {
      set({ goals: data || [], loading: false });
    }
  },

  addGoal: async (userId, goalData) => {
    set({ loading: true });
    const { data, error } = await db.wealthGoals.add(userId, goalData);
    if (data && !error) {
      set(state => ({ goals: [...state.goals, data], loading: false }));
    } else {
      set({ error: error || 'Failed to add goal', loading: false });
    }
  },

  updateGoal: async (goalId, updates) => {
    set({ loading: true });
    const { data, error } = await db.wealthGoals.update(goalId, updates);
    if (data && !error) {
      set(state => ({
        goals: state.goals.map(g => g.id === goalId ? data : g),
        loading: false
      }));
    } else {
      set({ error: error || 'Failed to update goal', loading: false });
    }
  },

  addFunds: async (goalId, amount) => {
    const goal = get().goals.find(g => g.id === goalId);
    if (!goal) return;

    const newAmount = Number(goal.current_amount || 0) + amount;
    const isCompleted = newAmount >= (goal.target_amount || 0);

    await get().updateGoal(goalId, {
      current_amount: newAmount,
      status: isCompleted ? 'completed' : 'active',
      completed_at: isCompleted ? new Date().toISOString() : null,
    });
  },
}));
