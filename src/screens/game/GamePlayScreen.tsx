import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Animated, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../context/ThemeContext';
import { useUserStore } from '../../store/userStore';
import { useGameStore } from '../../store/gameStore';
import { ScenarioOption } from '../../data/gameScenarios';
import { DIFFICULTY_CONFIG } from '../../utils/gameEngine';
import { formatCurrency } from '../../utils/formatters';

const CATEGORY_COLORS: Record<string, string> = {
  food:           '#FF9800',
  transport:      '#2196F3',
  social:         '#E91E63',
  peer_pressure:  '#9C27B0',
  emergency:      '#F44336',
  windfall:       '#4CAF50',
  academic:       '#3F51B5',
};

export default function GamePlayScreen({ navigation }: any) {
  const { colors, isDark } = useTheme();
  const { user } = useUserStore();
  const { session, makeChoice, nextDay, dismissEvent, endGame, resetGame } = useGameStore();

  const balanceAnim = useRef(new Animated.Value(0)).current;
  const cardAnim = useRef(new Animated.Value(1)).current;
  const [displayBalance, setDisplayBalance] = useState(session?.currentBalance || 0);
  const [chosenOption, setChosenOption] = useState<ScenarioOption | null>(null);

  // Animate balance change
  useEffect(() => {
    if (session) {
      Animated.spring(balanceAnim, { toValue: 1, useNativeDriver: true, tension: 60, friction: 8 }).start();
      setDisplayBalance(session.currentBalance);
    }
  }, [session?.currentBalance]);

  // Game over handling
  useEffect(() => {
    if (session?.isOver) {
      endGame(user?.id).then(() => {
        setTimeout(() => navigation.replace('GameResult'), 1200);
      });
    }
  }, [session?.isOver]);

  if (!session) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  const cfg = DIFFICULTY_CONFIG[session.difficulty];
  const pct = (session.currentBalance / session.startBalance) * 100;
  const healthColor = pct > 60 ? colors.success : pct > 30 ? colors.secondary : colors.error;
  const scenario = session.currentScenario;
  const catColor = scenario ? (CATEGORY_COLORS[scenario.category] || colors.primary) : colors.primary;

  function handleChoice(option: ScenarioOption) {
    setChosenOption(option);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // Card out animation
    Animated.timing(cardAnim, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => {
      makeChoice(option);
    });
  }

  function handleNextDay() {
    setChosenOption(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.spring(cardAnim, { toValue: 1, useNativeDriver: true, tension: 60, friction: 8 }).start();
    nextDay();
  }

  function handleQuit() {
    Alert.alert('Quit Game?', 'Your progress will be saved.', [
      { text: 'Keep Playing', style: 'cancel' },
      { text: 'Quit', style: 'destructive', onPress: async () => {
        await endGame(user?.id);
        resetGame();
        navigation.replace('GameResult');
      }},
    ]);
  }

  // ── RANDOM EVENT VIEW ──
  if (session.pendingEvent) {
    const ev = session.pendingEvent;
    const isPositive = ev.amount > 0;
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.eventOverlay}>
          <Text style={styles.eventEmoji}>{ev.emoji}</Text>
          <Text style={[styles.eventTitle, { color: colors.text }]}>{ev.title}</Text>
          <Text style={[styles.eventDesc, { color: colors.textSecondary }]}>{ev.description}</Text>
          <Text style={[styles.eventAmount, { color: isPositive ? colors.success : colors.error }]}>
            {isPositive ? '+' : ''}{formatCurrency(ev.amount)}
          </Text>
          <TouchableOpacity
            style={[styles.eventBtn, { backgroundColor: isPositive ? colors.success : colors.error }]}
            onPress={() => { dismissEvent(true); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
            activeOpacity={0.85}
          >
            <Text style={styles.eventBtnTxt}>
              {isPositive ? 'Sweet! 🎉' : 'Oh no! 😬'}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>

      {/* TOP BAR */}
      <View style={[styles.topBar, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <View style={styles.topStat}>
          <Text style={[styles.topStatLabel, { color: colors.textTertiary }]}>BALANCE</Text>
          <Text style={[styles.topStatValue, { color: healthColor }]}>{formatCurrency(displayBalance)}</Text>
        </View>
        <View style={styles.topStat}>
          <Text style={[styles.topStatLabel, { color: colors.textTertiary }]}>DAY</Text>
          <Text style={[styles.topStatValue, { color: colors.text }]}>{session.currentDay}/30</Text>
        </View>
        <View style={styles.topStat}>
          <Text style={[styles.topStatLabel, { color: colors.textTertiary }]}>SMART</Text>
          <Text style={[styles.topStatValue, { color: colors.text }]}>⭐{session.smartChoices}</Text>
        </View>
        <TouchableOpacity onPress={handleQuit} style={[styles.quitBtn, { backgroundColor: isDark ? colors.border : '#F5F5F5' }]}>
          <Text style={[styles.quitTxt, { color: colors.textSecondary }]}>Quit</Text>
        </TouchableOpacity>
      </View>

      {/* HEALTH BAR */}
      <View style={[styles.healthTrack, { backgroundColor: isDark ? colors.border : '#E8E0F0' }]}>
        <Animated.View style={[styles.healthFill, { width: `${Math.max(pct, 0)}%` as any, backgroundColor: healthColor }]} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* CONSEQUENCE VIEW (after choice) */}
        {session.showingConsequence ? (
          <View style={[styles.consequenceCard, { backgroundColor: colors.card, shadowColor: colors.shadowColor, shadowOpacity: colors.shadowOpacity }]}>
            <Text style={[styles.consTxt, { color: colors.text }]}>
              {chosenOption?.cost !== undefined && chosenOption.cost < 0
                ? `💸 Spent ${formatCurrency(Math.abs(chosenOption?.cost || 0))}`
                : chosenOption?.cost !== undefined && chosenOption.cost > 0
                  ? `💰 Gained ${formatCurrency(chosenOption?.cost || 0)}`
                  : '💪 No cost!'}
            </Text>
            <Text style={[styles.consNewBalance, { color: colors.textSecondary }]}>Balance: {formatCurrency(session.currentBalance)}</Text>
            <View style={[styles.consResultBadge, { backgroundColor: chosenOption?.isSmartChoice ? (isDark ? 'rgba(76, 175, 80, 0.15)' : '#E8F5E9') : (isDark ? 'rgba(255, 152, 0, 0.15)' : '#FFF8E1') }]}>
              <Text style={[styles.consResultTxt, { color: chosenOption?.isSmartChoice ? (isDark ? '#81C784' : '#2E7D32') : (isDark ? '#FFB74D' : '#F57F17') }]}>
                {chosenOption?.isSmartChoice ? '⭐ Smart Choice! +' : '📖 Noted. +'}
                {session.lastXP} XP
              </Text>
            </View>
            <Text style={[styles.consMsg, { color: colors.textSecondary }]}>{session.lastConsequence}</Text>

            {session.isOver ? (
              <View style={[styles.gameOverBanner, { backgroundColor: isDark ? 'rgba(244, 67, 54, 0.15)' : '#FFEBEE' }]}>
                <Text style={[styles.gameOverTxt, { color: colors.error }]}>💀 Out of money! Day {session.currentDay}</Text>
              </View>
            ) : (
              <TouchableOpacity style={[styles.nextDayBtn, { backgroundColor: colors.primary, shadowColor: colors.primary }]} onPress={handleNextDay} activeOpacity={0.85}>
                <Text style={styles.nextDayTxt}>{session.currentDay >= 30 ? '🏆 See Results!' : `Day ${session.currentDay + 1} →`}</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          scenario && (
            <Animated.View style={[styles.scenarioCard, { backgroundColor: colors.card, opacity: cardAnim, transform: [{ scale: cardAnim }], shadowColor: colors.shadowColor, shadowOpacity: colors.shadowOpacity }]}>
              <View style={[styles.catBadge, { backgroundColor: catColor + '20' }]}>
                <Text style={[styles.catTxt, { color: catColor }]}>
                  {scenario.category.replace('_', ' ').toUpperCase()} · DAY {session.currentDay}
                </Text>
              </View>
              <Text style={[styles.scenarioDesc, { color: colors.text }]}>{scenario.description}</Text>

              <View style={styles.optionsList}>
                {scenario.options.map((opt, i) => (
                  <TouchableOpacity
                    key={i}
                    style={[styles.optionBtn, { borderLeftColor: catColor, backgroundColor: isDark ? colors.background : '#F9F7FF' }]}
                    activeOpacity={0.85}
                    onPress={() => handleChoice(opt)}
                  >
                    <Text style={[styles.optionTxt, { color: colors.text }]}>{opt.text}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 8 }}>
                      <Text style={[styles.optionCost, { color: opt.cost < 0 ? colors.error : opt.cost > 0 ? colors.success : colors.textTertiary }]}>
                        {opt.cost < 0 ? formatCurrency(Math.abs(opt.cost)) : opt.cost > 0 ? `+${formatCurrency(opt.cost)}` : 'Free'}
                      </Text>
                      {opt.isSmartChoice && (
                        <View style={[styles.smartTag, { backgroundColor: isDark ? 'rgba(76, 175, 80, 0.15)' : '#E8F5E9' }]}>
                          <Text style={{ fontSize: 10, color: isDark ? '#81C784' : '#2E7D32', fontWeight: '800' }}>⭐ Smart</Text>
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </Animated.View>
          )
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, gap: 4 },
  topStat: { flex: 1, alignItems: 'center' },
  topStatLabel: { fontSize: 9, fontWeight: '700', letterSpacing: 0.5 },
  topStatValue: { fontSize: 14, fontWeight: '900', marginTop: 2 },
  quitBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  quitTxt: { fontSize: 12, fontWeight: '700' },
  healthTrack: { height: 5 },
  healthFill: { height: 5, borderRadius: 2 },
  scroll: { padding: 20 },

  scenarioCard: { borderRadius: 22, padding: 22, elevation: 5, shadowOffset: { width: 0, height: 4 }, shadowRadius: 12 },
  catBadge: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 10, marginBottom: 14 },
  catTxt: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  scenarioDesc: { fontSize: 16, lineHeight: 26, fontWeight: '500', marginBottom: 20 },
  optionsList: { gap: 10 },
  optionBtn: { borderRadius: 14, padding: 16, borderLeftWidth: 4 },
  optionTxt: { fontSize: 14, fontWeight: '700', lineHeight: 22 },
  optionCost: { fontSize: 13, fontWeight: '800' },
  smartTag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },

  consequenceCard: { borderRadius: 22, padding: 24, elevation: 3, shadowOffset: { width: 0, height: 2 }, shadowRadius: 8 },
  consTxt: { fontSize: 20, fontWeight: '900', marginBottom: 4 },
  consNewBalance: { fontSize: 14, marginBottom: 12 },
  consResultBadge: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, marginBottom: 14 },
  consResultTxt: { fontSize: 13, fontWeight: '800' },
  consMsg: { fontSize: 15, lineHeight: 24, marginBottom: 20 },
  nextDayBtn: { paddingVertical: 16, borderRadius: 16, alignItems: 'center', elevation: 4, shadowOffset: { width: 0, height: 4 }, shadowRadius: 8 },
  nextDayTxt: { color: '#FFF', fontSize: 16, fontWeight: '800' },
  gameOverBanner: { borderRadius: 12, padding: 16, alignItems: 'center' },
  gameOverTxt: { fontSize: 17, fontWeight: '800' },

  eventOverlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  eventEmoji: { fontSize: 72, marginBottom: 12 },
  eventTitle: { fontSize: 26, fontWeight: '900', textAlign: 'center', marginBottom: 8 },
  eventDesc: { fontSize: 15, textAlign: 'center', lineHeight: 24, marginBottom: 16 },
  eventAmount: { fontSize: 36, fontWeight: '900', marginBottom: 24 },
  eventBtn: { paddingVertical: 16, paddingHorizontal: 40, borderRadius: 16 },
  eventBtnTxt: { color: '#FFF', fontSize: 18, fontWeight: '800' },
});
