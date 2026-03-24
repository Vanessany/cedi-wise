import React, { useState, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, TextInput, Switch, Animated,
  ActivityIndicator, StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { db } from '../../services/database';
import { useUserStore } from '../../store/userStore';
import { useBudgetStore } from '../../store/budgetStore';
import { calculateMonthlyBudget } from '../../utils/budgetCalculator';

const TOTAL_STEPS = 8;

const UNIVERSITIES = [
  'UG', 'KNUST', 'UCC', 'Ashesi', 'UEW', 'UPSA',
  'Central University', 'Cape Coast Technical', 'UDS',
  'UMaT', 'GIMPA', 'Other',
];

const YEARS = ['Level 100', 'Level 200', 'Level 300', 'Level 400', 'Graduate'];
const ALLOWANCE_PRESETS = [500, 800, 1000, 1500, 2000];

const PERSONALITIES = [
  {
    id: 'ama',
    emoji: '👩🏾‍🦱',
    name: 'Ama',
    title: 'Your Bestie',
    description: 'Warm, fun, uses emojis. Like texting your financially-savvy best friend.',
    example: '"Chale, GH₵50 on hair when you have GH₵30 left for food? Let\'s think about this 😅"',
    color: '#2D8A4E',
  },
  {
    id: 'auntie_akosua',
    emoji: '👵🏾',
    name: 'Auntie Akosua',
    title: 'The Strict One',
    description: 'Direct, no-nonsense, tough love. Like your auntie who manages a business.',
    example: '"GH₵50 on hair? When you owe Ama GH₵30? Pay your debt first. Period."',
    color: '#7E57C2',
  },
  {
    id: 'coach_esi',
    emoji: '🧑🏾‍🏫',
    name: 'Coach Esi',
    title: 'The Gentle Guide',
    description: 'Patient, encouraging, educational. Like the best teacher you have ever had.',
    example: '"I see you want to get your hair done. Let\'s look at your budget together and find the best timing."',
    color: '#3498DB',
  },
];

function formatCurrency(amount: number): string {
  return 'GH\u20B5 ' + Number(amount).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export default function OnboardingFlow() {
  const { user, setUser, completeOnboarding } = useUserStore();
  const { createNewMonthBudget } = useBudgetStore();
  
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const progressAnim = useRef(new Animated.Value(1 / TOTAL_STEPS)).current;

  const [university, setUniversity] = useState('');
  const [yearOfStudy, setYearOfStudy] = useState('');
  const [allowance, setAllowance] = useState(1000);
  const [allowanceDay, setAllowanceDay] = useState(1);
  const [tithes, setTithes] = useState<boolean>(false);
  const [tithePercent, setTithePercent] = useState(10);
  const [personality, setPersonality] = useState<'ama' | 'auntie_akosua' | 'coach_esi'>('ama');
  const [guiltThreshold, setGuiltThreshold] = useState(30);
  const [promised, setPromised] = useState(false);

  const budgetSplit = calculateMonthlyBudget({
    totalAllowance: allowance,
    tithes,
    tithePercentage: tithePercent,
    hasDebt: false,
    debtAmount: 0
  });
  
  const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
  const dailyAmount = budgetSplit.livingMoney / daysInMonth;
  const weeklyAmount = budgetSplit.livingMoney / 4;

  function animateProgress(nextStep: number) {
    Animated.timing(progressAnim, {
      toValue: nextStep / TOTAL_STEPS,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }

  function goNext() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const next = step + 1;
    animateProgress(next);
    setStep(next);
  }

  function goBack() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const prev = step - 1;
    animateProgress(prev);
    setStep(prev);
  }

  function handleTitheToggle(value: boolean) {
    setTithes(value === true);
    Haptics.selectionAsync();
  }

  async function handleComplete() {
    if (!user) return;
    setSaving(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    try {
      const month =
        new Date().getFullYear() +
        '-' +
        String(new Date().getMonth() + 1).padStart(2, '0');

      await db.users.update(user.id, {
        university,
        year_of_study: YEARS.indexOf(yearOfStudy) + 1 || null,
        monthly_allowance: allowance,
        allowance_day: allowanceDay,
        tithes: tithes === true,
        tithe_percentage: tithePercent,
        personality,
        guilt_check_threshold: guiltThreshold,
        current_xp: 50,
      });

      // Delegate creation to standalone budget engine state
      await createNewMonthBudget(user.id, {
        totalAllowance: allowance,
        tithes: tithes === true,
        tithePercentage: tithePercent,
        hasDebt: false,
        debtAmount: 0
      });

      await db.badges.award(user.id, 'Fresh Start', 'common');
      setUser({ ...user, current_xp: 50, personality, monthly_allowance: allowance });
      await completeOnboarding();
    } catch (e) {
      console.error('[OnboardingFlow] Error:', e);
      setSaving(false);
    }
  }

  function renderStep() {
    switch (step) {
      case 1: return renderStep1();
      case 2: return renderStep2();
      case 3: return renderStep3();
      case 4: return renderStep4();
      case 5: return renderStep5();
      case 6: return renderStep6();
      case 7: return renderStep7();
      case 8: return renderStep8();
      default: return null;
    }
  }

  function renderStep1() {
    return (
      <View style={styles.stepContainer}>
        <Text style={styles.stepEmoji}>🎓</Text>
        <Text style={styles.stepTitle}>Your University Life</Text>
        <Text style={styles.stepSubtitle}>Tell us about yourself (all optional)</Text>

        <Text style={styles.fieldLabel}>Which university? 🏫</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pillScroll}>
          {UNIVERSITIES.map((uni) => (
            <TouchableOpacity
              key={uni}
              style={[styles.pill, university === uni && styles.pillActive]}
              onPress={() => { setUniversity(uni); Haptics.selectionAsync(); }}
            >
              <Text style={[styles.pillText, university === uni && styles.pillTextActive]}>
                {uni}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={[styles.fieldLabel, { marginTop: 20 }]}>Year of study 📅</Text>
        <View style={styles.yearsGrid}>
          {YEARS.map((year) => (
            <TouchableOpacity
              key={year}
              style={[styles.yearCard, yearOfStudy === year && styles.yearCardActive]}
              onPress={() => { setYearOfStudy(year); Haptics.selectionAsync(); }}
            >
              <Text style={[styles.yearText, yearOfStudy === year && styles.yearTextActive]}>
                {year}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.skipButton} onPress={goNext}>
          <Text style={styles.skipText}>Skip this step →</Text>
        </TouchableOpacity>
      </View>
    );
  }

  function renderStep2() {
    return (
      <View style={styles.stepContainer}>
        <Text style={styles.stepEmoji}>💰</Text>
        <Text style={styles.stepTitle}>Your Money Situation</Text>
        <Text style={styles.stepSubtitle}>How much do you receive monthly?</Text>

        <View style={styles.allowanceDisplay}>
          <Text style={styles.allowanceAmount}>{formatCurrency(allowance)}</Text>
          <Text style={styles.allowancePerDay}>= {formatCurrency(dailyAmount)} per day</Text>
        </View>

        <View style={styles.presetsRow}>
          {ALLOWANCE_PRESETS.map((preset) => (
            <TouchableOpacity
              key={preset}
              style={[styles.presetBtn, allowance === preset && styles.presetBtnActive]}
              onPress={() => { setAllowance(preset); Haptics.selectionAsync(); }}
            >
              <Text style={[styles.presetText, allowance === preset && styles.presetTextActive]}>
                GH₵{preset}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.fieldLabel}>Or type your amount:</Text>
        <TextInput
          style={styles.input}
          value={String(allowance)}
          onChangeText={(v) => setAllowance(parseInt(v) || 0)}
          keyboardType="numeric"
          placeholder="e.g. 1200"
          placeholderTextColor="#BDBDBD"
        />

        <Text style={[styles.fieldLabel, { marginTop: 20 }]}>
          What day does your money arrive? 📅
        </Text>
        <View style={styles.daysRow}>
          {[1, 5, 10, 15, 20, 25, 30].map((day) => (
            <TouchableOpacity
              key={day}
              style={[styles.dayBtn, allowanceDay === day && styles.dayBtnActive]}
              onPress={() => { setAllowanceDay(day); Haptics.selectionAsync(); }}
            >
              <Text style={[styles.dayText, allowanceDay === day && styles.dayTextActive]}>
                {day}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  }

  function renderStep3() {
    const titheAmount = allowance * (tithePercent / 100);
    return (
      <View style={styles.stepContainer}>
        <Text style={styles.stepEmoji}>🙏</Text>
        <Text style={styles.stepTitle}>Do You Tithe?</Text>
        <Text style={styles.stepSubtitle}>
          We will set it aside automatically at month start
        </Text>

        <View style={styles.toggleCard}>
          <View style={styles.toggleRow}>
            <Text style={styles.toggleLabel}>I pay tithe / offerings</Text>
            <Switch
              value={tithes === true}
              onValueChange={handleTitheToggle}
              trackColor={{ false: '#E0E0E0', true: '#2D8A4E' }}
              thumbColor="#FFFFFF"
            />
          </View>

          {tithes === true ? (
            <View style={styles.titheDetails}>
              <Text style={styles.tithePercent}>{tithePercent}%</Text>
              <Text style={styles.titheAmount}>
                = {formatCurrency(titheAmount)} / month
              </Text>
              <View style={styles.percentRow}>
                {[5, 8, 10, 12, 15, 20].map((p) => (
                  <TouchableOpacity
                    key={p}
                    style={[styles.percentBtn, tithePercent === p && styles.percentBtnActive]}
                    onPress={() => { setTithePercent(p); Haptics.selectionAsync(); }}
                  >
                    <Text style={[styles.percentText, tithePercent === p && styles.percentTextActive]}>
                      {p}%
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ) : (
            <Text style={styles.noTitheText}>
              No problem! You can always add this later 💛
            </Text>
          )}
        </View>
      </View>
    );
  }

  function renderStep4() {
    return (
      <View style={styles.stepContainer}>
        <Text style={styles.stepEmoji}>🤖</Text>
        <Text style={styles.stepTitle}>Meet Your AI Advisor</Text>
        <Text style={styles.stepSubtitle}>Who do you want helping you with money?</Text>

        <View style={styles.personalityList}>
          {PERSONALITIES.map((p) => (
            <TouchableOpacity
              key={p.id}
              style={[
                styles.personalityCard,
                personality === p.id && { borderColor: p.color, borderWidth: 2.5 },
              ]}
              onPress={() => {
                setPersonality(p.id as any);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              }}
              activeOpacity={0.8}
            >
              <View style={styles.personalityHeader}>
                <Text style={styles.personalityEmoji}>{p.emoji}</Text>
                <View style={styles.personalityInfo}>
                  <Text style={styles.personalityName}>{p.name}</Text>
                  <View style={[styles.titleBadge, { backgroundColor: p.color + '20' }]}>
                    <Text style={[styles.titleBadgeText, { color: p.color }]}>{p.title}</Text>
                  </View>
                </View>
                {personality === p.id && (
                  <View style={[styles.checkBadge, { backgroundColor: p.color }]}>
                    <Text style={styles.checkText}>✓</Text>
                  </View>
                )}
              </View>
              <Text style={styles.personalityDesc}>{p.description}</Text>
              <View style={styles.exampleBubble}>
                <Text style={styles.exampleText}>{p.example}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.changeNote}>You can change this anytime in settings</Text>
      </View>
    );
  }

  function renderStep5() {
    const examples = [
      { label: 'Hair (GH₵50)', show: 50 >= guiltThreshold },
      { label: 'Bolt taxi (GH₵20)', show: 20 >= guiltThreshold },
      { label: 'New clothes (GH₵80)', show: 80 >= guiltThreshold },
      { label: 'Waakye lunch (GH₵15)', show: 15 >= guiltThreshold },
      { label: 'Data bundle (GH₵30)', show: 30 >= guiltThreshold },
    ];

    return (
      <View style={styles.stepContainer}>
        <Text style={styles.stepEmoji}>🤔</Text>
        <Text style={styles.stepTitle}>Guilt Check Sensitivity</Text>
        <Text style={styles.stepSubtitle}>When should I check before you spend?</Text>

        <View style={styles.thresholdDisplay}>
          <Text style={styles.thresholdAmount}>GH₵ {guiltThreshold}</Text>
          <Text style={styles.thresholdLabel}>and above triggers a check</Text>
        </View>

        <View style={styles.sliderContainer}>
          {[10, 20, 30, 40, 50, 75, 100].map((v) => (
            <TouchableOpacity
              key={v}
              style={[styles.sliderBtn, guiltThreshold === v && styles.sliderBtnActive]}
              onPress={() => { setGuiltThreshold(v); Haptics.selectionAsync(); }}
            >
              <Text style={[styles.sliderBtnText, guiltThreshold === v && styles.sliderBtnTextActive]}>
                GH₵{v}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.fieldLabel}>I will ask before spending:</Text>
        <View style={styles.examplesContainer}>
          {examples.map((ex, i) => (
            <View key={i} style={styles.exampleRow}>
              <Text style={{ fontSize: 18 }}>{ex.show ? '✅' : '❌'}</Text>
              <Text style={[styles.exampleLabel, { color: ex.show ? '#1A1A1A' : '#9E9E9E' }]}>
                {ex.label}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoText}>
            💛 This is not to stop you — it is to make you THINK for 5 seconds before spending. That pause saves money!
          </Text>
        </View>
      </View>
    );
  }

  function renderStep6() {
    const rows = [
      ...(tithes === true ? [{ emoji: '🙏', label: 'Tithe', amount: budgetSplit.tithe, percent: tithePercent, isLiving: false }] : []),
      { emoji: '🚨', label: 'Emergency Fund', amount: budgetSplit.emergency, percent: 5, isLiving: false },
      { emoji: '📈', label: 'Investment', amount: budgetSplit.investment, percent: 5, isLiving: false },
      { emoji: '💸', label: 'Debt Reserve', amount: budgetSplit.debt, percent: 5, isLiving: false },
      { emoji: '🍚', label: 'Living Money', amount: budgetSplit.livingMoney, percent: null, isLiving: true },
    ];

    const livingRows = [
      { emoji: '🍚', label: 'Food', amount: budgetSplit.food, percent: 40 },
      { emoji: '🚌', label: 'Transport', amount: budgetSplit.transport, percent: 15 },
      { emoji: '📱', label: 'Data', amount: budgetSplit.data, percent: 10 },
      { emoji: '📚', label: 'Academic', amount: budgetSplit.academic, percent: 5 },
      { emoji: '💇', label: 'Personal', amount: budgetSplit.personal, percent: 15 },
      { emoji: '🛡️', label: 'Buffer', amount: budgetSplit.buffer, percent: 15 },
    ];

    return (
      <View style={styles.stepContainer}>
        <Text style={styles.stepEmoji}>📊</Text>
        <Text style={styles.stepTitle}>Your Budget Split</Text>
        <Text style={styles.stepSubtitle}>Based on {formatCurrency(allowance)}/month</Text>

        <View style={styles.budgetCard}>
          {rows.map((row, i) => (
            <View key={i}>
              <View style={styles.budgetRow}>
                <Text style={styles.budgetEmoji}>{row.emoji}</Text>
                <Text style={styles.budgetLabel}>{row.label}</Text>
                <Text style={styles.budgetAmount}>{formatCurrency(row.amount)}</Text>
                {row.percent !== null && (
                  <Text style={styles.budgetPercent}>{row.percent}%</Text>
                )}
              </View>
              {row.isLiving && (
                <View style={styles.livingBreakdown}>
                  {livingRows.map((lr, j) => (
                    <View key={j} style={styles.livingRow}>
                      <Text style={styles.livingEmoji}>{lr.emoji}</Text>
                      <Text style={styles.livingLabel}>{lr.label}</Text>
                      <Text style={styles.livingAmount}>{formatCurrency(lr.amount)}</Text>
                      <Text style={styles.livingPercent}>{lr.percent}%</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          ))}
        </View>

        <View style={styles.dailyCard}>
          <View style={styles.dailyRow}>
            <Text style={styles.dailyLabel}>📅 Daily budget</Text>
            <Text style={styles.dailyAmount}>{formatCurrency(dailyAmount)}</Text>
          </View>
          <View style={styles.dailyRow}>
            <Text style={styles.dailyLabel}>📆 Weekly budget</Text>
            <Text style={styles.dailyAmount}>{formatCurrency(weeklyAmount)}</Text>
          </View>
        </View>

        <Text style={styles.adjustNote}>
          This is a suggested split. You can adjust it anytime 📝
        </Text>
      </View>
    );
  }

  function renderStep7() {
    const firstName = user?.name
      ? user.name.trim().split(' ')[0]
      : 'Friend';

    return (
      <View style={styles.stepContainer}>
        <Text style={styles.stepEmoji}>🤝</Text>
        <Text style={styles.stepTitle}>The No-Borrow Promise</Text>
        <Text style={styles.stepSubtitle}>Make a promise to yourself</Text>

        <View style={styles.pledgeCard}>
          <Text style={styles.pledgeText}>
            <Text style={styles.pledgeQuote}>"I, </Text>
            <Text style={styles.pledgeName}>{firstName}</Text>
            <Text style={styles.pledgeQuote}>, promise to TRY my best to NOT borrow money this month. When things get tight, I will find creative solutions instead of asking friends."</Text>
          </Text>
        </View>

        <Text style={styles.pledgeNote}>
          Breaking this promise won't end the world — but keeping it earns you a special badge! 🏅
        </Text>

        <TouchableOpacity
          style={[styles.promiseButton, promised && styles.promiseButtonDone]}
          onPress={() => {
            setPromised(true);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          }}
          activeOpacity={0.85}
        >
          <Text style={styles.promiseButtonText}>
            {promised ? '✅ Promise Made!' : 'I Promise 🤝'}
          </Text>
        </TouchableOpacity>

        {!promised && (
          <TouchableOpacity style={styles.notReadyBtn} onPress={goNext}>
            <Text style={styles.notReadyText}>Not ready yet (continue anyway)</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  function renderStep8() {
    const firstName = user?.name
      ? user.name.trim().split(' ')[0]
      : 'Friend';
    const personalityName = PERSONALITIES.find((p) => p.id === personality)?.name || 'Ama';

    return (
      <View style={styles.stepContainer}>
        <Text style={styles.celebrationEmoji}>🎉</Text>
        <Text style={styles.celebrationTitle}>You're Ready!</Text>
        <Text style={styles.celebrationSubtitle}>
          {firstName}, you are about to change your financial life!
        </Text>

        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>💰 Monthly budget</Text>
            <Text style={styles.summaryValue}>{formatCurrency(allowance)}</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>📅 Daily budget</Text>
            <Text style={styles.summaryValue}>{formatCurrency(dailyAmount)}</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>🤖 Your advisor</Text>
            <Text style={styles.summaryValue}>{personalityName}</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>🤔 Guilt check above</Text>
            <Text style={styles.summaryValue}>GH₵ {guiltThreshold}</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>🙏 Tithe</Text>
            <Text style={styles.summaryValue}>
              {tithes === true ? formatCurrency(budgetSplit.tithe) : 'Not set'}
            </Text>
          </View>
        </View>

        <View style={styles.badgeEarned}>
          <Text style={styles.badgeText}>🌱 First badge earned: "Fresh Start"</Text>
          <Text style={styles.xpText}>+50 XP for completing setup!</Text>
        </View>

        <TouchableOpacity
          style={[styles.letsGoButton, saving && styles.disabled]}
          onPress={handleComplete}
          disabled={saving}
          activeOpacity={0.85}
        >
          {saving
            ? <ActivityIndicator color="#1A1A1A" />
            : <Text style={styles.letsGoText}>Let's Go! 🚀</Text>
          }
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FAFAFA" />
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.progressContainer}>
          {step > 1 && (
            <TouchableOpacity onPress={goBack} style={styles.backBtn}>
              <Text style={styles.backBtnText}>← Back</Text>
            </TouchableOpacity>
          )}
          <View style={styles.progressTrack}>
            <Animated.View
              style={[
                styles.progressFill,
                {
                  width: progressAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0%', '100%'],
                  }),
                },
              ]}
            />
          </View>
          <Text style={styles.stepCount}>{step}/{TOTAL_STEPS}</Text>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {renderStep()}

          {step < 7 && (
            <TouchableOpacity style={styles.nextButton} onPress={goNext} activeOpacity={0.85}>
              <Text style={styles.nextButtonText}>
                {step === 6 ? 'Looks Good! ✅' : 'Next →'}
              </Text>
            </TouchableOpacity>
          )}

          {step === 7 && promised && (
            <TouchableOpacity style={styles.nextButton} onPress={goNext} activeOpacity={0.85}>
              <Text style={styles.nextButtonText}>Next →</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAFAFA' },
  safeArea: { flex: 1 },
  progressContainer: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 12, gap: 10,
  },
  backBtn: { padding: 8 },
  backBtnText: { fontSize: 16, color: '#2D8A4E', fontWeight: '600' },
  progressTrack: {
    flex: 1, height: 6, backgroundColor: '#E0E0E0',
    borderRadius: 3, overflow: 'hidden',
  },
  progressFill: { height: 6, backgroundColor: '#2D8A4E', borderRadius: 3 },
  stepCount: { fontSize: 12, color: '#9E9E9E', fontWeight: '600', minWidth: 30 },
  scrollContent: { paddingHorizontal: 24, paddingBottom: 40 },
  stepContainer: { paddingTop: 16 },
  stepEmoji: { fontSize: 48, textAlign: 'center', marginBottom: 12 },
  stepTitle: { fontSize: 24, fontWeight: '700', color: '#1A1A1A', textAlign: 'center', marginBottom: 6 },
  stepSubtitle: { fontSize: 14, color: '#757575', textAlign: 'center', marginBottom: 28, lineHeight: 21 },
  fieldLabel: { fontSize: 14, fontWeight: '600', color: '#424242', marginBottom: 10 },
  pillScroll: { marginBottom: 4 },
  pill: {
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20,
    borderWidth: 1.5, borderColor: '#E0E0E0', backgroundColor: '#FFF', marginRight: 8,
  },
  pillActive: { backgroundColor: '#2D8A4E', borderColor: '#2D8A4E' },
  pillText: { fontSize: 13, color: '#616161', fontWeight: '500' },
  pillTextActive: { color: '#FFF', fontWeight: '700' },
  yearsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  yearCard: {
    paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12,
    borderWidth: 1.5, borderColor: '#E0E0E0', backgroundColor: '#FFF',
  },
  yearCardActive: { backgroundColor: '#E8F5E9', borderColor: '#2D8A4E' },
  yearText: { fontSize: 13, color: '#616161', fontWeight: '500' },
  yearTextActive: { color: '#2D8A4E', fontWeight: '700' },
  skipButton: { alignItems: 'center', paddingVertical: 12 },
  skipText: { fontSize: 14, color: '#9E9E9E' },
  allowanceDisplay: {
    backgroundColor: '#E8F5E9', borderRadius: 16, padding: 20,
    alignItems: 'center', marginBottom: 20,
  },
  allowanceAmount: { fontSize: 36, fontWeight: '800', color: '#2D8A4E' },
  allowancePerDay: { fontSize: 14, color: '#757575', marginTop: 4 },
  presetsRow: { flexDirection: 'row', gap: 8, marginBottom: 20, flexWrap: 'wrap' },
  presetBtn: {
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12,
    borderWidth: 1.5, borderColor: '#E0E0E0', backgroundColor: '#FFF',
  },
  presetBtnActive: { backgroundColor: '#2D8A4E', borderColor: '#2D8A4E' },
  presetText: { fontSize: 14, color: '#616161', fontWeight: '600' },
  presetTextActive: { color: '#FFF', fontWeight: '700' },
  input: {
    height: 52, backgroundColor: '#F5F5F5', borderRadius: 12,
    paddingHorizontal: 16, fontSize: 16, color: '#1A1A1A',
    borderWidth: 1.5, borderColor: 'transparent',
  },
  daysRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  dayBtn: {
    width: 42, height: 42, borderRadius: 21, backgroundColor: '#F5F5F5',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: 'transparent',
  },
  dayBtnActive: { backgroundColor: '#2D8A4E', borderColor: '#2D8A4E' },
  dayText: { fontSize: 14, color: '#616161', fontWeight: '600' },
  dayTextActive: { color: '#FFF', fontWeight: '700' },
  toggleCard: {
    backgroundColor: '#FFF', borderRadius: 16, padding: 20,
    borderWidth: 1, borderColor: '#EEEEEE',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  toggleLabel: { fontSize: 16, fontWeight: '600', color: '#1A1A1A' },
  titheDetails: { marginTop: 20, alignItems: 'center', gap: 8 },
  tithePercent: { fontSize: 40, fontWeight: '800', color: '#7E57C2' },
  titheAmount: { fontSize: 16, color: '#757575' },
  percentRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  percentBtn: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    borderWidth: 1.5, borderColor: '#E0E0E0', backgroundColor: '#FFF',
  },
  percentBtnActive: { backgroundColor: '#7E57C2', borderColor: '#7E57C2' },
  percentText: { fontSize: 13, color: '#616161', fontWeight: '600' },
  percentTextActive: { color: '#FFF', fontWeight: '700' },
  noTitheText: { marginTop: 16, fontSize: 14, color: '#9E9E9E', textAlign: 'center', lineHeight: 21 },
  personalityList: { gap: 14 },
  personalityCard: {
    backgroundColor: '#FFF', borderRadius: 16, padding: 16,
    borderWidth: 1.5, borderColor: '#EEEEEE',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  personalityHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  personalityEmoji: { fontSize: 36 },
  personalityInfo: { flex: 1, gap: 4 },
  personalityName: { fontSize: 18, fontWeight: '700', color: '#1A1A1A' },
  titleBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20, alignSelf: 'flex-start' },
  titleBadgeText: { fontSize: 11, fontWeight: '700' },
  checkBadge: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  checkText: { color: '#FFF', fontWeight: '700', fontSize: 14 },
  personalityDesc: { fontSize: 13, color: '#757575', lineHeight: 19, marginBottom: 10 },
  exampleBubble: { backgroundColor: '#F5F5F5', borderRadius: 10, padding: 10 },
  exampleText: { fontSize: 12, color: '#616161', fontStyle: 'italic', lineHeight: 18 },
  changeNote: { fontSize: 12, color: '#9E9E9E', textAlign: 'center', marginTop: 12 },
  thresholdDisplay: {
    backgroundColor: '#E8F5E9', borderRadius: 16, padding: 20,
    alignItems: 'center', marginBottom: 20,
  },
  thresholdAmount: { fontSize: 40, fontWeight: '800', color: '#2D8A4E' },
  thresholdLabel: { fontSize: 14, color: '#757575', marginTop: 4 },
  sliderContainer: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginBottom: 20 },
  sliderBtn: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    borderWidth: 1.5, borderColor: '#E0E0E0', backgroundColor: '#FFF',
  },
  sliderBtnActive: { backgroundColor: '#2D8A4E', borderColor: '#2D8A4E' },
  sliderBtnText: { fontSize: 13, color: '#616161', fontWeight: '600' },
  sliderBtnTextActive: { color: '#FFF', fontWeight: '700' },
  examplesContainer: {
    backgroundColor: '#FFF', borderRadius: 14, padding: 14,
    gap: 10, borderWidth: 1, borderColor: '#EEEEEE', marginBottom: 16,
  },
  exampleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  exampleLabel: { fontSize: 14, fontWeight: '500' },
  infoCard: {
    backgroundColor: '#FFF8E1', borderRadius: 12, padding: 14,
    borderLeftWidth: 4, borderLeftColor: '#F4C430',
  },
  infoText: { fontSize: 13, color: '#616161', lineHeight: 20 },
  budgetCard: {
    backgroundColor: '#FFF', borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: '#EEEEEE',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 6, elevation: 2, marginBottom: 14,
  },
  budgetRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: 8 },
  budgetEmoji: { fontSize: 18, width: 28 },
  budgetLabel: { flex: 1, fontSize: 14, color: '#424242', fontWeight: '500' },
  budgetAmount: { fontSize: 14, fontWeight: '700', color: '#1A1A1A' },
  budgetPercent: { fontSize: 12, color: '#9E9E9E', width: 32, textAlign: 'right' },
  livingBreakdown: {
    marginLeft: 36, borderLeftWidth: 2,
    borderLeftColor: '#E8F5E9', paddingLeft: 12, marginBottom: 8,
  },
  livingRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 5, gap: 8 },
  livingEmoji: { fontSize: 14, width: 22 },
  livingLabel: { flex: 1, fontSize: 13, color: '#616161' },
  livingAmount: { fontSize: 13, fontWeight: '600', color: '#424242' },
  livingPercent: { fontSize: 11, color: '#BDBDBD', width: 30, textAlign: 'right' },
  dailyCard: {
    backgroundColor: '#E8F5E9', borderRadius: 14, padding: 16, gap: 10, marginBottom: 12,
  },
  dailyRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dailyLabel: { fontSize: 14, color: '#424242', fontWeight: '500' },
  dailyAmount: { fontSize: 16, fontWeight: '700', color: '#2D8A4E' },
  adjustNote: { fontSize: 12, color: '#9E9E9E', textAlign: 'center', lineHeight: 18 },
  pledgeCard: {
    backgroundColor: '#FFF8E1', borderRadius: 16, padding: 20,
    borderWidth: 2, borderColor: '#F4C430', marginBottom: 16,
    shadowColor: '#F4C430', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2, shadowRadius: 6, elevation: 3,
  },
  pledgeText: { fontSize: 16, lineHeight: 26, textAlign: 'center' },
  pledgeQuote: { color: '#424242' },
  pledgeName: { fontWeight: '800', color: '#2D8A4E', fontSize: 17 },
  pledgeNote: { fontSize: 13, color: '#9E9E9E', textAlign: 'center', marginBottom: 24, lineHeight: 20 },
  promiseButton: {
    backgroundColor: '#F4C430', paddingVertical: 16, borderRadius: 14,
    alignItems: 'center', marginBottom: 12,
    shadowColor: '#F4C430', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 8, elevation: 6,
  },
  promiseButtonDone: { backgroundColor: '#2D8A4E' },
  promiseButtonText: { fontSize: 17, fontWeight: '700', color: '#1A1A1A' },
  notReadyBtn: { alignItems: 'center', paddingVertical: 10 },
  notReadyText: { fontSize: 13, color: '#BDBDBD' },
  celebrationEmoji: { fontSize: 64, textAlign: 'center', marginBottom: 16 },
  celebrationTitle: { fontSize: 30, fontWeight: '800', color: '#1A1A1A', textAlign: 'center', marginBottom: 8 },
  celebrationSubtitle: { fontSize: 15, color: '#757575', textAlign: 'center', marginBottom: 24, lineHeight: 22 },
  summaryCard: {
    backgroundColor: '#FFF', borderRadius: 16, padding: 20,
    borderWidth: 1, borderColor: '#EEEEEE',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 6, elevation: 2, marginBottom: 16,
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10 },
  summaryLabel: { fontSize: 14, color: '#616161' },
  summaryValue: { fontSize: 14, fontWeight: '700', color: '#1A1A1A' },
  summaryDivider: { height: 1, backgroundColor: '#F5F5F5' },
  badgeEarned: {
    backgroundColor: '#E8F5E9', borderRadius: 14, padding: 16,
    alignItems: 'center', marginBottom: 24, gap: 4,
  },
  badgeText: { fontSize: 15, fontWeight: '700', color: '#2D8A4E' },
  xpText: { fontSize: 13, color: '#757575' },
  letsGoButton: {
    backgroundColor: '#F4C430', paddingVertical: 18, borderRadius: 14, alignItems: 'center',
    shadowColor: '#F4C430', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 8, elevation: 6,
  },
  letsGoText: { fontSize: 18, fontWeight: '800', color: '#1A1A1A' },
  nextButton: {
    backgroundColor: '#2D8A4E', paddingVertical: 16, borderRadius: 14,
    alignItems: 'center', marginTop: 28,
    shadowColor: '#2D8A4E', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 5,
  },
  nextButtonText: { fontSize: 17, fontWeight: '700', color: '#FFFFFF' },
  disabled: { opacity: 0.6 },
});