import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { db } from '../services/database';
import { MealLog } from '../types';

interface MealState {
  todayMeals: MealLog[];
  weekMeals: MealLog[];
  loading: boolean;
  error: string | null;

  // Computed
  estimatedSavings: number;
  cookRatio: number; // 0 to 1

  // Actions
  loadMeals: (userId: string) => Promise<void>;
  logMeal: (userId: string, meal: Omit<MealLog, 'id' | 'user_id' | 'created_at'>) => Promise<void>;
}

// Industry averages for Ghanaian students (estimated)
const AVG_COST_BOUGHT = 30; // GH₵
const AVG_COST_COOKED = 12; // GH₵

export const useMealStore = create<MealState>()(
  persist(
    (set, get) => ({
      todayMeals: [],
      weekMeals: [],
      loading: false,
      error: null,
      estimatedSavings: 0,
      cookRatio: 0,

      loadMeals: async (userId: string) => {
        set({ loading: true, error: null });
        const today = new Date().toISOString().split('T')[0];
        const { data, error } = await db.meals.get(userId);
        
        if (error) {
          set({ error, loading: false });
          return;
        }

        const allMeals = data || [];
        const todayMeals = allMeals.filter(m => m.meal_date === today);
        
        // Calculate week meals (last 7 days)
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        const weekMeals = allMeals.filter(m => new Date(m.meal_date) >= weekAgo);

        // Calculate Savings
        // Savings = (What it would cost if all were bought) - (What was actually spent)
        const actualSpent = weekMeals.reduce((sum, m) => sum + Number(m.cost), 0);
        const equivalentBoughtCost = weekMeals.length * AVG_COST_BOUGHT;
        const estimatedSavings = Math.max(0, equivalentBoughtCost - actualSpent);

        // Calculate Cook Ratio
        const cookedCount = weekMeals.filter(m => m.is_cooked).length;
        const cookRatio = weekMeals.length > 0 ? cookedCount / weekMeals.length : 0;

        set({
          todayMeals,
          weekMeals,
          estimatedSavings,
          cookRatio,
          loading: false
        });
      },

      logMeal: async (userId, meal) => {
        const { data, error } = await db.meals.add(userId, meal);
        if (data && !error) {
          // Re-load to get clean state and totals
          await get().loadMeals(userId);
        } else {
          set({ error: error || 'Failed to log meal' });
        }
      }
    }),
    {
      name: 'cedi-wise-meals',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
