/**
 * Cedi Wise — Wealth Projection Utility
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 * Math for predicting the future based on current streaks and rates.
 */

import { differenceInMonths, addMonths, format } from 'date-fns';
import { WealthGoal } from '../types';

interface ProjectionResult {
  projectedDate: Date | null;
  monthsRemaining: number | null;
  onTrack: boolean;
  message: string;
}

/**
 * Predicts when a goal will be completed.
 */
export function projectGoalCompletion(
  goal: WealthGoal,
  monthlyProgress: number, // Total current savings rate + growth
): ProjectionResult {
  const remaining = (goal.target_amount || 0) - (goal.current_amount || 0);

  if (remaining <= 0) {
    return {
      projectedDate: new Date(),
      monthsRemaining: 0,
      onTrack: true,
      message: 'Goal completed! 🎉',
    };
  }

  if (monthlyProgress <= 0) {
    return {
      projectedDate: null,
      monthsRemaining: null,
      onTrack: false,
      message: 'Not growing yet. Chale, add some funds!',
    };
  }

  const months = Math.ceil(remaining / monthlyProgress);
  const projectedDate = addMonths(new Date(), months);

  let onTrack = true;
  if (goal.deadline) {
    const deadlineDate = new Date(goal.deadline);
    onTrack = projectedDate <= deadlineDate;
  }

  return {
    projectedDate,
    monthsRemaining: months,
    onTrack,
    message: onTrack 
      ? `Estimated: ${format(projectedDate, 'MMM yyyy')}`
      : `Chale, you're behind. Projected: ${format(projectedDate, 'MMM yyyy')}`,
  };
}

/**
 * Generates an array of future net worth values for charts.
 */
export function projectNetWorthGrowth(
  currentNetWorth: number,
  monthlyGrowthAmount: number,
  months: number = 6
): number[] {
  const points: number[] = [];
  for (let i = 0; i <= months; i++) {
    points.push(currentNetWorth + (monthlyGrowthAmount * i));
  }
  return points;
}
