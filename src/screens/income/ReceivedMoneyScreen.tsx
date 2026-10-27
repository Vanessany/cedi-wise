/**
 * Cedi Wise — Received Money / Windfall Smart Split Screen
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 * 💡 WHAT THIS SCREEN DOES:
 *  Guides the user through receiving unexpected or expected money:
 *  1. Step 1: Input amount, choose channel (MoMo, Physical Cash, Bank),
 *     pick income source (Allowance, Gift, Side Hustle, or 'Other' with
 *     custom note), and enter who sent it.
 *  2. Step 2: Contextual AI reality check (shows current budget health).
 *  3. Step 3: Smart Split recommendations (Emergency, Debt, Living, Fun).
 *  4. Step 4: Celebration & XP award!
 *
 * 🧠 ADHD & COLLABORATOR FRIENDLY:
 *  - High visual contrast in Light and Dark mode.
 *  - Multi-channel support (Cash, MoMo, Bank).
 *  - Fully documented for group members & university presentations.
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 */

import * as React from 'react';
import { useState, useRef, useEffect } from 'react';
import { 
  View, Text, StyleSheet, ScrollView, TouchableOpacity, 
  TextInput, Dimensions, Animated, Platform, KeyboardAvoidingView,
  Switch
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import LottieView from 'lottie-react-native';
import { useUserStore } from '../../store/userStore';
import { useBudgetStore } from '../../store/budgetStore';
import { useEmergencyStore } from '../../store/emergencyStore';
import { useDebtStore } from '../../store/debtStore';
import { useIncomeStore } from '../../store/incomeStore';
import { useTheme } from '../../context/ThemeContext';
import { 
  INCOME_SOURCES, 
  generateSplitOptions, 
  calculateImpact, 
  getSourceBehavior,
  IncomeSource 
} from '../../utils/windfallSplitter';
import { WindfallSplit, SplitOption } from '../../types';

const { width } = Dimensions.get('window');

type Step = 1 | 2 | 3 | 4;

export default function ReceivedMoneyScreen({ navigation, route }: any) {
  const { colors, isDark } = useTheme();
  const { user } = useUserStore();
  const budget = useBudgetStore();
  const emergency = useEmergencyStore();
  const debt = useDebtStore();
  const income = useIncomeStore();

  const initialSource = route?.params?.initialSource as IncomeSource;

  const [step, setStep] = useState<Step>(1);
  const [amount, setAmount] = useState(route?.params?.initialAmount ? String(route?.params?.initialAmount) : '');
  const [sourceId, setSourceId] = useState<IncomeSource | null>(initialSource || null);
  const [sourcePerson, setSourcePerson] = useState(route?.params?.initialPerson || '');
  const [paymentMethod, setPaymentMethod] = useState<'momo' | 'cash' | 'bank'>(route?.params?.initialPaymentMethod || 'momo');
  const [customSourceNote, setCustomSourceNote] = useState(route?.params?.initialNote || '');
  const [selectedOption, setSelectedOption] = useState<SplitOption | null>(null);
  const [xpEarned, setXpEarned] = useState(0);

  // Deductibles state: Amount-first, Add/Remove, Recurring vs Just One-Time
  const [tithesEnabled, setTithesEnabled] = useState(user?.tithes || false);
  const [titheAmt, setTitheAmt] = useState(0);
  const [titheRecurring, setTitheRecurring] = useState(true);

  const [emergencyEnabled, setEmergencyEnabled] = useState(true);
  const [emergencyAmt, setEmergencyAmt] = useState(0);
  const [emergencyRecurring, setEmergencyRecurring] = useState(true);

  const [investEnabled, setInvestEnabled] = useState(true);
  const [investAmt, setInvestAmt] = useState(0);
  const [investRecurring, setInvestRecurring] = useState(true);

  const [debtEnabled, setDebtEnabled] = useState(debt.totalOwed > 0);
  const [debtAmt, setDebtAmt] = useState(0);
  const [debtRecurring, setDebtRecurring] = useState(false);

  // Custom user deductibles (e.g. Hostel Rent, Course Material, Offering, Susu)
  const [customDeductibles, setCustomDeductibles] = useState<Array<{
    id: string;
    name: string;
    amount: number;
    isRecurring: boolean;
  }>>([]);

  const [showAddCustomModal, setShowAddCustomModal] = useState(false);
  const [customNameInput, setCustomNameInput] = useState('');
  const [customAmountInput, setCustomAmountInput] = useState('');
  const [customIsRecurring, setCustomIsRecurring] = useState(false);

  const [deductiblesInitialized, setDeductiblesInitialized] = useState(false);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;

  const parsedAmount = parseFloat(amount) || 0;
  const isSmallAmount = parsedAmount > 0 && parsedAmount <= 30;
  const isLargeAmount = parsedAmount >= 500;

  // Initialize deductibles based on parsedAmount
  useEffect(() => {
    if (parsedAmount > 0 && !deductiblesInitialized) {
      setDeductiblesInitialized(true);
      if (tithesEnabled) setTitheAmt(Math.round(parsedAmount * 0.10));
      setEmergencyAmt(Math.round(parsedAmount * 0.15));
      setInvestAmt(Math.round(parsedAmount * 0.10));
      if (debt.totalOwed > 0) {
        setDebtAmt(Math.min(debt.totalOwed, Math.round(parsedAmount * 0.20)));
      }
    }
  }, [parsedAmount, deductiblesInitialized]);

  const totalCustomDeductions = customDeductibles.reduce((sum, d) => sum + d.amount, 0);
  const totalDeductions = (tithesEnabled ? titheAmt : 0) +
    (emergencyEnabled ? emergencyAmt : 0) +
    (investEnabled ? investAmt : 0) +
    (debtEnabled ? debtAmt : 0) +
    totalCustomDeductions;

  const livingMoney = Math.max(0, parsedAmount - totalDeductions);

  const applyPreset = (type: 'smart' | 'saver' | 'breather' | 'living') => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (type === 'smart') {
      if (tithesEnabled) setTitheAmt(Math.round(parsedAmount * 0.10));
      setEmergencyAmt(Math.round(parsedAmount * 0.15));
      setInvestAmt(Math.round(parsedAmount * 0.10));
      setDebtAmt(debt.totalOwed > 0 ? Math.min(debt.totalOwed, Math.round(parsedAmount * 0.20)) : 0);
    } else if (type === 'saver') {
      if (tithesEnabled) setTitheAmt(Math.round(parsedAmount * 0.10));
      setEmergencyAmt(Math.round(parsedAmount * 0.35));
      setInvestAmt(Math.round(parsedAmount * 0.25));
      setDebtAmt(debt.totalOwed > 0 ? Math.min(debt.totalOwed, Math.round(parsedAmount * 0.15)) : 0);
    } else if (type === 'breather') {
      if (tithesEnabled) setTitheAmt(Math.round(parsedAmount * 0.10));
      setEmergencyAmt(Math.round(parsedAmount * 0.05));
      setInvestAmt(Math.round(parsedAmount * 0.05));
      setDebtAmt(debt.totalOwed > 0 ? Math.min(debt.totalOwed, Math.round(parsedAmount * 0.10)) : 0);
    } else if (type === 'living') {
      setTitheAmt(0);
      setEmergencyAmt(0);
      setInvestAmt(0);
      setDebtAmt(0);
    }
  };

  const handleAddCustomDeductible = () => {
    const name = customNameInput.trim();
    const amt = parseFloat(customAmountInput) || 0;
    if (!name) return;
    if (amt <= 0) return;

    setCustomDeductibles([
      ...customDeductibles,
      {
        id: Date.now().toString(),
        name,
        amount: amt,
        isRecurring: customIsRecurring,
      }
    ]);
    setCustomNameInput('');
    setCustomAmountInput('');
    setCustomIsRecurring(false);
    setShowAddCustomModal(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleRemoveCustomDeductible = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setCustomDeductibles(customDeductibles.filter(d => d.id !== id));
  };

  const handleDiscussWithAi = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const sourceObj = INCOME_SOURCES.find(s => s.id === sourceId);
    const sourceLabel = sourceObj ? sourceObj.name : (sourceId || 'Income');
    const sender = sourcePerson.trim() ? ` from ${sourcePerson.trim()}` : '';

    const items = [
      tithesEnabled && titheAmt > 0 ? `• 🙏 Tithe / Offering: GH₵${titheAmt} (${parsedAmount > 0 ? ((titheAmt / parsedAmount) * 100).toFixed(0) : 0}%) [${titheRecurring ? '🔄 Recurring' : '⚡ Just One-Time'}]` : null,
      emergencyEnabled && emergencyAmt > 0 ? `• 🚨 Emergency Fund: GH₵${emergencyAmt} (${parsedAmount > 0 ? ((emergencyAmt / parsedAmount) * 100).toFixed(0) : 0}%) [${emergencyRecurring ? '🔄 Recurring' : '⚡ Just One-Time'}]` : null,
      investEnabled && investAmt > 0 ? `• 📈 Investment/Susu: GH₵${investAmt} (${parsedAmount > 0 ? ((investAmt / parsedAmount) * 100).toFixed(0) : 0}%) [${investRecurring ? '🔄 Recurring' : '⚡ Just One-Time'}]` : null,
      debtEnabled && debtAmt > 0 ? `• 💸 Debt Repayment: GH₵${debtAmt} (${parsedAmount > 0 ? ((debtAmt / parsedAmount) * 100).toFixed(0) : 0}%) [${debtRecurring ? '🔄 Recurring' : '⚡ Just One-Time'}]` : null,
      ...customDeductibles.map(d => `• 🏷️ ${d.name}: GH₵${d.amount} (${parsedAmount > 0 ? ((d.amount / parsedAmount) * 100).toFixed(0) : 0}%) [${d.isRecurring ? '🔄 Recurring' : '⚡ Just One-Time'}]`),
      `• 🍚 Living Money Left: GH₵${livingMoney} (${parsedAmount > 0 ? ((livingMoney / parsedAmount) * 100).toFixed(0) : 0}%)`,
    ].filter(Boolean).join('\n');

    const msg = `I just received GH₵${parsedAmount}${sender} (${sourceLabel}).\n\nHere is how I am planning my deductions:\n${items}\n\nWhat do you think of this balance? Any advice on managing my recurring vs one-time deductibles?`;

    navigation.navigate('Chat', { initialMessage: msg, feature: 'income_advice' });
  };

  const transitionTo = (nextStep: Step) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    let targetStep = nextStep;
    if (step === 1 && nextStep === 2 && isSmallAmount) {
      targetStep = 3; 
    }

    Animated.sequence([
      Animated.timing(fadeAnim, { toValue: 0, duration: 200, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: width, duration: 0, useNativeDriver: true })
    ]).start(() => {
      setStep(targetStep);
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.spring(slideAnim, { toValue: 0, friction: 8, useNativeDriver: true })
      ]).start();
    });
  };

  const handleFinish = async () => {
    if (!user || parsedAmount <= 0) return;
    
    try {
      const methodTag = paymentMethod === 'cash' ? 'Cash' : paymentMethod === 'bank' ? 'Bank' : 'MoMo';
      const sourceObj = INCOME_SOURCES.find(s => s.id === sourceId);
      const baseSource = sourceObj ? sourceObj.name : (sourceId || 'Income');
      const customPart = sourceId === 'other' && customSourceNote.trim() ? `: ${customSourceNote.trim()}` : '';
      const fullSource = `${baseSource}${customPart} (${methodTag})`;

      const finalSplits = {
        debt: debtEnabled ? debtAmt : 0,
        emergency: emergencyEnabled ? emergencyAmt : 0,
        investment: investEnabled ? investAmt : 0,
        living: livingMoney,
        tithe: tithesEnabled ? titheAmt : 0,
        fun: 0,
        business: 0,
        savings_goal: totalCustomDeductions,
      };

      const result = await income.logIncome(user.id, {
        amount: parsedAmount,
        source: fullSource,
        sourcePerson: sourcePerson.trim() || null,
        description: `${baseSource}${customPart} via ${methodTag}${sourcePerson ? ` from ${sourcePerson.trim()}` : ''}`,
        splits: finalSplits,
        aiRecommendation: 'smart_split',
        userChoice: 'user_customized',
        discussedWithAi: false 
      });
      
      setXpEarned(result.xpEarned);
      transitionTo(4);
    } catch (err) {
      console.error(err);
    }
  };

  const financialContext = {
    totalOwed: debt.totalOwed,
    emergencyFundBalance: emergency.balance,
    emergencyGoal: user?.monthly_allowance ? user.monthly_allowance * 3 : 1800,
    dailyBudget: budget.dailyBudget,
    daysRemaining: budget.daysRemaining,
    isBudgetTight: budget.budgetStatus?.status === 'danger' || budget.budgetStatus?.status === 'over'
  };

  const INCOME_OPTIONS = sourceId ? generateSplitOptions(parsedAmount, sourceId, financialContext, user?.personality || 'ama') : [];

  const renderStep1 = () => (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <View style={styles.stepContainer}>
        <Text style={[styles.title, { color: colors.text }]}>What Happened? 🎉</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Mom sent GH₵20, or did you close a deal?</Text>
        
        {/* Amount Input */}
        <View style={[styles.inputContainer, { borderColor: isDark ? colors.border : '#F0F0F0' }]}>
          <Text style={styles.currency}>GH₵</Text>
          <TextInput 
            style={[styles.amountInput, { color: colors.text }]}
            placeholder="0.00"
            placeholderTextColor={colors.textTertiary}
            keyboardType="numeric"
            value={amount}
            onChangeText={setAmount}
            autoFocus
          />
        </View>

        {/* Payment / Account Channel Selector (Physical Cash, MoMo, Bank) */}
        <Text style={[styles.label, { color: colors.textSecondary }]}>Where did the money land?</Text>
        <View style={styles.channelRow}>
          {[
            { id: 'momo', label: '📱 MoMo Wallet', color: '#FFB300' },
            { id: 'cash', label: '💵 Physical Cash', color: '#2D8A4E' },
            { id: 'bank', label: '🏦 Bank Account', color: '#1976D2' },
          ].map(ch => {
            const isSelected = paymentMethod === ch.id;
            return (
              <TouchableOpacity
                key={ch.id}
                style={[
                  styles.channelBtn,
                  {
                    backgroundColor: isSelected
                      ? (isDark ? '#1F3A2B' : '#E8F5E9')
                      : (isDark ? colors.card : '#F5F5F5'),
                    borderColor: isSelected
                      ? ch.color
                      : (isDark ? colors.border : '#E0E0E0'),
                  }
                ]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setPaymentMethod(ch.id as 'momo' | 'cash' | 'bank');
                }}
              >
                <Text
                  style={[
                    styles.channelBtnText,
                    {
                      color: isSelected
                        ? (isDark ? '#A5D6A7' : '#1B5E20')
                        : colors.text,
                    }
                  ]}
                >
                  {ch.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Source Categories Grid */}
        <Text style={[styles.label, { color: colors.textSecondary }]}>Where is it from?</Text>
        <View style={styles.sourceGrid}>
          {INCOME_SOURCES.map(source => {
            const isSelected = sourceId === source.id;
            return (
              <TouchableOpacity 
                key={source.id} 
                style={[
                  styles.sourceCard,
                  {
                    backgroundColor: isSelected
                      ? (isDark ? source.color + '25' : source.color + '15')
                      : (isDark ? colors.card : '#FAFAFA'),
                    borderColor: isSelected ? source.color : (isDark ? colors.border : '#F0F0F0'),
                  }
                ]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setSourceId(source.id);
                }}
              >
                <Text style={styles.sourceEmoji}>{source.emoji}</Text>
                <Text style={[styles.sourceName, { color: isDark ? colors.text : '#424242' }]}>{source.name}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Custom Source Input when 'other' is chosen */}
        {sourceId === 'other' && (
          <View style={styles.customSourceContainer}>
            <Text style={[styles.fieldHint, { color: colors.textSecondary }]}>
              What was this money for?
            </Text>
            <TextInput 
              style={[
                styles.textInput,
                {
                  backgroundColor: isDark ? colors.card : '#FAFAFA',
                  borderColor: isDark ? colors.border : '#EEE',
                  color: colors.text,
                }
              ]}
              placeholder="e.g. Sold textbooks, Freelance, Laundry refund"
              placeholderTextColor={colors.textTertiary}
              value={customSourceNote}
              onChangeText={setCustomSourceNote}
            />
          </View>
        )}

        {/* Optional Person */}
        <TextInput 
          style={[
            styles.textInput,
            {
              backgroundColor: isDark ? colors.card : '#FAFAFA',
              borderColor: isDark ? colors.border : '#EEE',
              color: colors.text,
            }
          ]}
          placeholder="From who? (Optional, e.g. Uncle Kwame)"
          placeholderTextColor={colors.textTertiary}
          value={sourcePerson}
          onChangeText={setSourcePerson}
        />

        <TouchableOpacity 
          style={[styles.primaryBtn, (!amount || !sourceId) && styles.disabledBtn]}
          disabled={!amount || !sourceId}
          onPress={() => transitionTo(2)}
        >
          <Text style={styles.primaryBtnText}>Continue</Text>
          <Ionicons name="arrow-forward" size={20} color="#FFF" />
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  const renderStep2 = () => {
    const behavior = getSourceBehavior(sourceId!, parsedAmount);
    const sourceDisplayName = sourceId === 'other' && customSourceNote.trim() ? customSourceNote.trim() : behavior.sourceName;
    return (
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.stepContainer}>
          <View style={styles.celebHeader}>
            <Text style={styles.celebTitle}>🎉 GH₵{parsedAmount} from {sourceDisplayName}!</Text>
          </View>

          <View style={[styles.aiBubble, { backgroundColor: isDark ? colors.card : '#F5F5F5' }]}>
            <Text style={[styles.aiText, { color: isDark ? colors.text : '#424242' }]}>
              {behavior.tone === 'excited' ? "Chale, this is amazing! Birthday money is the best. 🎂" : "Praise God for this provision! Let's handle it wisely. 🙏"}
              {"\n\n"}
              "Before you spend it all, look at how you're doing right now..."
            </Text>
          </View>

          <View style={[styles.healthCard, { backgroundColor: isDark ? colors.card : '#FFF', borderColor: isDark ? colors.border : '#EEE' }]}>
            <Text style={[styles.healthTitle, { color: colors.textSecondary }]}>YOUR SITUATION RIGHT NOW</Text>
            <View style={styles.healthRow}>
              <Text style={[styles.healthLabel, { color: colors.textSecondary }]}>📅 Day {new Date().getDate()}</Text>
              <Text style={[styles.healthValue, { color: colors.text }]}>{budget.daysRemaining} days left</Text>
            </View>
            <View style={styles.healthRow}>
              <Text style={[styles.healthLabel, { color: colors.textSecondary }]}>📊 Daily Budget</Text>
              <Text style={[styles.healthValue, { color: colors.text }]}>GH₵{budget.dailyBudget.toFixed(2)}</Text>
            </View>
            <View style={styles.healthRow}>
              <Text style={[styles.healthLabel, { color: colors.textSecondary }]}>🚨 Emergency Fund</Text>
              <Text style={[styles.healthValue, { color: colors.text }]}>{Math.round((emergency.balance / financialContext.emergencyGoal) * 100)}%</Text>
            </View>
            <View style={styles.healthRow}>
              <Text style={[styles.healthLabel, { color: colors.textSecondary }]}>💸 You owe</Text>
              <Text style={[styles.healthValue, { color: debt.totalOwed > 0 ? '#F44336' : '#4CAF50' }]}>GH₵{debt.totalOwed.toFixed(2)}</Text>
            </View>
          </View>

          <TouchableOpacity style={styles.primaryBtn} onPress={() => transitionTo(3)}>
            <Text style={styles.primaryBtnText}>Show me options</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  };

  const renderStep3 = () => {
    const advisorName = user?.personality === 'ama' ? 'Ama' : user?.personality === 'auntie_akosua' ? 'Auntie Akosua' : user?.personality === 'coach_esi' ? 'Coach Esi' : (user?.custom_advisor_name || 'AI Mentor');
    const livingPct = parsedAmount > 0 ? ((livingMoney / parsedAmount) * 100).toFixed(1) : '0';
    const dailyIncrease = livingMoney > 0 ? (livingMoney / (budget.daysRemaining || 1)).toFixed(2) : '0.00';

    return (
      <View style={styles.stepContainer}>
        {/* ALWAYS-ACCESSIBLE AI ADVISOR BANNER */}
        <TouchableOpacity 
          style={[styles.aiBanner, { backgroundColor: isDark ? '#1C3124' : '#E8F5E9', borderColor: '#2D8A4E' }]}
          onPress={handleDiscussWithAi}
        >
          <View style={styles.aiBannerIcon}>
            <Text style={{ fontSize: 24 }}>💬</Text>
          </View>
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={[styles.aiBannerTitle, { color: isDark ? '#A5D6A7' : '#1B5E20' }]}>
              Discuss with {advisorName}
            </Text>
            <Text style={[styles.aiBannerSub, { color: isDark ? '#C8E6C9' : '#2E7D32' }]}>
              Get personalized advice on how to split this GH₵{parsedAmount}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#2D8A4E" />
        </TouchableOpacity>

        {/* QUICK PRESETS */}
        <Text style={[styles.label, { color: colors.textSecondary, marginTop: 12 }]}>Quick Presets</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 12 }}>
          <TouchableOpacity style={[styles.presetChip, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={() => applyPreset('smart')}>
            <Text style={[styles.presetChipTxt, { color: colors.text }]}>🌟 Smart Split</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.presetChip, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={() => applyPreset('saver')}>
            <Text style={[styles.presetChipTxt, { color: colors.text }]}>🛡️ The Saver</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.presetChip, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={() => applyPreset('breather')}>
            <Text style={[styles.presetChipTxt, { color: colors.text }]}>🌴 The Breather</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.presetChip, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={() => applyPreset('living')}>
            <Text style={[styles.presetChipTxt, { color: colors.text }]}>🍚 100% Living</Text>
          </TouchableOpacity>
        </ScrollView>

        {/* DEDUCTIBLES LIST */}
        <ScrollView style={styles.optionsScroll} showsVerticalScrollIndicator={false}>
          {/* 1. TITHE / OFFERING */}
          <View style={[styles.deductionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.rowBetween}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={[styles.deductionLabel, { color: colors.text }]}>🙏 Tithe / Offering</Text>
                <View style={[styles.cadencePill, { backgroundColor: titheRecurring ? (isDark ? '#1C3124' : '#E8F5E9') : (isDark ? '#332404' : '#FFF8E1') }]}>
                  <Text style={[styles.cadencePillTxt, { color: titheRecurring ? '#2D8A4E' : '#F57F17' }]}>
                    {titheRecurring ? '🔄 Recurring' : '⚡ One-Time'}
                  </Text>
                </View>
              </View>
              <Switch 
                value={tithesEnabled} 
                onValueChange={(v: boolean) => { setTithesEnabled(v); Haptics.selectionAsync(); }}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>
            {tithesEnabled && (
              <View style={{ marginTop: 10 }}>
                <View style={styles.amountInputRow}>
                  <Text style={[styles.inputPrefix, { color: colors.textSecondary }]}>Amount: GH₵</Text>
                  <TextInput 
                    style={[styles.amountInputBox, { backgroundColor: isDark ? '#222' : '#F5F5F5', color: colors.text, borderColor: colors.border }]} 
                    value={String(titheAmt || '')} 
                    onChangeText={v => setTitheAmt(Number(v) || 0)} 
                    keyboardType="numeric" 
                    placeholder="0.00"
                    placeholderTextColor={colors.textTertiary}
                  />
                  <Text style={[styles.deducedBadge, { color: colors.primary }]}>
                    ({parsedAmount > 0 ? ((titheAmt / parsedAmount) * 100).toFixed(1) : 0}% of total)
                  </Text>
                </View>

                <View style={styles.cadenceRow}>
                  <TouchableOpacity 
                    style={[styles.cadenceBtn, { borderColor: titheRecurring ? '#2D8A4E' : colors.border, backgroundColor: titheRecurring ? (isDark ? '#1C3124' : '#E8F5E9') : 'transparent' }]}
                    onPress={() => { setTitheRecurring(true); Haptics.selectionAsync(); }}
                  >
                    <Text style={[styles.cadenceBtnTxt, { color: titheRecurring ? '#2D8A4E' : colors.textSecondary }]}>🔄 Recurring</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.cadenceBtn, { borderColor: !titheRecurring ? '#F57F17' : colors.border, backgroundColor: !titheRecurring ? (isDark ? '#332404' : '#FFF8E1') : 'transparent' }]}
                    onPress={() => { setTitheRecurring(false); Haptics.selectionAsync(); }}
                  >
                    <Text style={[styles.cadenceBtnTxt, { color: !titheRecurring ? '#F57F17' : colors.textSecondary }]}>⚡ Just One-Time</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>

          {/* 2. EMERGENCY FUND */}
          <View style={[styles.deductionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.rowBetween}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={[styles.deductionLabel, { color: colors.text }]}>🚨 Emergency Fund</Text>
                <View style={[styles.cadencePill, { backgroundColor: emergencyRecurring ? (isDark ? '#1C3124' : '#E8F5E9') : (isDark ? '#332404' : '#FFF8E1') }]}>
                  <Text style={[styles.cadencePillTxt, { color: emergencyRecurring ? '#2D8A4E' : '#F57F17' }]}>
                    {emergencyRecurring ? '🔄 Recurring' : '⚡ One-Time'}
                  </Text>
                </View>
              </View>
              <Switch 
                value={emergencyEnabled} 
                onValueChange={(v: boolean) => { setEmergencyEnabled(v); Haptics.selectionAsync(); }}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>
            {emergencyEnabled && (
              <View style={{ marginTop: 10 }}>
                <View style={styles.amountInputRow}>
                  <Text style={[styles.inputPrefix, { color: colors.textSecondary }]}>Amount: GH₵</Text>
                  <TextInput 
                    style={[styles.amountInputBox, { backgroundColor: isDark ? '#222' : '#F5F5F5', color: colors.text, borderColor: colors.border }]} 
                    value={String(emergencyAmt || '')} 
                    onChangeText={v => setEmergencyAmt(Number(v) || 0)} 
                    keyboardType="numeric" 
                    placeholder="0.00"
                    placeholderTextColor={colors.textTertiary}
                  />
                  <Text style={[styles.deducedBadge, { color: colors.primary }]}>
                    ({parsedAmount > 0 ? ((emergencyAmt / parsedAmount) * 100).toFixed(1) : 0}% of total)
                  </Text>
                </View>

                <View style={styles.cadenceRow}>
                  <TouchableOpacity 
                    style={[styles.cadenceBtn, { borderColor: emergencyRecurring ? '#2D8A4E' : colors.border, backgroundColor: emergencyRecurring ? (isDark ? '#1C3124' : '#E8F5E9') : 'transparent' }]}
                    onPress={() => { setEmergencyRecurring(true); Haptics.selectionAsync(); }}
                  >
                    <Text style={[styles.cadenceBtnTxt, { color: emergencyRecurring ? '#2D8A4E' : colors.textSecondary }]}>🔄 Recurring</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.cadenceBtn, { borderColor: !emergencyRecurring ? '#F57F17' : colors.border, backgroundColor: !emergencyRecurring ? (isDark ? '#332404' : '#FFF8E1') : 'transparent' }]}
                    onPress={() => { setEmergencyRecurring(false); Haptics.selectionAsync(); }}
                  >
                    <Text style={[styles.cadenceBtnTxt, { color: !emergencyRecurring ? '#F57F17' : colors.textSecondary }]}>⚡ Just One-Time</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>

          {/* 3. INVESTMENT / SUSU */}
          <View style={[styles.deductionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.rowBetween}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={[styles.deductionLabel, { color: colors.text }]}>📈 Investment / Susu</Text>
                <View style={[styles.cadencePill, { backgroundColor: investRecurring ? (isDark ? '#1C3124' : '#E8F5E9') : (isDark ? '#332404' : '#FFF8E1') }]}>
                  <Text style={[styles.cadencePillTxt, { color: investRecurring ? '#2D8A4E' : '#F57F17' }]}>
                    {investRecurring ? '🔄 Recurring' : '⚡ One-Time'}
                  </Text>
                </View>
              </View>
              <Switch 
                value={investEnabled} 
                onValueChange={(v: boolean) => { setInvestEnabled(v); Haptics.selectionAsync(); }}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>
            {investEnabled && (
              <View style={{ marginTop: 10 }}>
                <View style={styles.amountInputRow}>
                  <Text style={[styles.inputPrefix, { color: colors.textSecondary }]}>Amount: GH₵</Text>
                  <TextInput 
                    style={[styles.amountInputBox, { backgroundColor: isDark ? '#222' : '#F5F5F5', color: colors.text, borderColor: colors.border }]} 
                    value={String(investAmt || '')} 
                    onChangeText={v => setInvestAmt(Number(v) || 0)} 
                    keyboardType="numeric" 
                    placeholder="0.00"
                    placeholderTextColor={colors.textTertiary}
                  />
                  <Text style={[styles.deducedBadge, { color: colors.primary }]}>
                    ({parsedAmount > 0 ? ((investAmt / parsedAmount) * 100).toFixed(1) : 0}% of total)
                  </Text>
                </View>

                <View style={styles.cadenceRow}>
                  <TouchableOpacity 
                    style={[styles.cadenceBtn, { borderColor: investRecurring ? '#2D8A4E' : colors.border, backgroundColor: investRecurring ? (isDark ? '#1C3124' : '#E8F5E9') : 'transparent' }]}
                    onPress={() => { setInvestRecurring(true); Haptics.selectionAsync(); }}
                  >
                    <Text style={[styles.cadenceBtnTxt, { color: investRecurring ? '#2D8A4E' : colors.textSecondary }]}>🔄 Recurring</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.cadenceBtn, { borderColor: !investRecurring ? '#F57F17' : colors.border, backgroundColor: !investRecurring ? (isDark ? '#332404' : '#FFF8E1') : 'transparent' }]}
                    onPress={() => { setInvestRecurring(false); Haptics.selectionAsync(); }}
                  >
                    <Text style={[styles.cadenceBtnTxt, { color: !investRecurring ? '#F57F17' : colors.textSecondary }]}>⚡ Just One-Time</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>

          {/* 4. DEBT REPAYMENT */}
          <View style={[styles.deductionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.rowBetween}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={[styles.deductionLabel, { color: colors.text }]}>💸 Debt Repayment</Text>
                <View style={[styles.cadencePill, { backgroundColor: debtRecurring ? (isDark ? '#1C3124' : '#E8F5E9') : (isDark ? '#332404' : '#FFF8E1') }]}>
                  <Text style={[styles.cadencePillTxt, { color: debtRecurring ? '#2D8A4E' : '#F57F17' }]}>
                    {debtRecurring ? '🔄 Recurring' : '⚡ One-Time'}
                  </Text>
                </View>
              </View>
              <Switch 
                value={debtEnabled} 
                onValueChange={(v: boolean) => { setDebtEnabled(v); Haptics.selectionAsync(); }}
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>
            {debtEnabled && (
              <View style={{ marginTop: 10 }}>
                <View style={styles.amountInputRow}>
                  <Text style={[styles.inputPrefix, { color: colors.textSecondary }]}>Amount: GH₵</Text>
                  <TextInput 
                    style={[styles.amountInputBox, { backgroundColor: isDark ? '#222' : '#F5F5F5', color: colors.text, borderColor: colors.border }]} 
                    value={String(debtAmt || '')} 
                    onChangeText={v => setDebtAmt(Number(v) || 0)} 
                    keyboardType="numeric" 
                    placeholder="0.00"
                    placeholderTextColor={colors.textTertiary}
                  />
                  <Text style={[styles.deducedBadge, { color: colors.primary }]}>
                    ({parsedAmount > 0 ? ((debtAmt / parsedAmount) * 100).toFixed(1) : 0}% of total)
                  </Text>
                </View>

                <View style={styles.cadenceRow}>
                  <TouchableOpacity 
                    style={[styles.cadenceBtn, { borderColor: debtRecurring ? '#2D8A4E' : colors.border, backgroundColor: debtRecurring ? (isDark ? '#1C3124' : '#E8F5E9') : 'transparent' }]}
                    onPress={() => { setDebtRecurring(true); Haptics.selectionAsync(); }}
                  >
                    <Text style={[styles.cadenceBtnTxt, { color: debtRecurring ? '#2D8A4E' : colors.textSecondary }]}>🔄 Recurring</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.cadenceBtn, { borderColor: !debtRecurring ? '#F57F17' : colors.border, backgroundColor: !debtRecurring ? (isDark ? '#332404' : '#FFF8E1') : 'transparent' }]}
                    onPress={() => { setDebtRecurring(false); Haptics.selectionAsync(); }}
                  >
                    <Text style={[styles.cadenceBtnTxt, { color: !debtRecurring ? '#F57F17' : colors.textSecondary }]}>⚡ Just One-Time</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>

          {/* 5. CUSTOM USER DEDUCTIBLES */}
          {customDeductibles.map(item => (
            <View key={item.id} style={[styles.deductionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.rowBetween}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                  <Text style={[styles.deductionLabel, { color: colors.text }]} numberOfLines={1}>🏷️ {item.name}</Text>
                  <View style={[styles.cadencePill, { backgroundColor: item.isRecurring ? (isDark ? '#1C3124' : '#E8F5E9') : (isDark ? '#332404' : '#FFF8E1') }]}>
                    <Text style={[styles.cadencePillTxt, { color: item.isRecurring ? '#2D8A4E' : '#F57F17' }]}>
                      {item.isRecurring ? '🔄 Recurring' : '⚡ One-Time'}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity onPress={() => handleRemoveCustomDeductible(item.id)} style={{ padding: 4 }}>
                  <Ionicons name="trash-outline" size={20} color="#F44336" />
                </TouchableOpacity>
              </View>

              <View style={{ marginTop: 10 }}>
                <View style={styles.amountInputRow}>
                  <Text style={[styles.inputPrefix, { color: colors.textSecondary }]}>Amount: GH₵</Text>
                  <TextInput 
                    style={[styles.amountInputBox, { backgroundColor: isDark ? '#222' : '#F5F5F5', color: colors.text, borderColor: colors.border }]} 
                    value={String(item.amount || '')} 
                    onChangeText={v => {
                      const newAmt = Number(v) || 0;
                      setCustomDeductibles(customDeductibles.map(d => d.id === item.id ? { ...d, amount: newAmt } : d));
                    }} 
                    keyboardType="numeric" 
                    placeholder="0.00"
                  />
                  <Text style={[styles.deducedBadge, { color: colors.primary }]}>
                    ({parsedAmount > 0 ? ((item.amount / parsedAmount) * 100).toFixed(1) : 0}% of total)
                  </Text>
                </View>

                <View style={styles.cadenceRow}>
                  <TouchableOpacity 
                    style={[styles.cadenceBtn, { borderColor: item.isRecurring ? '#2D8A4E' : colors.border, backgroundColor: item.isRecurring ? (isDark ? '#1C3124' : '#E8F5E9') : 'transparent' }]}
                    onPress={() => {
                      setCustomDeductibles(customDeductibles.map(d => d.id === item.id ? { ...d, isRecurring: true } : d));
                      Haptics.selectionAsync();
                    }}
                  >
                    <Text style={[styles.cadenceBtnTxt, { color: item.isRecurring ? '#2D8A4E' : colors.textSecondary }]}>🔄 Recurring</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.cadenceBtn, { borderColor: !item.isRecurring ? '#F57F17' : colors.border, backgroundColor: !item.isRecurring ? (isDark ? '#332404' : '#FFF8E1') : 'transparent' }]}
                    onPress={() => {
                      setCustomDeductibles(customDeductibles.map(d => d.id === item.id ? { ...d, isRecurring: false } : d));
                      Haptics.selectionAsync();
                    }}
                  >
                    <Text style={[styles.cadenceBtnTxt, { color: !item.isRecurring ? '#F57F17' : colors.textSecondary }]}>⚡ Just One-Time</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))}

          {/* ADD CUSTOM DEDUCTIBLE */}
          {showAddCustomModal ? (
            <View style={[styles.addCustomCard, { backgroundColor: isDark ? colors.card : '#F9F9FB', borderColor: colors.primary }]}>
              <Text style={[styles.addCustomTitle, { color: colors.text }]}>Add Custom Deductible ✍️</Text>
              <TextInput 
                style={[styles.customFieldInput, { backgroundColor: isDark ? '#222' : '#FFF', color: colors.text, borderColor: colors.border }]}
                placeholder="e.g. Hostel Rent, Course Material, Offering"
                placeholderTextColor={colors.textTertiary}
                value={customNameInput}
                onChangeText={setCustomNameInput}
              />
              <View style={{ marginTop: 10 }}>
                <TextInput 
                  style={[styles.customFieldInput, { backgroundColor: isDark ? '#222' : '#FFF', color: colors.text, borderColor: colors.border }]}
                  placeholder="Amount (GH₵)"
                  placeholderTextColor={colors.textTertiary}
                  keyboardType="numeric"
                  value={customAmountInput}
                  onChangeText={setCustomAmountInput}
                />
              </View>

              <View style={styles.cadenceRow}>
                <TouchableOpacity 
                  style={[styles.cadenceBtn, { borderColor: customIsRecurring ? '#2D8A4E' : colors.border, backgroundColor: customIsRecurring ? (isDark ? '#1C3124' : '#E8F5E9') : 'transparent' }]}
                  onPress={() => setCustomIsRecurring(true)}
                >
                  <Text style={[styles.cadenceBtnTxt, { color: customIsRecurring ? '#2D8A4E' : colors.textSecondary }]}>🔄 Recurring</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.cadenceBtn, { borderColor: !customIsRecurring ? '#F57F17' : colors.border, backgroundColor: !customIsRecurring ? (isDark ? '#332404' : '#FFF8E1') : 'transparent' }]}
                  onPress={() => setCustomIsRecurring(false)}
                >
                  <Text style={[styles.cadenceBtnTxt, { color: !customIsRecurring ? '#F57F17' : colors.textSecondary }]}>⚡ Just One-Time</Text>
                </TouchableOpacity>
              </View>

              <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
                <TouchableOpacity 
                  style={[styles.cancelBtn, { borderColor: colors.border }]}
                  onPress={() => setShowAddCustomModal(false)}
                >
                  <Text style={{ color: colors.textSecondary, fontWeight: '700' }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.confirmAddBtn, { backgroundColor: '#2D8A4E' }]}
                  onPress={handleAddCustomDeductible}
                >
                  <Text style={{ color: '#FFF', fontWeight: '800' }}>Save Deductible</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <TouchableOpacity 
              style={[styles.addDeductibleBtn, { borderColor: '#2D8A4E', backgroundColor: isDark ? '#1C3124' : '#E8F5E9' }]}
              onPress={() => { setShowAddCustomModal(true); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
            >
              <Ionicons name="add-circle" size={20} color="#2D8A4E" />
              <Text style={[styles.addDeductibleTxt, { color: '#2D8A4E' }]}>+ Add Custom Deductible</Text>
            </TouchableOpacity>
          )}

          {/* LIVING MONEY IMPACT SUMMARY */}
          <View style={[styles.livingSummaryCard, { backgroundColor: isDark ? colors.card : '#F0F9F4', borderColor: isDark ? colors.border : '#C8E6C9' }]}>
            <View style={styles.rowBetween}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase' }}>
                Remaining for Living
              </Text>
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#2D8A4E' }}>
                {livingPct}% of total
              </Text>
            </View>
            <Text style={[styles.livingAmountHero, { color: isDark ? '#A5D6A7' : '#1B5E20' }]}>
              GH₵{livingMoney.toFixed(2)}
            </Text>
            <Text style={{ fontSize: 13, color: colors.textSecondary, marginTop: 4 }}>
              Adds ~GH₵{dailyIncrease}/day to your daily budget for the next {budget.daysRemaining} days!
            </Text>
            {totalDeductions > parsedAmount && (
              <Text style={{ color: '#F44336', marginTop: 8, fontWeight: '700' }}>
                ⚠️ Deductibles exceed incoming amount by GH₵{(totalDeductions - parsedAmount).toFixed(2)}!
              </Text>
            )}
          </View>
          
          <View style={{ height: 20 }} />
        </ScrollView>

        <View style={styles.footerBtns}>
          <TouchableOpacity style={styles.chatBtn} onPress={handleDiscussWithAi}>
            <Ionicons name="chatbubble-ellipses" size={22} color="#2D8A4E" />
            <Text style={styles.chatBtnText}>Discuss with AI</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.applyBtn, parsedAmount <= 0 && styles.disabledBtn]} 
            onPress={handleFinish}
            disabled={parsedAmount <= 0}
          >
            <Text style={styles.applyBtnText}>Apply Selection</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderStep4 = () => (
    <View style={styles.stepContainer}>
      <View style={styles.confettiContainer}>
        <LottieView 
          source={require('../../assets/confetti.json')}
          autoPlay
          loop={false}
          style={styles.lottie}
        />
      </View>

      <View style={styles.successIcon}>
        <Ionicons name="checkmark-circle" size={100} color="#2D8A4E" />
      </View>

      <Text style={[styles.title, { textAlign: 'center', color: colors.text }]}>DONE! ✅</Text>
      <Text style={[styles.subtitle, { textAlign: 'center', color: colors.textSecondary }]}>You just moved your future closer.</Text>

      <View style={[styles.summaryCard, { backgroundColor: isDark ? colors.card : '#F9FAFB', borderColor: isDark ? colors.border : 'transparent', borderWidth: isDark ? 1 : 0 }]}>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryEmoji}>
            {paymentMethod === 'cash' ? '💵' : paymentMethod === 'bank' ? '🏦' : '📱'}
          </Text>
          <Text style={[styles.summaryText, { color: isDark ? colors.text : '#374151' }]}>
            Received GH₵{parsedAmount.toFixed(2)} via {paymentMethod === 'cash' ? 'Physical Cash' : paymentMethod === 'bank' ? 'Bank Account' : 'MoMo Wallet'}
          </Text>
        </View>

        {tithesEnabled && titheAmt > 0 && (
          <View style={styles.summaryRow}>
            <Text style={styles.summaryEmoji}>🙏</Text>
            <Text style={[styles.summaryText, { color: isDark ? colors.text : '#374151' }]}>
              Paid Tithe / Offering: GH₵{titheAmt} ({titheRecurring ? '🔄 Recurring' : '⚡ One-Time'})
            </Text>
          </View>
        )}

        {emergencyEnabled && emergencyAmt > 0 && (
          <View style={styles.summaryRow}>
            <Text style={styles.summaryEmoji}>🚨</Text>
            <Text style={[styles.summaryText, { color: isDark ? colors.text : '#374151' }]}>
              Deposited GH₵{emergencyAmt} to Emergency Fund ({emergencyRecurring ? '🔄 Recurring' : '⚡ One-Time'})
            </Text>
          </View>
        )}

        {investEnabled && investAmt > 0 && (
          <View style={styles.summaryRow}>
            <Text style={styles.summaryEmoji}>📈</Text>
            <Text style={[styles.summaryText, { color: isDark ? colors.text : '#374151' }]}>
              Invested GH₵{investAmt} ({investRecurring ? '🔄 Recurring' : '⚡ One-Time'})
            </Text>
          </View>
        )}

        {debtEnabled && debtAmt > 0 && (
          <View style={styles.summaryRow}>
            <Text style={styles.summaryEmoji}>💸</Text>
            <Text style={[styles.summaryText, { color: isDark ? colors.text : '#374151' }]}>
              Paid down debts with GH₵{debtAmt} ({debtRecurring ? '🔄 Recurring' : '⚡ One-Time'})
            </Text>
          </View>
        )}

        {customDeductibles.map(d => (
          <View key={d.id} style={styles.summaryRow}>
            <Text style={styles.summaryEmoji}>🏷️</Text>
            <Text style={[styles.summaryText, { color: isDark ? colors.text : '#374151' }]}>
              {d.name}: GH₵{d.amount} ({d.isRecurring ? '🔄 Recurring' : '⚡ One-Time'})
            </Text>
          </View>
        ))}

        {livingMoney > 0 && (
          <View style={styles.summaryRow}>
            <Text style={styles.summaryEmoji}>🍚</Text>
            <Text style={[styles.summaryText, { color: isDark ? colors.text : '#374151' }]}>
              Added GH₵{livingMoney.toFixed(2)} to living budget (+GH₵{(livingMoney / (budget.daysRemaining || 1)).toFixed(2)}/day)
            </Text>
          </View>
        )}
      </View>

      <View style={[styles.xpCard, { backgroundColor: isDark ? '#2C2205' : '#FFFBEB', borderColor: isDark ? '#553C07' : '#FEF3C7' }]}>
        <Text style={styles.xpText}>+ {xpEarned} XP Earned!</Text>
        <Text style={styles.xpSubtext}>Ama is proud of your self-control.</Text>
      </View>

      <TouchableOpacity style={styles.primaryBtn} onPress={() => navigation.popToTop()}>
        <Text style={styles.primaryBtnText}>Back to Home 🏠</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => step === 1 ? navigation.goBack() : transitionTo((step - 1) as Step)}>
          <Ionicons name="close" size={28} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.progressContainer}>
          {[1, 2, 3, 4].map(s => (
            <View
              key={s}
              style={[
                styles.progressDot,
                { backgroundColor: isDark ? colors.border : '#EEE' },
                s === step && styles.activeDot,
                s < step && styles.doneDot
              ]}
            />
          ))}
        </View>
        <View style={{ width: 28 }} />
      </View>

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <Animated.View style={[styles.content, { opacity: fadeAnim, transform: [{ translateX: slideAnim }] }]}>
          {step === 1 && renderStep1()}
          {step === 2 && renderStep2()}
          {step === 3 && renderStep3()}
          {step === 4 && renderStep4()}
        </Animated.View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    paddingHorizontal: 20,
    paddingVertical: 10
  },
  progressContainer: { flexDirection: 'row', gap: 8 },
  progressDot: { width: 40, height: 6, borderRadius: 3 },
  activeDot: { backgroundColor: '#FFD54F' },
  doneDot: { backgroundColor: '#2D8A4E' },
  
  content: { flex: 1 },
  stepContainer: { flex: 1, padding: 24 },
  title: { fontSize: 28, fontWeight: '900', marginBottom: 8 },
  subtitle: { fontSize: 16, marginBottom: 24 },
  
  inputContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center', 
    marginBottom: 24,
    borderBottomWidth: 2,
    paddingBottom: 10
  },
  currency: { fontSize: 24, fontWeight: '700', color: '#2D8A4E', marginRight: 8 },
  amountInput: { fontSize: 44, fontWeight: '900', minWidth: 100, textAlign: 'center' },
  
  label: { fontSize: 13, fontWeight: '700', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.5 },

  channelRow: { flexDirection: 'row', gap: 8, marginBottom: 24 },
  channelBtn: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 6,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  channelBtnText: {
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },

  sourceGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  sourceCard: { 
    width: '31%', 
    height: 90, 
    borderRadius: 16, 
    borderWidth: 1, 
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8
  },
  sourceEmoji: { fontSize: 26, marginBottom: 6 },
  sourceName: { fontSize: 11, fontWeight: '700', textAlign: 'center' },
  
  customSourceContainer: { marginBottom: 16 },
  fieldHint: { fontSize: 13, fontWeight: '600', marginBottom: 8 },

  textInput: { 
    borderRadius: 12, 
    padding: 16, 
    fontSize: 15, 
    borderWidth: 1, 
    marginBottom: 20
  },
  
  primaryBtn: { 
    backgroundColor: '#2D8A4E', 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center', 
    padding: 18, 
    borderRadius: 16,
    gap: 10,
    marginTop: 8,
  },
  primaryBtnText: { color: '#FFF', fontSize: 18, fontWeight: '800' },
  disabledBtn: { backgroundColor: '#888', opacity: 0.5 },

  celebHeader: { alignItems: 'center', marginBottom: 24 },
  celebTitle: { fontSize: 24, fontWeight: '900', color: '#2D8A4E', textAlign: 'center' },
  
  aiBubble: { padding: 20, borderRadius: 24, borderBottomLeftRadius: 4, marginBottom: 28 },
  aiText: { fontSize: 16, lineHeight: 24, fontStyle: 'italic' },
  
  healthCard: { borderRadius: 20, padding: 20, borderWidth: 1, marginBottom: 32 },
  healthTitle: { fontSize: 12, fontWeight: '800', marginBottom: 16, letterSpacing: 1 },
  healthRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 },
  healthLabel: { fontSize: 15, fontWeight: '500' },
  healthValue: { fontSize: 15, fontWeight: '700' },

  warningBox: { flexDirection: 'row', backgroundColor: '#FFF3E0', padding: 12, borderRadius: 12, alignItems: 'center', gap: 10, marginBottom: 20 },
  warningText: { flex: 1, fontSize: 13, color: '#E65100', fontWeight: '600' },
  
  optionsScroll: { flex: 1 },
  optionCard: { 
    borderRadius: 20, 
    padding: 18, 
    marginBottom: 16, 
    borderWidth: 1, 
    position: 'relative'
  },
  optionHeader: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 14 },
  optionEmoji: { fontSize: 30 },
  optionName: { fontSize: 17, fontWeight: '800' },
  optionDesc: { fontSize: 13, marginTop: 2 },
  splitValues: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  splitItem: { fontSize: 12, fontWeight: '700', color: '#2D8A4E', backgroundColor: '#E8F5E9', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  optionQuote: { fontSize: 13, fontStyle: 'italic', borderLeftWidth: 3, borderLeftColor: '#FFD54F', paddingLeft: 10 },
  recommendedBadge: { position: 'absolute', top: -10, right: 10, backgroundColor: '#FFD54F', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 10 },
  recommendedText: { fontSize: 10, fontWeight: '900', color: '#000' },
  
  footerBtns: { flexDirection: 'row', gap: 12, marginTop: 10 },
  chatBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: '#2D8A4E' },
  chatBtnText: { color: '#2D8A4E', fontSize: 15, fontWeight: '700' },
  applyBtn: { flex: 1.5, backgroundColor: '#2D8A4E', alignItems: 'center', justifyContent: 'center', borderRadius: 16, padding: 16 },
  applyBtnText: { color: '#FFF', fontSize: 17, fontWeight: '800' },

  aiBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    marginBottom: 8,
  },
  aiBannerIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiBannerTitle: { fontSize: 16, fontWeight: '800' },
  aiBannerSub: { fontSize: 12, marginTop: 2 },

  presetChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, borderWidth: 1 },
  presetChipTxt: { fontSize: 13, fontWeight: '700' },

  deductionCard: { borderRadius: 16, padding: 14, marginBottom: 12, borderWidth: 1 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  deductionLabel: { fontSize: 15, fontWeight: '800' },
  cadencePill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  cadencePillTxt: { fontSize: 11, fontWeight: '700' },
  amountInputRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  inputPrefix: { fontSize: 14, fontWeight: '700' },
  amountInputBox: { borderWidth: 1, borderRadius: 10, width: 90, height: 40, textAlign: 'center', fontSize: 15, fontWeight: '700', paddingHorizontal: 6 },
  deducedBadge: { fontSize: 13, fontWeight: '700' },
  cadenceRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  cadenceBtn: { flex: 1, paddingVertical: 6, paddingHorizontal: 6, borderRadius: 8, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  cadenceBtnTxt: { fontSize: 11, fontWeight: '700' },

  addCustomCard: { borderRadius: 16, padding: 16, borderWidth: 1.5, marginTop: 10 },
  addCustomTitle: { fontSize: 15, fontWeight: '800', marginBottom: 10 },
  customFieldInput: { width: '100%', height: 44, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, fontSize: 14, fontWeight: '600' },
  cancelBtn: { flex: 1, height: 42, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  confirmAddBtn: { flex: 1, height: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },

  addDeductibleBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', width: '100%', padding: 12, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', marginTop: 8, gap: 6 },
  addDeductibleTxt: { fontSize: 14, fontWeight: '800' },

  livingSummaryCard: { borderRadius: 16, padding: 16, borderWidth: 1, marginTop: 14 },
  livingAmountHero: { fontSize: 28, fontWeight: '900', marginTop: 4 },

  confettiContainer: { ...StyleSheet.absoluteFill, zIndex: 10, pointerEvents: 'none' },
  lottie: { flex: 1 },
  successIcon: { alignItems: 'center', marginBottom: 20 },
  summaryCard: { borderRadius: 16, padding: 20, marginBottom: 24 },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  summaryEmoji: { fontSize: 20 },
  summaryText: { fontSize: 15, fontWeight: '600' },
  xpCard: { borderRadius: 16, padding: 18, alignItems: 'center', marginBottom: 28, borderWidth: 1 },
  xpText: { fontSize: 22, fontWeight: '900', color: '#D97706', marginBottom: 4 },
  xpSubtext: { fontSize: 13, color: '#B45309' },
  scrollContent: { flexGrow: 1 }
});
