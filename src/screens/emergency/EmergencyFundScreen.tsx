import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Animated,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useUserStore } from '../../store/userStore';
import { useEmergencyStore, EMERGENCY_MILESTONES, DepositSource } from '../../store/emergencyStore';
import { callAI, buildUserContext } from '../../services/aiService';
import { EmergencyFundRecord } from '../../types';
import { useTheme } from '../../context/ThemeContext';
import { formatCurrency } from '../../utils/formatters';
import { SkeletonLoader } from '../../components/SkeletonLoader';
import { EmptyState } from '../../components/EmptyState';

// ─── Types ───────────────────────────────────────────────────
type FlowMode = 'idle' | 'deposit' | 'withdraw_step1' | 'withdraw_step2' | 'withdraw_step3';
type AIVerdict = 'genuine' | 'questionable' | 'not_emergency' | null;

interface WithdrawState {
  amount: string;
  reason: string;
  category: string;
  aiVerdict: AIVerdict;
  aiMessage: string;
  aiLoading: boolean;
  suggestedAmount: number;
}

// ─── Helpers ─────────────────────────────────────────────────

function getStatusBadge(pct: number) {
  if (pct >= 100) return { label: '🏆 Fully Funded!', bg: '#FFF3CD', text: '#856404' };
  if (pct >= 75)  return { label: '💪 Solid!',        bg: '#FFF3CD', text: '#856404' };
  if (pct >= 50)  return { label: '🟢 Strong',        bg: '#D4EDDA', text: '#155724' };
  if (pct >= 25)  return { label: '🟡 Growing',       bg: '#FFF3CD', text: '#856404' };
  return                  { label: '🔴 Building',     bg: '#F8D7DA', text: '#721C24' };
}

const DEPOSIT_SOURCES: { id: DepositSource; label: string }[] = [
  { id: 'monthly_allocation', label: 'Monthly budget allocation' },
  { id: 'guilt_check',        label: 'Guilt check savings' },
  { id: 'windfall',           label: 'Windfall / gift' },
  { id: 'extra_savings',      label: 'Extra savings' },
  { id: 'other',              label: 'Other' },
];

const WITHDRAW_CATEGORIES = [
  { id: 'medical',    label: '🏥 Medical emergency', emergency: true },
  { id: 'phone',      label: '📱 Phone repair/replacement', emergency: false },
  { id: 'school',     label: '🎓 Urgent school fees', emergency: true },
  { id: 'food',       label: '🍚 Food (no money left)', emergency: true },
  { id: 'travel',     label: '🚌 Emergency travel', emergency: false },
  { id: 'other_need', label: '🔧 Other urgent need', emergency: false },
  { id: 'fun',        label: '🎉 Fun / wants', emergency: false },
];

const QUICK_AMOUNTS = [10, 20, 50, 100];

// ─── Circular Progress Ring (pure RN) ─────────────────────────
function ProgressRing({
  percentage,
  radius = 75,
  strokeWidth = 12,
}: {
  percentage: number;
  radius?: number;
  strokeWidth?: number;
}) {
  const size = radius * 2 + strokeWidth;
  const clamped = Math.min(Math.max(percentage, 0), 100);
  const { colors, isDark } = useTheme();
  
  // We simulate the arc with a series of thin borders using rotation
  const fillAngle = (clamped / 100) * 360;
  const color = clamped >= 100 ? colors.secondary : clamped >= 50 ? colors.primary : clamped >= 25 ? '#FF9800' : '#F44336';

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {/* Track */}
      <View
        style={{
          position: 'absolute',
          width: radius * 2,
          height: radius * 2,
          borderRadius: radius,
          borderWidth: strokeWidth,
          borderColor: isDark ? colors.gray100 : colors.border,
          opacity: 0.3
        }}
      />
      {/* Fill — simulated arc */}
      <View style={{ position: 'absolute', width: radius * 2, height: radius * 2, borderRadius: radius, overflow: 'hidden' }}>
        <View
          style={{
            position: 'absolute',
            width: radius,
            height: radius * 2,
            left: 0,
            backgroundColor: fillAngle > 0 ? color : 'transparent',
            borderTopLeftRadius: radius,
            borderBottomLeftRadius: radius,
            transformOrigin: `${radius}px ${radius}px`,
            transform: [{ rotate: `${Math.min(fillAngle - 180, 0)}deg` }],
          }}
        />
        <View
          style={{
            position: 'absolute',
            width: radius,
            height: radius * 2,
            right: 0,
            backgroundColor: fillAngle > 180 ? color : 'transparent',
            borderTopRightRadius: radius,
            borderBottomRightRadius: radius,
            transform: [{ rotate: `${Math.max(fillAngle - 360, -180)}deg` }],
          }}
        />
      </View>
      {/* Inner circle */}
      <View
        style={{
          width: (radius - strokeWidth/2) * 2,
          height: (radius - strokeWidth/2) * 2,
          borderRadius: radius - strokeWidth/2,
          backgroundColor: colors.card,
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 4,
          elevation: 3
        }}
      >
        <Text style={{ fontSize: 24, fontWeight: '900', color: colors.text }}>
          {Math.round(clamped)}%
        </Text>
      </View>
    </View>
  );
}

function MilestoneChip({ value, balance, goal }: { value: number; balance: number; goal: number }) {
  const { colors, isDark } = useTheme();
  const achieved = balance >= value;
  const isGoal = value === goal;
  return (
    <View style={[
      styles.milestoneChip, 
      { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 }, 
      achieved && { backgroundColor: isDark ? colors.gray100 : colors.primaryLight, borderColor: colors.primary }
    ]}>
      <Text style={[
        styles.milestoneTxt, 
        { color: colors.textTertiary }, 
        achieved && { color: colors.primary }
      ]}>
        {isGoal ? `₵${formatCurrency(goal).split('₵')[1] || goal}` : `₵${value >= 1000 ? (value/1000)+'K' : value}`}
      </Text>
      {achieved && <Ionicons name="checkmark-circle" size={14} color={colors.primary} />}
    </View>
  );
}

// ─── Main Screen ───────────────────────────────────────────────
export default function EmergencyFundScreen({ navigation }: any) {
  const { colors, isDark } = useTheme();
  const { user } = useUserStore();
  const {
    balance, goal, percentage, history, loading, lastMilestoneHit,
    loadFund, deposit, withdraw, calculateGoal, getSurvivalDays, clearMilestone,
  } = useEmergencyStore();

  const [refreshing, setRefreshing] = useState(false);
  const [flow, setFlow] = useState<FlowMode>('idle');

  // Deposit state
  const [depositAmt, setDepositAmt] = useState('');
  const [depositSource, setDepositSource] = useState<DepositSource>('monthly_allocation');
  const [depositNote, setDepositNote] = useState('');
  const [depositLoading, setDepositLoading] = useState(false);

  // Withdrawal state
  const [wd, setWd] = useState<WithdrawState>({
    amount: '',
    reason: '',
    category: '',
    aiVerdict: null,
    aiMessage: '',
    aiLoading: false,
    suggestedAmount: 0,
  });

  // Celebration animation
  const celebScale = useRef(new Animated.Value(0)).current;
  const [showCelebration, setShowCelebration] = useState(false);

  useEffect(() => {
    if (user?.id) loadFund(user.id, user.monthly_allowance);
  }, [user?.id]);

  const onRefresh = async () => {
    if (!user?.id) return;
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await loadFund(user.id, user.monthly_allowance);
    setRefreshing(false);
  };

  useEffect(() => {
    if (lastMilestoneHit) {
      triggerCelebration();
    }
  }, [lastMilestoneHit]);

  function triggerCelebration() {
    setShowCelebration(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    celebScale.setValue(0);
    Animated.spring(celebScale, {
      toValue: 1,
      tension: 40,
      friction: 5,
      useNativeDriver: true,
    }).start(() => {
      setTimeout(() => {
        Animated.timing(celebScale, { toValue: 0, duration: 300, useNativeDriver: true }).start(() => {
          setShowCelebration(false);
          clearMilestone();
        });
      }, 2000);
    });
  }

  // ── Deposit ──
  async function handleDeposit() {
    const amt = parseFloat(depositAmt);
    if (!user?.id || !amt || amt <= 0) return;
    setDepositLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await deposit(user.id, amt, depositSource, depositNote || undefined);
    setDepositLoading(false);
    setDepositAmt('');
    setDepositNote('');
    setFlow('idle');
  }

  // ── Withdrawal Step 2: AI guard ──
  async function runAIGuard() {
    const amt = parseFloat(wd.amount);
    if (!amt || !wd.category || !wd.reason) return;

    setWd(p => ({ ...p, aiLoading: true }));
    setFlow('withdraw_step2');

    const cat = WITHDRAW_CATEGORIES.find(c => c.id === wd.category);
    const income = user?.monthly_allowance || 600;
    const nextAllowance = new Date();
    nextAllowance.setDate((user?.allowance_day || 1) + 1);

    const prompt = `Emergency fund withdrawal request evaluation.

User wants to withdraw GH₵${amt} from their emergency fund.
Current emergency fund balance: GH₵${formatCurrency(balance)}
Monthly allowance: GH₵${income}
Reason given: "${wd.reason}"
Category: "${cat?.label}"

Evaluate whether this is a genuine emergency. Respond ONLY with a JSON object:
{
  "verdict": "genuine" | "questionable" | "not_emergency",
  "message": "Your response to the user (warm, personal, use their context)",
  "suggested_amount": number (suggested withdrawal amount, can be less than requested)
}

Rules:
- "genuine": medical, real food emergency with ₵0 left, critical school fees. Green-light the withdrawal warmly.
- "questionable": phone repair, non-critical travel, unclear urgency. Gently question and show impact.
- "not_emergency": fun, shopping, wants, anything clearly not urgent. Firmly but kindly refuse, remind of daily budget.
Keep message under 60 words. Be warm, like a caring Ghanaian financial advisor.`;

    try {
      const response = await callAI({
        messages: [{ id: 'guard', role: 'user', content: prompt, timestamp: new Date().toISOString() }],
        intent: 'emergency_guard',
        userContext: buildUserContext(),
      });

      // Parse JSON from reply
      const raw = response.reply;
      const match = raw.match(/\{[\s\S]*\}/);
      if (match) {
        const parsed = JSON.parse(match[0]);
        setWd(p => ({
          ...p,
          aiLoading: false,
          aiVerdict: parsed.verdict || 'questionable',
          aiMessage: parsed.message || raw,
          suggestedAmount: parsed.suggested_amount || amt,
        }));
      } else {
        // Fallback: treat as questionable
        setWd(p => ({ ...p, aiLoading: false, aiVerdict: 'questionable', aiMessage: raw, suggestedAmount: amt }));
      }
    } catch {
      setWd(p => ({
        ...p,
        aiLoading: false,
        aiVerdict: 'questionable',
        aiMessage: "Couldn't reach AI right now. Think carefully — is this truly an emergency? 🤔",
        suggestedAmount: amt,
      }));
    }
  }

  // ── Proceed with withdrawal ──
  async function handleWithdraw(forceAnyway = false) {
    if (!user?.id) return;
    const amt = parseFloat(wd.amount);
    const cat = WITHDRAW_CATEGORIES.find(c => c.id === wd.category);
    const isEmergency = cat?.emergency ?? false;
    const aiApproved = wd.aiVerdict === 'genuine' || forceAnyway;

    await withdraw(user.id, amt, wd.reason, wd.category, isEmergency, aiApproved);

    setFlow('withdraw_step3');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  }

  // ─── Monthly summary ─────────────────────────────────────────
  function getMonthlySummary() {
    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const thisMonth = history.filter(r => r.created_at.startsWith(monthKey));
    const deps = thisMonth.filter(r => r.type === 'deposit').reduce((s, r) => s + r.amount, 0);
    const wds = thisMonth.filter(r => r.type === 'withdrawal').reduce((s, r) => s + r.amount, 0);
    return { deps, wds };
  }

  const badge = getStatusBadge(percentage);
  const survivalDays = getSurvivalDays(user?.monthly_allowance || 600);
  const { deps: monthDeps, wds: monthWds } = getMonthlySummary();
  const amt = parseFloat(wd.amount) || 0;
  const newBalAfterWd = Math.max(0, balance - amt);
  const recoveryWeeks = amt > 0 ? Math.ceil(amt / (((user?.monthly_allowance || 600) * 0.1) / 4)) : 0;

  // ─── RENDER ───────────────────────────────────────────────────
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView 
          contentContainerStyle={styles.scroll} 
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
          }
        >

          {/* ── HEADER ── */}
          <View style={styles.navBar}>
            <TouchableOpacity 
              style={styles.backBtn} 
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                navigation.goBack();
              }}
            >
              <Ionicons name="chevron-back" size={28} color={colors.text} />
            </TouchableOpacity>
            <Text style={[styles.navTitle, { color: colors.text }]}>🚨 Emergency Fund</Text>
            <View style={{ width: 60 }} />
          </View>

          {/* ── HERO ── */}
          {loading && !history.length ? (
            <SkeletonLoader height={220} borderRadius={24} style={{ marginBottom: 20 }} />
          ) : (
            <View style={[styles.heroCard, { backgroundColor: colors.card, shadowColor: colors.shadowColor, shadowOpacity: colors.shadowOpacity }]}>
              <View style={styles.heroRow}>
                <View style={styles.heroLeft}>
                  <Text style={[styles.heroLabel, { color: colors.textTertiary }]}>BALANCE</Text>
                  <Text style={[styles.heroBalance, { color: colors.primary }]}>{formatCurrency(balance)}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
                    <Text style={[styles.statusTxt, { color: badge.text }]}>{badge.label}</Text>
                  </View>
                  <Text style={[styles.heroGoal, { color: colors.textSecondary }]}>Goal: {formatCurrency(goal)}</Text>
                  <Text style={[styles.heroSurvival, { color: colors.textSecondary }]}>
                    You could survive <Text style={{ fontWeight: '800', color: colors.text }}>{survivalDays} days</Text> without income
                  </Text>
                </View>
                <ProgressRing percentage={percentage} />
              </View>

              {/* Milestones */}
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.milestoneScroll}>
                {EMERGENCY_MILESTONES.map(m => (
                  <MilestoneChip key={m} value={m} balance={balance} goal={goal} />
                ))}
                {goal > 0 && !EMERGENCY_MILESTONES.includes(goal) && (
                  <MilestoneChip value={goal} balance={balance} goal={goal} />
                )}
              </ScrollView>
            </View>
          )}

          {/* ── ACTION BUTTONS ── */}
          {flow === 'idle' && (
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={[styles.depositBtn, { backgroundColor: colors.primary, shadowColor: colors.primary }]}
                activeOpacity={0.85}
                onPress={() => { setFlow('deposit'); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
              >
                <Text style={styles.depositBtnTxt}>💰 Deposit</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.withdrawBtn, { borderColor: colors.primary }]}
                activeOpacity={0.85}
                onPress={() => {
                  setWd({ amount: '', reason: '', category: '', aiVerdict: null, aiMessage: '', aiLoading: false, suggestedAmount: 0 });
                  setFlow('withdraw_step1');
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
              >
                <Text style={[styles.withdrawBtnTxt, { color: colors.primary }]}>🏧 Withdraw</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ════════════════════════════════
              DEPOSIT FLOW
          ════════════════════════════════ */}
          {flow === 'deposit' && (
            <View style={styles.flowCard}>
              <Text style={styles.flowTitle}>💰 Deposit to Emergency Fund</Text>

              {/* Quick amounts */}
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Quick amounts</Text>
              <View style={styles.chipsRow}>
                {QUICK_AMOUNTS.map(q => (
                  <TouchableOpacity
                    key={q}
                    style={[styles.chip, { backgroundColor: colors.card, borderColor: colors.border }, depositAmt === String(q) && { backgroundColor: colors.primary, borderColor: colors.primary }]}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setDepositAmt(String(q));
                    }}
                  >
                    <Text style={[styles.chipTxt, { color: colors.text }, depositAmt === String(q) && { color: '#FFF' }]}>₵{q}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Custom amount */}
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Amount (GH₵)</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.inputBackground, borderColor: colors.border, color: colors.text }]}
                placeholder="Enter amount..."
                placeholderTextColor={colors.textTertiary}
                keyboardType="numeric"
                value={depositAmt}
                onChangeText={setDepositAmt}
              />

              {/* Source */}
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Where from?</Text>
              {DEPOSIT_SOURCES.map(s => (
                <TouchableOpacity
                  key={s.id}
                  style={[styles.radioRow, { backgroundColor: colors.inputBackground }, depositSource === s.id && { backgroundColor: colors.primaryLight, borderColor: colors.primary, borderWidth: 1 }]}
                  onPress={() => { setDepositSource(s.id); Haptics.selectionAsync(); }}
                >
                  <View style={[styles.radioCircle, { borderColor: colors.border }, depositSource === s.id && { borderColor: colors.primary, backgroundColor: colors.primary }]} />
                  <Text style={[styles.radioTxt, { color: colors.text }]}>{s.label}</Text>
                </TouchableOpacity>
              ))}

              {/* Note */}
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Note (optional)</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.inputBackground, borderColor: colors.border, color: colors.text }]}
                placeholder="e.g. Saved from skipping Bolt this week"
                placeholderTextColor={colors.textTertiary}
                value={depositNote}
                onChangeText={setDepositNote}
              />

              <View style={styles.flowBtns}>
                <TouchableOpacity style={[styles.cancelBtn, { borderColor: colors.border }]} onPress={() => setFlow('idle')}>
                  <Text style={[styles.cancelTxt, { color: colors.textSecondary }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.confirmBtn, { backgroundColor: colors.primary }, (!depositAmt || depositLoading) && { backgroundColor: colors.border }]}
                  onPress={handleDeposit}
                  disabled={!depositAmt || depositLoading}
                >
                  {depositLoading
                    ? <ActivityIndicator color="#FFF" size="small" />
                    : <Text style={styles.confirmTxt}>Deposit → </Text>}
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* ════════════════════════════════
              WITHDRAWAL STEP 1
          ════════════════════════════════ */}
          {flow === 'withdraw_step1' && (
            <View style={[styles.flowCard, { backgroundColor: colors.card }]}>
              <Text style={[styles.flowTitle, { color: colors.text }]}>🏧 Withdrawal Request</Text>
              <Text style={[styles.flowSubtitle, { color: colors.textSecondary }]}>Your emergency fund is for genuine emergencies only.</Text>

              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Amount (GH₵)</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.inputBackground, borderColor: colors.border, color: colors.text }]}
                placeholder="How much do you need?"
                placeholderTextColor={colors.textTertiary}
                keyboardType="numeric"
                value={wd.amount}
                onChangeText={t => setWd(p => ({ ...p, amount: t }))}
              />

              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>What do you need it for?</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.inputBackground, borderColor: colors.border, color: colors.text, minHeight: 70, textAlignVertical: 'top', paddingTop: 12 }]}
                placeholder="Describe your situation honestly..."
                placeholderTextColor={colors.textTertiary}
                multiline
                value={wd.reason}
                onChangeText={t => setWd(p => ({ ...p, reason: t }))}
              />

              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Category</Text>
              {WITHDRAW_CATEGORIES.map(c => (
                <TouchableOpacity
                  key={c.id}
                  style={[
                    styles.radioRow, 
                    { backgroundColor: colors.inputBackground },
                    wd.category === c.id && { backgroundColor: colors.primaryLight, borderColor: colors.primary, borderWidth: 1 },
                    c.id === 'fun' && { borderColor: '#FFCDD2' }
                  ]}
                  onPress={() => { setWd(p => ({ ...p, category: c.id })); Haptics.selectionAsync(); }}
                >
                  <View style={[styles.radioCircle, { borderColor: colors.border }, wd.category === c.id && { borderColor: colors.primary, backgroundColor: colors.primary }]} />
                  <Text style={[styles.radioTxt, { color: colors.text }]}>{c.label}</Text>
                  {c.id === 'fun' && <Text style={styles.flagTxt}>⚠️ Non-emergency</Text>}
                </TouchableOpacity>
              ))}

              <View style={styles.flowBtns}>
                <TouchableOpacity style={[styles.cancelBtn, { borderColor: colors.border }]} onPress={() => setFlow('idle')}>
                  <Text style={[styles.cancelTxt, { color: colors.textSecondary }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.confirmBtn, { backgroundColor: colors.primary }, (!wd.amount || !wd.reason || !wd.category) && { backgroundColor: colors.border }]}
                  onPress={runAIGuard}
                  disabled={!wd.amount || !wd.reason || !wd.category}
                >
                  <Text style={styles.confirmTxt}>Review with AI →</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* ════════════════════════════════
              WITHDRAWAL STEP 2 — AI GUARD
          ════════════════════════════════ */}
          {flow === 'withdraw_step2' && (
            <View style={[styles.flowCard, { backgroundColor: colors.card }]}>
              <Text style={[styles.flowTitle, { color: colors.text }]}>🤖 AI Review</Text>

              {wd.aiLoading ? (
                <View style={styles.aiLoading}>
                  <ActivityIndicator size="large" color={colors.primary} />
                  <Text style={[styles.aiLoadingTxt, { color: colors.textSecondary }]}>Consulting your financial advisor...</Text>
                </View>
              ) : (
                <>
                  {/* AI verdict card */}
                  <View style={[
                    styles.verdictCard,
                    wd.aiVerdict === 'genuine' && styles.verdictGreen,
                    wd.aiVerdict === 'questionable' && styles.verdictYellow,
                    wd.aiVerdict === 'not_emergency' && styles.verdictRed,
                  ]}>
                    <Text style={styles.verdictEmoji}>
                      {wd.aiVerdict === 'genuine' ? '💛' : wd.aiVerdict === 'questionable' ? '🤔' : '😅'}
                    </Text>
                    <Text style={[styles.verdictMsg, { color: '#424242' }]}>{wd.aiMessage}</Text>
                    {wd.aiVerdict === 'genuine' && (
                      <Text style={[styles.verdictSub, { color: colors.textSecondary }]}>
                        Suggested: {formatCurrency(wd.suggestedAmount)} · Leave at least {formatCurrency(Math.max(balance - wd.suggestedAmount, 0))} as buffer
                      </Text>
                    )}
                    {wd.aiVerdict === 'questionable' && (
                      <Text style={[styles.verdictSub, { color: colors.textSecondary }]}>
                        If you withdraw {formatCurrency(amt)}, your fund drops to {formatCurrency(newBalAfterWd)}
                      </Text>
                    )}
                  </View>

                  {/* Actions based on verdict */}
                  {wd.aiVerdict === 'genuine' && (
                    <View style={styles.flowBtns}>
                      <TouchableOpacity style={[styles.cancelBtn, { borderColor: colors.border }]} onPress={() => setFlow('idle')}>
                        <Text style={[styles.cancelTxt, { color: colors.textSecondary }]}>Cancel</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={[styles.confirmBtn, { backgroundColor: colors.primary }]} onPress={() => handleWithdraw(false)}>
                        <Text style={styles.confirmTxt}>Withdraw {formatCurrency(amt)} →</Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  {wd.aiVerdict === 'questionable' && (
                    <View style={styles.flowBtns}>
                      <TouchableOpacity style={[styles.waitBtn, { backgroundColor: colors.primaryLight }]} onPress={() => setFlow('idle')}>
                        <Text style={[styles.waitTxt, { color: colors.primary }]}>You're right, I'll wait ✅</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={[styles.anywayBtn, { backgroundColor: isDark ? 'rgba(230, 81, 0, 0.15)' : '#FFF3E0' }]} onPress={() => handleWithdraw(true)}>
                        <Text style={[styles.anywayTxt, { color: '#E65100' }]}>Yes, I need it</Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  {wd.aiVerdict === 'not_emergency' && (
                    <>
                      <View style={[styles.budgetReminder, { backgroundColor: colors.primaryLight }]}>
                        <Text style={[styles.budgetReminderTxt, { color: colors.primary }]}>
                          💡 Your daily budget still has room. Use regular spending money for this!
                        </Text>
                      </View>
                      <View style={styles.flowBtns}>
                        <TouchableOpacity style={[styles.waitBtn, { backgroundColor: colors.primaryLight }]} onPress={() => setFlow('idle')}>
                          <Text style={[styles.waitTxt, { color: colors.primary }]}>You're right ❌</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.anywayBtn, { backgroundColor: isDark ? 'rgba(230, 81, 0, 0.15)' : '#FFF3E0', opacity: 0.6 }]} onPress={() => handleWithdraw(false)}>
                          <Text style={[styles.anywayTxt, { color: '#E65100' }]}>Withdraw anyway</Text>
                        </TouchableOpacity>
                      </View>
                    </>
                  )}
                </>
              )}
            </View>
          )}

          {/* ════════════════════════════════
              WITHDRAWAL STEP 3 — COMPLETE
          ════════════════════════════════ */}
          {flow === 'withdraw_step3' && (
            <View style={[styles.flowCard, { backgroundColor: colors.card }]}>
              <Text style={[styles.flowTitle, { color: colors.text }]}>✅ Withdrawal Complete</Text>
              <View style={[styles.impactCard, { backgroundColor: colors.inputBackground }]}>
                <Text style={[styles.impactLabel, { color: colors.textTertiary }]}>Emergency fund impact</Text>
                <Text style={[styles.impactValues, { color: colors.text }]}>
                  {formatCurrency(balance + amt)} → {formatCurrency(balance)}
                </Text>
                <View style={[styles.divider, { backgroundColor: colors.border }]} />
                <Text style={[styles.recoveryTxt, { color: colors.textSecondary }]}>
                  📈 Recovery plan: Deposit ~{formatCurrency((user?.monthly_allowance || 600) * 0.1 / 4)}/week to recover in ~{recoveryWeeks} weeks
                </Text>
              </View>
              <TouchableOpacity style={[styles.confirmBtn, { backgroundColor: colors.primary }]} onPress={() => setFlow('idle')}>
                <Text style={styles.confirmTxt}>Done →</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* ── HISTORY ── */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Transaction History</Text>
            <View style={[styles.monthlySummary, { backgroundColor: colors.inputBackground }]}>
              <Text style={[styles.summaryTxt, { color: colors.textSecondary }]}>
                This month: <Text style={{ color: colors.primary }}>+{formatCurrency(monthDeps)}</Text>{' '}
                / <Text style={{ color: '#F44336' }}>-{formatCurrency(monthWds)}</Text>
              </Text>
            </View>

            {loading && !history.length ? (
              <View>
                <SkeletonLoader height={70} borderRadius={14} style={{ marginBottom: 10 }} />
                <SkeletonLoader height={70} borderRadius={14} style={{ marginBottom: 10 }} />
              </View>
            ) : history.length === 0 ? (
              <EmptyState 
                emoji="🛡️" 
                title="No transactions yet" 
                description="Start building your safety net! Deposits will appear here." 
              />
            ) : null}

            {history.map((item: EmergencyFundRecord) => (
              <View 
                key={item.id} 
                style={[
                  styles.historyItem, 
                  { backgroundColor: colors.card, borderLeftColor: item.type === 'deposit' ? colors.primary : '#F44336' }
                ]}
              >
                <View style={styles.historyLeft}>
                  <Text style={styles.historyEmoji}>{item.type === 'deposit' ? '📈' : '📉'}</Text>
                  <View>
                    <Text style={[styles.historyType, { color: item.type === 'deposit' ? colors.primary : '#F44336' }]}>
                      {item.type === 'deposit' ? 'Deposit' : 'Withdrawal'}
                    </Text>
                    <Text style={[styles.historyReason, { color: colors.text }]} numberOfLines={1}>{item.reason || item.reason_category || 'No reason'}</Text>
                    <Text style={[styles.historyDate, { color: colors.textTertiary }]}>{new Date(item.created_at).toLocaleDateString('en-GH', { day: 'numeric', month: 'short', year: 'numeric' })}</Text>
                  </View>
                </View>
                <View style={styles.historyRight}>
                  <Text style={[styles.historyAmt, { color: item.type === 'deposit' ? colors.primary : '#F44336' }]}>
                    {item.type === 'deposit' ? '+' : '-'}{formatCurrency(item.amount)}
                  </Text>
                  <Text style={[styles.historyBal, { color: colors.textSecondary }]}>Balance: {formatCurrency(item.balance_after)}</Text>
                  {item.ai_approved != null && (
                    <Text style={[styles.aiTag, { color: colors.textTertiary }]}>{item.ai_approved ? '🤖 AI approved' : '⚠️ Not approved'}</Text>
                  )}
                </View>
              </View>
            ))}
          </View>

          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* ── CELEBRATION OVERLAY ── */}
      {showCelebration && (
        <View style={styles.celebOverlay} pointerEvents="none">
          <Animated.View style={{ transform: [{ scale: celebScale }], alignItems: 'center' }}>
            <Text style={styles.celebEmoji}>🎉</Text>
            <Text style={styles.celebTitle}>Milestone hit!</Text>
            <Text style={styles.celebMsg}>You reached {formatCurrency(lastMilestoneHit || 0)}!</Text>
          </Animated.View>
        </View>
      )}
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 20 },

  navBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  backBtn: { marginBottom: 15, marginLeft: -5 },
  navTitle: { fontSize: 18, fontWeight: '800' },

  heroCard: {
    borderRadius: 24,
    padding: 24,
    marginBottom: 20,
    elevation: 4,
  },
  heroRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  heroLeft: { flex: 1, paddingRight: 16 },
  heroLabel: { fontSize: 12, fontWeight: '700', letterSpacing: 1, marginBottom: 4 },
  heroBalance: { fontSize: 36, fontWeight: '900', marginBottom: 8 },
  statusBadge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, marginBottom: 12 },
  statusTxt: { fontSize: 13, fontWeight: '700' },
  heroGoal: { fontSize: 13, marginBottom: 4 },
  heroSurvival: { fontSize: 13, lineHeight: 20 },

  milestoneScroll: { marginTop: 4 },
  milestoneChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, marginRight: 8, flexDirection: 'row', alignItems: 'center', gap: 4 },
  milestoneTxt: { fontSize: 12, fontWeight: '700' },

  actionRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  depositBtn: { flex: 1, paddingVertical: 16, borderRadius: 16, alignItems: 'center', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  depositBtnTxt: { fontSize: 16, fontWeight: '800', color: '#FFF' },
  withdrawBtn: { flex: 1, borderWidth: 2, paddingVertical: 16, borderRadius: 16, alignItems: 'center' },
  withdrawBtnTxt: { fontSize: 16, fontWeight: '800' },

  flowCard: { borderRadius: 20, padding: 20, marginBottom: 20, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 },
  flowTitle: { fontSize: 18, fontWeight: '800', marginBottom: 4 },
  flowSubtitle: { fontSize: 13, marginBottom: 16 },

  fieldLabel: { fontSize: 13, fontWeight: '700', marginBottom: 8, marginTop: 12 },
  input: { borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, borderWidth: 1 },

  chipsRow: { flexDirection: 'row', gap: 10, marginBottom: 4, flexWrap: 'wrap' },
  chip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, borderWidth: 1.5 },
  chipTxt: { fontSize: 14, fontWeight: '700' },

  radioRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10, marginBottom: 4 },
  radioCircle: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, marginRight: 10 },
  radioTxt: { fontSize: 14, flex: 1 },
  flagTxt: { fontSize: 11, color: '#F44336', fontWeight: '600' },

  flowBtns: { flexDirection: 'row', gap: 10, marginTop: 20 },
  cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, borderWidth: 1.5, alignItems: 'center' },
  cancelTxt: { fontSize: 14, fontWeight: '700' },
  confirmBtn: { flex: 1.5, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  confirmTxt: { fontSize: 14, fontWeight: '800', color: '#FFF' },
  waitBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  waitTxt: { fontSize: 13, fontWeight: '700' },
  anywayBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  anywayTxt: { fontSize: 13, fontWeight: '700' },

  aiLoading: { alignItems: 'center', paddingVertical: 32 },
  aiLoadingTxt: { marginTop: 16, fontSize: 14 },

  verdictCard: { borderRadius: 16, padding: 16, marginBottom: 8 },
  verdictGreen: { backgroundColor: '#E8F5E9' },
  verdictYellow: { backgroundColor: '#FFF8E1' },
  verdictRed: { backgroundColor: '#FFEBEE' },
  verdictEmoji: { fontSize: 28, marginBottom: 8 },
  verdictMsg: { fontSize: 15, lineHeight: 22 },
  verdictSub: { fontSize: 12, marginTop: 8 },

  budgetReminder: { borderRadius: 12, padding: 14, marginBottom: 8 },
  budgetReminderTxt: { fontSize: 13, lineHeight: 20 },

  impactCard: { borderRadius: 16, padding: 20, marginBottom: 20 },
  impactLabel: { fontSize: 12, fontWeight: '700', letterSpacing: 1, marginBottom: 6 },
  impactValues: { fontSize: 22, fontWeight: '900', marginBottom: 12 },
  divider: { height: 1, marginVertical: 12 },
  recoveryTxt: { fontSize: 14, lineHeight: 22 },

  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 18, fontWeight: '800', marginBottom: 12 },
  monthlySummary: { borderRadius: 12, padding: 14, marginBottom: 12 },
  summaryTxt: { fontSize: 14, fontWeight: '600' },

  historyItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', padding: 14, borderRadius: 14, marginBottom: 10, borderLeftWidth: 4 },
  historyLeft: { flexDirection: 'row', alignItems: 'flex-start', flex: 1, gap: 10 },
  historyEmoji: { fontSize: 22, marginTop: 2 },
  historyType: { fontSize: 14, fontWeight: '700' },
  historyReason: { fontSize: 12, fontWeight: '500', marginTop: 2, maxWidth: 160 },
  historyDate: { fontSize: 11, marginTop: 4 },
  historyRight: { alignItems: 'flex-end', marginLeft: 10 },
  historyAmt: { fontSize: 15, fontWeight: '800' },
  historyBal: { fontSize: 11, marginTop: 2 },
  aiTag: { fontSize: 10, marginTop: 6, fontWeight: '700' },

  celebOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center', zIndex: 999 },
  celebEmoji: { fontSize: 80, marginBottom: 20 },
  celebTitle: { fontSize: 32, fontWeight: '900', color: '#1A1A1A', marginBottom: 8 },
  celebMsg: { fontSize: 18, color: '#424242', fontWeight: '600' },
});
