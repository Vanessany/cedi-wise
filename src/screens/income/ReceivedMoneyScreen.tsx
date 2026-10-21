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
import { useState, useRef } from 'react';
import { 
  View, Text, StyleSheet, ScrollView, TouchableOpacity, 
  TextInput, Dimensions, Animated, Platform, KeyboardAvoidingView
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

  // Animation values
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;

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

  const parsedAmount = parseFloat(amount) || 0;
  const isSmallAmount = parsedAmount > 0 && parsedAmount <= 30;
  const isLargeAmount = parsedAmount >= 500;

  const handleFinish = async () => {
    if (!user || !selectedOption) return;
    
    try {
      const methodTag = paymentMethod === 'cash' ? 'Cash' : paymentMethod === 'bank' ? 'Bank' : 'MoMo';
      const sourceObj = INCOME_SOURCES.find(s => s.id === sourceId);
      const baseSource = sourceObj ? sourceObj.name : (sourceId || 'Income');
      const customPart = sourceId === 'other' && customSourceNote.trim() ? `: ${customSourceNote.trim()}` : '';
      const fullSource = `${baseSource}${customPart} (${methodTag})`;

      const result = await income.logIncome(user.id, {
        amount: parsedAmount,
        source: fullSource,
        sourcePerson: sourcePerson.trim() || null,
        description: `${baseSource}${customPart} via ${methodTag}${sourcePerson ? ` from ${sourcePerson.trim()}` : ''}`,
        splits: selectedOption.splits,
        aiRecommendation: INCOME_OPTIONS.find(o => o.recommended)?.id,
        userChoice: selectedOption.id,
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

  const renderStep3 = () => (
    <View style={styles.stepContainer}>
      <Text style={[styles.title, { color: colors.text }]}>Smart Split Options</Text>
      
      {isLargeAmount && (
        <View style={styles.warningBox}>
          <Ionicons name="alert-circle" size={20} color="#E65100" />
          <Text style={styles.warningText}>This is a lot of money! Maybe discuss with AI before deciding?</Text>
        </View>
      )}

      <ScrollView style={styles.optionsScroll} showsVerticalScrollIndicator={false}>
        {INCOME_OPTIONS.map(option => (
          <TouchableOpacity 
            key={option.id}
            style={[
              styles.optionCard,
              { backgroundColor: isDark ? colors.card : '#FFF', borderColor: isDark ? colors.border : '#EEE' },
              selectedOption?.id === option.id && {
                borderColor: '#2D8A4E',
                backgroundColor: isDark ? '#143820' : '#F1F8E9'
              },
              option.recommended && { borderWidth: 2, borderColor: '#FFD54F' }
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setSelectedOption(option);
            }}
          >
            {option.recommended && (
              <View style={styles.recommendedBadge}>
                <Text style={styles.recommendedText}>AI RECOMMENDED</Text>
              </View>
            )}
            <View style={styles.optionHeader}>
              <Text style={styles.optionEmoji}>{option.emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={[styles.optionName, { color: colors.text }]}>{option.name}</Text>
                <Text style={[styles.optionDesc, { color: colors.textSecondary }]}>{option.description}</Text>
              </View>
            </View>

            <View style={styles.splitValues}>
              {option.splits.debt > 0 && <Text style={styles.splitItem}>💸 Debt: GH₵{option.splits.debt}</Text>}
              {option.splits.emergency > 0 && <Text style={styles.splitItem}>🚨 Emergency: GH₵{option.splits.emergency}</Text>}
              {option.splits.investment > 0 && <Text style={styles.splitItem}>📈 Invest: GH₵{option.splits.investment}</Text>}
              {option.splits.living > 0 && <Text style={styles.splitItem}>🍚 Living: GH₵{option.splits.living}</Text>}
              {option.splits.fun > 0 && <Text style={styles.splitItem}>🎉 Fun: GH₵{option.splits.fun}</Text>}
            </View>

            <Text style={[styles.optionQuote, { color: isDark ? '#E0E0E0' : '#616161' }]}>"{option.aiQuote}"</Text>
          </TouchableOpacity>
        ))}
        
        <View style={{ height: 40 }} />
      </ScrollView>

      <View style={styles.footerBtns}>
        <TouchableOpacity style={styles.chatBtn} onPress={() => navigation.navigate('Chat', { initialMessage: `I just received GH₵${parsedAmount} and I'm not sure how to spend it.` })}>
          <Ionicons name="chatbubble-ellipses" size={24} color="#2D8A4E" />
          <Text style={styles.chatBtnText}>Discuss with AI</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.applyBtn, !selectedOption && styles.disabledBtn]} 
          onPress={handleFinish}
          disabled={!selectedOption}
        >
          <Text style={styles.applyBtnText}>Apply Selection</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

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
            Received via {paymentMethod === 'cash' ? 'Physical Cash' : paymentMethod === 'bank' ? 'Bank Account' : 'MoMo Wallet'}
          </Text>
        </View>

        {selectedOption?.splits.debt && selectedOption.splits.debt > 0 && (
          <View style={styles.summaryRow}>
            <Text style={styles.summaryEmoji}>💸</Text>
            <Text style={[styles.summaryText, { color: isDark ? colors.text : '#374151' }]}>Paid down debts with GH₵{selectedOption.splits.debt}</Text>
          </View>
        )}
        {selectedOption?.splits.emergency && selectedOption.splits.emergency > 0 && (
          <View style={styles.summaryRow}>
            <Text style={styles.summaryEmoji}>🚨</Text>
            <Text style={[styles.summaryText, { color: isDark ? colors.text : '#374151' }]}>Deposited GH₵{selectedOption.splits.emergency} to Emergency Fund</Text>
          </View>
        )}
        {selectedOption?.splits.living && selectedOption.splits.living > 0 && (
          <View style={styles.summaryRow}>
            <Text style={styles.summaryEmoji}>🍚</Text>
            <Text style={[styles.summaryText, { color: isDark ? colors.text : '#374151' }]}>Increased daily budget by GH₵{calculateImpact(selectedOption.splits.living, financialContext).increase.toFixed(2)}</Text>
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
