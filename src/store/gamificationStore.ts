import { create } from 'zustand';
import { supabase } from '../services/supabase';
import { BADGE_DEFINITIONS, BadgeDefinition } from '../data/badgeDefinitions';
import { LEVEL_DEFINITIONS, getLevelForXP } from '../data/levelDefinitions';
import { calculateMonthGrade } from '../utils/gradingSystem';

interface UserBadge {
  id: string;
  earned_at: string;
}

interface GamificationState {
  xp: number;
  level: number;
  levelTitle: string;
  streak: number;
  longestStreak: number;
  earnedBadges: UserBadge[];
  pendingBadges: BadgeDefinition[];
  showLevelUp: boolean;
  levelUpDetails: any; // Using any for simplicity as Level is slightly complex to import/use perfectly here
  monthlyGrade: string | null;
  monthlyPoints: number | null;
  loading: boolean;
  error: string | null;

  // Actions
  loadGamification: (userId: string) => Promise<void>;
  awardXP: (userId: string, amount: number, reason: string) => Promise<void>;
  deductXP: (userId: string, amount: number, reason: string) => Promise<void>;
  checkAllBadges: (userId: string, userState: any) => Promise<BadgeDefinition[]>;
  updateStreak: (userId: string, underBudget: boolean) => Promise<void>;
  calculateMonthlyGrade: (userId: string, month: string, data: any) => Promise<any>;
  dismissBadgeCelebration: () => void;
  dismissLevelUp: () => void;
}

export const useGamificationStore = create<GamificationState>((set, get) => ({
  xp: 0,
  level: 1,
  levelTitle: 'Cedi Beginner',
  streak: 0,
  longestStreak: 0,
  earnedBadges: [],
  pendingBadges: [],
  showLevelUp: false,
  levelUpDetails: null,
  monthlyGrade: null,
  monthlyPoints: null,
  loading: false,
  error: null,

  loadGamification: async (userId) => {
    set({ loading: true });
    const { data, error } = await supabase
      .from('users')
      .select('current_xp, current_streak, longest_streak, badges')
      .eq('id', userId)
      .single();

    if (data && !error) {
      const levelObj = getLevelForXP(data.current_xp || 0);
      set({
        xp: data.current_xp || 0,
        level: levelObj.level,
        levelTitle: levelObj.title,
        streak: data.current_streak || 0,
        longestStreak: data.longest_streak || 0,
        earnedBadges: data.badges || [],
        loading: false
      });
    } else {
      set({ loading: false, error: error?.message });
    }
  },

  awardXP: async (userId, amount, reason) => {
    console.log(`[XP] +${amount} for ${reason}`);
    const currentXP = get().xp;
    const oldLevel = get().level;
    const newXP = currentXP + amount;
    const levelObj = getLevelForXP(newXP);
    
    set({ xp: newXP, level: levelObj.level, levelTitle: levelObj.title });

    if (levelObj.level > oldLevel) {
      set({ 
        showLevelUp: true, 
        levelUpDetails: levelObj 
      });
    }

    await supabase.from('users').update({ current_xp: newXP }).eq('id', userId);
  },

  deductXP: async (userId, amount, reason) => {
    console.log(`[XP] -${amount} for ${reason}`);
    const newXP = Math.max(0, get().xp - amount);
    const levelObj = getLevelForXP(newXP);
    set({ xp: newXP, level: levelObj.level, levelTitle: levelObj.title });
    await supabase.from('users').update({ current_xp: newXP }).eq('id', userId);
  },

  updateStreak: async (userId, underBudget) => {
    const { streak, longestStreak } = get();
    const newStreak = underBudget ? streak + 1 : 0;
    const newLongest = Math.max(longestStreak, newStreak);

    set({ streak: newStreak, longestStreak: newLongest });
    await supabase.from('users').update({ 
      current_streak: newStreak, 
      longest_streak: newLongest 
    }).eq('id', userId);
  },

  checkAllBadges: async (userId, userState) => {
    const currentlyEarnedIds = get().earnedBadges.map(b => b.id);
    const newlyEarned: BadgeDefinition[] = [];

    for (const badge of BADGE_DEFINITIONS) {
      if (currentlyEarnedIds.includes(badge.id)) continue;

      // Simple condition evaluator (safely)
      let earned = false;
      try {
        // This is a simplified evaluator. In a real app, use a proper rule engine.
        earned = evalCondition(badge.condition, userState);
      } catch (e) {}

      if (earned) {
        newlyEarned.push(badge);
      }
    }

    if (newlyEarned.length > 0) {
      const newBadgeObjects = newlyEarned.map(b => ({ id: b.id, earned_at: new Date().toISOString() }));
      const updatedList = [...get().earnedBadges, ...newBadgeObjects];
      set({ earnedBadges: updatedList, pendingBadges: [...get().pendingBadges, ...newlyEarned] });
      await supabase.from('users').update({ badges: updatedList }).eq('id', userId);
    }

    return newlyEarned;
  },

  calculateMonthlyGrade: async (userId, month, data) => {
    const result = calculateMonthGrade(data);
    set({ monthlyGrade: result.grade, monthlyPoints: result.totalPoints });

    // Award XP based on grade
    let xpAward = 0;
    if (result.grade === 'A+') xpAward = 100;
    else if (result.grade === 'A') xpAward = 80;
    else if (result.grade.startsWith('B')) xpAward = 60;
    else if (result.grade.startsWith('C')) xpAward = 20;
    else if (result.grade === 'D') xpAward = 10;

    if (xpAward > 0) {
      await get().awardXP(userId, xpAward, `Monthly Grade: ${result.grade}`);
    }

    // Save to monthly_budgets or similar table
    await supabase.from('monthly_budgets').update({ 
      grade: result.grade, 
      grade_points: result.totalPoints 
    }).eq('user_id', userId).eq('month', month);

    return result;
  },

  dismissBadgeCelebration: () => {
    const [_first, ...rest] = get().pendingBadges;
    set({ pendingBadges: rest });
  },

  dismissLevelUp: () => {
    set({ showLevelUp: false, levelUpDetails: null });
  }
}));

// Helper for badge conditions (pseudo-eval)
function evalCondition(condition: string, state: any): boolean {
  // Replace condition variables with state values
  let expression = condition;
  Object.keys(state).forEach(key => {
    const regex = new RegExp(`\\b${key}\\b`, 'g');
    expression = expression.replace(regex, JSON.stringify(state[key]));
  });
  
  try {
    // Note: eval is dangerous in a real production app without sanitization.
    // Using a simple logic evaluator library would be better.
    return !!(new Function(`return ${expression}`)());
  } catch (e) {
    return false;
  }
}
