import { create } from 'zustand';
import { supabase } from '../services/supabase';
import { ALL_QUESTIONS, QuizQuestion, QUIZ_LEVELS } from '../data/quizQuestions';

export interface LevelProgress {
  levelId: number;
  stars: number; // 0 (locked/unplayed), 1, 2, 3
  score: number; // e.g. 5/5
  isUnlocked: boolean;
}

interface QuizState {
  levels: LevelProgress[];
  totalXP: number;
  dailyStreak: number;
  lastDailyQuizDate: string | null;
  loading: boolean;

  loadProgress: (userId: string) => Promise<void>;
  completeLevel: (userId: string, level: number, score: number, xpEarned: number) => Promise<void>;
  completeDailyQuiz: (userId: string, isCorrect: boolean) => Promise<void>;
  getDailyQuestion: () => QuizQuestion;
}

// Generate default levels (1 unlocked, rest locked)
const DEFAULT_LEVELS = QUIZ_LEVELS.map(l => ({
  levelId: l.level,
  stars: 0,
  score: 0,
  isUnlocked: l.level === 1,
}));

export const useQuizStore = create<QuizState>((set, get) => ({
  levels: DEFAULT_LEVELS,
  totalXP: 0,
  dailyStreak: 0,
  lastDailyQuizDate: null,
  loading: false,

  loadProgress: async (userId) => {
    set({ loading: true });
    try {
      const { data, error } = await supabase
        .from('quiz_progress')
        .select('*')
        .eq('user_id', userId)
        .single();
      
      if (data) {
        set({
          levels: data.levels || DEFAULT_LEVELS,
          totalXP: data.total_xp || 0,
          dailyStreak: data.daily_streak || 0,
          lastDailyQuizDate: data.last_daily_date,
          loading: false,
        });
      } else {
        // Create initial row
        await supabase.from('quiz_progress').insert([{
          user_id: userId,
          levels: DEFAULT_LEVELS,
          total_xp: 0,
          daily_streak: 0,
          last_daily_date: null,
        }]);
        set({ loading: false });
      }
    } catch {
      set({ loading: false });
    }
  },

  completeLevel: async (userId, level, score, xpEarned) => {
    const { levels, totalXP } = get();
    // 3 stars for 5/5, 2 stars for 4/5, 1 star for 3/5
    const newStars = score === 5 ? 3 : score >= 4 ? 2 : score >= 3 ? 1 : 0;

    const newLevels = levels.map(l => {
      // Update current level if better
      if (l.levelId === level) {
        return {
          ...l,
          score: Math.max(l.score, score),
          stars: Math.max(l.stars, newStars),
        };
      }
      // Unlock next level if they passed (e.g. at least 1 star or just completed)
      if (l.levelId === level + 1 && newStars > 0) {
        return { ...l, isUnlocked: true };
      }
      return l;
    });

    const newTotalXP = totalXP + xpEarned;

    set({ levels: newLevels, totalXP: newTotalXP });

    try {
      await supabase
        .from('quiz_progress')
        .update({ levels: newLevels, total_xp: newTotalXP })
        .eq('user_id', userId);
    } catch (e) {
      console.warn('Failed to save quiz progress', e);
    }
  },

  completeDailyQuiz: async (userId, isCorrect) => {
    const { dailyStreak, totalXP } = get();
    const today = new Date().toISOString().split('T')[0];
    const newStreak = isCorrect ? dailyStreak + 1 : 0;
    const newXP = totalXP + (isCorrect ? 15 : 5); // 15XP for correct daily, 5 for taking it

    set({ dailyStreak: newStreak, lastDailyQuizDate: today, totalXP: newXP });

    try {
      await supabase
        .from('quiz_progress')
        .update({ daily_streak: newStreak, last_daily_date: today, total_xp: newXP })
        .eq('user_id', userId);
    } catch (e) {
      console.warn('Failed to save daily quiz', e);
    }
  },

  getDailyQuestion: () => {
    // Deterministic question based on the day of the year
    const today = new Date();
    const start = new Date(today.getFullYear(), 0, 0);
    const diff = (today.getTime() - start.getTime()) + ((start.getTimezoneOffset() - today.getTimezoneOffset()) * 60 * 1000);
    const oneDay = 1000 * 60 * 60 * 24;
    const dayOfYear = Math.floor(diff / oneDay);
    
    return ALL_QUESTIONS[dayOfYear % ALL_QUESTIONS.length];
  },
}));
