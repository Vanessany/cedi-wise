import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AIPersonality } from '../types';

const ONBOARDING_KEY = '@cedi_wise_onboarding_complete';

export interface User {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  university: string | null;
  year_of_study: number | null;
  graduation_date: string | null;
  monthly_allowance: number;
  allowance_day: number;
  tithes: boolean;
  tithe_percentage: number;
  personality: AIPersonality;
  custom_advisor_name?: string;
  guilt_check_threshold: number;
  current_xp: number;
  current_level: number;
  current_streak: number;
  longest_streak: number;
  total_saved_from_guilt_checks: number;
  created_at: string;
  updated_at: string;
}

interface UserStore {
  user: User | null;
  isOnboarded: boolean;
  loading: boolean;
  setUser: (user: User | null) => void;
  updateUserField: (field: keyof User, value: any) => void;
  setLoading: (loading: boolean) => void;
  checkOnboardingStatus: () => Promise<boolean>;
  completeOnboarding: () => Promise<void>;
  clearUser: () => void;
}

export const useUserStore = create<UserStore>((set, get) => ({
  user: null,
  isOnboarded: false,
  loading: false,

  setUser: (user) => set({ user }),

  updateUserField: (field, value) => {
    const current = get().user;
    if (!current) return;
    set({ user: { ...current, [field]: value } });
  },

  setLoading: (loading) => set({ loading }),

  checkOnboardingStatus: async () => {
    try {
      const value = await AsyncStorage.getItem(ONBOARDING_KEY);
      const isOnboarded = value === 'true';
      set({ isOnboarded });
      return isOnboarded;
    } catch {
      set({ isOnboarded: false });
      return false;
    }
  },

  completeOnboarding: async () => {
    try {
      await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
      set({ isOnboarded: true });
    } catch (e) {
      console.warn('[userStore] Failed to save onboarding status:', e);
    }
  },

  clearUser: () => {
    set({ user: null, isOnboarded: false });
    AsyncStorage.removeItem(ONBOARDING_KEY).catch(() => {});
  },
}));