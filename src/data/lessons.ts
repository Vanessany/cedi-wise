/**
 * Cedi Wise — Min-Lessons Data
 * 10 short, swipeable educational cards
 */

export interface Lesson {
  id: string;
  title: string;
  emoji: string;
  content: string[]; // array of paragraphs
  keyTakeaway: string;
  relatedQuizLevel: number;
}

export const LESSONS: Lesson[] = [
  {
    id: 'l1',
    title: 'Needs vs Wants: The Real Difference',
    emoji: '⚖️',
    content: [
      'In a student budget, the line between a "need" and a "want" often gets blurry. An iPhone 14 Pro Max is a phone, but it is a "want". A basic smartphone for course group chats is a "need".',
      'At its core, a NEED is essential for your survival and basic academic functioning: food, shelter, health, transport to class, and data for research.',
      'A WANT is everything else: KFC when there is waakye, Bolt when there is a trotro, and Netflix when there is free YouTube.',
    ],
    keyTakeaway: 'Always secure your NEEDS first before spending a single pesewa on WANTS.',
    relatedQuizLevel: 1,
  },
  {
    id: 'l2',
    title: 'Why Emergency Funds Matter',
    emoji: '🚨',
    content: [
      'Life doesn\'t care about your budget plan. Laptops crash, phones get stolen at the library, and sudden illnesses require private hospital visits.',
      'If you don\'t have money set aside for these exact moments, you will go into debt or have to beg. An emergency fund is your financial shield.',
      'Start small: aim to save just GH₵200 as a baseline buffer, then grow it to cover 3 months of your basic living expenses.',
    ],
    keyTakeaway: 'An emergency fund turns a "crisis" into just an "inconvenience".',
    relatedQuizLevel: 2,
  },
  {
    id: 'l3',
    title: 'Susu: Traditional Savings Explained',
    emoji: '📦',
    content: [
      'Susu is one of the oldest forms of saving in Ghana. Whether it is a Susu box under your bed, or a trusted Susu collector in the market, the concept is simple: small, consistent drops make a mighty ocean.',
      'Many students use mobile money Susu groups. 10 friends contribute GH₵50 a week, and one person takes GH₵500 every week on rotation.',
      'While effective for forced discipline, remember that Susu groups carry trust risks, and Susu boxes don\'t earn you interest against inflation.',
    ],
    keyTakeaway: 'Susu builds the habit of consistency, which is the foundation of all wealth building.',
    relatedQuizLevel: 3,
  },
  {
    id: 'l4',
    title: 'Good Debt vs Bad Debt',
    emoji: '💳',
    content: [
      'Not all debt is evil, but bad debt will destroy your future. BAD DEBT is borrowing money to buy things that lose value (like borrowing GH₵300 to buy luxury clothes or borrowing to go clubbing).',
      'GOOD DEBT is borrowing to buy something that increases your value or earns you money (like a student loan for your degree, or borrowing to buy a laptop for your graphic design side hustle).',
      'As a rule of thumb, if you are borrowing to consume, STOP. If you are borrowing to produce, calculate the ROI (Return on Investment).',
    ],
    keyTakeaway: 'Never borrow money to impress people or fund a lifestyle you cannot afford.',
    relatedQuizLevel: 4,
  },
  {
    id: 'l5',
    title: 'What is a Treasury Bill?',
    emoji: '📜',
    content: [
      'When the Government of Ghana needs money, they borrow from citizens by issuing Treasury Bills (T-Bills). In return, they promise to pay you back your money plus interest after 91, 182, or 364 days.',
      'T-Bills are considered the safest investment in the country because they are backed by the government. If the interest rate is 25% annually, a 91-day (quarterly) T-Bill earns you roughly 6.25% in 3 months.',
      'You can easily buy T-Bills through your bank or even via MTN MoMo/Vodafone Cash investment platforms with as little as GH₵100.',
    ],
    keyTakeaway: 'T-Bills are the safest way to grow your money and protect it against inflation.',
    relatedQuizLevel: 5,
  },
  {
    id: 'l6',
    title: 'How Inflation Eats Your Money',
    emoji: '🔥',
    content: [
      'Inflation is the invisible thief holding your wallet. It is the rate at which the price of goods and services is rising. If inflation is 20%, a bowl of waakye that cost GH₵10 last year will cost GH₵12 today.',
      'If you hide GH₵1000 under your mattress for a year while inflation is 20%, its purchasing power drops to GH₵800. You lost money by doing nothing!',
      'To beat inflation, your money MUST be invested in assets (like T-Bills or businesses) that grow at a rate equal to or higher than the inflation rate.',
    ],
    keyTakeaway: 'Money sitting idle in a basic savings account is shrinking in value every day.',
    relatedQuizLevel: 9,
  },
  {
    id: 'l7',
    title: 'Side Hustle Finance',
    emoji: '💼',
    content: [
      'Selling clothes, doing makeup, or graphic design? Great! But do not mix your business money with your chop money. This is the #1 reason student businesses fail.',
      'Revenue is all the money you receive. Profit is what is left AFTER you subtract the cost of goods, transport, data, and your own labor.',
      'Always pay yourself a small fixed salary from the profit, and reinvest the rest back into the business to buy more stock or better equipment.',
    ],
    keyTakeaway: 'Separate your personal MoMo from your business MoMo. Track every pesewa.',
    relatedQuizLevel: 7,
  },
  {
    id: 'l8',
    title: 'How MoMo Investment Works',
    emoji: '📱',
    content: [
      'Telecoms in Ghana have partnered with investment banks to make investing accessible to everyone via USSD codes.',
      'When you put money in an MTN or Vodafone investment product, that money is pooled together with thousands of others and used to buy T-Bills or mutual funds. The telecom acts as the middleman.',
      'It is highly convenient, allows small starting amounts, and you can withdraw to your wallet easily—making it perfect for students starting out.',
    ],
    keyTakeaway: 'You have an investment bank in your pocket right now. Use it!',
    relatedQuizLevel: 5,
  },
  {
    id: 'l9',
    title: 'Understanding Interest Rates',
    emoji: '📈',
    content: [
      'Interest works in two ways: it either pays you, or you pay it. When you save or invest money, the bank pays you interest. When you take a loan, you pay the bank interest.',
      'If an investment offers 15% per annum (p.a.), it means over a full 12 months, you earn 15%. If you withdraw in 1 month, you only earn a fraction of that (1.25%).',
      'Pay extremely close attention to the term "per month" vs "per annum". A quick loan charging 5% PER MONTH is actually charging you 60% PER ANNUM. That is a trap!',
    ],
    keyTakeaway: 'Understand compound interest. Those who understand it, earn it. Those who don\'t, pay it.',
    relatedQuizLevel: 8,
  },
  {
    id: 'l10',
    title: 'Net Worth: The True Measure of Wealth',
    emoji: '👑',
    content: [
      'Being rich is having a high income. Being wealthy is having a high Net Worth. Your Net Worth is simply: (Everything you OWN) minus (Everything you OWE).',
      'Assets (what you own) put money in your pocket: Cash, Investments, Land, Businesses. Liabilities (what you owe) take money out: Loans, debts to friends, unpaid fees.',
      'As a student, your goal is simple: Keep your liabilities at ZERO, and slowly build your assets, starting with an emergency fund.',
    ],
    keyTakeaway: 'Wealth is not the shoes you wear or the phone you hold. It is what you keep.',
    relatedQuizLevel: 10,
  },
  {
    id: 'l11',
    title: 'Stock Market Basics',
    emoji: '🏛️',
    content: [
      'The stock market is essentially a giant marketplace where you can buy "shares" of a company. When you own a share, you become a part-owner of that business.',
      'In Ghana, companies like MTN, GCB Bank, and FanMilk are listed on the Ghana Stock Exchange (GSE). When they make a profit, they may share some with you as "Dividends".',
      'The goal of a stock investor is simple: buy shares when they are low and sell them when they are high (Capital Gains), or hold them for many years to collect Dividends.',
    ],
    keyTakeaway: 'Stocks allow you to own a piece of the most successful companies in the world.',
    relatedQuizLevel: 11,
  },
  {
    id: 'l12',
    title: 'How to Value a Company (Market Cap)',
    emoji: '🏷️',
    content: [
      'Have you ever wondered why a stock like Apple is "worth" trillions, while others are worth millions? It is not just the stock price. It is the Market Capitalization.',
      'Market Cap = (Current Stock Price) × (Total Number of Shares). If a company has 1 million shares and each costs GH₵10, the company is worth GH₵10 million.',
      'Large-Cap companies (like MTN or Apple) are usually more stable, while Small-Cap companies are riskier but have much more room to grow 10x or 100x.',
    ],
    keyTakeaway: 'Always look at the Market Cap, not just the stock price, to see the true size of a company.',
    relatedQuizLevel: 12,
  },
  {
    id: 'l13',
    title: 'Asset Allocation: The Only Free Lunch',
    emoji: '🍱',
    content: [
      'In finance, "Asset Allocation" is the strategy of spreading your money across different categories: Stocks, Bonds (T-Bills), Real Estate, and Cash.',
      'If you put 100% in stocks and the market crashes, you lose big. But if you have 60% in stocks and 40% in T-Bills, the safe interest from the T-Bills protects you during the crash.',
      'A simple rule for beginners: "110 minus your age". If you are 20, you put 90% (110-20) in aggressive stocks and 10% in safe assets. As you get older, you shift to safety.',
    ],
    keyTakeaway: 'Your mix of assets is the most important factor in your long-term success.',
    relatedQuizLevel: 13,
  },
  {
    id: 'l14',
    title: 'The Psychology of Investing',
    emoji: '🧠',
    content: [
      'Investing is 20% math and 80% behavior. The biggest enemy of an investor isn\'t the market; it is their own emotions: Fear and Greed.',
      'When the market is "Green", many people rush in (Greed) and buy high. When the market is "Red", people panic and sell (Fear), losing money.',
      'Successful investors use "Dollar Cost Averaging": they invest the same amount every month, regardless of whether the market is up or down. They ignore the noise and focus on the decades.',
    ],
    keyTakeaway: 'Time IN the market is much more important than Timing the market.',
    relatedQuizLevel: 13,
  },
];
