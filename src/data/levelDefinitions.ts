export interface Level {
  level: number;
  title: string;
  emoji: string;
  minXP: number;
  maxXP: number;
}

export const LEVEL_DEFINITIONS: Level[] = [
  { level: 1,  title: "Cedi Beginner",        emoji: "🌱", minXP: 0,     maxXP: 100 },
  { level: 2,  title: "Money Aware",          emoji: "👀", minXP: 100,   maxXP: 300 },
  { level: 3,  title: "Budget Builder",       emoji: "🧱", minXP: 300,   maxXP: 600 },
  { level: 4,  title: "Savings Starter",      emoji: "🌿", minXP: 600,   maxXP: 1000 },
  { level: 5,  title: "Finance Student",      emoji: "📚", minXP: 1000,  maxXP: 1500 },
  { level: 6,  title: "Money Manager",        emoji: "💼", minXP: 1500,  maxXP: 2200 },
  { level: 7,  title: "Wealth Builder",       emoji: "🏗️", minXP: 2200,  maxXP: 3000 },
  { level: 8,  title: "Investment Pro",       emoji: "📈", minXP: 3000,  maxXP: 4000 },
  { level: 9,  title: "Financial Ninja",      emoji: "🥷", minXP: 4000,  maxXP: 5500 },
  { level: 10, title: "Financial Champion",   emoji: "🏆", minXP: 5500,  maxXP: Infinity },
];

export const getLevelForXP = (xp: number): Level => {
  return LEVEL_DEFINITIONS.find(l => xp >= l.minXP && xp < l.maxXP) || LEVEL_DEFINITIONS[LEVEL_DEFINITIONS.length - 1];
};

export const getXPForNextLevel = (currentXP: number): { needed: number, progress: number } => {
  const currentLevel = getLevelForXP(currentXP);
  if (currentLevel.level === 10) return { needed: 0, progress: 1 };
  
  const nextLevel = LEVEL_DEFINITIONS.find(l => l.level === currentLevel.level + 1)!;
  const needed = nextLevel.minXP - currentXP;
  const range = nextLevel.minXP - currentLevel.minXP;
  const progress = (currentXP - currentLevel.minXP) / range;
  
  return { needed, progress };
};

export const getLevelTitle = (level: number): string => {
  const l = LEVEL_DEFINITIONS.find(ld => ld.level === level);
  return l ? l.title : "Cedi Lite";
};
