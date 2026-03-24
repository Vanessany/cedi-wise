/**
 * Cedi Wise — Game Engine
 * Handles scenario selection, scoring, and event logic
 */
import { ALL_SCENARIOS, GameScenario, ScenarioOption } from '../data/gameScenarios';

export type Difficulty = 'easy' | 'normal' | 'hard';

export const DIFFICULTY_CONFIG = {
  easy:   { label: 'Easy Mode',   emoji: '🟢', startBalance: 1500, description: 'Comfortable budget. Good for learning.' },
  normal: { label: 'Normal Mode', emoji: '🟡', startBalance: 1000, description: 'Your real budget. The true test.' },
  hard:   { label: 'Hard Mode',   emoji: '🔴', startBalance: 600,  description: 'Extreme frugality. Are you ready?' },
};

export interface RandomEvent {
  id: string;
  type: 'windfall' | 'emergency' | 'peer_pressure';
  emoji: string;
  title: string;
  description: string;
  amount: number; // positive = add money, negative = lose money
}

export interface GameScore {
  dayssurvived: number;
  finalBalance: number;
  timesNoToPeerPressure: number;
  smartChoices: number;
  totalChoices: number;
  totalXP: number;
  grade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
  survived: boolean;
}

const RANDOM_EVENTS: RandomEvent[] = [
  { id: 're1', type: 'windfall',      emoji: '💰', title: 'Mom Sent Money!',       description: 'Your mum sent you GH₵100 for "transport and food"!', amount: 100 },
  { id: 're2', type: 'windfall',      emoji: '🏆', title: 'Quiz Prize!',           description: 'You won a departmental quiz! Prize: GH₵50 cash.',  amount: 50 },
  { id: 're3', type: 'windfall',      emoji: '💸', title: 'Debt Repaid!',          description: 'Kofi finally paid back the GH₵60 he owed you!',    amount: 60 },
  { id: 're4', type: 'windfall',      emoji: '🎁', title: 'Birthday Money!',       description: 'Grandma sent GH₵80 for your birthday!',            amount: 80 },
  { id: 're5', type: 'emergency',     emoji: '📱', title: 'Phone Screen Cracked!', description: 'Your phone screen cracked. Repair costs GH₵80.',   amount: -80 },
  { id: 're6', type: 'emergency',     emoji: '🤒', title: 'Feeling Sick!',         description: 'Malaria symptoms. Medication will cost GH₵45.',    amount: -45 },
  { id: 're7', type: 'emergency',     emoji: '🎒', title: 'Lost Your Bag!',        description: 'Your bag got snatched! Lost GH₵50 in cash.',        amount: -50 },
  { id: 're8', type: 'peer_pressure', emoji: '🎂', title: "Friend's Birthday!",    description: 'Your close friend\'s birthday. Group is expecting GH₵20 from everyone.', amount: -20 },
];

// Track which categories have been used recently
let recentCategories: string[] = [];

/**
 * Select a scenario for the given day.
 * - Avoids back-to-back same category
 * - Day 15: guaranteed peer pressure
 * - Days 25-30: harder scenarios (emergencies, higher stakes)
 */
export function selectScenario(day: number, usedIds: Set<string>): GameScenario {
  let pool = ALL_SCENARIOS.filter(s => {
    const [min, max] = s.dayRange;
    return day >= min && day <= max && !usedIds.has(s.id);
  });

  // Day 15: force peer pressure
  if (day === 15) {
    const ppPool = pool.filter(s => s.category === 'peer_pressure');
    if (ppPool.length > 0) {
      const chosen = ppPool[Math.floor(Math.random() * ppPool.length)];
      recentCategories = [chosen.category];
      return chosen;
    }
  }

  // Days 25-30: prefer emergencies and high-stakes scenarios
  if (day >= 25) {
    const hardPool = pool.filter(s => s.category === 'emergency' || s.category === 'peer_pressure');
    if (hardPool.length > 0) pool = hardPool;
  }

  // Avoid same category twice in a row
  if (recentCategories.length > 0) {
    const lastCat = recentCategories[recentCategories.length - 1];
    const filtered = pool.filter(s => s.category !== lastCat);
    if (filtered.length > 0) pool = filtered;
  }

  // Windfall injection: ~15% chance on days 5, 10, 15, 20
  if ([5, 10, 20].includes(day) && Math.random() < 0.4) {
    const wf = pool.filter(s => s.category === 'windfall' && !usedIds.has(s.id));
    if (wf.length > 0) pool = wf;
  }

  if (pool.length === 0) {
    // Fallback: any unused scenario
    pool = ALL_SCENARIOS.filter(s => !usedIds.has(s.id));
  }
  if (pool.length === 0) {
    // All used: reset
    pool = ALL_SCENARIOS;
  }

  const chosen = pool[Math.floor(Math.random() * pool.length)];
  recentCategories = [...recentCategories.slice(-2), chosen.category];
  return chosen;
}

/**
 * Process a player's choice.
 * Returns new balance, consequence text, and XP earned.
 */
export function processChoice(
  choice: ScenarioOption,
  currentBalance: number,
  day: number
): { newBalance: number; consequence: string; xpEarned: number; gameOver: boolean } {
  const newBalance = Math.max(0, currentBalance + choice.cost);
  const baseXP = choice.isSmartChoice ? 20 : 5;
  const xpEarned = baseXP + (choice.xpBonus || 0);

  return {
    newBalance,
    consequence: choice.consequence,
    xpEarned,
    gameOver: newBalance <= 0,
  };
}

/**
 * Get a random event to inject between days.
 * Events happen ~20% of the time.
 */
export function getRandomEvent(day: number, usedEventIds: Set<string>): RandomEvent | null {
  // Random events happen ~every 5-6 days
  if (Math.random() > 0.22) return null;

  const available = RANDOM_EVENTS.filter(e => !usedEventIds.has(e.id));
  if (available.length === 0) return null;

  return available[Math.floor(Math.random() * available.length)];
}

/**
 * Calculate final game score and grade.
 */
export function calculateGameScore(params: {
  dayssurvived: number;
  finalBalance: number;
  timesNoToPeerPressure: number;
  smartChoices: number;
  totalChoices: number;
  totalXP: number;
  survived: boolean;
}): GameScore {
  const { dayssurvived, finalBalance, survived } = params;

  let grade: GameScore['grade'];
  if (survived && finalBalance >= 200) grade = 'A+';
  else if (survived && finalBalance >= 100) grade = 'A';
  else if (survived) grade = 'B';
  else if (dayssurvived >= 20) grade = 'C';
  else if (dayssurvived >= 10) grade = 'D';
  else grade = 'F';

  return { ...params, grade };
}

/**
 * Get XP reward for finishing the game.
 */
export function getGameXPReward(score: GameScore): number {
  const base = score.survived ? 100 : 50;
  const smartBonus = score.smartChoices * 5;
  const survivalBonus = score.dayssurvived * 2;
  return base + smartBonus + survivalBonus;
}

/**
 * Grade label and emoji mapping.
 */
export const GRADE_INFO = {
  'A+': { emoji: '🏆', label: 'Budget Champion!', color: '#F4C430', desc: 'Survived all 30 days with GH₵200+ left. You are exceptional!' },
  'A':  { emoji: '🥇', label: 'Survivor!',         color: '#2D8A4E', desc: 'Made it through the full month. Respect!' },
  'B':  { emoji: '🥈', label: 'Just Made It',      color: '#3F51B5', desc: 'Survived but it was close. Room to improve.' },
  'C':  { emoji: '🥉', label: 'Almost There',      color: '#FF9800', desc: 'Survived 20-29 days. Learn from the missteps.' },
  'D':  { emoji: '😬', label: 'Struggling',        color: '#FF5722', desc: 'Survived 10-19 days. Budget habits need work.' },
  'F':  { emoji: '💀', label: 'Game Over',         color: '#F44336', desc: 'Ran out too fast. But now you know what to avoid!' },
};
