/**
 * Cedi Wise — Expense Categories & Income Sources
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 * All expense categories used throughout the app.
 * Designed for Ghanaian university student spending patterns.
 *
 * isNeed = true  → Survival expenses (guilt check is gentler)
 * isNeed = false → Wants (guilt check is stricter)
 *
 * commonAmounts → Pre-filled quick-log buttons so students
 *                 can log expenses in ONE tap without typing
 */

// ─────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────

export interface Category {
  id: string;
  name: string;
  emoji: string;
  color: string;
  /** Pre-set amounts for quick logging (most common GH₵ values) */
  commonAmounts: number[];
  /** true = survival need | false = want (affects guilt check logic) */
  isNeed: boolean;
  /** Short description shown in tooltips */
  description?: string;
}

export interface IncomeSource {
  id: string;
  name: string;
  emoji: string;
  /** Whether this triggers the windfall split flow */
  isWindfall: boolean;
}

// ─────────────────────────────────────────────
// EXPENSE CATEGORIES
// ─────────────────────────────────────────────
/**
 * 14 categories covering the full Ghanaian student budget.
 * 
 * Color logic:
 *  - Green shades = positive/saving behaviors
 *  - Warm/orange = food (neutral, needed)
 *  - Red shades = wants/danger zones
 *  - Blues = essential services
 *  - Gray = catch-all
 */
export const EXPENSE_CATEGORIES: Category[] = [
  {
    id: 'food_out',
    name: 'Food (Eating Out)',
    emoji: '🍚',
    color: '#FF6B35',
    commonAmounts: [5, 8, 10, 15, 20, 25, 30, 35],
    isNeed: true,
    description: 'Waakye, jollof, banku, Papaye, street food',
  },
  {
    id: 'food_cook',
    name: 'Food (Cooking)',
    emoji: '🍳',
    color: '#2ECC71',
    commonAmounts: [5, 10, 15, 20, 25, 30],
    isNeed: true,
    description: 'Groceries, market ingredients, gas/charcoal',
  },
  {
    id: 'transport',
    name: 'Transport',
    emoji: '🚌',
    color: '#3498DB',
    commonAmounts: [2, 3, 5, 10, 15, 20, 30],
    isNeed: true,
    description: 'Trotro, Bolt, Uber, shared taxi',
  },
  {
    id: 'data',
    name: 'Data & Airtime',
    emoji: '📱',
    color: '#9B59B6',
    commonAmounts: [5, 10, 20, 30, 50],
    isNeed: true,
    description: 'MTN, Telecel, AirtelTigo data bundles & airtime',
  },
  {
    id: 'hair_beauty',
    name: 'Hair & Beauty',
    emoji: '💇',
    color: '#E91E63',
    commonAmounts: [20, 50, 80, 100, 150],
    isNeed: false,
    description: 'Braids, natural hair care, barber, skincare',
  },
  {
    id: 'shopping',
    name: 'Clothes & Shopping',
    emoji: '👗',
    color: '#FF9800',
    commonAmounts: [30, 50, 80, 100, 150, 200],
    isNeed: false,
    description: 'Kantamanto, Makola, online shopping, shoes',
  },
  {
    id: 'fun',
    name: 'Going Out / Fun',
    emoji: '🎉',
    color: '#E74C3C',
    commonAmounts: [20, 40, 60, 80, 100],
    isNeed: false,
    description: 'Clubs, movies, dates, events, concerts',
  },
  {
    id: 'school',
    name: 'School Supplies',
    emoji: '📚',
    color: '#00BCD4',
    commonAmounts: [5, 10, 20, 50],
    isNeed: true,
    description: 'Stationery, textbooks, printing, exam fees',
  },
  {
    id: 'health',
    name: 'Health / Medicine',
    emoji: '💊',
    color: '#4CAF50',
    commonAmounts: [10, 20, 40, 60, 80],
    isNeed: true,
    description: 'Pharmacy, clinic, hospital, supplements',
  },
  {
    id: 'tithe',
    name: 'Tithe / Offering',
    emoji: '💒',
    color: '#7E57C2',
    commonAmounts: [10, 20, 25, 50, 100],
    isNeed: false,
    description: 'Church tithe, weekly offering, special giving',
  },
  {
    id: 'savings',
    name: 'Savings / Investment',
    emoji: '💰',
    color: '#2D8A4E',
    commonAmounts: [20, 50, 100],
    isNeed: false,
    description: 'MoMo savings, Susu, T-Bills, fixed deposit',
  },
  {
    id: 'debt',
    name: 'Debt Repayment',
    emoji: '💸',
    color: '#F44336',
    commonAmounts: [20, 50, 80, 100],
    isNeed: true,
    description: 'Paying back friends, family, or loans',
  },
  {
    id: 'gifts',
    name: 'Gifts & Contributions',
    emoji: '🎁',
    color: '#FF7043',
    commonAmounts: [10, 20, 50, 100],
    isNeed: false,
    description: 'Birthday gifts, funerals, outdoorings, donations',
  },
  {
    id: 'other',
    name: 'Other',
    emoji: '🔧',
    color: '#78909C',
    commonAmounts: [5, 10, 20, 50],
    isNeed: false,
    description: 'Anything that doesn\'t fit above',
  },
];

// ─────────────────────────────────────────────
// INCOME SOURCES
// ─────────────────────────────────────────────
/**
 * Used in the Windfall flow and Income Log.
 * 
 * isWindfall = true → triggers the Smart Split screen
 * isWindfall = false → regular income, goes straight to budget
 *
 * Every windfall should be discussed with AI before spending.
 * This prevents the "GH₵200 gone in 2 hours" problem.
 */
export const INCOME_SOURCES: IncomeSource[] = [
  {
    id: 'parent_family',
    name: 'Parents / Family',
    emoji: '👩‍👦',
    isWindfall: false, // Regular monthly allowance
  },
  {
    id: 'debt_repaid',
    name: 'Debt Repaid to Me',
    emoji: '💸',
    isWindfall: true, // Unexpected money back — needs a plan
  },
  {
    id: 'birthday',
    name: 'Birthday Money',
    emoji: '🎂',
    isWindfall: true, // Celebrate + save
  },
  {
    id: 'competition',
    name: 'Competition / Prize',
    emoji: '🏆',
    isWindfall: true, // Don't flex spend it all!
  },
  {
    id: 'side_hustle',
    name: 'Side Hustle',
    emoji: '💼',
    isWindfall: false, // Track in Business section
  },
  {
    id: 'investment_return',
    name: 'Investment Return',
    emoji: '💰',
    isWindfall: false, // Already planned for
  },
  {
    id: 'church',
    name: 'Church / Blessing',
    emoji: '🙏',
    isWindfall: true, // Unexpected — split wisely
  },
  {
    id: 'scholarship',
    name: 'Scholarship / Grant',
    emoji: '🎓',
    isWindfall: true, // Large amount — needs full split plan
  },
  {
    id: 'other_gift',
    name: 'Gift from Someone',
    emoji: '🎁',
    isWindfall: true,
  },
  {
    id: 'other',
    name: 'Other Income',
    emoji: '❓',
    isWindfall: false,
  },
];

// ─────────────────────────────────────────────
// HELPER FUNCTIONS
// ─────────────────────────────────────────────

/**
 * Get a category object by its ID string.
 *
 * @example
 * const cat = getCategoryById('food_out');
 * // → { id: 'food_out', name: 'Food (Eating Out)', emoji: '🍚', ... }
 */
export function getCategoryById(id: string): Category | undefined {
  return EXPENSE_CATEGORIES.find((cat) => cat.id === id);
}

/**
 * Get just the emoji for a category by ID.
 * Falls back to '🔧' (Other) if not found.
 *
 * @example
 * getCategoryEmoji('transport') // → '🚌'
 * getCategoryEmoji('unknown')   // → '🔧'
 */
export function getCategoryEmoji(id: string): string {
  return getCategoryById(id)?.emoji ?? '🔧';
}

/**
 * Get just the color hex for a category by ID.
 * Falls back to gray if not found.
 *
 * @example
 * getCategoryColor('data') // → '#9B59B6'
 */
export function getCategoryColor(id: string): string {
  return getCategoryById(id)?.color ?? '#78909C';
}

/**
 * Get just the display name for a category by ID.
 *
 * @example
 * getCategoryName('hair_beauty') // → 'Hair & Beauty'
 */
export function getCategoryName(id: string): string {
  return getCategoryById(id)?.name ?? 'Other';
}

/**
 * Get whether a category is a need or a want.
 * Used to adjust guilt check tone — needs get gentler treatment.
 *
 * @example
 * isCategoryNeed('transport') // → true  (need — be gentle)
 * isCategoryNeed('fun')       // → false (want — be direct)
 */
export function isCategoryNeed(id: string): boolean {
  return getCategoryById(id)?.isNeed ?? false;
}

/**
 * Get only the "needs" categories.
 * Used in survival mode to show essential spending only.
 */
export function getNeedCategories(): Category[] {
  return EXPENSE_CATEGORIES.filter((cat) => cat.isNeed);
}

/**
 * Get only the "wants" categories.
 * Used in guilt check trigger logic.
 */
export function getWantCategories(): Category[] {
  return EXPENSE_CATEGORIES.filter((cat) => !cat.isNeed);
}

/**
 * Get an income source by ID.
 *
 * @example
 * getIncomeSourceById('birthday')
 * // → { id: 'birthday', name: 'Birthday Money', emoji: '🎂', isWindfall: true }
 */
export function getIncomeSourceById(id: string): IncomeSource | undefined {
  return INCOME_SOURCES.find((source) => source.id === id);
}

/**
 * Get all windfall income sources.
 * These trigger the Smart Split screen.
 */
export function getWindfallSources(): IncomeSource[] {
  return INCOME_SOURCES.filter((source) => source.isWindfall);
}

/**
 * Returns a pastel/transparent version of a category color.
 * Used for category tag backgrounds (pill backgrounds at 15% opacity).
 *
 * @example
 * getCategoryBgColor('fun')
 * // → 'rgba(231, 76, 60, 0.15)'
 */
export function getCategoryBgColor(id: string): string {
  const color = getCategoryColor(id);
  // Convert hex to rgba with 15% opacity
  const hex = color.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, 0.15)`;
}