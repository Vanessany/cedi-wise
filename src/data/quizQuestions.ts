/**
 * Cedi Wise — Quiz Questions Data
 * 10 Levels (5 questions each) = 50 total questions
 * Student & Ghana focused.
 */

export interface QuizQuestion {
  id: string;
  level: number;
  question: string;
  options: {
    A: string;
    B: string;
    C: string;
    D: string;
  };
  correctAnswer: 'A' | 'B' | 'C' | 'D';
  explanation: string;
}

export const QUIZ_LEVELS = [
  { level: 1, title: 'Money Basics', emoji: '🌱' },
  { level: 2, title: 'Saving 101', emoji: '💰' },
  { level: 3, title: 'Budget Like a Pro', emoji: '📊' },
  { level: 4, title: 'Debt Awareness', emoji: '💳' },
  { level: 5, title: 'Investing Basics', emoji: '📈' },
  { level: 6, title: 'Insurance & Protection', emoji: '🛡️' },
  { level: 7, title: 'Side Hustle Finance', emoji: '💼' },
  { level: 8, title: 'Banking Essentials', emoji: '🏦' },
  { level: 9, title: 'Ghana Economy', emoji: '🌍' },
  { level: 10, title: 'Wealth Building', emoji: '👑' },
  { level: 11, title: 'Stocks 101', emoji: '📈' },
  { level: 12, title: 'Advanced Stocks', emoji: '💎' },
  { level: 13, title: 'Global Investing', emoji: '🌐' },
];

export const ALL_QUESTIONS: QuizQuestion[] = [
  // LEVEL 1
  {
    id: `q1-1`, level: 1,
    question: `Which of the following is considered a NEED, not a WANT?`,
    options: { A: `A new iPhone case`, B: `Food for the week`, C: `Movie tickets for Friday`, D: `Designer clothes` },
    correctAnswer: 'B',
    explanation: `Food is essential for survival and academic focus. Everything else can wait when money is tight.`
  },
  {
    id: `q1-2`, level: 1,
    question: `You have GH₵100 left and 10 days until your allowance arrives. How much can you safely spend per day?`,
    options: { A: `GH₵20`, B: `GH₵10`, C: `GH₵15`, D: `GH₵5` },
    correctAnswer: 'B',
    explanation: `GH₵100 ÷ 10 days = GH₵10/day. Taking your total balance and dividing by the days left is a basic pacing strategy.`
  },
  {
    id: `q1-3`, level: 1,
    question: `What is the core purpose of a budget?`,
    options: { A: `To stop you from having fun`, B: `To track every single pesewa automatically`, C: `To tell your money where to go instead of wondering where it went`, D: `To make you rich instantly` },
    correctAnswer: 'C',
    explanation: `A budget is simply a proactive plan for your money, ensuring your priorities are funded.`
  },
  {
    id: `q1-4`, level: 1,
    question: `Your friend asks for GH₵50 to buy a ticket to a concert. You only have GH₵60 left for the week. What should you do?`,
    options: { A: `Lend them GH₵50 and starve`, B: `Politely decline because a concert is a "want" and your food is a "need"`, C: `Borrow from someone else to lend to them`, D: `Lend them GH₵30` },
    correctAnswer: 'B',
    explanation: `Never compromise your basic needs to fund someone else's wants.`
  },
  {
    id: `q1-5`, level: 1,
    question: `Which habit will most likely drain a student's allowance fastest in Ghana?`,
    options: { A: `Buying textbooks`, B: `Daily Bolt/Uber rides when trotros are available`, C: `Cooking at home`, D: `Using campus WiFi` },
    correctAnswer: 'B',
    explanation: `Daily ride-hailing app usage is a silent budget killer. A GH₵20 ride twice a day equals GH₵1200 a month!`
  },

  // LEVEL 2
  {
    id: `q2-1`, level: 2,
    question: `What is the primary purpose of an Emergency Fund?`,
    options: { A: `To buy the new iPhone when it drops`, B: `To cover unexpected, urgent expenses without taking a loan`, C: `To pay for Friday night clubbing`, D: `To invest in high-risk stocks` },
    correctAnswer: 'B',
    explanation: `An emergency fund acts as a financial shock absorber for real crises like medical bills or device repairs.`
  },
  {
    id: `q2-2`, level: 2,
    question: `How much of your monthly allowance is a good baseline target to save?`,
    options: { A: `1%`, B: `10% - 20%`, C: `80%`, D: `None, just spend it all` },
    correctAnswer: 'B',
    explanation: `Saving 10% to 20% consistently builds a strong foundation. (e.g. 50/30/20 rule).`
  },
  {
    id: `q2-3`, level: 2,
    question: `Which is an example of "Pay Yourself First"?`,
    options: { A: `Buying new sneakers on allowance day`, B: `Sending money to friends first`, C: `Moving 10% into savings the moment your allowance arrives`, D: `Paying back debt instantly` },
    correctAnswer: 'C',
    explanation: `'Paying yourself first' means treating your savings/investments as the most important bill of the month, done immediately.`
  },
  {
    id: `q2-4`, level: 2,
    question: `If you save GH₵5 every day for a 16-week semester, how much will you have saved?`,
    options: { A: `GH₵280`, B: `GH₵560`, C: `GH₵160`, D: `GH₵400` },
    correctAnswer: 'B',
    explanation: `GH₵5 × 7 days = GH₵35/week. GH₵35 × 16 weeks = GH₵560! Small daily drops make a mighty ocean.`
  },
  {
    id: `q2-5`, level: 2,
    question: `What is Compound Interest?`,
    options: { A: `A penalty from the bank`, B: `Interest earned on both the original money and the interest it has already accumulated`, C: `When interest rates drop`, D: `The fee charged on mobile money` },
    correctAnswer: 'B',
    explanation: `Compound interest is "interest on interest", making your money grow exponentially over time.`
  },

  // LEVEL 3
  {
    id: `q3-1`, level: 3,
    question: `What does the 50/30/20 budgeting rule stand for?`,
    options: { A: `50% Food, 30% Transport, 20% Airtime`, B: `50% Wants, 30% Needs, 20% Savings`, C: `50% Needs, 30% Wants, 20% Savings & Debt`, D: `50% Savings, 30% Needs, 20% Wants` },
    correctAnswer: 'C',
    explanation: `The classic rule suggests half for necessities (50%), a chunk for fun (30%), and the rest for future security (20%).`
  },
  {
    id: `q3-2`, level: 3,
    question: `What is the "Envelope System" of budgeting?`,
    options: { A: `Putting cash gifts in envelopes`, B: `Dividing cash into physical or digital wallets labeled for specific categories (e.g., Food, Transport)`, C: `Mailing money to your bank`, D: `A scam` },
    correctAnswer: 'B',
    explanation: `The envelope method forces discipline by keeping categories strictly separated.`
  },
  {
    id: `q3-3`, level: 3,
    question: `You have GH₵50 allocated for transport this week, but you used it to buy pizza. What budgeting concept did you violate?`,
    options: { A: `Inflation`, B: `Opportunity Cost`, C: `Category Discipline`, D: `Compound Interest` },
    correctAnswer: 'C',
    explanation: `Stealing from one budget category to fund another defeats the entire purpose of having a budget.`
  },
  {
    id: `q3-4`, level: 3,
    question: `Why should you track your smaller expenses (like buying a water sachet or FanIce)?`,
    options: { A: `You shouldn't, they are too small`, B: `Because small expenses add up quickly and cause "leaks" in your budget`, C: `Because the bank requires it`, D: `To make yourself feel guilty` },
    correctAnswer: 'B',
    explanation: `A GH₵5 daily leak equals GH₵1825 a year! Tracking everything reveals where your money is quietly disappearing.`
  },
  {
    id: `q3-5`, level: 3,
    question: `Your budget failed this month because you ran out of money. What is the best immediate response?`,
    options: { A: `Give up on budgeting entirely`, B: `Review what went wrong, adjust categories, and try again next month`, C: `Take a loan to cover the gap`, D: `Blame the economy` },
    correctAnswer: 'B',
    explanation: `Budgets are flexible plans. If they fail, adjust them realistically and keep going. Iteration is key.`
  },

  // LEVEL 4
  {
    id: `q4-1`, level: 4,
    question: `Which of the following is considered "Good Debt"?`,
    options: { A: `Borrowing to buy a flat-screen TV`, B: `Borrowing to pay a clubbing bill`, C: `A student loan that helps you graduate and secure a high-paying job`, D: `Taking a quick loan to buy designer shoes` },
    correctAnswer: 'C',
    explanation: `Good debt is borrowing to acquire an asset or education that increases your future earning power.`
  },
  {
    id: `q4-2`, level: 4,
    question: `It is common for quick-loan apps to charge 5% interest per month. What is the equivalent annual interest rate?`,
    options: { A: `5%`, B: `12%`, C: `30%`, D: `60%` },
    correctAnswer: 'D',
    explanation: `5% per month × 12 months = 60% per year. These loans are extremely expensive traps due to compounding.`
  },
  {
    id: `q4-3`, level: 4,
    question: `You owe a friend GH₵50 and owe a quick-loan app GH₵100 (which is charging 5% per month). You get GH₵100. What is the smartest move?`,
    options: { A: `Pay the friend everything, ignore the app`, B: `Spend it on food`, C: `Pay the quick-loan app first because the high interest is compounding`, D: `Pay half to each` },
    correctAnswer: 'C',
    explanation: `Mathematically, always clear high-interest debt first before it multiplies out of control.`
  },
  {
    id: `q4-4`, level: 4,
    question: `What happens to your credit score if you continuously default on mobile money loans in Ghana?`,
    options: { A: `Nothing happens`, B: `Your limit increases`, C: `You get blacklisted from borrowing across formal financial institutions`, D: `They delete your account` },
    correctAnswer: 'C',
    explanation: `Ghana uses a centralized credit reference bureau. Defaulting will damage your reputation with banks, telecoms, and employers.`
  },
  {
    id: `q4-5`, level: 4,
    question: `What is the "Debt Snowball" method?`,
    options: { A: `Ignoring debts until they go away`, B: `Taking new loans to pay old ones`, C: `Paying off debts from smallest balance to largest to build psychological momentum`, D: `Only paying interest` },
    correctAnswer: 'C',
    explanation: `Clearing small debts first provides a psychological win, keeping you motivated to attack the larger ones.`
  },

  // LEVEL 5
  {
    id: `q5-1`, level: 5,
    question: `A 91-day Treasury Bill is currently at a 28% rate. If you invest GH₵200, roughly how much do you get back at maturity?`,
    options: { A: `GH₵256`, B: `GH₵214`, C: `GH₵228`, D: `GH₵200` },
    correctAnswer: 'B',
    explanation: `Rates are given per annum (per year). 28% annual ÷ 4 quarters = 7% per quarter. 7% of 200 is 14. You get ~GH₵214.`
  },
  {
    id: `q5-2`, level: 5,
    question: `Which investment has the LOWEST risk in Ghana?`,
    options: { A: `Cryptocurrency`, B: `Side business`, C: `Government Treasury Bills`, D: `Forex trading` },
    correctAnswer: 'C',
    explanation: `T-Bills are backed by the Government of Ghana. It is essentially guaranteed, making it the lowest risk.`
  },
  {
    id: `q5-3`, level: 5,
    question: `What is the relationship between Risk and Return in investing?`,
    options: { A: `High risk usually offers the potential for high return`, B: `Low risk always gives high returns`, C: `Risk doesn't matter`, D: `Returns are guaranteed in every investment` },
    correctAnswer: 'A',
    explanation: `To get a higher return (like crypto or startups), you must take on a higher risk of losing your money.`
  },
  {
    id: `q5-4`, level: 5,
    question: `An online scheme promises to "double your money" every 30 days guaranteed. What is this most likely?`,
    options: { A: `A great bank product`, B: `A Ponzi scheme or scam`, C: `A standard mutual fund`, D: `Government bonds` },
    correctAnswer: 'B',
    explanation: `No legitimate financial instrument doubles your money in 30 days with zero risk. If it sounds too good to be true, it's a scam.`
  },
  {
    id: `q5-5`, level: 5,
    question: `What is Diversification?`,
    options: { A: `Putting all your money in one stock`, B: `Spending your money at different places`, C: `Spreading your investments across different assets to lower risk`, D: `Using different bank accounts for spending` },
    correctAnswer: 'C',
    explanation: `"Don't put all your eggs in one basket." If one investment performs poorly, the others can balance it out.`
  },

  // LEVEL 6
  {
    id: `q6-1`, level: 6,
    question: `What does NHIS (National Health Insurance Scheme) primarily cover for students?`,
    options: { A: `Free laptops`, B: `Cosmetic surgery`, C: `Basic healthcare, malaria treatment, and consultation at public hospitals`, D: `Transport to the hospital` },
    correctAnswer: 'C',
    explanation: `NHIS covers majority of basic healthcare needs at public facilities, significantly reducing out-of-pocket medical bills.`
  },
  {
    id: `q6-2`, level: 6,
    question: `Why is having medical insurance critical for your finances?`,
    options: { A: `It makes you immune to disease`, B: `Because a sudden severe illness can instantly wipe out years of savings`, C: `It pays you a salary when sick`, D: `It is illegal not to have it` },
    correctAnswer: 'B',
    explanation: `Medical emergencies are one of the leading causes of sudden bankruptcy or severe debt. Insurance limits your loss.`
  },
  {
    id: `q6-3`, level: 6,
    question: `What is an insurance "Premium"?`,
    options: { A: `The money the insurance company pays you`, B: `The VIP level of care in a hospital`, C: `The regular amount you pay to keep the insurance policy active`, D: `The tax on medicine` },
    correctAnswer: 'C',
    explanation: `You pay a small premium regularly so the insurer covers the massive bill if an emergency happens.`
  },
  {
    id: `q6-4`, level: 6,
    question: `What does device/gadget insurance protect you against?`,
    options: { A: `Software updates failing`, B: `Theft or accidental physical damage to your phone/laptop`, C: `Running out of data`, D: `Getting a virus` },
    correctAnswer: 'B',
    explanation: `For students, a laptop is an essential asset. Gadget insurance or extended warranties cover physical breakage or theft.`
  },
  {
    id: `q6-5`, level: 6,
    question: `Is it financially wiser to rely solely on "God will provide" instead of buying insurance for a known risk?`,
    options: { A: `Yes, insurance shows a lack of faith`, B: `No, insurance is a strategic tool for risk management that complements faith`, C: `Yes, because nothing bad will ever happen`, D: `Yes, because insurance is a scam` },
    correctAnswer: 'B',
    explanation: `Wisdom involves preparation. Insurance is a practical financial tool used universally to mitigate against catastrophic loss.`
  },

  // LEVEL 7
  {
    id: `q7-1`, level: 7,
    question: `You sell customized t-shirts. They cost you GH₵40 to make, and you sell them for GH₵60. What is your Profit Margin per shirt?`,
    options: { A: `GH₵100`, B: `GH₵20`, C: `GH₵60`, D: `GH₵40` },
    correctAnswer: 'B',
    explanation: `Revenue (60) - Cost of Goods (40) = GH₵20 pure profit.`
  },
  {
    id: `q7-2`, level: 7,
    question: `What is the most common mistake student entrepreneurs make?`,
    options: { A: `Working too hard`, B: `Mixing business money with personal chop-money`, C: `Marketing on WhatsApp status`, D: `Underpricing their friends` },
    correctAnswer: 'B',
    explanation: `Mixing funds leads to "eating your capital". Always keep a separate MoMo or bank account strictly for business.`
  },
  {
    id: `q7-3`, level: 7,
    question: `If you make GH₵300 profit this month from your hustle, what is best practice for business growth?`,
    options: { A: `Spend it all on a weekend trip`, B: `Lend it to a friend`, C: `Take a small salary (e.g., GH₵100) and reinvest the rest (GH₵200) into tools or stock`, D: `Keep the prices the same forever` },
    correctAnswer: 'C',
    explanation: `Reinvesting profit is how businesses scale from a small hustle into a major enterprise.`
  },
  {
    id: `q7-4`, level: 7,
    question: `What represents an "Overhead Cost" for a student doing a graphics design hustle?`,
    options: { A: `The cost of printing one specific flyer`, B: `The monthly internet data subscription needed to run the business`, C: `Buying a pizza for lunch`, D: `The delivery fee for an order` },
    correctAnswer: 'B',
    explanation: `Overhead costs are ongoing expenses you must pay constantly to keep the business running, regardless of how many sales you make.`
  },
  {
    id: `q7-5`, level: 7,
    question: `A classmate wants your service but asks for a "schoolmate discount" that leaves you with zero profit. You should:`,
    options: { A: `Do it to keep the friendship`, B: `Politely explain your costs and stand firm on a price that gives you a fair profit`, C: `Do a terrible job to punish them`, D: `Block them` },
    correctAnswer: 'B',
    explanation: `A business requires profit to survive. True friends support your business by paying fair value.`
  },

  // LEVEL 8
  {
    id: `q8-1`, level: 8,
    question: `What is the main advantage of a Savings Account over keeping cash under your mattress?`,
    options: { A: `The money changes color`, B: `It earns interest and is protected against theft`, C: `It allows you to spend faster`, D: `It charges you high fees` },
    correctAnswer: 'B',
    explanation: `Banks pay you a small interest rate for holding your money, and they provide physical and digital security.`
  },
  {
    id: `q8-2`, level: 8,
    question: `If you transfer GH₵500 from your bank account to another bank account in Ghana, what system makes it happen instantly?`,
    options: { A: `GHIPSS (Ghana Interbank Payment and Settlement Systems)`, B: `Interpol`, C: `The World Bank`, D: `Trotro delivery` },
    correctAnswer: 'A',
    explanation: `GHIPSS manages the infrastructure (like GhIPSS Instant Pay - GIP) that allows interbank transfers in Ghana to settle immediately.`
  },
  {
    id: `q8-3`, level: 8,
    question: `What does the E-Levy tax apply to?`,
    options: { A: `Cash withdrawals from ATMs`, B: `Electronic transfers above a certain threshold (e.g., MoMo to MoMo)`, C: `Buying airtime`, D: `Paying taxes` },
    correctAnswer: 'B',
    explanation: `E-Levy is applied to electronic money transfers, though exact exemptions govern daily limits and merchant payments.`
  },
  {
    id: `q8-4`, level: 8,
    question: `Why is it important to check your bank and MoMo statements regularly?`,
    options: { A: `Just to admire the numbers`, B: `To spot hidden charges, unauthorized subscriptions, or fraudulent transactions`, C: `To impress the teller`, D: `To increase your balance` },
    correctAnswer: 'B',
    explanation: `You are the final auditor of your money. Many students lose money to silent auto-renewal subscriptions or network fee errors.`
  },
  {
    id: `q8-5`, level: 8,
    question: `Someone calls claiming to be from MTN and asks for your MoMo PIN to "upgrade your account". You should:`,
    options: { A: `Give them the PIN quickly`, B: `Tell them the PIN but ask nicely not to steal`, C: `Hang up immediately. No telecom will ever ask for your PIN.`, D: `Change your PIN to 1234 for them` },
    correctAnswer: 'C',
    explanation: `Your PIN is your signature. Telecom staff do not need your PIN to resolve system issues. This is always a scam.`
  },

  // LEVEL 9
  {
    id: `q9-1`, level: 9,
    question: `Inflation in Ghana is reported at 25%. What does this generally mean for a student?`,
    options: { A: `You get 25% more allowance`, B: `The general price of goods and services is rising, so your money buys 25% less than before`, C: `The Cedi has become stronger`, D: `Banks will give you free money` },
    correctAnswer: 'B',
    explanation: `High inflation drastically reduces purchasing power. The same GH₵100 buys fewer goods than it did a year ago.`
  },
  {
    id: `q9-2`, level: 9,
    question: `When the Ghana Cedi (GH₵) "depreciates" against the US Dollar ($), what happens?`,
    options: { A: `It takes more Cedis to buy one Dollar, making imported goods (like phones and foreign textbooks) more expensive`, B: `It takes fewer Cedis to buy one Dollar`, C: `Imported goods become cheaper`, D: `Nothing changes` },
    correctAnswer: 'A',
    explanation: `Depreciation means the local currency weakened. Since Ghana imports heavily, a weak cedi leads to higher prices in the local market.`
  },
  {
    id: `q9-3`, level: 9,
    question: `What institution is responsible for setting the benchmark interest rate (Policy Rate) in Ghana to control inflation?`,
    options: { A: `The Ministry of Education`, B: `Bank of Ghana (BoG)`, C: `Ghana Revenue Authority (GRA)`, D: `MTN Ghana` },
    correctAnswer: 'B',
    explanation: `The central bank (Bank of Ghana) uses the monetary policy rate to influence borrowing costs and control inflation.`
  },
  {
    id: `q9-4`, level: 9,
    question: `If the Bank of Ghana sharply INCREASES the Policy Rate, what typically happens to commercial bank loans?`,
    options: { A: `Loans become cheaper and easier to get`, B: `Loan interest rates go up, making borrowing more expensive for businesses and individuals`, C: `Loans are converted to grants`, D: `Interest rates drop to zero` },
    correctAnswer: 'B',
    explanation: `A higher policy rate increases the cost of borrowing across the economy, which slows down spending and cools inflation.`
  },
  {
    id: `q9-5`, level: 9,
    question: `As a student, the best way to protect your savings from high inflation is to:`,
    options: { A: `Keep it all in cash under your mattress`, B: `Spend it all immediately`, C: `Invest it in high-yield instruments like Treasury Bills or Money Market funds`, D: `Lend it to friends with no interest` },
    correctAnswer: 'C',
    explanation: `To preserve value, your savings must earn an interest rate that is close to or higher than the inflation rate.`
  },

  // LEVEL 10
  {
    id: `q10-1`, level: 10,
    question: `What is the formula for calculating your Net Worth?`,
    options: { A: `Income + Expenses`, B: `Assets (What you own) minus Liabilities (What you owe)`, C: `Your salary multiplied by 10`, D: `Total bank balance only` },
    correctAnswer: 'B',
    explanation: `Net worth is the ultimate scorecard of wealth. It's the total value of your assets minus the total sum of your debts.`
  },
  {
    id: `q10-2`, level: 10,
    question: `Which of the following is considered an ASSET?`,
    options: { A: `A quick-loan you need to repay`, B: `Your monthly Netflix subscription`, C: `A Treasury Bill that pays you interest`, D: `A car that costs you heavily in fuel and repairs but earns you nothing` },
    correctAnswer: 'C',
    explanation: `An asset is something that holds value or puts money IN your pocket. A liability takes money OUT.`
  },
  {
    id: `q10-3`, level: 10,
    question: `According to financial experts, what is the "Time Value of Money"?`,
    options: { A: `Money has no value`, B: `Money available today is worth more than the same amount in the future due to its potential earning capacity`, C: `You should buy watches to store value`, D: `Time moves faster when you are broke` },
    correctAnswer: 'B',
    explanation: `Because you can invest GH₵100 today and earn interest, GH₵100 today is more valuable than receiving GH₵100 next year.`
  },
  {
    id: `q10-4`, level: 10,
    question: `What distinguishes someone who is "Wealthy" from someone who is "Rich"?`,
    options: { A: `Rich people drive nice cars; wealthy people drive better cars`, B: `Rich is having high income (which can stop); Wealth is having assets that generate income independently`, C: `They are exactly the same thing`, D: `Wealthy people spend more on clothes` },
    correctAnswer: 'B',
    explanation: `Wealth is sustainable and generational. It comes from assets. "Rich" is often tied to an active paycheck or temporary windfall.`
  },
  {
    id: `q10-5`, level: 10,
    question: `You are a Level 100 student with GH₵0 to your name. What is the most valuable asset you have right now to build future wealth?`,
    options: { A: `Your uncle's promise to help`, B: `Time! The power of compound interest over the next 40 years is immense.`, C: `The hope of winning a lottery`, D: `Your ability to take a loan` },
    correctAnswer: 'B',
    explanation: `Time is the most crucial ingredient in wealth building. Even GH₵10 saved weekly at age 18 creates massive wealth by age 40.`
  },

  // LEVEL 11 - STOCKS 101
  {
    id: `q11-1`, level: 11,
    question: `What does it mean to "own a stock" in a company?`,
    options: { A: `You are a customer of the company`, B: `You own a small piece (share) of the company's ownership`, C: `You are an employee of the company`, D: `You gave the company a loan` },
    correctAnswer: 'B',
    explanation: `Buying a stock means you are literally a part-owner of the company. If the company grows, your share's value grows.`
  },
  {
    id: `q11-2`, level: 11,
    question: `What is a "Dividend"?`,
    options: { A: `The fee you pay to buy a stock`, B: `A portion of the company's profit paid out to its shareholders (owners)`, C: `A type of loan`, D: `The price change of a stock` },
    correctAnswer: 'B',
    explanation: `Dividends are like a "thank you" payment from a company to its owners for holding their shares.`
  },
  {
    id: `q11-3`, level: 11,
    question: `What is the Ghana Stock Exchange (GSE)?`,
    options: { A: `A government office`, B: `The marketplace where shares of Ghanaian companies (like MTN or GCB) are bought and sold`, C: `A bank`, D: `A mobile money platform` },
    correctAnswer: 'B',
    explanation: `The GSE is the centralized platform where public companies list their shares for the public to buy.`
  },
  {
    id: `q11-4`, level: 11,
    question: `When should a beginner start investing in stocks?`,
    options: { A: `Only when they are rich`, B: `After they have an emergency fund and have cleared high-interest debt`, C: `Immediately after high school, even with no savings`, D: `When they see a celebrity talk about it` },
    correctAnswer: 'B',
    explanation: `Stocks are long-term. You should ensure your basic security (emergency fund) is ready first so you aren't forced to sell when prices are low.`
  },
  {
    id: `q11-5`, level: 11,
    question: `What is an "Index Fund" (like the S&P 500 or GSE-CI)?`,
    options: { A: `A single expensive stock`, B: `A collection of many different stocks that allows you to buy the whole market at once`, C: `A savings account`, D: `A secret club for rich people` },
    correctAnswer: 'B',
    explanation: `Instead of picking one stock (risky), index funds let you buy a basket of many stocks, spreading your risk automatically.`
  },

  // LEVEL 12 - ADVANCED STOCKS
  {
    id: `q12-1`, level: 12,
    question: `What is the "P/E Ratio" (Price-to-Earnings)?`,
    options: { A: `The price of a stock divided by its annual profit per share`, B: `The price divided by the number of employees`, C: `A type of bank account fee`, D: `The percentage of dividends paid` },
    correctAnswer: 'A',
    explanation: `The P/E ratio tells you how much investors are willing to pay for every dollar of profit. A high P/E might mean the stock is overvalued or has very high growth potential.`
  },
  {
    id: `q12-2`, level: 12,
    question: `The "Rule of 72" helps you estimate:`,
    options: { A: `Your retirement age`, B: `How many years it takes to double your money at a fixed interest rate`, C: `The tax rate on stocks`, D: `The number of shares in an IPO` },
    correctAnswer: 'B',
    explanation: `Divide 72 by your interest rate. If you earn 10% (72/10), your money doubles in ~7.2 years!`
  },
  {
    id: `q12-3`, level: 12,
    question: `What is an IPO (Initial Public Offering)?`,
    options: { A: `When a company goes bankrupt`, B: `The first time a private company sells its shares to the public on a stock exchange`, C: `A new type of mobile money`, D: `When a CEO resigns` },
    correctAnswer: 'B',
    explanation: `An IPO is a company's "graduation" into the public market, letting anyone buy its shares for the first time.`
  },
  {
    id: `q12-4`, level: 12,
    question: `What is the "Secondary Market" for stocks?`,
    options: { A: `Where you buy used stocks`, B: `Where investors buy and sell shares among themselves (like the GSE) without the company's direct involvement`, C: `A black market for stocks`, D: `Buying stocks with low ratings` },
    correctAnswer: 'B',
    explanation: `Most stock trading happens on the secondary market. You are buying from another investor, not from the company itself.`
  },
  {
    id: `q12-5`, level: 12,
    question: `What differentiates a "Growth Stock" from a "Value Stock"?`,
    options: { A: `Growth stocks are always better`, B: `Growth stocks focus on rapid expansion (reinvesting all profits); Value stocks are established companies trading cheaper than they are worth`, C: `Value stocks only exist in Ghana`, D: `There is no difference` },
    correctAnswer: 'B',
    explanation: `Growth stocks (like tech startups) usually pay no dividends because they are growing fast. Value stocks are "bargains" that often pay steady dividends.`
  },

  // LEVEL 13 - GLOBAL INVESTING & RISK
  {
    id: `q13-1`, level: 13,
    question: `Why would a Ghanaian student invest in a US Index Fund like the S&P 500 (VOO)?`,
    options: { A: `To show off`, B: `To achieve global diversification and hedge against local currency (Cedi) depreciation`, C: `Because Ghanaian stocks are illegal`, D: `To avoid paying taxes` },
    correctAnswer: 'B',
    explanation: `Investing globally protects you if the local economy struggles or if the Cedi loses value against the Dollar.`
  },
  {
    id: `q13-2`, level: 13,
    question: `A "Bear Market" is defined as:`,
    options: { A: `A market that is growing fast`, B: `A market where prices have fallen 20% or more from recent highs, usually due to pessimism`, C: `When animal stocks go up`, D: `A market with no interest` },
    correctAnswer: 'B',
    explanation: `Bear markets are scary periods of decline. Bull markets are periods of optimism and growth.`
  },
  {
    id: `q13-3`, level: 13,
    question: `Which asset is historically considered the best hedge against long-term inflation?`,
    options: { A: `Cash in a bank account`, B: `Commodities (like Gold) and Stocks`, C: `Mobile money`, D: `Student loans` },
    correctAnswer: 'B',
    explanation: `Stocks and physical assets like Gold tend to increase in value over time alongside prices, preserving your purchasing power.`
  },
  {
    id: `q13-4`, level: 13,
    question: `What is "Volatility" in the stock market?`,
    options: { A: `The speed at which prices fluctuate up and down`, B: `The chance of a company going bankrupt`, C: `The time it takes to sell a stock`, D: `The total amount of money in the market` },
    correctAnswer: 'A',
    explanation: `Volatility is the "rollercoaster" of prices. It is high in the short term but usually smooths out over the long term.`
  },
  {
    id: `q13-5`, level: 13,
    question: `If you have 10 years until you need your money, how should you view a 10% market crash today?`,
    options: { A: `Sell everything and quit`, B: `As a "discount" or "sale" on great companies, and stay the course`, C: `Borrow money to gamble`, D: `Cry` },
    correctAnswer: 'B',
    explanation: `Long-term investors see crashes as opportunities to buy assets at cheaper prices. Patience is the greatest asset.`
  },
];
