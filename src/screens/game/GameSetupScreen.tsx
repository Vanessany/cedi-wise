import React, { useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../context/ThemeContext';
import { useUserStore } from '../../store/userStore';
import { useGameStore } from '../../store/gameStore';
import { DIFFICULTY_CONFIG, GRADE_INFO, Difficulty } from '../../utils/gameEngine';
import { formatCurrency } from '../../utils/formatters';

const DIFFICULTIES: Difficulty[] = ['easy', 'normal', 'hard'];

export default function GameSetupScreen({ navigation }: any) {
  const { colors, isDark } = useTheme();
  const { user } = useUserStore();
  const { history, loading, loadHistory, startGame } = useGameStore();

  useEffect(() => {
    if (user?.id) loadHistory(user.id);
  }, [user?.id]);

  function handleStart(difficulty: Difficulty) {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    startGame(difficulty);
    navigation.navigate('GamePlay');
  }

  const bestSession = history.length > 0
    ? history.reduce((best: any, s: any) => (s.days_survived > (best?.days_survived || 0) ? s : best), null)
    : null;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        <View style={styles.navBar}>
          <TouchableOpacity 
            onPress={() => { navigation.goBack(); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }} 
            style={styles.backBtn}
          >
            <Ionicons name="chevron-back" size={28} color={colors.text} />
          </TouchableOpacity>
        </View>

        {/* HERO */}
        <View style={[styles.heroCard, { backgroundColor: colors.primary, shadowColor: colors.primary }]}>
          <Text style={styles.heroEmoji}>🎮</Text>
          <Text style={styles.heroTitle}>30-Day Survival Challenge</Text>
          <Text style={styles.heroSubtitle}>Can you survive a full month on a student budget?</Text>
          <View style={styles.heroStats}>
            <View style={styles.heroStat}>
              <Text style={styles.heroStatNum}>80+</Text>
              <Text style={styles.heroStatLabel}>Scenarios</Text>
            </View>
            <View style={[styles.heroDivider, { backgroundColor: 'rgba(255,255,255,0.2)' }]} />
            <View style={styles.heroStat}>
              <Text style={styles.heroStatNum}>30</Text>
              <Text style={styles.heroStatLabel}>Days</Text>
            </View>
            <View style={[styles.heroDivider, { backgroundColor: 'rgba(255,255,255,0.2)' }]} />
            <View style={styles.heroStat}>
              <Text style={styles.heroStatNum}>6</Text>
              <Text style={styles.heroStatLabel}>Categories</Text>
            </View>
          </View>
        </View>

        {/* DIFFICULTY */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Choose Your Challenge</Text>
        {DIFFICULTIES.map(diff => {
          const cfg = DIFFICULTY_CONFIG[diff];
          return (
            <TouchableOpacity
              key={diff}
              style={[
                styles.diffCard, 
                { backgroundColor: colors.card, borderColor: colors.border },
                diff === 'hard' && { backgroundColor: isDark ? 'rgba(244, 67, 54, 0.1)' : '#FFF5F5', borderColor: colors.error, borderWidth: 1 }
              ]}
              activeOpacity={0.85}
              onPress={() => handleStart(diff)}
            >
              <View style={styles.diffLeft}>
                <Text style={styles.diffEmoji}>{cfg.emoji}</Text>
                <View>
                  <Text style={[styles.diffLabel, { color: colors.text }]}>{cfg.label}</Text>
                  <Text style={[styles.diffDesc, { color: colors.textSecondary }]}>{cfg.description}</Text>
                </View>
              </View>
              <Text style={[styles.diffBalance, { color: colors.primary }]}>{formatCurrency(cfg.startBalance)}</Text>
            </TouchableOpacity>
          );
        })}

        {/* HIGH SCORES */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Your History</Text>
        {loading && <ActivityIndicator color={colors.primary} style={{ marginVertical: 16 }} />}

        {!loading && history.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>🎮</Text>
            <Text style={[styles.emptyTxt, { color: colors.textTertiary }]}>No games played yet. Start your first challenge!</Text>
          </View>
        )}

        {!loading && bestSession && (
          <View style={[styles.bestCard, { backgroundColor: isDark ? 'rgba(123, 31, 162, 0.1)' : '#F3E5F5', borderColor: colors.primary }]}>
            <Text style={[styles.bestLabel, { color: colors.primary }]}>🏆 BEST GAME</Text>
            <View style={styles.bestRow}>
              <View style={styles.bestStat}>
                <Text style={[styles.bestVal, { color: colors.primary }]}>{bestSession.days_survived}/30</Text>
                <Text style={[styles.bestStatLabel, { color: colors.textSecondary }]}>Days Survived</Text>
              </View>
              <View style={styles.bestStat}>
                <Text style={[styles.bestVal, { color: GRADE_INFO[bestSession.score as keyof typeof GRADE_INFO]?.color || colors.primary }]}>
                  {bestSession.score}
                </Text>
                <Text style={[styles.bestStatLabel, { color: colors.textSecondary }]}>Grade</Text>
              </View>
              <View style={styles.bestStat}>
                <Text style={[styles.bestVal, { color: colors.primary }]}>{bestSession.smart_choices}</Text>
                <Text style={[styles.bestStatLabel, { color: colors.textSecondary }]}>Smart Choices</Text>
              </View>
            </View>
          </View>
        )}

        {!loading && history.length > 0 && (
          <View style={[styles.historyList, { backgroundColor: colors.card, borderTopColor: colors.border }]}>
            {history.slice(0, 5).map((s: any, i: number) => {
              const gradeInfo = GRADE_INFO[s.score as keyof typeof GRADE_INFO];
              return (
                <View key={i} style={[styles.historyRow, { borderBottomColor: colors.border }]}>
                  <Text style={styles.historyEmoji}>{gradeInfo?.emoji || '🎮'}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.historyDiff, { color: colors.text }]}>{DIFFICULTY_CONFIG[s.difficulty as Difficulty]?.label || s.difficulty}</Text>
                    <Text style={[styles.historyDays, { color: colors.textSecondary }]}>Day {s.days_survived}/30 · {s.smart_choices} smart choices</Text>
                  </View>
                  <Text style={[styles.historyGrade, { color: gradeInfo?.color || colors.textTertiary }]}>{s.score}</Text>
                </View>
              );
            })}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 20 },
  navBar: { marginBottom: 16, flexDirection: 'row', alignItems: 'center' },
  backBtn: { padding: 4, marginLeft: -4 },

  heroCard: { borderRadius: 24, padding: 24, alignItems: 'center', marginBottom: 28, elevation: 8, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.35, shadowRadius: 14 },
  heroEmoji: { fontSize: 56, marginBottom: 8 },
  heroTitle: { fontSize: 26, fontWeight: '900', color: '#FFF', textAlign: 'center', marginBottom: 6 },
  heroSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.8)', textAlign: 'center', marginBottom: 20 },
  heroStats: { flexDirection: 'row', alignItems: 'center' },
  heroStat: { alignItems: 'center', flex: 1 },
  heroStatNum: { fontSize: 28, fontWeight: '900', color: '#FFD54F' },
  heroStatLabel: { fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  heroDivider: { width: 1, height: 40 },

  sectionTitle: { fontSize: 18, fontWeight: '800', marginBottom: 12, marginTop: 4 },

  diffCard: { borderRadius: 18, padding: 18, marginBottom: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', elevation: 2, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6 },
  diffLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 14 },
  diffEmoji: { fontSize: 28 },
  diffLabel: { fontSize: 15, fontWeight: '800', marginBottom: 2 },
  diffDesc: { fontSize: 12 },
  diffBalance: { fontSize: 16, fontWeight: '900' },

  bestCard: { borderRadius: 18, padding: 18, marginBottom: 16, borderWidth: 1 },
  bestLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 1, marginBottom: 10 },
  bestRow: { flexDirection: 'row' },
  bestStat: { flex: 1, alignItems: 'center' },
  bestVal: { fontSize: 22, fontWeight: '900' },
  bestStatLabel: { fontSize: 11, marginTop: 2 },

  emptyState: { alignItems: 'center', paddingVertical: 32 },
  emptyEmoji: { fontSize: 48, marginBottom: 10 },
  emptyTxt: { fontSize: 14, textAlign: 'center' },

  historyList: { borderRadius: 18, paddingVertical: 4, elevation: 1, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4 },
  historyRow: { flexDirection: 'row', alignItems: 'center', padding: 14, borderBottomWidth: 1, gap: 12 },
  historyEmoji: { fontSize: 24 },
  historyDiff: { fontSize: 13, fontWeight: '700' },
  historyDays: { fontSize: 11, marginTop: 2 },
  historyGrade: { fontSize: 20, fontWeight: '900' },
});
