import React, { useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../context/ThemeContext';
import { useGameStore } from '../../store/gameStore';
import { useUserStore } from '../../store/userStore';
import { calculateGameScore, GRADE_INFO, DIFFICULTY_CONFIG, getGameXPReward } from '../../utils/gameEngine';
import { formatCurrency } from '../../utils/formatters';

// Using global formatCurrency

export default function GameResultScreen({ navigation }: any) {
  const { colors, isDark } = useTheme();
  const { session, resetGame } = useGameStore();
  const { user } = useUserStore();
  const scaleAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Haptics.notificationAsync(
      session?.survived
        ? Haptics.NotificationFeedbackType.Success
        : Haptics.NotificationFeedbackType.Error
    );
    Animated.spring(scaleAnim, {
      toValue: 1, tension: 40, friction: 6, useNativeDriver: true,
    }).start();
  }, []);

  useEffect(() => {
    if (!session) {
      navigation.replace('GameSetup');
    }
  }, [session]);

  if (!session) return null;

  const score = calculateGameScore({
    dayssurvived:           session.currentDay,
    finalBalance:           session.currentBalance,
    timesNoToPeerPressure:  session.timesNoToPeerPressure,
    smartChoices:           session.smartChoices,
    totalChoices:           session.totalChoices,
    totalXP:                session.totalXP,
    survived:               session.survived,
  });

  const gradeInfo  = GRADE_INFO[score.grade];
  const xpEarned   = getGameXPReward(score);
  const smartPct   = score.totalChoices > 0
    ? Math.round((score.smartChoices / score.totalChoices) * 100) : 0;

  const insightMsg = session.survived
    ? `You survived all 30 days and finished with ${formatCurrency(score.finalBalance)} left! Your smart choice rate was ${smartPct}%. ${smartPct >= 60 ? 'That\'s impressive discipline!' : 'Room to improve — especially in social situations.'}`
    : `You ran out of money on Day ${score.dayssurvived}. Your smart choice rate was ${smartPct}%. ${session.timesNoToPeerPressure === 0 ? 'Social pressure cost you the most — practice saying no!' : 'Keep working on the big-ticket decisions.'}`;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.navBar}>
        <TouchableOpacity 
          style={styles.backBtn} 
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            navigation.navigate('MainTabs');
          }}
        >
          <Ionicons name="chevron-back" size={28} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.navTitle, { color: colors.text }]}>Game Results</Text>
        <View style={{ width: 60 }} />
      </View>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* GRADE CARD */}
        <Animated.View style={[styles.gradeCard, { backgroundColor: isDark ? 'rgba(45, 138, 78, 0.1)' : gradeInfo.color + '15', transform: [{ scale: scaleAnim }] }]}>
          <Text style={styles.gradeEmoji}>{gradeInfo.emoji}</Text>
          <Text style={[styles.gradeLabel, { color: isDark ? colors.success : gradeInfo.color }]}>{gradeInfo.label}</Text>
          <Text style={[styles.gradeDesc, { color: colors.textSecondary }]}>{gradeInfo.desc}</Text>
          <View style={[styles.gradeBig, { backgroundColor: isDark ? colors.success : gradeInfo.color }]}>
            <Text style={styles.gradeBigTxt}>{score.grade}</Text>
          </View>
        </Animated.View>

        {/* STATS */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Your Results</Text>
        <View style={styles.statsGrid}>
          <View style={[styles.statCard, { backgroundColor: colors.card, shadowColor: colors.shadowColor, shadowOpacity: colors.shadowOpacity }]}>
            <Text style={styles.statEmoji}>📅</Text>
            <Text style={[styles.statValue, { color: colors.text }]}>{score.dayssurvived}/30</Text>
            <Text style={[styles.statLabel, { color: colors.textTertiary }]}>Days Survived</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.card, shadowColor: colors.shadowColor, shadowOpacity: colors.shadowOpacity }]}>
            <Text style={styles.statEmoji}>💰</Text>
            <Text style={[styles.statValue, { color: colors.text }]}>{formatCurrency(score.finalBalance)}</Text>
            <Text style={[styles.statLabel, { color: colors.textTertiary }]}>Final Balance</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.card, shadowColor: colors.shadowColor, shadowOpacity: colors.shadowOpacity }]}>
            <Text style={styles.statEmoji}>🚫</Text>
            <Text style={[styles.statValue, { color: colors.text }]}>{score.timesNoToPeerPressure}</Text>
            <Text style={[styles.statLabel, { color: colors.textTertiary }]}>Said No to Pressure</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.card, shadowColor: colors.shadowColor, shadowOpacity: colors.shadowOpacity }]}>
            <Text style={styles.statEmoji}>⭐</Text>
            <Text style={[styles.statValue, { color: colors.text }]}>{score.smartChoices}/{score.totalChoices}</Text>
            <Text style={[styles.statLabel, { color: colors.textTertiary }]}>Smart Choices</Text>
          </View>
        </View>

        {/* SMART % BAR */}
        <View style={[styles.smartBarCard, { backgroundColor: colors.card, shadowColor: colors.shadowColor, shadowOpacity: colors.shadowOpacity }]}>
          <View style={styles.smartBarRow}>
            <Text style={[styles.smartBarLabel, { color: colors.textSecondary }]}>Smart Choice Rate</Text>
            <Text style={[styles.smartBarPct, { color: colors.primary }]}>{smartPct}%</Text>
          </View>
          <View style={[styles.smartTrack, { backgroundColor: isDark ? colors.border : '#F0EBF8' }]}>
            <View style={[styles.smartFill, {
              width: `${smartPct}%` as any,
              backgroundColor: smartPct >= 70 ? colors.success : smartPct >= 50 ? colors.secondary : colors.error,
            }]} />
          </View>
          <Text style={[styles.smartBarHint, { color: colors.textTertiary }]}>
            {smartPct >= 70 ? '🔥 Excellent decision-making!' : smartPct >= 50 ? '👍 Good, but room to improve' : '📚 Focus on smart choices next time'}
          </Text>
        </View>

        {/* XP EARNED */}
        <View style={[styles.xpCard, { backgroundColor: isDark ? 'rgba(45, 138, 78, 0.1)' : '#EDE7F6', borderColor: isDark ? colors.success : '#CE93D8' }]}>
          <Text style={styles.xpEmoji}>⚡</Text>
          <View>
            <Text style={[styles.xpTitle, { color: isDark ? colors.success : '#4A148C' }]}>+{xpEarned} XP Earned!</Text>
            <Text style={[styles.xpSub, { color: isDark ? colors.textSecondary : '#7B1FA2' }]}>
              Base + {score.smartChoices} smart choices + {score.dayssurvived} days survived
            </Text>
          </View>
        </View>

        {/* AI INSIGHT */}
        <View style={[styles.insightCard, { backgroundColor: colors.card, shadowColor: colors.shadowColor, shadowOpacity: colors.shadowOpacity }]}>
          <Text style={[styles.insightTitle, { color: colors.text }]}>💡 Game Insight</Text>
          <Text style={[styles.insightMsg, { color: colors.textSecondary }]}>{insightMsg}</Text>
          <View style={[styles.insightDivider, { backgroundColor: colors.border }]} />
          <Text style={[styles.insightTip, { color: colors.primary }]}>
            {session.survived
              ? '🎯 Apply this discipline to your real budget — tap the Budget tab!'
              : '🎯 Try again on Easy Mode to build your money instincts first.'}
          </Text>
        </View>

        {/* DIFFICULTY INFO */}
        <View style={styles.diffInfo}>
          <Text style={[styles.diffInfoTxt, { color: colors.textTertiary }]}>
            Played on: {DIFFICULTY_CONFIG[session.difficulty].emoji} {DIFFICULTY_CONFIG[session.difficulty].label}
            {' · '}Started with {formatCurrency(session.startBalance)}
          </Text>
        </View>

        {/* ACTIONS */}
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[styles.playAgainBtn, { backgroundColor: colors.primary, shadowColor: colors.primary }]}
            activeOpacity={0.85}
            onPress={() => {
              resetGame();
              navigation.replace('GameSetup');
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            }}
          >
            <Text style={styles.playAgainTxt}>Play Again 🔄</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.homeBtn, { backgroundColor: colors.card, borderColor: colors.primary }]}
            activeOpacity={0.85}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              resetGame();
              navigation.navigate('MainTabs');
            }}
          >
            <Text style={[styles.homeTxt, { color: colors.primary }]}>Home 🏠</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  navBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12, marginBottom: 10 },
  backBtn: { padding: 8, marginLeft: -8 },
  navTitle: { fontSize: 18, fontWeight: '800' },
  scroll: { padding: 20, paddingTop: 10 },

  gradeCard: { borderRadius: 24, padding: 28, alignItems: 'center', marginBottom: 24, elevation: 4, shadowOffset: { width: 0, height: 4 }, shadowRadius: 12 },
  gradeEmoji: { fontSize: 72, marginBottom: 8 },
  gradeLabel: { fontSize: 28, fontWeight: '900', marginBottom: 6 },
  gradeDesc: { fontSize: 14, textAlign: 'center', lineHeight: 22, marginBottom: 16 },
  gradeBig: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  gradeBigTxt: { fontSize: 30, fontWeight: '900', color: '#FFF' },

  sectionTitle: { fontSize: 18, fontWeight: '800', marginBottom: 12 },

  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10, marginBottom: 16 },
  statCard: { width: '48%', borderRadius: 16, padding: 16, alignItems: 'center', elevation: 1, shadowOffset: { width: 0, height: 1 }, shadowRadius: 4 },
  statEmoji: { fontSize: 28, marginBottom: 6 },
  statValue: { fontSize: 18, fontWeight: '900' },
  statLabel: { fontSize: 11, marginTop: 2, textAlign: 'center' },

  smartBarCard: { borderRadius: 16, padding: 16, marginBottom: 14, elevation: 1, shadowOffset: { width: 0, height: 1 }, shadowRadius: 4 },
  smartBarRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  smartBarLabel: { fontSize: 14, fontWeight: '700' },
  smartBarPct: { fontSize: 14, fontWeight: '900' },
  smartTrack: { height: 10, borderRadius: 5, overflow: 'hidden', marginBottom: 8 },
  smartFill: { height: 10, borderRadius: 5 },
  smartBarHint: { fontSize: 12 },

  xpCard: { borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 14, borderWidth: 1 },
  xpEmoji: { fontSize: 36 },
  xpTitle: { fontSize: 18, fontWeight: '900' },
  xpSub: { fontSize: 12, marginTop: 2 },

  insightCard: { borderRadius: 18, padding: 20, marginBottom: 14, elevation: 1, shadowOffset: { width: 0, height: 1 }, shadowRadius: 4 },
  insightTitle: { fontSize: 15, fontWeight: '800', marginBottom: 8 },
  insightMsg: { fontSize: 14, lineHeight: 22 },
  insightDivider: { height: 1, marginVertical: 12 },
  insightTip: { fontSize: 13, fontWeight: '600' },

  diffInfo: { alignItems: 'center', marginBottom: 20 },
  diffInfoTxt: { fontSize: 12 },

  actionsRow: { flexDirection: 'row', gap: 12 },
  playAgainBtn: { flex: 1, paddingVertical: 16, borderRadius: 16, alignItems: 'center', elevation: 4, shadowOffset: { width: 0, height: 4 }, shadowRadius: 8 },
  playAgainTxt: { color: '#FFF', fontSize: 15, fontWeight: '800' },
  homeBtn: { flex: 1, paddingVertical: 16, borderRadius: 16, alignItems: 'center', borderWidth: 1.5 },
  homeTxt: { fontSize: 15, fontWeight: '800' },
});
