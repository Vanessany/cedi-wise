import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, ActivityIndicator, Animated,
  KeyboardAvoidingView, Platform, Modal,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useUserStore } from '../../store/userStore';
import { useTitheStore, WeekStatus } from '../../store/titheStore';
import { callAI, buildUserContext } from '../../services/aiService';
import { useTheme } from '../../context/ThemeContext';
import { formatCurrency } from '../../utils/formatters';

const TITHE_TYPES = [
  { id: 'tithe' as const,    emoji: '🙏', label: 'Tithe' },
  { id: 'offering' as const, emoji: '🕊️', label: 'Offering' },
  { id: 'seed' as const,     emoji: '🌱', label: 'Seed' },
  { id: 'special' as const,  emoji: '⭐', label: 'Special' },
];

function ProgressBar({ paid, target, color }: { paid: number; target: number; color: string }) {
  const pct = target > 0 ? Math.min((paid / target) * 100, 100) : 0;
  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${pct}%` as any, backgroundColor: color }]} />
    </View>
  );
}

function WeekCard({ ws, onPay, colors }: { ws: WeekStatus; onPay: () => void; colors: any }) {
  const statusConfig = {
    paid:    { bg: colors.success + '15', border: colors.success, icon: 'checkmark-circle', label: `Paid ${formatCurrency(ws.paid)}`, btnColor: colors.success },
    partial: { bg: '#FFF8E1', border: '#FFC107', icon: 'hourglass-outline', label: `Partial — ${formatCurrency(ws.paid)} paid`, btnColor: '#FFC107' },
    unpaid:  { bg: colors.error + '10', border: colors.error, icon: 'alert-circle-outline', label: 'Not paid yet', btnColor: colors.error },
    locked:  { bg: colors.border, border: colors.textTertiary, icon: 'lock-closed-outline', label: 'Upcoming', btnColor: colors.textTertiary },
  }[ws.status];

  return (
    <View style={[styles.weekCard, { backgroundColor: statusConfig.bg, borderLeftColor: statusConfig.border, borderColor: colors.border }]}>
      <View style={styles.weekTop}>
        <View>
          <Text style={[styles.weekLabel, { color: colors.text }]}>Week {ws.weekNumber}</Text>
          <Text style={[styles.weekTarget, { color: colors.textSecondary }]}>Target: {formatCurrency(ws.target)}</Text>
        </View>
        <Ionicons name={statusConfig.icon as any} size={24} color={statusConfig.border} />
      </View>
      <Text style={[styles.weekStatusTxt, { color: statusConfig.border }]}>{statusConfig.label}</Text>
      {ws.status !== 'paid' && ws.status !== 'locked' && (
        <TouchableOpacity
          style={[styles.payBtn, { backgroundColor: statusConfig.btnColor }]}
          onPress={onPay}
          activeOpacity={0.85}
        >
          <Text style={styles.payBtnTxt}>{ws.status === 'partial' ? 'Add More →' : 'Pay Now →'}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

function TitheScreen({ navigation }: any) {
  const { colors, isDark } = useTheme();
  const { user } = useUserStore();
  const {
    monthlyTarget, totalPaid, weeklyStatus, currentStreak, bestStreak,
    yearlyTotal, faithfulnessScore, loading,
    loadTitheData, recordTithe,
  } = useTitheStore();

  // Pay flow state
  const [showPay, setShowPay] = useState(false);
  const [payWeek, setPayWeek] = useState(1);
  const [payAmount, setPayAmount] = useState('');
  const [payType, setPayType] = useState<'tithe' | 'offering' | 'seed' | 'special'>('tithe');
  const [payDesc, setPayDesc] = useState('');
  const [paying, setPaying] = useState(false);
  const [celebration, setCelebration] = useState('');
  const celebScale = new Animated.Value(0);

  // AI encouragement
  const [aiMsg, setAiMsg] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const remaining = Math.max(0, monthlyTarget - totalPaid);
  const paidPct = monthlyTarget > 0 ? Math.min((totalPaid / monthlyTarget) * 100, 100) : 0;

  useEffect(() => {
    if (user?.id) {
      loadTitheData(user.id, user.monthly_allowance, user.tithe_percentage || 10);
      fetchAIEncouragement();
    }
  }, [user?.id]);

  async function fetchAIEncouragement() {
    if (!user) return;
    setAiLoading(true);
    try {
      const res = await callAI({
        messages: [{
          id: 'tithe-ai',
          role: 'user',
          content: `Give me a short, warm, faith-affirming message about tithing. I've given GH₵${totalPaid.toFixed(2)} this month toward my GH₵${monthlyTarget.toFixed(2)} goal. Yearly: GH₵${yearlyTotal.toFixed(2)}. Faithfulness: ${faithfulnessScore}%. Keep it short, specific to Ghana university life, and encouraging.`,
          timestamp: new Date().toISOString(),
        }],
        intent: 'chat',
        userContext: buildUserContext(),
      });
      setAiMsg(res.reply);
    } catch {
      setAiMsg(`You've given ${formatCurrency(yearlyTotal)} this year. That's generosity in action! 🙏`);
    } finally {
      setAiLoading(false);
    }
  }

  function openPay(weekNumber: number) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const ws = weeklyStatus.find(w => w.weekNumber === weekNumber);
    const remainingVal = ws ? Math.max(0, ws.target - ws.paid) : monthlyTarget / 4;
    setPayWeek(weekNumber);
    setPayAmount(remainingVal > 0 ? remainingVal.toFixed(2) : (monthlyTarget / 4).toFixed(2));
    setPayType('tithe');
    setPayDesc('');
    setShowPay(true);
  }

  async function handleRecord() {
    if (!user?.id || !payAmount) return;
    const amt = parseFloat(payAmount);
    if (!amt || amt <= 0) return;
    setPaying(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await recordTithe(user.id, { amount: amt, type: payType, description: payDesc, weekNumber: payWeek });
    setPaying(false);
    setShowPay(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    
    // Celebration
    setCelebration(`Faithful! Week ${payWeek} ${payType} recorded 💒`);
    Animated.spring(celebScale, { toValue: 1, useNativeDriver: true, tension: 40, friction: 6 }).start(() => {
      setTimeout(() => {
        Animated.timing(celebScale, { toValue: 0, duration: 300, useNativeDriver: true }).start(() => setCelebration(''));
      }, 2500);
    });
  }

  const monthsCompleted = (() => {
    const now = new Date();
    return now.getMonth() + 1;
  })();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          {/* HEADER */}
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
        <Text style={[styles.navTitle, { color: colors.text }]}>📊 Tithe & Savings</Text>
        <View style={{ width: 60 }} />
      </View>

          {/* HERO */}
          <LinearGradient 
            colors={[colors.primary, isDark ? '#4A148C' : '#6A1B9A']} 
            style={styles.heroCard}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Text style={styles.heroLabel}>MONTHLY GOAL</Text>
            <Text style={styles.heroTarget}>{formatCurrency(monthlyTarget)}</Text>

            <View style={styles.heroRow}>
              <View>
                <Text style={styles.heroSubLabel}>Paid so far</Text>
                <Text style={styles.heroPaid}>{formatCurrency(totalPaid)}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.heroSubLabel}>Remaining</Text>
                <Text style={[styles.heroRemaining, remaining === 0 && { color: '#4CAF50' }]}>
                  {remaining === 0 ? '✅ COMPLETE' : formatCurrency(remaining)}
                </Text>
              </View>
            </View>

            <ProgressBar paid={totalPaid} target={monthlyTarget} color={isDark ? colors.primaryLight : '#FFD54F'} />
            <Text style={styles.heroPct}>{Math.round(paidPct)}% of tithing goal reached</Text>
          </LinearGradient>

          {/* WEEKLY TRACKER */}
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Weekly Tracker</Text>
          {loading ? (
            <ActivityIndicator color={colors.primary} style={{ marginVertical: 24 }} />
          ) : (
            weeklyStatus.map(ws => (
              <WeekCard
                key={ws.weekNumber}
                ws={ws}
                onPay={() => openPay(ws.weekNumber)}
                colors={colors}
              />
            ))
          )}

          {/* PAY FLOW MODAL */}
          <Modal visible={showPay} transparent animationType="fade">
            <View style={styles.modalOverlay}>
              <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={[styles.payCard, { backgroundColor: colors.card }]}>
                <View style={styles.modalHeader}>
                  <Text style={[styles.payTitle, { color: colors.text }]}>Record — Week {payWeek}</Text>
                  <TouchableOpacity onPress={() => setShowPay(false)}>
                    <Ionicons name="close" size={24} color={colors.textTertiary} />
                  </TouchableOpacity>
                </View>

                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Type of Giving</Text>
                <View style={styles.typeRow}>
                  {TITHE_TYPES.map(t => (
                    <TouchableOpacity
                      key={t.id}
                      style={[styles.typeBtn, { borderColor: colors.border, backgroundColor: colors.background }, payType === t.id && { borderColor: colors.primary, backgroundColor: colors.primary + '10' }]}
                      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setPayType(t.id); }}
                    >
                      <Text style={styles.typeEmoji}>{t.emoji}</Text>
                      <Text style={[styles.typeTxt, { color: colors.textSecondary }, payType === t.id && { color: colors.primary }]}>{t.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.inputGroup}>
                  <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Amount (GH₵)</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
                    keyboardType="numeric"
                    value={payAmount}
                    onChangeText={setPayAmount}
                    placeholder="0.00"
                    placeholderTextColor={colors.textTertiary}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Description (Optional)</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
                    value={payDesc}
                    onChangeText={setPayDesc}
                    placeholder="e.g. Sunday Service Offering"
                    placeholderTextColor={colors.textTertiary}
                  />
                </View>

                <TouchableOpacity
                  style={[styles.recordBtn, { backgroundColor: colors.primary }, paying && { opacity: 0.7 }]}
                  onPress={handleRecord}
                  disabled={paying}
                >
                  {paying
                    ? <ActivityIndicator color="#FFF" size="small" />
                    : <Text style={styles.recordBtnTxt}>Record Giving 🙏</Text>}
                </TouchableOpacity>
              </KeyboardAvoidingView>
            </View>
          </Modal>

          {/* YEARLY SUMMARY */}
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Annual Progress</Text>
          <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.summaryRow}>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryEmoji}>💰</Text>
                <Text style={[styles.summaryValue, { color: colors.text }]}>{formatCurrency(yearlyTotal)}</Text>
                <Text style={styles.summaryLabel}>GIVEN 2024</Text>
              </View>
              <View style={[styles.summaryDivider, { backgroundColor: colors.border }]} />
              <View style={styles.summaryItem}>
                <Text style={styles.summaryEmoji}>📅</Text>
                <Text style={[styles.summaryValue, { color: colors.text }]}>{monthsCompleted}/12</Text>
                <Text style={styles.summaryLabel}>MONTHS</Text>
              </View>
              <View style={[styles.summaryDivider, { backgroundColor: colors.border }]} />
              <View style={styles.summaryItem}>
                <Text style={styles.summaryEmoji}>🎯</Text>
                <Text style={[styles.summaryValue, { color: colors.text }]}>{faithfulnessScore}%</Text>
                <Text style={styles.summaryLabel}>SCORE</Text>
              </View>
            </View>
          </View>

          {/* STREAK */}
          <View style={[styles.streakCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.streakItem}>
              <Text style={[styles.streakNum, { color: colors.text }]}>🔥 {currentStreak}</Text>
              <Text style={styles.streakLabel}>CURRENT STREAK</Text>
            </View>
            <View style={[styles.streakDivider, { backgroundColor: colors.border }]} />
            <View style={styles.streakItem}>
              <Text style={[styles.streakNum, { color: colors.text }]}>🏆 {bestStreak}</Text>
              <Text style={styles.streakLabel}>BEST STREAK</Text>
            </View>
          </View>

          {/* AI ENCOURAGEMENT */}
          <View style={[styles.aiCard, { backgroundColor: colors.primary + '10', borderColor: colors.primary + '30' }]}>
            <View style={styles.aiHeader}>
              <Ionicons name="sparkles" size={18} color={colors.primary} />
              <Text style={[styles.aiTitle, { color: colors.primary }]}>Spiritual Insight</Text>
            </View>
            {aiLoading
              ? <ActivityIndicator color={colors.primary} style={{ marginVertical: 12 }} />
              : <Text style={[styles.aiMsg, { color: colors.text }]}>{aiMsg || `You've given ${formatCurrency(yearlyTotal)} this year. That's faithfulness in action! 🙏`}</Text>}
            <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); fetchAIEncouragement(); }} style={styles.refreshBtn}>
              <Ionicons name="refresh-outline" size={14} color={colors.primary} />
              <Text style={[styles.refreshTxt, { color: colors.primary }]}>Refresh Message</Text>
            </TouchableOpacity>
          </View>

          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* CELEBRATION */}
      {!!celebration && (
        <View style={styles.celebOverlay} pointerEvents="none">
          <Animated.View style={[styles.celebContent, { transform: [{ scale: celebScale }] }]}>
            <Text style={styles.celebEmoji}>💒</Text>
            <Text style={styles.celebMsg}>{celebration}</Text>
          </Animated.View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 20 },
  
  navBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, marginTop: 10 },
  backBtn: { padding: 8, marginLeft: -12 },
  navTitle: { fontSize: 18, fontWeight: '800' },
  heroCard: { borderRadius: 32, padding: 28, marginBottom: 32, shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.2, shadowRadius: 20, elevation: 8 },
  heroLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 11, fontWeight: '900', letterSpacing: 1.5, marginBottom: 8 },
  heroTarget: { color: '#FFF', fontSize: 36, fontWeight: '900', marginBottom: 24 },
  heroRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  heroSubLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 12, fontWeight: '700' },
  heroPaid: { color: '#FFF', fontSize: 22, fontWeight: '800', marginTop: 4 },
  heroRemaining: { color: '#FFD54F', fontSize: 22, fontWeight: '800', marginTop: 4 },
  progressTrack: { height: 10, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 5, overflow: 'hidden' },
  progressFill: { height: 10, borderRadius: 5 },
  heroPct: { color: 'rgba(255,255,255,0.7)', fontSize: 13, marginTop: 12, fontWeight: '700' },
  sectionTitle: { fontSize: 12, fontWeight: '900', letterSpacing: 1.5, marginBottom: 16, marginTop: 16 },
  weekCard: { borderRadius: 24, padding: 20, marginBottom: 16, borderLeftWidth: 6, borderWidth: 1 },
  weekTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
  weekLabel: { fontSize: 18, fontWeight: '900' },
  weekTarget: { fontSize: 14, marginTop: 2, fontWeight: '600' },
  weekStatusTxt: { fontSize: 13, fontWeight: '800', marginBottom: 16 },
  payBtn: { paddingVertical: 12, borderRadius: 16, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 8, elevation: 4 },
  payBtnTxt: { color: '#FFF', fontWeight: '900', fontSize: 14 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 24 },
  payCard: { borderRadius: 32, padding: 28, shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.2, shadowRadius: 20, elevation: 10 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  payTitle: { fontSize: 20, fontWeight: '900' },
  fieldLabel: { fontSize: 12, fontWeight: '900', marginBottom: 10, letterSpacing: 0.5 },
  typeRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap', marginBottom: 20 },
  typeBtn: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 16, borderWidth: 2, alignItems: 'center', flexDirection: 'row', gap: 8 },
  typeEmoji: { fontSize: 18 },
  typeTxt: { fontSize: 14, fontWeight: '800' },
  inputGroup: { marginBottom: 20 },
  input: { borderRadius: 16, paddingHorizontal: 20, height: 56, fontSize: 16, borderWidth: 1, fontWeight: '600' },
  recordBtn: { paddingVertical: 18, borderRadius: 16, alignItems: 'center', marginTop: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4 },
  recordBtnTxt: { color: '#FFF', fontSize: 16, fontWeight: '900' },
  summaryCard: { borderRadius: 24, padding: 24, marginBottom: 16, borderWidth: 1 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' },
  summaryItem: { alignItems: 'center', flex: 1 },
  summaryEmoji: { fontSize: 28, marginBottom: 8 },
  summaryValue: { fontSize: 16, fontWeight: '900' },
  summaryLabel: { fontSize: 10, color: '#9E9E9E', marginTop: 4, fontWeight: '800', letterSpacing: 1 },
  summaryDivider: { width: 1, height: 40 },
  streakCard: { borderRadius: 24, padding: 24, marginBottom: 24, flexDirection: 'row', borderWidth: 1 },
  streakItem: { flex: 1, alignItems: 'center' },
  streakNum: { fontSize: 24, fontWeight: '900' },
  streakLabel: { fontSize: 10, color: '#9E9E9E', marginTop: 6, fontWeight: '800', letterSpacing: 1 },
  streakDivider: { width: 1 },
  aiCard: { borderRadius: 24, padding: 24, marginBottom: 24, borderWidth: 1 },
  aiHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  aiTitle: { fontSize: 15, fontWeight: '900', letterSpacing: 0.5 },
  aiMsg: { fontSize: 15, lineHeight: 24, fontWeight: '600', fontStyle: 'italic' },
  refreshBtn: { marginTop: 16, alignSelf: 'flex-end', flexDirection: 'row', alignItems: 'center', gap: 6 },
  refreshTxt: { fontSize: 13, fontWeight: '800' },
  celebOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.5)' },
  celebContent: { backgroundColor: 'white', padding: 40, borderRadius: 32, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.3, shadowRadius: 20 },
  celebEmoji: { fontSize: 80 },
  celebMsg: { fontSize: 20, fontWeight: '900', marginTop: 16, textAlign: 'center' },
});

export default TitheScreen;
