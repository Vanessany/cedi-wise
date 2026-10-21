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
      const result = await income.logIncome(user.id, {
        amount: parsedAmount,
        source: sourceId!,
        sourcePerson: sourcePerson || null,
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
        <Text style={styles.title}>What Happened? 🎉</Text>
        <Text style={styles.subtitle}>Mom sent GH₵20, or did you close a deal?</Text>
        
        <View style={styles.inputContainer}>
          <Text style={styles.currency}>GH₵</Text>
          <TextInput 
            style={styles.amountInput}
            placeholder="0.00"
            keyboardType="numeric"
            value={amount}
            onChangeText={setAmount}
            autoFocus
          />
        </View>

        <Text style={styles.label}>Where is it from?</Text>
        <View style={styles.sourceGrid}>
          {INCOME_SOURCES.map(source => (
            <TouchableOpacity 
              key={source.id} 
              style={[
                styles.sourceCard, 
                sourceId === source.id && { borderColor: source.color, backgroundColor: source.color + '10' }
              ]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setSourceId(source.id);
              }}
            >
              <Text style={styles.sourceEmoji}>{source.emoji}</Text>
              <Text style={styles.sourceName}>{source.name}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TextInput 
          style={styles.textInput}
          placeholder="From who? (Optional)"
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
    return (
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.stepContainer}>
          <View style={styles.celebHeader}>
            <Text style={styles.celebTitle}>🎉 GH₵{parsedAmount} from {behavior.sourceName}!</Text>
          </View>

          <View style={styles.aiBubble}>
            <Text style={styles.aiText}>
              {behavior.tone === 'excited' ? "Chale, this is amazing! Birthday money is the best. 🎂" : "Praise God for this provision! Let's handle it wisely. 🙏"}
              {"\n\n"}
              "Before you spend it all, look at how you're doing right now..."
            </Text>
          </View>

          <View style={styles.healthCard}>
            <Text style={styles.healthTitle}>YOUR SITUATION RIGHT NOW</Text>
            <View style={styles.healthRow}>
              <Text style={styles.healthLabel}>📅 Day {new Date().getDate()}</Text>
              <Text style={styles.healthValue}>{budget.daysRemaining} days left</Text>
            </View>
            <View style={styles.healthRow}>
              <Text style={styles.healthLabel}>📊 Daily Budget</Text>
              <Text style={styles.healthValue}>GH₵{budget.dailyBudget.toFixed(2)}</Text>
            </View>
            <View style={styles.healthRow}>
              <Text style={styles.healthLabel}>🚨 Emergency Fund</Text>
              <Text style={styles.healthValue}>{Math.round((emergency.balance / financialContext.emergencyGoal) * 100)}%</Text>
            </View>
            <View style={styles.healthRow}>
              <Text style={styles.healthLabel}>💸 You owe</Text>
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
      <Text style={styles.title}>Smart Split Options</Text>
      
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
              selectedOption?.id === option.id && { borderColor: '#2D8A4E', backgroundColor: '#F1F8E9' },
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
              <View>
                <Text style={styles.optionName}>{option.name}</Text>
                <Text style={styles.optionDesc}>{option.description}</Text>
              </View>
            </View>

            <View style={styles.splitValues}>
              {option.splits.debt > 0 && <Text style={styles.splitItem}>💸 Debt: GH₵{option.splits.debt}</Text>}
              {option.splits.emergency > 0 && <Text style={styles.splitItem}>🚨 Emergency: GH₵{option.splits.emergency}</Text>}
              {option.splits.investment > 0 && <Text style={styles.splitItem}>📈 Invest: GH₵{option.splits.investment}</Text>}
              {option.splits.living > 0 && <Text style={styles.splitItem}>🍚 Living: GH₵{option.splits.living}</Text>}
              {option.splits.fun > 0 && <Text style={styles.splitItem}>🎉 Fun: GH₵{option.splits.fun}</Text>}
            </View>

            <Text style={styles.optionQuote}>"{option.aiQuote}"</Text>
          </TouchableOpacity>
        ))}
        
        <TouchableOpacity style={styles.customSplitBtn}>
          <Text style={styles.customSplitText}>✏️ Custom Split</Text>
        </TouchableOpacity>
        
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

      <Text style={[styles.title, { textAlign: 'center' }]}>DONE! ✅</Text>
      <Text style={[styles.subtitle, { textAlign: 'center' }]}>You just moved your future closer.</Text>

      <View style={styles.summaryCard}>
        {selectedOption?.splits.debt && selectedOption.splits.debt > 0 && (
          <View style={styles.summaryRow}>
            <Text style={styles.summaryEmoji}>💸</Text>
            <Text style={styles.summaryText}>Paid down debts with GH₵{selectedOption.splits.debt}</Text>
          </View>
        )}
        {selectedOption?.splits.emergency && selectedOption.splits.emergency > 0 && (
          <View style={styles.summaryRow}>
            <Text style={styles.summaryEmoji}>🚨</Text>
            <Text style={styles.summaryText}>Deposited GH₵{selectedOption.splits.emergency} to Emergency Fund</Text>
          </View>
        )}
        {selectedOption?.splits.living && selectedOption.splits.living > 0 && (
          <View style={styles.summaryRow}>
            <Text style={styles.summaryEmoji}>🍚</Text>
            <Text style={styles.summaryText}>Increased daily budget by GH₵{calculateImpact(selectedOption.splits.living, financialContext).increase.toFixed(2)}</Text>
          </View>
        )}
      </View>

      <View style={styles.xpCard}>
        <Text style={styles.xpText}>+ {xpEarned} XP Earned!</Text>
        <Text style={styles.xpSubtext}>Ama is proud of your self-control.</Text>
      </View>

      <TouchableOpacity style={styles.primaryBtn} onPress={() => navigation.popToTop()}>
        <Text style={styles.primaryBtnText}>Back to Home 🏠</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => step === 1 ? navigation.goBack() : transitionTo((step - 1) as Step)}>
          <Ionicons name="close" size={28} color="#333" />
        </TouchableOpacity>
        <View style={styles.progressContainer}>
          {[1, 2, 3, 4].map(s => (
            <View key={s} style={[styles.progressDot, s === step && styles.activeDot, s < step && styles.doneDot]} />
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
  container: { flex: 1, backgroundColor: '#FFF' },
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    paddingHorizontal: 20,
    paddingVertical: 10
  },
  progressContainer: { flexDirection: 'row', gap: 8 },
  progressDot: { width: 40, height: 6, borderRadius: 3, backgroundColor: '#EEE' },
  activeDot: { backgroundColor: '#FFD54F' },
  doneDot: { backgroundColor: '#2D8A4E' },
  
  content: { flex: 1 },
  stepContainer: { flex: 1, padding: 24 },
  title: { fontSize: 28, fontWeight: '900', color: '#1A1A1A', marginBottom: 8 },
  subtitle: { fontSize: 16, color: '#757575', marginBottom: 32 },
  
  inputContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center', 
    marginBottom: 40,
    borderBottomWidth: 2,
    borderColor: '#F0F0F0',
    paddingBottom: 10
  },
  currency: { fontSize: 24, fontWeight: '700', color: '#2D8A4E', marginRight: 8 },
  amountInput: { fontSize: 48, fontWeight: '900', color: '#1A1A1A', minWidth: 100, textAlign: 'center' },
  
  label: { fontSize: 14, fontWeight: '700', color: '#9E9E9E', marginBottom: 16, textTransform: 'uppercase' },
  sourceGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
  sourceCard: { 
    width: '31%', 
    height: 100, 
    borderRadius: 16, 
    borderWidth: 1, 
    borderColor: '#F0F0F0', 
    backgroundColor: '#FAFAFA',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8
  },
  sourceEmoji: { fontSize: 28, marginBottom: 8 },
  sourceName: { fontSize: 11, fontWeight: '700', color: '#424242', textAlign: 'center' },
  
  textInput: { 
    backgroundColor: '#FAFAFA', 
    borderRadius: 12, 
    padding: 16, 
    fontSize: 16, 
    borderWidth: 1, 
    borderColor: '#EEE',
    marginBottom: 32
  },
  
  primaryBtn: { 
    backgroundColor: '#2D8A4E', 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center', 
    padding: 20, 
    borderRadius: 16,
    gap: 10
  },
  primaryBtnText: { color: '#FFF', fontSize: 18, fontWeight: '800' },
  disabledBtn: { backgroundColor: '#CCC' },

  celebHeader: { alignItems: 'center', marginBottom: 24 },
  celebTitle: { fontSize: 24, fontWeight: '900', color: '#2D8A4E' },
  
  aiBubble: { backgroundColor: '#F5F5F5', padding: 20, borderRadius: 24, borderBottomLeftRadius: 4, marginBottom: 32 },
  aiText: { fontSize: 16, color: '#424242', lineHeight: 24, fontStyle: 'italic' },
  
  healthCard: { backgroundColor: '#FFF', borderRadius: 20, padding: 20, borderWidth: 1, borderColor: '#EEE', marginBottom: 40 },
  healthTitle: { fontSize: 12, fontWeight: '800', color: '#9E9E9E', marginBottom: 16, letterSpacing: 1 },
  healthRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  healthLabel: { fontSize: 16, color: '#616161', fontWeight: '500' },
  healthValue: { fontSize: 16, fontWeight: '700', color: '#1A1A1A' },

  warningBox: { flexDirection: 'row', backgroundColor: '#FFF3E0', padding: 12, borderRadius: 12, alignItems: 'center', gap: 10, marginBottom: 20 },
  warningText: { flex: 1, fontSize: 13, color: '#E65100', fontWeight: '600' },
  
  optionsScroll: { flex: 1 },
  optionCard: { 
    backgroundColor: '#FFF', 
    borderRadius: 20, 
    padding: 20, 
    marginBottom: 16, 
    borderWidth: 1, 
    borderColor: '#EEE',
    position: 'relative'
  },
  optionHeader: { flexDirection: 'row', alignItems: 'center', gap: 15, marginBottom: 15 },
  optionEmoji: { fontSize: 32 },
  optionName: { fontSize: 18, fontWeight: '800', color: '#1A1A1A' },
  optionDesc: { fontSize: 14, color: '#757575' },
  splitValues: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 15 },
  splitItem: { fontSize: 12, fontWeight: '700', color: '#2D8A4E', backgroundColor: '#E8F5E9', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  optionQuote: { fontSize: 13, color: '#616161', fontStyle: 'italic', borderLeftWidth: 3, borderLeftColor: '#FFD54F', paddingLeft: 10 },
  recommendedBadge: { position: 'absolute', top: -10, right: 10, backgroundColor: '#FFD54F', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 10 },
  recommendedText: { fontSize: 10, fontWeight: '900', color: '#000' },
  
  customSplitBtn: { alignItems: 'center', padding: 15 },
  customSplitText: { fontSize: 16, fontWeight: '700', color: '#757575' },
  
  footerBtns: { flexDirection: 'row', gap: 12, marginTop: 10 },
  chatBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 18, borderRadius: 16, borderWidth: 1, borderColor: '#2D8A4E' },
  chatBtnText: { color: '#2D8A4E', fontSize: 16, fontWeight: '700' },
  applyBtn: { flex: 1.5, backgroundColor: '#2D8A4E', alignItems: 'center', justifyContent: 'center', borderRadius: 16 },
  applyBtnText: { color: '#FFF', fontSize: 18, fontWeight: '800' },

  confettiContainer: { ...StyleSheet.absoluteFill, zIndex: 10, pointerEvents: 'none' },
  lottie: { flex: 1 },
  successIcon: { alignItems: 'center', marginBottom: 20 },
  summaryCard: { backgroundColor: '#F9FAFB', borderRadius: 16, padding: 20, marginBottom: 24 },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  summaryEmoji: { fontSize: 20 },
  summaryText: { fontSize: 15, color: '#374151', fontWeight: '500' },
  xpCard: { backgroundColor: '#FFFBEB', borderRadius: 16, padding: 20, alignItems: 'center', marginBottom: 32, borderWidth: 1, borderColor: '#FEF3C7' },
  xpText: { fontSize: 24, fontWeight: '900', color: '#D97706', marginBottom: 4 },
  xpSubtext: { fontSize: 14, color: '#B45309' },
  scrollContent: { flexGrow: 1 }
});
