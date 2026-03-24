export type BadgeRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface BadgeDefinition {
  id: string;
  name: string;
  emoji: string;
  description: string;
  type: BadgeRarity;
  condition: string;
}

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  // COMMON BADGES (gray border)
  { id: 'b_first_step', name: "First Step", emoji: "👣", type: "common", description: "Log your first expense", condition: "total_expenses >= 1" },
  { id: 'b_budget_rookie', name: "Budget Rookie", emoji: "📋", type: "common", description: "Complete your first budget setup", condition: "has_monthly_budget" },
  { id: 'b_emergency_starter', name: "Emergency Starter", emoji: "🏥", type: "common", description: "Make your first emergency fund deposit", condition: "emergency_deposits >= 1" },
  { id: 'b_quiz_taker', name: "Quiz Taker", emoji: "📝", type: "common", description: "Complete your first quiz", condition: "quizzes_completed >= 1" },
  { id: 'b_game_player', name: "Game Player", emoji: "🎮", type: "common", description: "Play the survival game for the first time", condition: "games_played >= 1" },
  { id: 'b_first_windfall', name: "First Windfall", emoji: "💝", type: "common", description: "Log your first unexpected money", condition: "windfalls_logged >= 1" },
  { id: 'b_portfolio_started', name: "Portfolio Started", emoji: "📊", type: "common", description: "Log your first investment", condition: "investments >= 1" },
  { id: 'b_debt_tracker', name: "Debt Tracker", emoji: "📒", type: "common", description: "Track your first debt", condition: "debts_tracked >= 1" },
  { id: 'b_chef_mode', name: "Chef Mode", emoji: "👨‍🍳", type: "common", description: "Log your first home-cooked meal", condition: "meals_cooked >= 1" },
  { id: 'b_biz_owner', name: "Business Owner", emoji: "💼", type: "common", description: "Start tracking a side hustle", condition: "businesses >= 1" },

  // RARE BADGES (silver border)
  { id: 'b_week_warrior', name: "Week Warrior", emoji: "⚔️", type: "rare", description: "Stay under budget for 7 consecutive days", condition: "streak >= 7" },
  { id: 'b_consistent_logger', name: "Consistent Logger", emoji: "📱", type: "rare", description: "Log expenses every day for 14 days", condition: "logging_streak >= 14" },
  { id: 'b_smart_splitter', name: "Smart Splitter", emoji: "🧠", type: "rare", description: "Split windfall smartly 5 times", condition: "smart_splits >= 5" },
  { id: 'b_guilt_champion', name: "Guilt Check Champion", emoji: "🛡️", type: "rare", description: "Pass 10 guilt checks (cancel the purchase)", condition: "guilt_checks_passed >= 10" },
  { id: 'b_tithe_faithful', name: "Tithe Faithful", emoji: "🙏", type: "rare", description: "Tithe consistently for 4 weeks straight", condition: "tithe_streak >= 4" },
  { id: 'b_quiz_master', name: "Quiz Master", emoji: "🎓", type: "rare", description: "Complete 5 quiz levels", condition: "quiz_levels >= 5" },
  { id: 'b_pressure_proof', name: "Pressure Proof", emoji: "💪", type: "rare", description: "Use peer pressure scripts 5 times", condition: "pressure_scripts_used >= 5" },
  { id: 'b_meal_planner', name: "Meal Planner", emoji: "🥘", type: "rare", description: "Cook more than you buy for a full month", condition: "monthly_cook_ratio > 0.5" },
  { id: 'b_first_profit', name: "First Profit", emoji: "💰", type: "rare", description: "Your side hustle earned its first profit", condition: "business_profit > 0" },

  // EPIC BADGES (gold border)
  { id: 'b_month_master', name: "Month Master", emoji: "🏆", type: "epic", description: "Get an A or A+ grade for a full month", condition: "monthly_grade in ['A', 'A+']" },
  { id: 'b_30_streak', name: "30-Day Streak", emoji: "🔥", type: "epic", description: "Stay under budget for 30 consecutive days", condition: "streak >= 30" },
  { id: 'b_debt_free', name: "Debt Free", emoji: "🎊", type: "epic", description: "Pay off ALL your debts", condition: "total_debt_owed == 0 AND had_debt_before" },
  { id: 'b_emergency_ready', name: "Emergency Ready", emoji: "🏰", type: "epic", description: "Reach 100% of your emergency fund goal", condition: "emergency_fund_percentage >= 100" },
  { id: 'b_zero_waste', name: "Zero Waste", emoji: "🎯", type: "epic", description: "Put 100% of windfall toward goals 3 times", condition: "zero_waste_windfalls >= 3" },
  { id: 'b_debt_killer', name: "Debt Killer", emoji: "💸", type: "epic", description: "Use windfall to pay off ALL remaining debt", condition: "windfall_cleared_all_debt" },
  { id: 'b_diversified', name: "Diversified", emoji: "📈", type: "epic", description: "Have 3+ different investment types", condition: "investment_types >= 3" },
  { id: 'b_goal_getter', name: "Goal Getter", emoji: "🎯", type: "epic", description: "Complete your first wealth goal", condition: "wealth_goals_completed >= 1" },
  { id: 'b_net_worth_1k', name: "Net Worth ₵1K", emoji: "🏰", type: "epic", description: "Net worth reaches GH₵1,000", condition: "net_worth >= 1000" },

  // LEGENDARY BADGES (rainbow/diamond border)
  { id: 'b_90_streak', name: "90-Day Streak", emoji: "💎", type: "legendary", description: "Stay under budget for 90 consecutive days", condition: "streak >= 90" },
  { id: 'b_semester_survivor', name: "Semester Survivor", emoji: "🎓", type: "legendary", description: "Consistent use for an entire semester (4 months)", condition: "months_active >= 4" },
  { id: 'b_fin_guru', name: "Financial Guru", emoji: "🧠", type: "legendary", description: "Complete all 10 quiz levels", condition: "quiz_levels >= 10" },
  { id: 'b_windfall_investor', name: "Windfall Investor", emoji: "🏦", type: "legendary", description: "Invest from windfall 3+ times", condition: "windfall_investments >= 3" },
  { id: 'b_net_worth_5k', name: "Net Worth ₵5K", emoji: "👑", type: "legendary", description: "Net worth reaches GH₵5,000", condition: "net_worth >= 5000" },
  { id: 'b_multiple_streams', name: "Multiple Streams", emoji: "💎", type: "legendary", description: "Have income from 3+ different sources", condition: "income_sources >= 3" },
  { id: 'b_fin_champion', name: "Financial Champion", emoji: "🏆", type: "legendary", description: "Reach Level 10", condition: "level >= 10" },
];

export const getBadgesByType = (type: BadgeRarity) => BADGE_DEFINITIONS.filter(b => b.type === type);
export const getBadgeDefinition = (idOrName: string) => BADGE_DEFINITIONS.find(b => b.id === idOrName || b.name === idOrName);
export const getBadgeBorderColor = (type: BadgeRarity) => {
  switch (type) {
    case 'common': return '#9E9E9E';
    case 'rare': return '#C0C0C0';
    case 'epic': return '#FFD700';
    case 'legendary': return '#E040FB';
    default: return '#9E9E9E';
  }
};
