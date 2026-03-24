export interface GradeBreakdown {
  category: string;
  points: number;
  maxPoints: number;
  emoji: string;
  message?: string;
}

export interface MonthGradeInput {
  newDebtsCount: number;
  titheWeeksCount: number;
  hasTithesEnabled: boolean;
  emergencyDepositsCount: number;
  investmentDepositsCount: number;
  daysUnderBudget: number;
  daysLogged: number;
  challengeCompleted: boolean;
  cookingRatio?: number; // 0 to 1
}

export interface GradeResult {
  totalPoints: number;
  grade: string;
  gradeEmoji: string;
  breakdown: GradeBreakdown[];
  message: string;
  improvements: string[];
}

export const calculateMonthGrade = (data: MonthGradeInput): GradeResult => {
  const breakdown: GradeBreakdown[] = [];
  let totalPoints = 0;

  // 1. NO BORROWING (20 pts)
  let borrowPts = 0;
  if (data.newDebtsCount === 0) borrowPts = 20;
  else if (data.newDebtsCount <= 2) borrowPts = 10;
  breakdown.push({ 
    category: "No Borrowing", 
    points: borrowPts, 
    maxPoints: 20, 
    emoji: "🛡️",
    message: borrowPts === 20 ? "Zero new debts! Perfect discipline." : "A few new debts recorded."
  });
  totalPoints += borrowPts;

  // 2. TITHE CONSISTENCY (10 pts)
  let tithePts = 10;
  if (data.hasTithesEnabled) {
    if (data.titheWeeksCount >= 4) tithePts = 10;
    else if (data.titheWeeksCount === 3) tithePts = 7;
    else if (data.titheWeeksCount === 2) tithePts = 4;
    else tithePts = 0;
  }
  breakdown.push({ 
    category: "Tithe Consistency", 
    points: tithePts, 
    maxPoints: 10, 
    emoji: "🙏",
    message: tithePts === 10 ? "Consistent tithing! Well done." : `Tithed ${data.titheWeeksCount}/4 weeks.`
  });
  totalPoints += tithePts;

  // 3. EMERGENCY FUND (10 pts)
  const emerPts = data.emergencyDepositsCount > 0 ? 10 : 0;
  breakdown.push({ category: "Emergency Fund", points: emerPts, maxPoints: 10, emoji: "🏥" });
  totalPoints += emerPts;

  // 4. INVESTMENT (10 pts)
  const investPts = data.investmentDepositsCount > 0 ? 10 : 0;
  breakdown.push({ category: "Investment", points: investPts, maxPoints: 10, emoji: "📈" });
  totalPoints += investPts;

  // 5. DAYS UNDER BUDGET (25 pts)
  let budgetPts = 0;
  if (data.daysUnderBudget >= 25) budgetPts = 25;
  else if (data.daysUnderBudget >= 20) budgetPts = 20;
  else if (data.daysUnderBudget >= 15) budgetPts = 15;
  else if (data.daysUnderBudget >= 10) budgetPts = 10;
  else if (data.daysUnderBudget >= 5) budgetPts = 5;
  breakdown.push({ category: "Days Under Budget", points: budgetPts, maxPoints: 25, emoji: "🟢" });
  totalPoints += budgetPts;

  // 6. DAILY LOGGING (10 pts)
  let logPts = 0;
  if (data.daysLogged >= 25) logPts = 10;
  else if (data.daysLogged >= 20) logPts = 7;
  else if (data.daysLogged >= 15) logPts = 4;
  breakdown.push({ category: "Daily Logging", points: logPts, maxPoints: 10, emoji: "📝" });
  totalPoints += logPts;

  // 7. CHALLENGE COMPLETION (10 pts)
  const challengePts = data.challengeCompleted ? 10 : 0;
  breakdown.push({ category: "Challenges", points: challengePts, maxPoints: 10, emoji: "🏆" });
  totalPoints += challengePts;

  // 8. COOKING RATIO (5 pts)
  let cookPts = 3; // benefit of doubt
  if (data.cookingRatio !== undefined) {
    if (data.cookingRatio >= 0.6) cookPts = 5;
    else if (data.cookingRatio >= 0.4) cookPts = 3;
    else cookPts = 0;
  }
  breakdown.push({ category: "Cooking Ratio", points: cookPts, maxPoints: 5, emoji: "🍳" });
  totalPoints += cookPts;

  // Final Grade Result
  let grade = "F";
  let gradeEmoji = "💀";
  let message = "Tough month. Tomorrow is a new start.";
  
  if (totalPoints >= 95) { grade = "A+"; gradeEmoji = "👑"; message = "Financial Champion! Legendary month!"; }
  else if (totalPoints >= 90) { grade = "A"; gradeEmoji = "🌟"; message = "Outstanding! You're crushing it!"; }
  else if (totalPoints >= 85) { grade = "A-"; gradeEmoji = "⭐"; message = "Excellent work! Almost perfect!"; }
  else if (totalPoints >= 80) { grade = "B+"; gradeEmoji = "✅"; message = "Great month! Keep this up!"; }
  else if (totalPoints >= 75) { grade = "B"; gradeEmoji = "✅"; message = "Good month. Room to grow."; }
  else if (totalPoints >= 70) { grade = "B-"; gradeEmoji = "🟡"; message = "Decent. Let's push harder."; }
  else if (totalPoints >= 65) { grade = "C+"; gradeEmoji = "🟡"; message = "Average. You can do better."; }
  else if (totalPoints >= 60) { grade = "C"; gradeEmoji = "⚠️"; message = "Below average. Time to focus."; }
  else if (totalPoints >= 50) { grade = "D"; gradeEmoji = "🔴"; message = "Struggling. Let's make a plan."; }

  const improvements: string[] = [];
  if (borrowPts < 20) improvements.push("Try to avoid taking any new debts next month.");
  if (tithePts < 10) improvements.push("Set a Sunday reminder to stay consistent with tithes.");
  if (emerPts === 0) improvements.push("Make at least one small deposit to your emergency fund.");
  if (budgetPts < 20) improvements.push("Try to stay under your daily budget for at least 20 days.");
  if (logPts < 10) improvements.push("Log every single expense, even small ones, to improve accuracy.");

  return {
    totalPoints,
    grade,
    gradeEmoji,
    breakdown,
    message,
    improvements
  };
};
