import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../context/ThemeContext';
import { useChallengeStore, Challenge } from '../../store/challengeStore';

const { width } = Dimensions.get('window');

export default function ChallengeScreen({ navigation }: any) {
  const { colors, isDark } = useTheme();
  const { currentChallenge, history, loadChallenge, acceptChallenge, skipChallenge } = useChallengeStore();

  useEffect(() => {
    loadChallenge();
  }, []);

  const renderChallengeCard = (c: Challenge, isHistory = false) => {
    const progress = Math.min((c.current / c.target) * 100, 100);

    return (
      <View key={c.id} style={[styles.card, isHistory && styles.historyCard, { backgroundColor: colors.card, borderColor: colors.border, shadowColor: colors.shadowColor, shadowOpacity: colors.shadowOpacity }]}>
        <View style={styles.cardHeader}>
          <View style={[styles.emojiCircle, { backgroundColor: isDark ? 'rgba(108, 99, 255, 0.2)' : 'rgba(108, 99, 255, 0.1)' }]}>
            <Text style={styles.emojiText}>{c.emoji}</Text>
          </View>
          <View style={styles.headerTitle}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>{c.title}</Text>
            <Text style={[styles.cardReward, { color: colors.primary }]}>+{c.xpReward} XP</Text>
          </View>
          {isHistory && (
            <View style={[styles.completedBadge, { backgroundColor: colors.success + '15' }]}>
              <Ionicons name="checkmark-circle" size={16} color={colors.success} />
              <Text style={[styles.completedText, { color: colors.success }]}>Done</Text>
            </View>
          )}
        </View>

        <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>{c.description}</Text>

        {!isHistory && c.status === 'active' && (
          <View style={styles.progressSection}>
            <View style={styles.progressInfo}>
              <Text style={[styles.progressText, { color: colors.textSecondary }]}>Progress: {c.current}/{c.target}</Text>
              <Text style={[styles.progressPct, { color: colors.primary }]}>{Math.round(progress)}%</Text>
            </View>
            <View style={[styles.progressBar, { backgroundColor: colors.background }]}>
              <View style={[styles.progressFill, { width: `${progress}%`, backgroundColor: colors.primary }]} />
            </View>
            <View style={styles.daysBadge}>
              <Ionicons name="time-outline" size={12} color={colors.textTertiary} />
              <Text style={[styles.daysText, { color: colors.textTertiary }]}>{c.daysRemaining} days left</Text>
            </View>
          </View>
        )}

        {!isHistory && c.status === 'available' && (
          <View style={styles.actionRow}>
            <TouchableOpacity 
              style={[styles.acceptBtn, { backgroundColor: colors.primary }]}
              onPress={() => {
                acceptChallenge(c);
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              }}
            >
              <Text style={styles.acceptBtnTxt}>Accept Challenge</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.skipBtn, { backgroundColor: colors.inputBackground }]}
              onPress={() => {
                skipChallenge();
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
            >
              <Text style={[styles.skipBtnTxt, { color: colors.textSecondary }]}>Skip</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => { navigation.goBack(); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={28} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]}>Monthly Challenges</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        {/* ACTIVE CHALLENGE */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: colors.text }]}>Current Mission</Text>
          {currentChallenge ? (
            renderChallengeCard(currentChallenge)
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>🎉</Text>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>All caught up!</Text>
              <Text style={[styles.emptySub, { color: colors.textSecondary }]}>Check back later for new missions.</Text>
            </View>
          )}
        </View>

        {/* REWARDS INFO */}
        <View style={[styles.rewardsCard, { backgroundColor: colors.secondary }]}>
          <Ionicons name="gift-outline" size={24} color="#FFF" />
          <View style={styles.rewardsTextContainer}>
            <Text style={styles.rewardsTitle}>Earn Exclusive Badges</Text>
            <Text style={styles.rewardsSub}>Complete 3 challenges in a row to level up!</Text>
          </View>
        </View>

        {/* HISTORY */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: colors.text }]}>Mission History</Text>
          {history.length > 0 ? (
            history.map(h => renderChallengeCard(h, true))
          ) : (
            <Text style={[styles.historyEmpty, { color: colors.textTertiary }]}>Your completed missions will appear here.</Text>
          )}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 15 },
  backBtn: { width: 40, height: 40, justifyContent: 'center', marginLeft: -5 },
  title: { fontSize: 20, fontWeight: '800' },
  scrollContent: { paddingHorizontal: 20 },
  section: { marginTop: 20 },
  sectionHeader: { fontSize: 18, fontWeight: '800', marginBottom: 15 },
  card: { borderRadius: 24, padding: 24, borderWidth: 1, elevation: 3, shadowOffset: { width: 0, height: 4 }, shadowRadius: 10 },
  historyCard: { opacity: 0.8, marginBottom: 15 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  emojiCircle: { width: 54, height: 54, borderRadius: 18, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  emojiText: { fontSize: 28 },
  headerTitle: { flex: 1 },
  cardTitle: { fontSize: 18, fontWeight: '700' },
  cardReward: { fontSize: 14, fontWeight: '600', marginTop: 2 },
  completedBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  completedText: { fontSize: 11, fontWeight: '700', marginLeft: 4 },
  cardDesc: { fontSize: 15, lineHeight: 22, marginBottom: 20 },
  progressSection: { marginTop: 5 },
  progressInfo: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  progressText: { fontSize: 13, fontWeight: '600' },
  progressPct: { fontSize: 13, fontWeight: '700' },
  progressBar: { height: 10, borderRadius: 5, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 5 },
  daysBadge: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  daysText: { fontSize: 12, marginLeft: 4, fontWeight: '500' },
  actionRow: { flexDirection: 'row', gap: 10 },
  acceptBtn: { flex: 1, paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
  acceptBtnTxt: { color: '#FFF', fontWeight: '800', fontSize: 15 },
  skipBtn: { paddingHorizontal: 20, paddingVertical: 14, borderRadius: 14, alignItems: 'center' },
  skipBtnTxt: { fontWeight: '700', fontSize: 15 },
  rewardsCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 20, padding: 20, marginTop: 25, marginBottom: 20 },
  rewardsTextContainer: { marginLeft: 15, flex: 1 },
  rewardsTitle: { fontSize: 16, fontWeight: '800', color: '#FFF' },
  rewardsSub: { fontSize: 13, color: '#FFF', opacity: 0.9, marginTop: 2 },
  emptyState: { alignItems: 'center', paddingVertical: 40 },
  emptyEmoji: { fontSize: 50, marginBottom: 15 },
  emptyTitle: { fontSize: 18, fontWeight: '700' },
  emptySub: { fontSize: 14, marginTop: 5 },
  historyEmpty: { fontSize: 14, fontStyle: 'italic', marginTop: 5 },
});
