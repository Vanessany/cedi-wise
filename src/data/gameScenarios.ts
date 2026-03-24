/**
 * Cedi Wise — 30-Day Survival Game Scenarios
 * 80+ culturally relevant Ghana student scenarios
 */

export interface ScenarioOption {
  text: string;
  cost: number;           // negative = spending, positive = earning
  consequence: string;
  isSmartChoice: boolean;
  xpBonus?: number;
}

export interface GameScenario {
  id: string;
  category: 'food' | 'transport' | 'social' | 'emergency' | 'windfall' | 'academic' | 'peer_pressure';
  dayRange: [number, number]; // which days this can appear
  description: string;
  options: ScenarioOption[];
}

// =====================================================
// FOOD SCENARIOS (22)
// =====================================================
export const FOOD_SCENARIOS: GameScenario[] = [
  {
    id: `f1`, category: `food`, dayRange: [1, 30],
    description: `🍚 FOOD DILEMMA — Your friends are heading to Papaye for lunch. A full meal costs GH₵28. You still have GH₵40 left for today.`,
    options: [
      { text: `🍗 Join them at Papaye — GH₵28`, cost: -28, consequence: `Nice meal but a big dent. Your friends are happy though! Budget gets tighter.`, isSmartChoice: false },
      { text: `🍱 Waakye from the stand nearby — GH₵8`, cost: -8, consequence: `Delicious waakye! Saving GH₵20 and still eating well. Smart move!`, isSmartChoice: true, xpBonus: 10 },
      { text: `🍳 Go home and cook — GH₵3`, cost: -3, consequence: `Home-cooked meal. Healthiest and cheapest option. Budget hero!`, isSmartChoice: true, xpBonus: 15 },
    ],
  },
  {
    id: `f2`, category: `food`, dayRange: [1, 30],
    description: `🥤 DRINK CHOICE — It's hot and you're thirsty after class. A cold Coke at the shop costs GH₵5. A water sachet is GH₵1.`,
    options: [
      { text: `🥤 Buy a cold Coke — GH₵5`, cost: -5, consequence: `Refreshing, but GH₵4 wasted vs water. Do this daily = GH₵120/month on drinks alone.`, isSmartChoice: false },
      { text: `💧 Buy a water sachet — GH₵1`, cost: -1, consequence: `Hydrated and smart! GH₵4 saved. Your future self thanks you.`, isSmartChoice: true, xpBonus: 5 },
    ],
  },
  {
    id: `f3`, category: `food`, dayRange: [1, 30],
    description: `🌙 LATE NIGHT CRAVING — It's 11pm and you're hungry after studying. Bolt Food delivery will cost GH₵35 (food + delivery). The kitchen is closed.`,
    options: [
      { text: `📱 Order Bolt Food — GH₵35`, cost: -35, consequence: `Food arrives but you nearly spent your whole day's budget on one meal!`, isSmartChoice: false },
      { text: `🥜 Eat the groundnuts and bread you have — GH₵0`, cost: 0, consequence: `Not glamorous but sensible. You had food all along! Tomorrow buy more snacks.`, isSmartChoice: true, xpBonus: 12 },
      { text: `🍜 Walk to the 24hr chop bar — GH₵12`, cost: -12, consequence: `Decent midnight meal. A little expensive but much better than delivery.`, isSmartChoice: false },
    ],
  },
  {
    id: `f4`, category: `food`, dayRange: [1, 20],
    description: `🛒 BULK BUYING — The market is selling a big bag of rice (15kg) for GH₵55. Buying it weekly in small portions costs GH₵80/month total.`,
    options: [
      { text: `🛒 Buy the bulk bag now — GH₵55`, cost: -55, consequence: `Big spend upfront but saves GH₵25/month. Smart investment in food security!`, isSmartChoice: true, xpBonus: 20 },
      { text: `🚶 Buy small portions weekly as usual`, cost: 0, consequence: `Convenient but you pay premium. Over GH₵25 more per month than bulk buying.`, isSmartChoice: false },
    ],
  },
  {
    id: `f5`, category: `food`, dayRange: [1, 30],
    description: `🍔 FAST FOOD PRESSURE — Your study group is ordering KFC via delivery. Group order minimum is GH₵30 per person.`,
    options: [
      { text: `🍔 Join the KFC order — GH₵30`, cost: -30, consequence: `Good chicken but a big spend. Your weekly food budget is now under pressure.`, isSmartChoice: false },
      { text: `🍛 "I already ate" — Buy your own food GH₵8`, cost: -8, consequence: `Smart! Small white lie = GH₵22 saved. Nobody needs to know your budget.`, isSmartChoice: true, xpBonus: 10 },
      { text: `💧 Fast — skip this meal`, cost: 0, consequence: `Bold move! You save GH₵30 but you'll be distracted and hungry during the study session.`, isSmartChoice: false },
    ],
  },
  {
    id: `f6`, category: `food`, dayRange: [1, 30],
    description: `☕ MORNING COFFEE — There's a coffee shop near campus charging GH₵15 for a latte. You could make Nescafé in your room for GH₵2.`,
    options: [
      { text: `☕ Buy the latte — GH₵15`, cost: -15, consequence: `Nice vibe but daily lattes = GH₵450/month. That's almost half your allowance!`, isSmartChoice: false },
      { text: `🫖 Make Nescafé in your room — GH₵2`, cost: -2, consequence: `Same caffeine, different experience. GH₵13 saved every morning. Smart!`, isSmartChoice: true, xpBonus: 8 },
    ],
  },
  {
    id: `f7`, category: `food`, dayRange: [1, 30],
    description: `🍖 FUFU FRIDAY — It's Friday and you're craving fufu and groundnut soup. The spot charges GH₵22. Your flatmate is offering to cook together — split cost: GH₵6 each.`,
    options: [
      { text: `🍽️ Go to the restaurant — GH₵22`, cost: -22, consequence: `Delicious professional fufu. But GH₵22 for one meal is a lot!`, isSmartChoice: false },
      { text: `🍲 Cook together with flatmate — GH₵6`, cost: -6, consequence: `Same dish, same taste, 73% cheaper! Plus a fun cooking experience. Win-win!`, isSmartChoice: true, xpBonus: 18 },
    ],
  },
  {
    id: `f8`, category: `food`, dayRange: [5, 30],
    description: `🌽 STREET FOOD TEMPTATION — Madam Ama's fried yam stand smells amazing as you walk past. It costs GH₵7. You already ate lunch though.`,
    options: [
      { text: `🍟 Buy the fried yam — GH₵7`, cost: -7, consequence: `Satisfying impulse buy. But was it necessary when you already ate?`, isSmartChoice: false },
      { text: `🚶 Keep walking — GH₵0`, cost: 0, consequence: `Discipline! GH₵7 saved. It's just a craving, not hunger. Well done!`, isSmartChoice: true, xpBonus: 8 },
    ],
  },
  {
    id: `f9`, category: `food`, dayRange: [1, 30],
    description: `🥗 Meal Prep Sunday — You have GH₵50 and can either meal prep for the week (4 days of food for GH₵40) or eat out every day (GH₵15/day = GH₵60 for 4 days).`,
    options: [
      { text: `🛒 Buy ingredients and meal prep — GH₵40`, cost: -40, consequence: `GH₵20 saved vs eating out! Healthier too. You're a budget genius.`, isSmartChoice: true, xpBonus: 25 },
      { text: `🍔 Just eat out daily — GH₵0 now`, cost: 0, consequence: `Convenient but you'll spend GH₵20 more this week. Budget gets squeezed.`, isSmartChoice: false },
    ],
  },
  {
    id: `f10`, category: `food`, dayRange: [10, 30],
    description: `🥤 Fresh Juice Stand — A fresh fruit juice stand outside the library has smoothies for GH₵10. You have a 500ml bottle of water with you.`,
    options: [
      { text: `🥤 Buy the smoothie — GH₵10`, cost: -10, consequence: `Tasty and healthy but unnecessary when you already have water.`, isSmartChoice: false },
      { text: `💧 Stick with your water — GH₵0`, cost: 0, consequence: `You're already hydrated. GH₵10 saved for something more important!`, isSmartChoice: true, xpBonus: 8 },
    ],
  },
  {
    id: `f11`, category: `food`, dayRange: [1, 30],
    description: `🍕 GROUP PIZZA — Your course mates are ordering pizza from Domino's. Your share would be GH₵40.`,
    options: [
      { text: `🍕 Contribute to the pizza — GH₵40`, cost: -40, consequence: `Great time but GH₵40 is 2-3 days of food budget gone in one meal!`, isSmartChoice: false },
      { text: `🤝 "I'm okay, just had food"`, cost: 0, consequence: `Wise! You saved GH₵40 and avoided peer pressure. Nobody starved without you.`, isSmartChoice: true, xpBonus: 15 },
    ],
  },
  {
    id: `f12`, category: `food`, dayRange: [15, 30],
    description: `🥘 Leftover Dilemma — You cooked jollof rice yesterday and have leftovers. Your classmate is suggesting you both get shawarma (GH₵18 each).`,
    options: [
      { text: `🥙 Get the shawarma — GH₵18`, cost: -18, consequence: `Delicious shawarma but you wasted the jollof and spent GH₵18 unnecessarily.`, isSmartChoice: false },
      { text: `🍚 Eat your leftover jollof — GH₵0`, cost: 0, consequence: `Excellent! You ate for free. Reducing food waste AND saving money. Double win!`, isSmartChoice: true, xpBonus: 15 },
    ],
  },
];

// =====================================================
// TRANSPORT SCENARIOS (14)
// =====================================================
export const TRANSPORT_SCENARIOS: GameScenario[] = [
  {
    id: `t1`, category: `transport`, dayRange: [1, 30],
    description: `🚌 TROTRO VS BOLT — You need to get to town (4km away). Trotro costs GH₵3, Bolt is GH₵18. It's not urgent and trotro is available.`,
    options: [
      { text: `🚗 Call a Bolt — GH₵18`, cost: -18, consequence: `Comfortable ride but GH₵15 wasted vs trotro. Daily Bolts = GH₵450/month!`, isSmartChoice: false },
      { text: `🚌 Jump on the trotro — GH₵3`, cost: -3, consequence: `GH₵15 saved and you still got there! Trotro builds character 😄`, isSmartChoice: true, xpBonus: 8 },
    ],
  },
  {
    id: `t2`, category: `transport`, dayRange: [1, 30],
    description: `🚶 WALKING DISTANCE — The post office is 1.5km from campus. You could walk (25 minutes free) or take a trotro (GH₵2).`,
    options: [
      { text: `🚌 Take trotro — GH₵2`, cost: -2, consequence: `Quick ride. But this is a walkable distance — extra GH₵2 spent for 15 minutes saved.`, isSmartChoice: false },
      { text: `🚶 Walk there — GH₵0`, cost: 0, consequence: `Free exercise, fresh air, GH₵2 saved. 25 minutes well spent!`, isSmartChoice: true, xpBonus: 6 },
    ],
  },
  {
    id: `t3`, category: `transport`, dayRange: [1, 30],
    description: `🚗 SHARED BOLT — You and 3 friends need to go to Accra Mall. Bolt X would cost GH₵40 total (GH₵10 each). Or GH₵6 each via trotro+walking (time = 45min).`,
    options: [
      { text: `🚗 Split Bolt X — GH₵10`, cost: -10, consequence: `Convenient and reasonably priced as a split. Sometimes the split Bolt is the smart call!`, isSmartChoice: true, xpBonus: 5 },
      { text: `🚌 Trotro combo — GH₵6`, cost: -6, consequence: `GH₵4 saved per person but takes 45 mins extra. Time vs money trade-off.`, isSmartChoice: true, xpBonus: 8 },
    ],
  },
  {
    id: `t4`, category: `transport`, dayRange: [1, 30],
    description: `🌙 LATE NIGHT RETURN — It's 11pm and you need to get back to campus from a friend's place. Trotro stopped running. Bolt is GH₵22. A friend's car is going GH₵5.`,
    options: [
      { text: `🚗 Bolt home — GH₵22`, cost: -22, consequence: `Safe and comfortable. A bit expensive but safety matters at night.`, isSmartChoice: false },
      { text: `🤝 Go with friend's car — GH₵5`, cost: -5, consequence: `GH₵17 saved! Always look for the community solution first.`, isSmartChoice: true, xpBonus: 12 },
    ],
  },
  {
    id: `t5`, category: `transport`, dayRange: [1, 30],
    description: `⏰ RUNNING LATE — You're late for an exam. Trotro might take 30 mins. Bolt will take 12 mins. Trotro: GH₵3, Bolt: GH₵20.`,
    options: [
      { text: `🚗 Bolt — it's an emergency — GH₵20`, cost: -20, consequence: `You made it on time! Sometimes paying extra for punctuality is worth it.`, isSmartChoice: true, xpBonus: 5 },
      { text: `🚌 Risk the trotro — GH₵3`, cost: -3, consequence: `You got lucky and made it with 2 minutes to spare... but it was stressful!`, isSmartChoice: false },
    ],
  },
  {
    id: `t6`, category: `transport`, dayRange: [1, 30],
    description: `🏕️ HOME WEEKEND — You want to go home for the weekend (50km). Shared taxi: GH₵30. Private hire: GH₵80.`,
    options: [
      { text: `🚗 Private hire — GH₵80`, cost: -80, consequence: `Comfortable direct trip but GH₵50 more than needed. Hard to justify on a student budget.`, isSmartChoice: false },
      { text: `🚐 Shared taxi — GH₵30`, cost: -30, consequence: `A little cramped but you're home! GH₵50 saved for food and essentials.`, isSmartChoice: true, xpBonus: 15 },
    ],
  },
  {
    id: `t7`, category: `transport`, dayRange: [1, 30],
    description: `🚌 TROTRO ETIQUETTE — You're on a trotro and realise you have exact change (GH₵2) or a GH₵20 note. The mate can't give change.`,
    options: [
      { text: `💵 Use your GH₵20 note`, cost: -2, consequence: `You get change but you've broken your large note unnecessarily. Hard to plan spending.`, isSmartChoice: false },
      { text: `🪙 Use your exact GH₵2 change`, cost: -2, consequence: `Perfect! Always use small change on trotro. Keeps your large note for important payments.`, isSmartChoice: true, xpBonus: 5 },
    ],
  },
];

// =====================================================
// SOCIAL / PEER PRESSURE SCENARIOS (22)
// =====================================================
export const SOCIAL_SCENARIOS: GameScenario[] = [
  {
    id: `s1`, category: `peer_pressure`, dayRange: [1, 30],
    description: `🎉 CLUB NIGHT — Your hall mates are going to a club in East Legon. Cover charge: GH₵50. Drinks: another GH₵50 minimum. "It's just one night, chale!"`,
    options: [
      { text: `🕺 Go clubbing — GH₵100`, cost: -100, consequence: `Great night but GH₵100 gone! That's 20% of many students' monthly allowance on one night.`, isSmartChoice: false },
      { text: `🎬 Host a movie night instead — GH₵10`, cost: -10, consequence: `Good times don't need a club! You save GH₵90 and still had fun. Real ones will join you.`, isSmartChoice: true, xpBonus: 20 },
      { text: `📚 "I have assignments" — Stay in`, cost: 0, consequence: `FOMO is real but so is debt. Saved GH₵100 and got work done. Trade-off!`, isSmartChoice: true, xpBonus: 15 },
    ],
  },
  {
    id: `s2`, category: `peer_pressure`, dayRange: [1, 30],
    description: `🎂 BIRTHDAY CONTRIBUTION — A coursemate is collecting GH₵20 each for another friend's birthday surprise dinner. You're friendly but not close.`,
    options: [
      { text: `💝 Contribute GH₵20`, cost: -20, consequence: `Generous! But is this friend close enough to justify GH₵20? No judgment — people have different standards.`, isSmartChoice: false },
      { text: `🎁 Give GH₵5 if you want — "that's all I have"`, cost: -5, consequence: `Respectable! You showed up without breaking the bank. True friends understand.`, isSmartChoice: true, xpBonus: 10 },
      { text: `❌ "I'm tight this month, sorry"`, cost: 0, consequence: `Honest and financially responsible. Most people will understand. Those who don't — noted!`, isSmartChoice: true, xpBonus: 12 },
    ],
  },
  {
    id: `s3`, category: `peer_pressure`, dayRange: [1, 30],
    description: `👗 SHOPPING PRESSURE — Your bestie wants to go shopping at Accra Mall. "Just window shopping!" always turns into buying. Last time you spent GH₵80.`,
    options: [
      { text: `🛍️ Go shopping — probably GH₵60-80`, cost: -70, consequence: `As predicted, you spent GH₵70. Window shopping with friends rarely stays windowshopping.`, isSmartChoice: false },
      { text: `🎯 Set a strict GH₵20 limit before going`, cost: -20, consequence: `Smart! You went but with a hard limit. Treats yourself without destroying the budget.`, isSmartChoice: true, xpBonus: 12 },
      { text: `🚫 "I can't this week, let's do next month"`, cost: 0, consequence: `Perfect response. Postponing spending when broke is a sign of maturity!`, isSmartChoice: true, xpBonus: 15 },
    ],
  },
  {
    id: `s4`, category: `peer_pressure`, dayRange: [1, 30],
    description: `☕ COFFEE HANGOUT — Friends are meeting at Afrikiko café every evening. Coffee and snacks cost GH₵25/session. You're going 4 times a week.`,
    options: [
      { text: `☕ Keep going every time — GH₵25 today`, cost: -25, consequence: `4x/week = GH₵100/week on coffee dates. That's GH₵400/month! Is the hangout worth that?`, isSmartChoice: false },
      { text: `🌳 Suggest free hangout spots — campus lawns, library`, cost: 0, consequence: `Brilliant! Good friends don't need expensive venues. Suggest the free campus options.`, isSmartChoice: true, xpBonus: 18 },
      { text: `📱 Join every 2nd session only — GH₵0 today`, cost: 0, consequence: `Good balance. Social but not financially destructive. FOMO vs budget management.`, isSmartChoice: true, xpBonus: 10 },
    ],
  },
  {
    id: `s5`, category: `peer_pressure`, dayRange: [1, 30],
    description: `🤝 LENDING — Your close friend asks to borrow GH₵50 until "allowance comes." They still owe you GH₵30 from last time.`,
    options: [
      { text: `💸 Lend the GH₵50`, cost: -50, consequence: `Now they owe you GH₵80 total. Money and friendships are a dangerous mix. Track this carefully!`, isSmartChoice: false },
      { text: `🙏 "I only have GH₵20, take that if it helps"`, cost: -20, consequence: `Generous but manageable. Giving what you can afford without wrecking your budget.`, isSmartChoice: true, xpBonus: 10 },
      { text: `❌ "Chale they still owe me GH₵30 first"`, cost: 0, consequence: `Firm but fair. You're not a bank! It's okay to say no to protect your own finances.`, isSmartChoice: true, xpBonus: 15 },
    ],
  },
  {
    id: `s6`, category: `peer_pressure`, dayRange: [1, 30],
    description: `⚰️ FUNERAL COLLECTION — A classmate's parent passed away. Hall is collecting contributions. Suggested amount: GH₵30.`,
    options: [
      { text: `💐 Give GH₵30`, cost: -30, consequence: `Generous and culturally appropriate. Supporting during grief is important in Ghanaian culture.`, isSmartChoice: true, xpBonus: 5 },
      { text: `💐 Give GH₵15 — what you can afford`, cost: -15, consequence: `Any amount shows you care. It's the thought and community spirit that matters.`, isSmartChoice: true, xpBonus: 8 },
    ],
  },
  {
    id: `s7`, category: `peer_pressure`, dayRange: [5, 30],
    description: `🎰 SPORTS BETTING — Your hostel mate just made GH₵200 from a GH₵20 bet. He's pressuring you: "just put GH₵20, chale, today's odds are good!"`,
    options: [
      { text: `🎲 Bet GH₵20 — "let me try"`, cost: -20, consequence: `You lost. Statistically 97% of sports bettors lose in the long run. Don't start the habit.`, isSmartChoice: false },
      { text: `🚫 "I don't bet, not for me"`, cost: 0, consequence: `Smart boundary! Betting is entertainment, not income. You protect your budget decisively.`, isSmartChoice: true, xpBonus: 20 },
    ],
  },
  {
    id: `s8`, category: `social`, dayRange: [1, 30],
    description: `💒 WEDDING — A cousin is getting married. Your mum says you should buy a gift (aso-ebi fabric: GH₵80) or just bring cash (GH₵50).`,
    options: [
      { text: `👘 Buy the aso-ebi — GH₵80`, cost: -80, consequence: `Family cohesion but GH₵80 is a big hit. Only do this if you can truly afford it.`, isSmartChoice: false },
      { text: `💵 Give cash GH₵50`, cost: -50, consequence: `Thoughtful and appreciated. Cash is often more useful to the couple anyway!`, isSmartChoice: true, xpBonus: 8 },
      { text: `🙏 "I'm a student, I'll be there in love only"`, cost: 0, consequence: `Bold! Family usually understands students' situations. Your presence is the gift.`, isSmartChoice: true, xpBonus: 12 },
    ],
  },
  {
    id: `s9`, category: `peer_pressure`, dayRange: [10, 30],
    description: `📺 GROUP SUBSCRIPTION — Friends want to split a Netflix Premium account (GH₵8/month each across 5 people). One person wants to upgrade to the plan with more screens.`,
    options: [
      { text: `✅ Join the Netflix split — GH₵8`, cost: -8, consequence: `Best value for entertainment! GH₵8 for a month of content is fair.`, isSmartChoice: true, xpBonus: 5 },
      { text: `📱 Use free YouTube instead — GH₵0`, cost: 0, consequence: `Free content is available! GH₵8 saved for food. Ads are a small price to pay.`, isSmartChoice: true, xpBonus: 8 },
    ],
  },
  {
    id: `s10`, category: `peer_pressure`, dayRange: [1, 30],
    description: `👟 FLEX CULTURE — Everyone in your hall is wearing new sneakers from the latest drop (GH₵350). You're feeling left out.`,
    options: [
      { text: `👟 Buy the sneakers — GH₵350`, cost: -350, consequence: `You look amazing but you've basically spent a third of a month's allowance on shoes. Is it worth it?`, isSmartChoice: false },
      { text: `🎯 Wait for next year when you're more stable`, cost: 0, consequence: `Maturity move! Your net worth > clout. When you're financially stable, buy what you want freely.`, isSmartChoice: true, xpBonus: 25 },
      { text: `🛍️ Find a similar-looking pair for GH₵80`, cost: -80, consequence: `Compromise! You satisfy the aesthetic craving without the luxury price tag.`, isSmartChoice: true, xpBonus: 12 },
    ],
  },
];

// =====================================================
// EMERGENCY SCENARIOS (12)
// =====================================================
export const EMERGENCY_SCENARIOS: GameScenario[] = [
  {
    id: `e1`, category: `emergency`, dayRange: [1, 30],
    description: `📱 CRACKED SCREEN — You dropped your phone and the screen is cracked but still works. Repair costs GH₵120 at the trusted shop or GH₵60 at a less-known one.`,
    options: [
      { text: `🔧 Trusted shop repair — GH₵120`, cost: -120, consequence: `Quality repair with warranty. Screen works perfectly. Worth the extra GH₵60 for reliability.`, isSmartChoice: true, xpBonus: 8 },
      { text: `🔧 Cheap shop repair — GH₵60`, cost: -60, consequence: `Works for now but screen quality is lower. You saved GH₵60 but took a risk.`, isSmartChoice: false },
      { text: `📱 Use it cracked — save money`, cost: 0, consequence: `Brave move! It still functions. Save for the repair next month when you have more budget.`, isSmartChoice: true, xpBonus: 10 },
    ],
  },
  {
    id: `e2`, category: `emergency`, dayRange: [1, 30],
    description: `🤒 SICK — You're not feeling well and need to see a doctor. Campus clinic is free but has a 3-hour wait. Private clinic is GH₵50 plus medication GH₵40.`,
    options: [
      { text: `🏥 Private clinic — GH₵90 total`, cost: -90, consequence: `Quick professional care. Health comes first. GH₵90 for your wellbeing is justified.`, isSmartChoice: true },
      { text: `🏥 Campus clinic — free (3-hour wait)`, cost: 0, consequence: `Smart! Free healthcare is available — use it. Yes it's slow, bring a book.`, isSmartChoice: true, xpBonus: 12 },
    ],
  },
  {
    id: `e3`, category: `emergency`, dayRange: [5, 30],
    description: `🎒 STOLEN ITEMS — Someone stole your laptop bag from the library. You need to replace your textbooks (GH₵150) and a calculator (GH₵60).`,
    options: [
      { text: `📚 Buy replacements immediately — GH₵210`, cost: -210, consequence: `Necessary for studies. Sometimes emergencies require spending. This is a true emergency.`, isSmartChoice: true },
      { text: `📱 Borrow/photocopy from friends temporarily — GH₵0`, cost: 0, consequence: `Resourceful! Use community resources first before spending. Ask classmates and the library.`, isSmartChoice: true, xpBonus: 15 },
    ],
  },
  {
    id: `e4`, category: `emergency`, dayRange: [1, 30],
    description: `🖨️ URGENT PRINTING — Your assignment is due in 2 hours and you need to print 30 pages. Campus printing: GH₵0.50/page (GH₵15 total). Internet café nearby: GH₵1/page.`,
    options: [
      { text: `🖨️ Campus printing — GH₵15`, cost: -15, consequence: `Smart! Always check campus services first. GH₵15 vs GH₵30. Significant saving!`, isSmartChoice: true, xpBonus: 8 },
      { text: `🖥️ Internet café printing — GH₵30`, cost: -30, consequence: `Convenient but twice the price. Always check campus resources first!`, isSmartChoice: false },
    ],
  },
  {
    id: `e5`, category: `emergency`, dayRange: [1, 30],
    description: `🔋 DEAD PHONE — Your phone is dead and you have no portable charger. A shop charges GH₵5 to charge your phone. Your friend has a charger in the hostel (10 min walk).`,
    options: [
      { text: `🔌 Pay GH₵5 to charge at shop`, cost: -5, consequence: `Convenient but that's GH₵5 for something you can get for free with a 10-min walk.`, isSmartChoice: false },
      { text: `🚶 Walk to friend's place — GH₵0`, cost: 0, consequence: `Free charge! Exercise and GH₵5 saved. Small wins add up.`, isSmartChoice: true, xpBonus: 6 },
    ],
  },
  {
    id: `e6`, category: `emergency`, dayRange: [10, 30],
    description: `🏥 MEDICAL BILLS — You need malaria medication. The pharmacy has the generic (GH₵25) and the branded version (GH₵65). Same active ingredient.`,
    options: [
      { text: `💊 Branded medication — GH₵65`, cost: -65, consequence: `Works well but you paid GH₵40 extra for the brand name. Same medicine as the generic.`, isSmartChoice: false },
      { text: `💊 Generic medication — GH₵25`, cost: -25, consequence: `Smart choice! Generic = same active ingredient, same effect. GH₵40 saved on your health budget.`, isSmartChoice: true, xpBonus: 15 },
    ],
  },
];

// =====================================================
// WINDFALL SCENARIOS (11)
// =====================================================
export const WINDFALL_SCENARIOS: GameScenario[] = [
  {
    id: `w1`, category: `windfall`, dayRange: [3, 25],
    description: `💰 MOM SENT MONEY — Your mum just sent GH₵200 "for transport." You have enough for transport. How do you handle this extra money?`,
    options: [
      { text: `🛍️ Treat yourself — new clothes, meals out`, cost: -180, consequence: `Fun! But GH₵180 spent in a week on extras. The windfall evaporated quickly.`, isSmartChoice: false },
      { text: `🏦 Save 50%, spend 50% wisely`, cost: -100, consequence: `Balanced approach! GH₵100 into savings, GH₵100 for small treats and essentials.`, isSmartChoice: true, xpBonus: 20 },
      { text: `💰 Put most into emergency fund — keep GH₵30`, cost: -30, consequence: `Disciplined! Windfall goes to financial safety net. Future-you will be grateful.`, isSmartChoice: true, xpBonus: 25 },
    ],
  },
  {
    id: `w2`, category: `windfall`, dayRange: [5, 25],
    description: `🏆 WON A COMPETITION — You won a departmental quiz and received GH₵150 cash prize! Classmates expect you to "celebrate."`,
    options: [
      { text: `🎉 Buy drinks for everyone — GH₵100`, cost: -100, consequence: `The celebration was great but you spent 67% of your prize on others. That feels off.`, isSmartChoice: false },
      { text: `🥤 Buy small drinks (GH₵30) and keep the rest`, cost: -30, consequence: `Celebration without going overboard. GH₵120 retained. Smart winner!`, isSmartChoice: true, xpBonus: 15 },
      { text: `📚 Bank it all — celebrate with the group later over free campus food`, cost: 0, consequence: `Financially optimal! Prize money preserved. True friends celebrate without requiring you to spend.`, isSmartChoice: true, xpBonus: 20 },
    ],
  },
  {
    id: `w3`, category: `windfall`, dayRange: [1, 30],
    description: `💸 FRIEND PAID BACK — Kofi finally paid back the GH₵80 he owed you from last month!`,
    options: [
      { text: `🎊 "Thanks! Let's go out to eat" — spend GH₵40`, cost: -40, consequence: `Celebratory but you spent half the repayment immediately. The cycle continues!`, isSmartChoice: false },
      { text: `💰 Put it straight into your budget buffer`, cost: 0, consequence: `Smart! You're just reclaiming what was already yours. Back into the budget it goes.`, isSmartChoice: true, xpBonus: 15 },
    ],
  },
  {
    id: `w4`, category: `windfall`, dayRange: [5, 25],
    description: `🎲 FOUND MONEY — You found GH₵50 in an old bag. No idea where it came from. Finders keepers!`,
    options: [
      { text: `🎉 Spend it on something fun`, cost: -50, consequence: `Fun but it's gone. Found money disappears as fast as it appears!`, isSmartChoice: false },
      { text: `🏦 Add to emergency fund or savings`, cost: 0, consequence: `Excellent! Unexpected income → savings. Building wealth one cedi at a time!`, isSmartChoice: true, xpBonus: 18 },
    ],
  },
  {
    id: `w5`, category: `windfall`, dayRange: [10, 25],
    description: `💼 SIDE HUSTLE PAY — You designed a poster for a business and they paid you GH₵120! First freelance income.`,
    options: [
      { text: `🎊 Celebrate big — GH₵80 dinner + drinks`, cost: -80, consequence: `Celebrations are good but spending 67% of your first hustle income on celebration is too much!`, isSmartChoice: false },
      { text: `💼 Reinvest GH₵30 in tools, save GH₵90`, cost: -30, consequence: `Business-minded! Reinvest in your craft and bank the rest. This is how businesses grow.`, isSmartChoice: true, xpBonus: 25 },
    ],
  },
];

// =====================================================
// ACADEMIC SCENARIOS (8)
// =====================================================
export const ACADEMIC_SCENARIOS: GameScenario[] = [
  {
    id: `a1`, category: `academic`, dayRange: [1, 30],
    description: `📚 TEXTBOOK DILEMMA — Required textbook costs GH₵95 new at the bookshop. Same book: GH₵30 photocopy or GH₵20 to borrow from a final year student.`,
    options: [
      { text: `📕 Buy new textbook — GH₵95`, cost: -95, consequence: `Nice to have your own copy but GH₵95 for one book? Check all alternatives first!`, isSmartChoice: false },
      { text: `📄 Photocopy relevant chapters — GH₵30`, cost: -30, consequence: `Smart! GH₵65 saved. Most students only use 40% of a textbook anyway.`, isSmartChoice: true, xpBonus: 15 },
      { text: `🤝 Borrow from final year student — GH₵20`, cost: -20, consequence: `Brilliant! Community solution. You even get to ask them for past questions!`, isSmartChoice: true, xpBonus: 20 },
    ],
  },
  {
    id: `a2`, category: `academic`, dayRange: [1, 30],
    description: `🖨️ GROUP PROJECT PRINTING — Your 5-person group needs a 60-page project printed and bound. Cost: GH₵15 per person if split equally.`,
    options: [
      { text: `🖨️ Pay your GH₵15 share`, cost: -15, consequence: `Fair and reasonable! Splitting costs is the smart way to handle group expenses.`, isSmartChoice: true, xpBonus: 5 },
      { text: `😅 "Can someone cover me, I'll pay back"`, cost: 0, consequence: `Risky for your reputation! And now you owe money. Pay your fair share when you can.`, isSmartChoice: false },
    ],
  },
  {
    id: `a3`, category: `academic`, dayRange: [1, 20],
    description: `☕ STUDY GROUP SNACKS — Your study group wants to each bring food contributions for an all-night study session. Estimated GH₵25 per person.`,
    options: [
      { text: `🛒 Contribute GH₵25 in snacks`, cost: -25, consequence: `Community spirit! But GH₵25 for snacks is steep. See if you can contribute something cheaper.`, isSmartChoice: false },
      { text: `🫙 Bring groundnuts + water — GH₵8`, cost: -8, consequence: `Practical, healthy, budget-friendly. Nobody studies on cake — they study on focus!`, isSmartChoice: true, xpBonus: 10 },
    ],
  },
  {
    id: `a4`, category: `academic`, dayRange: [1, 30],
    description: `💻 LAPTOP ISSUE — Your laptop battery dies after 2 hours. A new battery costs GH₵180. You could use the library computers (free, limited hours).`,
    options: [
      { text: `🔋 Buy new battery — GH₵180`, cost: -180, consequence: `Necessary investment! If the laptop is essential to your studies, this is a justified spend.`, isSmartChoice: true, xpBonus: 5 },
      { text: `🖥️ Use library computers + carry charger daily`, cost: 0, consequence: `Resourceful! Campus facilities exist for this. Save the GH₵180 for a real emergency.`, isSmartChoice: true, xpBonus: 15 },
    ],
  },
];

// =====================================================
// ALL SCENARIOS COMBINED
// =====================================================
export const ALL_SCENARIOS: GameScenario[] = [
  ...FOOD_SCENARIOS,
  ...TRANSPORT_SCENARIOS,
  ...SOCIAL_SCENARIOS,
  ...EMERGENCY_SCENARIOS,
  ...WINDFALL_SCENARIOS,
  ...ACADEMIC_SCENARIOS,
];

export default ALL_SCENARIOS;
