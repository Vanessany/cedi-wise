# 🧪 Cedi Wise — Testing Checklist

Test each feature on a REAL Android device via Expo Go.

## Auth
- [ ] Sign up with email/password
- [ ] Sign in with existing account  
- [ ] Sign out
- [ ] Auto-login on app restart
- [ ] Error messages for wrong credentials

## Onboarding
- [ ] All 11 screens navigate correctly
- [ ] Settings save to user profile
- [ ] Can skip optional steps
- [ ] Budget setup creates monthly_budget record

## Home Screen
- [ ] Daily budget shows correct number
- [ ] Fuel gauge animates correctly
- [ ] Fuel gauge color changes (green→yellow→red)
- [ ] Quick log grid shows all categories
- [ ] "I Received Money!" button works
- [ ] Streak counter updates
- [ ] Survival mode banner appears when appropriate

## Expense Tracking
- [ ] Tap to log: category → amount → save (under 5 seconds)
- [ ] Custom amount input works
- [ ] Common amount buttons work
- [ ] Description optional field
- [ ] All 14 categories log correctly
- [ ] Daily budget recalculates after each expense
- [ ] Expense appears in today's list

## Guilt Check
- [ ] Triggers on amounts ≥ threshold
- [ ] Triggers on wants when budget is tight
- [ ] Shows "what this could buy instead"
- [ ] "Cancel" cancels expense, awards XP
- [ ] "Buy anyway" logs expense, deducts XP
- [ ] "Ask AI" opens chat with context
- [ ] Total saved from guilt checks updates

## AI Chat
- [ ] Messages send and receive
- [ ] Typing indicator appears
- [ ] All 3 personalities respond differently
- [ ] Chat history persists
- [ ] Offline: shows fallback message

## Emergency Fund
- [ ] Deposit adds to balance
- [ ] Withdrawal triggers AI guard
- [ ] Balance shows correctly
- [ ] History shows all transactions

## Tithe
- [ ] Weekly tithe logging works
- [ ] Monthly total calculates
- [ ] Only shows if tithes enabled in settings

## Survival Game
- [ ] Game starts with selected difficulty
- [ ] Scenarios display correctly
- [ ] Budget updates per choice
- [ ] Score calculates at end
- [ ] Badges check after game

## Quizzes
- [ ] Questions display correctly
- [ ] Answer selection works
- [ ] Score shows after quiz
- [ ] XP awarded
- [ ] Progress saved

## Portfolio
- [ ] Add investment works
- [ ] Portfolio total calculates
- [ ] Chart renders
- [ ] Individual investment cards show correctly

## Debt
- [ ] Add debt (i_owe and owed_to_me)
- [ ] Mark as paid
- [ ] Total debt calculates

## Meals
- [ ] Log cooked meal
- [ ] Log bought meal
- [ ] Cook/buy ratio shows

## Peer Pressure
- [ ] Scripts display
- [ ] Copy button works
- [ ] Haptic feedback on copy

## Windfall
- [ ] Full 4-step flow completes
- [ ] Split options calculate correctly
- [ ] Custom split sliders work
- [ ] Totals validate (sum = amount)
- [ ] All affected stores update after confirmation
- [ ] AI discussion mode works

## Wealth Center
- [ ] Net worth calculates correctly
- [ ] Assets add/edit/delete
- [ ] Wealth goals create/update/complete
- [ ] Business tracker logs transactions
- [ ] Charts render correctly

## Reports
- [ ] Daily view shows correct data
- [ ] Weekly view shows correct data
- [ ] Monthly view shows correct data
- [ ] Grade calculates correctly
- [ ] Grade breakdown shows all 8 categories

## Gamification
- [ ] XP awards correctly for all actions
- [ ] Level up celebration shows
- [ ] Badge celebrations show
- [ ] Profile shows all earned badges
- [ ] Locked badges show as gray

## Settings
- [ ] All settings save correctly
- [ ] Theme toggle works instantly
- [ ] Personality change persists
- [ ] Sign out works

## Dark Mode
- [ ] Every screen readable in dark mode
- [ ] Charts visible in dark mode
- [ ] No white flashes on navigation
- [ ] Toggle in settings works

## Offline
- [ ] Expenses save when offline
- [ ] Queue processes when back online
- [ ] Offline bar appears/disappears
- [ ] App doesn't crash when offline

## Notifications
- [ ] Permission request works
- [ ] Morning notification at 8 AM
- [ ] Night notification at 9 PM
- [ ] Tapping notification opens correct screen

## Performance
- [ ] App starts in under 3 seconds
- [ ] No lag on expense logging
- [ ] Charts render smoothly
- [ ] Scrolling is smooth everywhere
- [ ] No memory leaks on long usage
