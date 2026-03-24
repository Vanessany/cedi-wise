import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Challenge {
  id: string;
  title: string;
  description: string;
  emoji: string;
  type: 'meals' | 'savings' | 'logging' | 'no_debt' | 'spending_limit' | 'quiz' | 'investment';
  target: number;
  current: number;
  xpReward: number;
  category?: string;
  daysRemaining: number;
  status: 'active' | 'completed' | 'skipped' | 'available';
}

interface ChallengeState {
  currentChallenge: Challenge | null;
  history: Challenge[];
  loading: boolean;
  
  loadChallenge: () => void;
  acceptChallenge: (challenge: Challenge) => void;
  updateProgress: (amount: number) => void;
  completeChallenge: () => void;
  skipChallenge: () => void;
}

const DEFAULT_CHALLENGES: Challenge[] = [
  {
    id: 'cook_20_meals',
    title: 'Chef Mode: On',
    description: 'Cook 20 meals at home this month to save on food costs.',
    emoji: '🍳',
    type: 'meals',
    target: 20,
    current: 0,
    xpReward: 100,
    daysRemaining: 30,
    status: 'available'
  },
  {
    id: 'save_100_emergency',
    title: 'Safety First',
    description: 'Deposit GH₵100 into your emergency fund.',
    emoji: '💰',
    type: 'savings',
    target: 100,
    current: 0,
    xpReward: 150,
    daysRemaining: 30,
    status: 'available'
  },
  {
    id: 'log_30_days',
    title: 'Streak Master',
    description: 'Log your expenses every day for 30 days straight.',
    emoji: '📝',
    type: 'logging',
    target: 30,
    current: 0,
    xpReward: 200,
    daysRemaining: 30,
    status: 'available'
  },
];

export const useChallengeStore = create<ChallengeState>()(
  persist(
    (set, get) => ({
      currentChallenge: null,
      history: [],
      loading: false,

      loadChallenge: () => {
        if (get().currentChallenge) return;
        // Randomly pick one from defaults if none active
        const available = DEFAULT_CHALLENGES.filter(c => !get().history.some(h => h.id === c.id));
        if (available.length > 0) {
          const picked = available[Math.floor(Math.random() * available.length)];
          set({ currentChallenge: { ...picked, status: 'available' } });
        }
      },

      acceptChallenge: (challenge) => {
        set({ currentChallenge: { ...challenge, status: 'active' } });
      },

      updateProgress: (amount) => {
        const { currentChallenge } = get();
        if (!currentChallenge || currentChallenge.status !== 'active') return;

        const newProgress = currentChallenge.current + amount;
        if (newProgress >= currentChallenge.target) {
          set({ 
            currentChallenge: { ...currentChallenge, current: currentChallenge.target },
          });
          get().completeChallenge();
        } else {
          set({ currentChallenge: { ...currentChallenge, current: newProgress } });
        }
      },

      completeChallenge: () => {
        const { currentChallenge, history } = get();
        if (!currentChallenge) return;

        const completed = { ...currentChallenge, status: 'completed' as const };
        set({
          currentChallenge: null,
          history: [completed, ...history]
        });
        
        // In a real app, AWARD XP to userStore here
      },

      skipChallenge: () => {
        set({ currentChallenge: null });
        get().loadChallenge();
      }
    }),
    {
      name: 'cedi-wise-challenges',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
