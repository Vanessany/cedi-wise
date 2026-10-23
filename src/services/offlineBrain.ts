import { UserContext } from './aiService';

export function getOfflineSmartAdvice(userContext: UserContext, intent?: string, userMessage?: string): string {
  const name = userContext.name || 'Friend';
  const dailyLeft = Math.max(0, userContext.dailyRemaining);
  const monthLeft = Math.max(0, userContext.monthRemaining);
  const daysLeft = Math.max(1, userContext.daysRemaining);
  const debt = userContext.totalDebt || 0;
  const emergency = userContext.emergencyFund || 0;
  const p = userContext.personality || 'coach_esi';
  const customName = userContext.customAdvisorName || 'Mentor';

  const intro = p === 'auntie_akosua' 
    ? `Listen to Auntie Akosua, ${name}:` 
    : p === 'ama' 
    ? `Chale ${name}, your bestie Ama here!` 
    : p === 'custom'
    ? `${customName} here with you, ${name}:`
    : `Coach Esi here, ${name}. Let's look at your numbers:`;

  const lowerQuery = (userMessage || '').toLowerCase();
  const matchedIntent = intent || detectIntent(lowerQuery);

  switch (matchedIntent) {
    case 'campus_business':
      return `${intro}
💼 **Campus Business Rule #1: Never eat your seed capital!**
If you have even GH₵50 to GH₵100, here are 3 low-risk hostel businesses:
1. **Hostel Snack/Drink Packs:** Buy a pack of bottled water and biscuits from the market at wholesale; resell to hostel mates during study nights.
2. **Kantamanto Thrift Tops:** Curate 5-10 neat tops, wash, iron, and post on WhatsApp status for a GH₵15-20 profit per piece.
3. **Campus Delivery/Errands:** Help busy students buy food or run market errands for a GH₵5-10 delivery fee.

Rule: Always keep your cost in one MoMo pocket and only spend the net profit. What idea would fit your schedule best?`;

    case 'investment_advice':
    case 'wealth_plan':
      return `${intro}
📈 **Smart Investing in Ghana (Offline Guide):**
1. **91-Day Treasury Bills:** Dial \`*170#\` > Financial Services > Pensions & Investments. You can lock as little as GH₵50 for guaranteed ~28% per annum Bank of Ghana-backed returns!
2. **MTN Ghana Shares (GSE: MTNGH):** You buy MTN Ghana shares through licensed Ghana Stock Exchange brokers (like IC Securities \`*422*400#\` or Databank). They pay cash dividends straight into your MTN MoMo wallet! (Note: MTN shares are not on Bamboo).
3. **Global US Stocks (Bamboo):** If you want to own US companies like Apple or S&P 500, Bamboo in Ghana requires a minimum deposit of **$10** (approx. GH₵150).

Rule: If you need the money in 30 days, do NOT buy stocks. Use a 91-Day T-bill or a savings fund instead! Which one are you thinking of?`;

    case 'debt_rescue':
      return `${intro}
🛡️ **Debt Rescue Plan (XTRACASH / Micro-loans):**
You currently have **GH₵${debt}** in recorded debt.
1. **Freeze New Borrowing:** Do not take a second loan to pay the first — interest multiplies fast!
2. **Micro-Payments:** Split the GH₵${debt} into 3 small payments right after your allowance or income arrives.
3. **Protect Food Money:** Never use your last food pesewas to clear debt completely. Keep at least GH₵15 for daily survival.

Let's clear this step-by-step so you can breathe easily. How much can you put toward it this week?`;

    case 'meal_suggestion':
      return `${intro}
🍳 **Campus Meals Under GH₵15:**
1. **Waakye with Egg & Wele:** A hearty local breakfast spot usually gives waakye + egg for GH₵12-15 that keeps you full until afternoon.
2. **Hostel Jollof/Rice & Stew:** Cooking a 2-cup batch of rice with canned mackerel and pepper sauce in the hostel costs ~GH₵12 per meal and lasts 2 days!
3. **Power Gari Soakings:** Gari, roasted groundnuts, milk powder, and ice water — costs under GH₵8 and saves emergency money.

Cooking in the hostel just 3 days a week saves you over GH₵60 every month! Want to try a batch cooking plan?`;

    case 'pressure_script':
      return `${intro}
🛡️ **How to Say "No" to Friends Politely:**
When campus friends invite you out and your budget is tight:
- *"Chale, my allowance for this week is already locked into school projects. Count me in next time!"*
- *"I'm on a strict savings sprint for my goal this month, but let's chill in the hostel later!"*
Real friends will always respect your financial boundaries. Never go broke trying to look rich on campus!`;

    case 'expense_analysis':
    case 'pacing':
    default:
      if (debt > 0 && debt > monthLeft * 0.4) {
        return `${intro}
⚠️ **Urgent Reality Check:**
You have **GH₵${monthLeft}** left for the next ${daysLeft} days, but you owe **GH₵${debt}** in debt.
That debt represents a large portion of your remaining cash.
Let's pause all non-essential spending (no clubbing, no takeout deliveries) until your debt is cleared. Your safe daily pace right now is **GH₵${(monthLeft / daysLeft).toFixed(1)}/day**. What expense can we trim today?`;
      }

      if (dailyLeft <= 5) {
        return `${intro}
🚨 **Tight Day Alert:**
You only have **GH₵${dailyLeft.toFixed(2)}** left for today. 
Keep your wallet closed for the rest of the evening! Drink water, eat what is in the hostel, and reset tomorrow with your fresh daily allowance of **GH₵${userContext.dailyBudget}**. What are your dinner plans tonight?`;
      }

      return `${intro}
📊 **Your Live Financial Health:**
- Daily Remaining Today: **GH₵${dailyLeft.toFixed(2)}**
- Safe Daily Pacing: **GH₵${(monthLeft / daysLeft).toFixed(1)}/day** across the next ${daysLeft} days
- Emergency Cushion: **GH₵${emergency.toFixed(2)}**
- Active Debt: **GH₵${debt.toFixed(2)}**

Stay within **GH₵${(monthLeft / daysLeft).toFixed(1)}** every day and your cash will comfortably reach the end of the month. How are you feeling about your spending today?`;
  }
}

function detectIntent(text: string): string {
  if (text.includes('business') || text.includes('hustle') || text.includes('sell') || text.includes('capital')) return 'campus_business';
  if (text.includes('invest') || text.includes('t-bill') || text.includes('shares') || text.includes('bamboo') || text.includes('treasury')) return 'investment_advice';
  if (text.includes('debt') || text.includes('loan') || text.includes('xtracash') || text.includes('fido') || text.includes('owe')) return 'debt_rescue';
  if (text.includes('food') || text.includes('meal') || text.includes('eat') || text.includes('chop') || text.includes('waakye')) return 'meal_suggestion';
  if (text.includes('peer') || text.includes('party') || text.includes('friend') || text.includes('pressure') || text.includes('say no')) return 'pressure_script';
  return 'pacing';
}
