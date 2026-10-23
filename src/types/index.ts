/**
 * Cedi Wise — TypeScript Type Definitions
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 * Single source of truth for ALL TypeScript interfaces.
 *
 * These mirror the 25 Supabase PostgreSQL tables exactly.
 * If you change a table, update the interface here first.
 *
 * Convention:
 *  - Database types = PascalCase interfaces (User, Expense, etc.)
 *  - Utility/helper types = PascalCase type aliases
 *  - Enums = ALL_CAPS string unions
 */

// ══════════════════════════════════════════════════════════════
// DATABASE TABLE INTERFACES (25 tables)
// ══════════════════════════════════════════════════════════════

// ─────────────────────────────────────────────
// 1. users
// ─────────────────────────────────────────────
/**
 * Core user profile.
 * Created on sign-up, updated through onboarding and settings.
 */
export interface User {
  id: string;                              // UUID — matches Supabase auth.users.id
  phone: string | null;                    // WhatsApp/MoMo number (optional)
  email: string | null;                    // Email (optional)
  name: string;                            // Display name (e.g. "Ama Asante")
  university: string | null;               // "UG", "KNUST", "Ashesi", etc.
  year_of_study: number | null;            // 1 = Level 100, 4 = Level 400
  graduation_date: string | null;          // ISO date — used for "Future Me" feature
  monthly_allowance: number;               // GH₵ — e.g. 1000.00
  allowance_day: number;                   // Day of month allowance arrives (1-31)
  tithes: boolean;                         // Does user tithe? Affects budget split
  tithe_percentage: number;                // Default: 10 (for 10%)
  personality: AIPersonality;              // AI personality choice (Ama, Auntie Akosua, Coach Esi, Custom)
  custom_advisor_name?: string;            // User's custom mentor name
  guilt_check_threshold: number;           // GH₵ amount that triggers guilt check
  current_xp: number;                      // Total XP accumulated
  current_level: number;                   // 1-10 based on XP thresholds
  current_streak: number;                  // Consecutive days ≤ daily budget
  longest_streak: number;                  // All-time best streak
  total_saved_from_guilt_checks: number;   // GH₵ — total saved by saying "no"
  created_at: string;                      // ISO timestamp
  updated_at: string;                      // ISO timestamp
}

// ─────────────────────────────────────────────
// 2. monthly_budgets
// ─────────────────────────────────────────────
/**
 * One record per user per calendar month.
 * Created during budget split flow at month start.
 * UPSERT — never create duplicates.
 */
export interface MonthlyBudget {
  id: string;
  user_id: string;
  month: string;              // Format: "2026-03" (YYYY-MM)
  total_allowance: number;    // GH₵ — what they received this month
  tithe_amount: number;       // GH₵ — auto-calculated from tithe_percentage
  emergency_amount: number;   // GH₵ — 10% recommended
  investment_amount: number;  // GH₵ — 10% recommended
  debt_payment: number;       // GH₵ — amount allocated to debt repayment
  living_money: number;       // GH₵ — what's left after above deductions
  weekly_budget: number;      // GH₵ — living_money / 4
  daily_budget: number;       // GH₵ — living_money / days_in_month
  // Detailed sub-category budgets
  food_budget: number;
  transport_budget: number;
  data_budget: number;
  academic_budget: number;
  personal_budget: number;
  buffer_budget: number;
  // End-of-month grade (filled in during grading)
  grade: string | null;         // "A+", "A", "B", "C", "D", "F"
  grade_points: number | null;  // 0-100
  created_at: string;
}

// ─────────────────────────────────────────────
// 3. expenses
// ─────────────────────────────────────────────
/**
 * Every logged expense. The most frequently written table.
 * Multiple per day, many per month.
 */
export interface Expense {
  id: string;
  user_id: string;
  amount: number;                  // GH₵ — always positive
  category: string;                // Category ID from categories.ts
  subcategory: string | null;      // Optional refinement (e.g. "waakye" under food_out)
  description: string | null;      // Free text note
  is_need: boolean | null;         // Copied from category.isNeed at log time
  guilt_check_shown: boolean;      // Was the guilt check shown?
  guilt_check_passed: boolean | null; // Did they say "no" (passed) or "yes" (failed)?
  is_impulse: boolean;             // User tagged it as impulse
  feeling: 'worth_it' | 'neutral' | 'regret' | 'necessary' | null; // Reflection
  logged_via: 'tap' | 'voice' | 'chat' | 'custom'; // How it was logged
  expense_date: string;            // ISO date — when it was spent (not necessarily today)
  created_at: string;
}

// ─────────────────────────────────────────────
// 4. weekly_envelopes
// ─────────────────────────────────────────────
/**
 * The "envelope budgeting" layer.
 * Month is split into 4 weekly buckets.
 * Week 1 starts unlocked. Week 2 unlocks when Week 1 ends.
 * Leftover from a week can roll over or go to savings.
 */
export interface WeeklyEnvelope {
  id: string;
  user_id: string;
  month: string;           // "2026-03"
  week_number: number;     // 1, 2, 3, or 4
  budget: number;          // GH₵ — allocated for this week
  spent: number;           // GH₵ — sum of expenses this week
  unlocked: boolean;       // Can user spend from this week?
  leftover: number;        // GH₵ — budget - spent (if positive)
  leftover_action: string | null; // "rollover", "emergency", "savings"
}

// ─────────────────────────────────────────────
// 5. emergency_fund
// ─────────────────────────────────────────────
/**
 * Log of deposits and withdrawals from emergency fund.
 * Balance is NOT stored separately — always calculate from logs.
 * balance_after = running total after this transaction.
 */
export interface EmergencyFundRecord {
  id: string;
  user_id: string;
  amount: number;                    // GH₵ — always positive (type indicates direction)
  type: 'deposit' | 'withdrawal';
  reason: string | null;
  reason_category: string | null;    // "medical", "transport", "food", "rent", etc.
  is_emergency: boolean | null;      // Was it a real emergency or just withdrawal?
  balance_after: number;             // Running balance after this record
  ai_approved: boolean | null;       // Did AI approve the emergency withdrawal?
  created_at: string;
}

// ─────────────────────────────────────────────
// 6. tithe_records
// ─────────────────────────────────────────────
/**
 * Individual tithe and offering payments.
 * Tracked separately from expenses for spiritual accountability.
 */
export interface TitheRecord {
  id: string;
  user_id: string;
  amount: number;
  type: 'tithe' | 'offering' | 'seed' | 'special';
  week_number: number | null;   // Which week of the month (1-4)
  month: string;                // "2026-03"
  description: string | null;  // E.g. "Sunday offering at Legon Interdenominational"
  paid_at: string;              // ISO timestamp
}

// ─────────────────────────────────────────────
// 7. investments
// ─────────────────────────────────────────────
/**
 * Individual investment records.
 * Separate from portfolio for granular tracking.
 */
export interface Investment {
  id: string;
  user_id: string;
  type: 'momo' | 'tbill' | 'susu' | 'fixed' | 'business';
  name: string | null;             // E.g. "MTN MoMo Xtratime", "91-day T-Bill"
  amount_invested: number;         // GH₵ — original capital
  expected_return: number | null;  // GH₵ — projected amount at maturity
  actual_return: number | null;    // GH₵ — filled in when matured
  interest_rate: number | null;    // % per annum (e.g. 28.5 for 28.5%)
  start_date: string | null;
  maturity_date: string | null;
  status: 'active' | 'matured' | 'withdrawn';
  created_at: string;
}

// ─────────────────────────────────────────────
// 8. debts
// ─────────────────────────────────────────────
/**
 * Tracks both directions: money I owe AND money owed to me.
 * This avoids the "I forgot chale owed me GH₵50" problem.
 */
export interface Debt {
  id: string;
  user_id: string;
  type: 'i_owe' | 'owed_to_me';
  person_name: string | null;     // "Kofi", "Ama from hostel", etc.
  amount: number;                 // GH₵ — original amount
  amount_paid: number;            // GH₵ — how much has been paid so far
  reason: string | null;          // "Borrowed for trotro", "Split Papaye bill"
  status: 'active' | 'paid' | 'written_off';
  reminder_sent: boolean;         // Has the app sent a reminder notification?
  created_at: string;
  paid_at: string | null;
}

// ─────────────────────────────────────────────
// 9. game_sessions
// ─────────────────────────────────────────────
/**
 * Records of the "Budget Survivor" game sessions.
 * Each play-through is one record.
 */
export interface GameSession {
  id: string;
  user_id: string;
  difficulty: string;             // "level_100", "level_200", "final_year", "grad"
  starting_amount: number;        // GH₵ — how much they started with
  ending_amount: number | null;   // GH₵ — how much they ended with (null if quit)
  days_survived: number;          // 0-30 simulated days
  score: string | null;           // "A+", "Survivor", "Barely Made It", etc.
  badges_earned: string[];        // Badge IDs earned during this session
  times_said_no: number;          // Peer pressure "No" count
  smart_choices: number;          // Good financial choices made
  total_choices: number;          // Total choices presented
  choices: Record<string, unknown>; // JSON log of every decision
  played_at: string;
}

// ─────────────────────────────────────────────
// 10. quiz_progress
// ─────────────────────────────────────────────
/**
 * Tracks completion of the 10-level quiz curriculum.
 * One record per user per level.
 */
export interface QuizProgress {
  id: string;
  user_id: string;
  level: number;              // 1-10
  score: number | null;       // 0-100 percentage
  completed: boolean;
  challenge_done: boolean;    // Real-world challenge that unlocks next level
  completed_at: string | null;
}

// ─────────────────────────────────────────────
// 11. daily_quiz_answers
// ─────────────────────────────────────────────
/**
 * Daily "Financial Thought of the Day" quiz answers.
 * One question per day. Logged for XP and streak tracking.
 */
export interface DailyQuizAnswer {
  id: string;
  user_id: string;
  question_date: string;    // ISO date — the day this question was for
  question: string;
  user_answer: string;
  correct_answer: string;
  is_correct: boolean;
  xp_earned: number;
  created_at: string;
}

// ─────────────────────────────────────────────
// 12. user_badges
// ─────────────────────────────────────────────
/**
 * Earned badges. One record per badge per user.
 * UNIQUE constraint on (user_id, badge_name) — no duplicates.
 */
export interface UserBadge {
  id: string;
  user_id: string;
  badge_name: string;                              // Matches BadgeDefinition.name
  badge_type: 'common' | 'rare' | 'epic' | 'legendary';
  earned_at: string;
}

// ─────────────────────────────────────────────
// 13. challenges
// ─────────────────────────────────────────────
/**
 * Monthly challenges the user takes on.
 * Progress is tracked until completed or month ends.
 */
export interface Challenge {
  id: string;
  user_id: string;
  month: string;             // "2026-03"
  challenge_name: string;    // E.g. "No Eating Out Week"
  challenge_type: string;    // "no_eating_out", "save_target", "debt_payoff", etc.
  progress: number;          // Current progress value
  target: number;            // Target value to complete
  completed: boolean;
  xp_reward: number;
  started_at: string;
  completed_at: string | null;
}

// ─────────────────────────────────────────────
// 14. buddies
// ─────────────────────────────────────────────
/**
 * Accountability buddy relationships.
 * Buddies can see each other's streaks and progress.
 * Realtime updates via Supabase Realtime.
 */
export interface Buddy {
  id: string;
  user_id: string;
  buddy_id: string;
  status: 'pending' | 'active' | 'removed';
  created_at: string;
}

// ─────────────────────────────────────────────
// 15. chat_history
// ─────────────────────────────────────────────
/**
 * AI conversation history per user.
 * Stored for context on follow-up messages and pattern analysis.
 */
export interface ChatMessage {
  id: string;
  user_id: string;
  role: 'user' | 'assistant';
  content: string;
  model_used: string | null;   // Which NVIDIA model was used
  intent: string | null;       // Detected intent: "guilt_check", "advice", "quiz", etc.
  feature: string | null;      // Which feature triggered this: "track", "game", "chat"
  created_at: string;
}

// ─────────────────────────────────────────────
// 16. daily_checkins
// ─────────────────────────────────────────────
/**
 * Morning and night daily check-ins.
 * Morning: plan the day. Night: reflect on spending.
 */
export interface DailyCheckin {
  id: string;
  user_id: string;
  checkin_date: string;          // ISO date
  morning_done: boolean;
  night_done: boolean;
  day_rating: 'under' | 'on' | 'over' | null; // Under/on/over budget today
  planned_spending: number | null;    // GH₵ — morning: what do you plan to spend?
  actual_spending: number | null;     // GH₵ — night: what did you actually spend?
  under_budget: boolean | null;
  meals_cooked: number;     // How many meals were cooked today
  meals_bought: number;     // How many meals were bought today
  created_at: string;
}

// ─────────────────────────────────────────────
// 17. savings_goals
// ─────────────────────────────────────────────
/**
 * Specific savings goals (e.g. "Laptop for school").
 * Different from emergency fund — these are planned purchases.
 */
export interface SavingsGoal {
  id: string;
  user_id: string;
  name: string;                  // E.g. "New laptop", "Travel to Accra", "Graduation suit"
  target_amount: number;         // GH₵ — total needed
  current_amount: number;        // GH₵ — saved so far
  deadline: string | null;       // ISO date
  status: 'active' | 'completed' | 'cancelled';
  created_at: string;
}

// ─────────────────────────────────────────────
// 18. meal_logs
// ─────────────────────────────────────────────
/**
 * Individual meal tracking for cook vs buy ratio.
 * Used in monthly grading (cooking earns better grade).
 */
export interface MealLog {
  id: string;
  user_id: string;
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  is_cooked: boolean;       // true = cooked at home | false = bought outside
  cost: number;             // GH₵
  description: string | null; // E.g. "Waakye from the junction" or "Rice I cooked"
  meal_date: string;        // ISO date
  created_at: string;
}

// ─────────────────────────────────────────────
// 19. income_log
// ─────────────────────────────────────────────
/**
 * Records every income received.
 * For windfalls: tracks how it was split.
 * Central to the Windfall Smart Split feature.
 */
export interface IncomeLog {
  id: string;
  user_id: string;
  amount: number;                  // GH₵ — total received
  source: string;                  // Income source ID from categories.ts
  source_person: string | null;    // E.g. "Mum", "Uncle Kwame"
  description: string | null;
  // Split breakdown (all in GH₵)
  to_debt: number;
  to_emergency: number;
  to_investment: number;
  to_living: number;
  to_tithe: number;
  to_fun: number;
  to_business: number;
  to_savings_goal: number;
  // AI interaction
  ai_recommendation: string | null;  // What AI suggested
  user_choice: string | null;        // What split option they chose
  discussed_with_ai: boolean;        // Did they actually chat with AI about it?
  income_date: string;
  created_at: string;
}

// ─────────────────────────────────────────────
// 20. portfolio
// ─────────────────────────────────────────────
/**
 * Extended investment portfolio tracking.
 * More detailed than investments table — used in Wealth Center.
 */
export interface PortfolioItem {
  id: string;
  user_id: string;
  type: string;                     // "tbill", "susu", "momo", "fixed", "stocks", "crypto"
  name: string | null;
  amount_invested: number;          // GH₵ — original capital
  current_value: number | null;     // GH₵ — latest known value
  expected_return: number | null;
  actual_return: number | null;
  interest_rate: number | null;     // % per annum
  risk_level: 'low' | 'medium' | 'high' | null;
  start_date: string | null;
  maturity_date: string | null;
  auto_reinvest: boolean;           // Reinvest on maturity?
  status: 'active' | 'matured' | 'withdrawn';
  notes: string | null;
  created_at: string;
  updated_at: string;
}

// ─────────────────────────────────────────────
// 21. assets
// ─────────────────────────────────────────────
/**
 * Physical assets owned by the user.
 * Counted toward net worth calculation.
 */
export interface Asset {
  id: string;
  user_id: string;
  name: string;                  // E.g. "Lenovo laptop", "iPhone 13"
  type: 'financial' | 'physical' | 'business';
  category: 'electronics' | 'furniture' | 'vehicle' | 'jewelry' |
            'business_inventory' | 'other';
  purchase_price: number | null;
  current_value: number | null;  // GH₵ — depreciated value
  purchase_date: string | null;
  condition: 'excellent' | 'good' | 'fair' | 'poor' | null;
  is_insured: boolean;
  insurance_cost: number | null; // GH₵ per month
  status: 'active' | 'sold' | 'lost' | 'broken';
  notes: string | null;
  photo_url: string | null;
  created_at: string;
  updated_at: string;
}

// ─────────────────────────────────────────────
// 22. net_worth_history
// ─────────────────────────────────────────────
/**
 * Monthly net worth snapshots.
 * Calculated on the 1st of each month.
 * Used for the net worth growth chart in Wealth Center.
 */
export interface NetWorthSnapshot {
  id: string;
  user_id: string;
  snapshot_date: string;          // ISO date — typically 1st of month
  total_cash: number;             // GH₵ — cash in hand + MoMo
  total_investments: number;      // GH₵ — all active investments
  total_emergency_fund: number;   // GH₵
  total_physical_assets: number;  // GH₵ — sum of assets table
  total_business_assets: number;  // GH₵
  total_assets: number;           // GH₵ — sum of all above
  total_debts: number;            // GH₵ — sum of active i_owe debts
  net_worth: number;              // GH₵ — total_assets - total_debts
  change_from_last: number | null; // GH₵ — delta from previous snapshot
  change_percentage: number | null; // % change
  created_at: string;
}

// ─────────────────────────────────────────────
// 23. wealth_goals
// ─────────────────────────────────────────────
/**
 * Long-term wealth goals (different from savings_goals).
 * These are big picture: "Own a car by 25", "GH₵50K by graduation".
 */
export interface WealthGoal {
  id: string;
  user_id: string;
  name: string;
  target_amount: number;          // GH₵
  current_amount: number;         // GH₵ — tracked automatically
  deadline: string | null;
  target_date: string | null;
  icon: string | null;
  priority: number;               // 1 = highest priority
  strategy: string | null;        // AI-generated strategy note
  category: string;
  status: 'active' | 'completed' | 'cancelled';
  completed_at: string | null;
  created_at: string;
}

// ─────────────────────────────────────────────
// 24. business_tracker
// ─────────────────────────────────────────────
/**
 * Student side hustle / business overview.
 * E.g. "Jollof catering", "Graphic design freelance", "Thrift resale"
 */
export interface BusinessTracker {
  id: string;
  user_id: string;
  business_name: string | null;   // E.g. "Ama's Kitchen"
  type: string | null;            // "food", "services", "resale", "digital", etc.
  total_invested: number;         // GH₵ — capital put in
  total_revenue: number;          // GH₵ — total income from business
  total_expenses: number;         // GH₵ — costs incurred
  total_profit: number;           // GH₵ — revenue - expenses
  status: 'active' | 'paused' | 'closed';
  created_at: string;
}

// ─────────────────────────────────────────────
// 25. business_transactions
// ─────────────────────────────────────────────
/**
 * Individual transactions within a business.
 * Linked to business_tracker via business_id.
 */
export interface BusinessTransaction {
  id: string;
  user_id: string;
  business_id: string;             // FK → business_tracker.id
  type: 'sale' | 'expense' | 'investment' | 'withdrawal';
  amount: number;                  // GH₵
  description: string | null;
  transaction_date: string;
  created_at: string;
}

// ══════════════════════════════════════════════════════════════
// UTILITY TYPES
// ══════════════════════════════════════════════════════════════

// ─────────────────────────────────────────────
// Budget Calculation Types
// ─────────────────────────────────────────────

/**
 * The result of the budget split calculation.
 * Produced when user enters their monthly allowance.
 */
export type BudgetSplit = {
  tithe: number;
  emergency: number;
  investment: number;
  debt: number;
  livingMoney: number;
  food: number;
  transport: number;
  data: number;
  academic: number;
  personal: number;
  buffer: number;
};

/**
 * How a windfall amount gets distributed.
 * All values in GH₵. Must sum to total windfall.
 */
export type WindfallSplit = {
  debt: number;
  emergency: number;
  investment: number;
  living: number;
  tithe: number;
  fun: number;
  business: number;
  savings_goal: number;
};

/**
 * One pre-set windfall split option.
 * AI generates 4 options for the user to choose from.
 */
export type SplitOption = {
  id: string;
  name: string;                // E.g. "The Wise Student"
  emoji: string;               // E.g. "🧠"
  description: string;         // Short explanation of this strategy
  splits: WindfallSplit;       // The actual numbers
  aiQuote: string;             // What Ama/Auntie Akosua/Coach Esi says about it
  recommended: boolean;        // Is this the AI's top pick?
};

// ─────────────────────────────────────────────
// Game Types
// ─────────────────────────────────────────────

/**
 * A scenario in the Budget Survivor game.
 * Each scenario presents a real Ghanaian student situation.
 */
export type GameScenario = {
  id: string;
  category: string;            // "food", "social", "emergency", "peer_pressure"
  description: string;         // The scenario text
  options: {
    text: string;              // The option text
    cost: number;              // GH₵ impact (negative = spending, positive = earning)
    consequence: string;       // What happens after this choice
    isSmartChoice: boolean;    // Is this the financially smart option?
    badgeProgress?: string;    // Which badge does this progress? (optional)
  }[];
};

// ─────────────────────────────────────────────
// Quiz Types
// ─────────────────────────────────────────────

/**
 * A quiz question for the financial literacy curriculum.
 */
export type QuizQuestion = {
  id: string;
  level: number;         // 1-10
  question: string;
  options: string[];     // 4 options (A, B, C, D)
  correctAnswer: number; // Index: 0, 1, 2, or 3
  explanation: string;   // Why the correct answer is correct
  xpReward: number;      // XP earned for correct answer
};

// ─────────────────────────────────────────────
// Gamification Types
// ─────────────────────────────────────────────

/**
 * Static definition of a badge (not the earned record).
 * Lives in src/data/badges.ts
 */
export type BadgeDefinition = {
  name: string;
  emoji: string;
  type: 'common' | 'rare' | 'epic' | 'legendary';
  rarity?: 'common' | 'rare' | 'epic' | 'legendary' | string;
  description: string;       // What it means
  condition: string;         // Human-readable condition
  checkFunction: string;     // Name of the function that checks if earned
};

/**
 * XP level definition.
 * User's level is determined by where their XP falls in these ranges.
 */
export type Level = {
  level: number;    // 1-10
  title: string;    // E.g. "Cedi Beginner", "Budget Boss", "Financial Champion"
  name?: string;    // Alias for title
  emoji: string;    // Level icon
  minXP: number;    // XP needed to reach this level
  maxXP: number;    // XP ceiling before next level
};

// ─────────────────────────────────────────────
// AI Types
// ─────────────────────────────────────────────

/**
 * AI personality options.
 * Each has a different tone but same financial accuracy.
 */
export type AIPersonality = 'ama' | 'auntie_akosua' | 'coach_esi' | 'custom';

/**
 * The context passed to AI with every message.
 * Gives AI full picture of user's financial situation.
 */
export type AIUserContext = {
  name: string;
  personality: AIPersonality;
  monthlyAllowance: number;
  dailyBudget: number;
  remainingToday: number;
  remainingThisMonth: number;
  daysLeftInMonth: number;
  currentStreak: number;
  level: number;
  topCategory: string;
  monthGrade: string | null;
  emergencyFundBalance: number;
  totalDebts: number;
  recentExpenses: { category: string; amount: number; date: string }[];
};

/**
 * NVIDIA API model identifiers used in edge functions.
 */
export type NvidiaModel =
  | 'deepseek-ai/deepseek-v3'          // Calculations, analysis, portfolio
  | 'meta/llama-4-maverick-17b-128e-instruct' // Conversation, emotion
  | 'mistralai/mistral-large-2-instruct'      // Quiz, lessons, explanations
  | 'meta/llama-3.1-405b-instruct';           // High-stakes validation

// ─────────────────────────────────────────────
// Navigation Types
// ─────────────────────────────────────────────

/**
 * Root stack navigator params.
 * Used with TypeScript-strict React Navigation.
 */
export type RootStackParamList = {
  OnboardingFlow: undefined;
  MainTabs: undefined;
  BudgetSplit: { allowance: number };
  Emergency: undefined;
  Tithe: undefined;
  GameSetup: undefined;
  GamePlay: { difficulty: string };
  GameResult: undefined;
  Learn: undefined;
  Quiz: undefined;
  Invest: undefined;
  Simulator: undefined;
  Chat: { initialMessage?: string; feature?: string };
  Debt: undefined;
  Meals: undefined;
  Pressure: undefined;
  Wealth: undefined;
  Hustle: undefined;
  FutureMe: undefined;
  Challenges: undefined;
  ReceivedMoney: undefined;
  Stats: undefined;
  GradeDetail: { grade: string };
  Profile: undefined;
  Survival: undefined;
  Buddy: undefined;
  Settings: undefined;
  GuiltCheck: { expenseId: string; amount: number; category: string };
  WindfallSplit: { amount: number; source: string };
  QuizLevel: { level: number };
  BadgeUnlock: { badge: BadgeDefinition };
  LevelUp: { newLevel: Level };
};

/**
 * Bottom tab navigator params.
 */
export type TabParamList = {
  Home: undefined;
  Track: undefined;
  Stats: undefined;
  Learn: undefined;
  Profile: undefined;
};

// ─────────────────────────────────────────────
// UI State Types
// ─────────────────────────────────────────────

/**
 * Standard async operation state.
 * Use this in Zustand stores for any async action.
 */
export type AsyncState = {
  loading: boolean;
  error: string | null;
};

/**
 * Possible states for any data-loading operation.
 */
export type LoadingState = 'idle' | 'loading' | 'success' | 'error';

/**
 * Toast notification for user feedback.
 */
export type ToastType = {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info' | 'warning';
  duration?: number; // ms, default 3000
};