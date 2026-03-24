-- ══════════════════════════════════════════════════════════════
-- CEDI WISE — DATABASE SCHEMA (PROD READY)
-- ══════════════════════════════════════════════════════════════

-- 1. USERS (PROFILES)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT,
  phone TEXT,
  university TEXT,
  monthly_allowance DECIMAL DEFAULT 0,
  personality TEXT DEFAULT 'coach_esi',
  guilt_check_threshold DECIMAL DEFAULT 30,
  current_xp INTEGER DEFAULT 0,
  current_streak INTEGER DEFAULT 0,
  longest_streak INTEGER DEFAULT 0,
  badges JSONB DEFAULT '[]',
  total_saved_from_guilt_checks DECIMAL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. EXPENSES
CREATE TABLE IF NOT EXISTS public.expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  amount DECIMAL NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  expense_date TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
  is_need BOOLEAN DEFAULT true,
  feeling TEXT,
  guilt_check_shown BOOLEAN DEFAULT false,
  guilt_check_passed BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 3. MONTHLY BUDGETS
CREATE TABLE IF NOT EXISTS public.monthly_budgets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  month TEXT NOT NULL, -- YYYY-MM
  total_allowance DECIMAL NOT NULL,
  tithe_amount DECIMAL DEFAULT 0,
  emergency_amount DECIMAL DEFAULT 0,
  investment_amount DECIMAL DEFAULT 0,
  debt_payment DECIMAL DEFAULT 0,
  living_money DECIMAL NOT NULL,
  weekly_budget DECIMAL NOT NULL,
  daily_budget DECIMAL NOT NULL,
  food_budget DECIMAL DEFAULT 0,
  transport_budget DECIMAL DEFAULT 0,
  data_budget DECIMAL DEFAULT 0,
  academic_budget DECIMAL DEFAULT 0,
  personal_budget DECIMAL DEFAULT 0,
  buffer_budget DECIMAL DEFAULT 0,
  grade TEXT,
  grade_points INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
  UNIQUE(user_id, month)
);

-- 4. WEEKLY ENVELOPES
CREATE TABLE IF NOT EXISTS public.weekly_envelopes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  month TEXT NOT NULL,
  week_number INTEGER NOT NULL,
  budget DECIMAL NOT NULL,
  spent DECIMAL DEFAULT 0,
  unlocked BOOLEAN DEFAULT false,
  leftover DECIMAL DEFAULT 0,
  leftover_action TEXT,
  UNIQUE(user_id, month, week_number)
);

-- 5. EMERGENCY FUND
CREATE TABLE IF NOT EXISTS public.emergency_fund (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  amount DECIMAL NOT NULL,
  type TEXT NOT NULL, -- deposit / withdrawal
  reason TEXT,
  reason_category TEXT,
  is_emergency BOOLEAN DEFAULT false,
  balance_after DECIMAL NOT NULL,
  ai_approved BOOLEAN,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 6. TITHE RECORDS
CREATE TABLE IF NOT EXISTS public.tithe_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  amount DECIMAL NOT NULL,
  type TEXT NOT NULL, -- tithe / offering / seed / special
  week_number INTEGER,
  month TEXT,
  description TEXT,
  paid_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 7. DEBTS
CREATE TABLE IF NOT EXISTS public.debts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL, -- i_owe / owed_to_me
  person_name TEXT NOT NULL,
  amount DECIMAL NOT NULL,
  amount_paid DECIMAL DEFAULT 0,
  reason TEXT,
  status TEXT DEFAULT 'active', -- active / paid / written_off
  reminder_sent BOOLEAN DEFAULT false,
  paid_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 8. INCOME LOG (WINDFALLS)
CREATE TABLE IF NOT EXISTS public.income_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  amount DECIMAL NOT NULL,
  source TEXT,
  source_person TEXT,
  to_debt DECIMAL DEFAULT 0,
  to_emergency DECIMAL DEFAULT 0,
  to_investment DECIMAL DEFAULT 0,
  to_living DECIMAL DEFAULT 0,
  to_tithe DECIMAL DEFAULT 0,
  to_fun DECIMAL DEFAULT 0,
  to_business DECIMAL DEFAULT 0,
  to_savings_goal DECIMAL DEFAULT 0,
  ai_recommendation TEXT,
  user_choice TEXT,
  discussed_with_ai BOOLEAN DEFAULT false,
  income_date TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 9. GAME SESSIONS
CREATE TABLE IF NOT EXISTS public.game_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  difficulty TEXT NOT NULL,
  starting_amount DECIMAL NOT NULL,
  ending_amount DECIMAL NOT NULL,
  days_survived INTEGER NOT NULL,
  score TEXT,
  badges_earned JSONB DEFAULT '[]',
  times_said_no INTEGER DEFAULT 0,
  smart_choices INTEGER DEFAULT 0,
  total_choices INTEGER DEFAULT 0,
  choices JSONB DEFAULT '[]',
  played_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 10. QUIZ PROGRESS
CREATE TABLE IF NOT EXISTS public.quiz_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  level INTEGER NOT NULL,
  stars INTEGER DEFAULT 0,
  score INTEGER DEFAULT 0,
  is_unlocked BOOLEAN DEFAULT false,
  total_xp INTEGER DEFAULT 0,
  daily_streak INTEGER DEFAULT 0,
  last_daily_date TEXT,
  levels JSONB DEFAULT '[]', -- Some versions use a JSON array for all levels
  UNIQUE(user_id, level)
);

-- 11. USER BADGES (Alternative to JSON in users)
CREATE TABLE IF NOT EXISTS public.user_badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  badge_name TEXT NOT NULL,
  badge_type TEXT NOT NULL,
  earned_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
  UNIQUE(user_id, badge_name)
);

-- 12. CHALLENGES
CREATE TABLE IF NOT EXISTS public.challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  month TEXT NOT NULL,
  title TEXT,
  description TEXT,
  type TEXT,
  target DECIMAL,
  progress DECIMAL DEFAULT 0,
  completed BOOLEAN DEFAULT false,
  completed_at TIMESTAMP WITH TIME ZONE,
  UNIQUE(user_id, month)
);

-- 13. DAILY CHECKINS
CREATE TABLE IF NOT EXISTS public.daily_checkins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  checkin_date DATE NOT NULL,
  mood TEXT,
  is_under_budget BOOLEAN,
  xp_awarded INTEGER,
  UNIQUE(user_id, checkin_date)
);

-- 14. CHAT HISTORY
CREATE TABLE IF NOT EXISTS public.chat_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL, -- user / assistant
  content TEXT NOT NULL,
  intent TEXT,
  model_used TEXT,
  feature TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 15. PORTFOLIO (INVESTMENTS)
CREATE TABLE IF NOT EXISTS public.portfolio (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  name TEXT NOT NULL,
  amount_invested DECIMAL NOT NULL,
  expected_rate DECIMAL,
  start_date TIMESTAMP WITH TIME ZONE,
  maturity_date TIMESTAMP WITH TIME ZONE,
  is_auto_reinvest BOOLEAN DEFAULT false,
  status TEXT DEFAULT 'active',
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 16. MEAL LOGS
CREATE TABLE IF NOT EXISTS public.meal_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  meal_type TEXT, -- breakfast / lunch / dinner / snack
  food_name TEXT,
  cost DECIMAL DEFAULT 0,
  is_cooked BOOLEAN DEFAULT true,
  meal_date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 17. BUSINESSES
CREATE TABLE IF NOT EXISTS public.businesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT,
  initial_investment DECIMAL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 18. BUSINESS TRANSACTIONS
CREATE TABLE IF NOT EXISTS public.business_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  business_id UUID REFERENCES public.businesses(id) ON DELETE CASCADE,
  type TEXT NOT NULL, -- income / expense
  amount DECIMAL NOT NULL,
  category TEXT,
  description TEXT,
  tx_date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 19. ASSETS
CREATE TABLE IF NOT EXISTS public.assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  purchase_value DECIMAL NOT NULL,
  current_value DECIMAL NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 20. WEALTH GOALS
CREATE TABLE IF NOT EXISTS public.wealth_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  target_amount DECIMAL NOT NULL,
  current_amount DECIMAL DEFAULT 0,
  target_date TIMESTAMP WITH TIME ZONE,
  status TEXT DEFAULT 'active',
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 21. NUDGES
CREATE TABLE IF NOT EXISTS public.nudges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  receiver_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  message TEXT,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 22. SAVINGS GOALS (Alternative)
CREATE TABLE IF NOT EXISTS public.savings_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  target DECIMAL NOT NULL,
  current DECIMAL DEFAULT 0,
  deadline DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 23. BUDDIES (CONNECTIONS)
CREATE TABLE IF NOT EXISTS public.buddies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  initiator_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  receiver_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending', -- pending / active
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 24. AUDIT LOGS
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  details JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 25. NET WORTH SNAPSHOTS
CREATE TABLE IF NOT EXISTS public.net_worth_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  total_assets DECIMAL NOT NULL,
  total_liabilities DECIMAL NOT NULL,
  net_worth DECIMAL NOT NULL,
  snapshot_date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- RLS POLICIES (Example for users)
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own profile." ON public.users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile." ON public.users FOR UPDATE USING (auth.uid() = id);

-- (In a real scenario, you'd repeat RLS entries for ALL tables)
