export interface ProjectionResult {
  month: number;
  date: string;
  currentPathValue: number;
  optimalPathValue: number;
  currentEmergency: number;
  optimalEmergency: number;
  currentInvestment: number;
  optimalInvestment: number;
}

interface ProjectionParams {
  currentBalance: number;
  currentEmergency: number;
  currentInvestment: number;
  monthlyAllowance: number;
  currentSavingsRate: number; // What they actually saved last month (proxy)
  plannedSavingsRate: number; // What they pledged in budget
  investmentReturnRate: number; // Yearly expected % (e.g. 25)
  months: number;
}

/**
 * Calculates financial projections comparing current behavior vs optimal plan.
 */
export function calculateProjection({
  currentBalance,
  currentEmergency,
  currentInvestment,
  monthlyAllowance,
  currentSavingsRate,
  plannedSavingsRate,
  investmentReturnRate,
  months = 12
}: ProjectionParams): ProjectionResult[] {
  const results: ProjectionResult[] = [];
  
  let curTotal = currentBalance + currentEmergency + currentInvestment;
  let optTotal = curTotal;
  
  let curEmergency = currentEmergency;
  let optEmergency = currentEmergency;
  
  let curInvest = currentInvestment;
  let optInvest = currentInvestment;

  const monthlyReturn = (investmentReturnRate / 100) / 12;

  const now = new Date();

  for (let i = 0; i <= months; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    const dateStr = d.toLocaleString('default', { month: 'short', year: '2-digit' });

    results.push({
      month: i,
      date: dateStr,
      currentPathValue: Math.round(curTotal),
      optimalPathValue: Math.round(optTotal),
      currentEmergency: Math.round(curEmergency),
      optimalEmergency: Math.round(optEmergency),
      currentInvestment: Math.round(curInvest),
      optimalInvestment: Math.round(optInvest),
    });

    // Path A: Current Behavior
    // We assume current savings rate is allocated 50/50 between cash/emergency for simplicity
    const curSaved = currentSavingsRate;
    curEmergency += curSaved * 0.5;
    curInvest = (curInvest + (curSaved * 0.5)) * (1 + monthlyReturn * 0.5); // Assume fewer returns on haphazard saving
    curTotal = curEmergency + curInvest;

    // Path B: Optimal Plan
    // Strict adherence to planned savings
    const optSaved = plannedSavingsRate;
    // We assume the user fills emergency to 3x first, then all to investment
    // For this projection, we'll use a standard split: 40% emergency, 60% investment
    optEmergency += optSaved * 0.4;
    optInvest = (optInvest + (optSaved * 0.6)) * (1 + monthlyReturn);
    optTotal = optEmergency + optInvest;
  }

  return results;
}
