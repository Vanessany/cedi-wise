import React, { useMemo } from 'react';
import { 
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, Image, FlatList, Alert 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../context/ThemeContext';
import { useUserStore } from '../../store/userStore';
import { authService } from '../../services/auth';
import { useGamificationStore } from '../../store/gamificationStore';
import { useExpenseStore } from '../../store/expenseStore';
import { formatCurrency } from '../../utils/formatters';
import { useEmergencyStore } from '../../store/emergencyStore';
import { useNetWorthStore } from '../../store/netWorthStore';
import { BADGE_DEFINITIONS, getBadgeBorderColor } from '../../data/badgeDefinitions';
import { getXPForNextLevel } from '../../data/levelDefinitions';

const { width } = Dimensions.get('window');

export default function ProfileScreen({ navigation }: any) {
  const { colors, isDark } = useTheme();
  const { user } = useUserStore();
  const { 
    xp, level, levelTitle, streak, earnedBadges, monthlyGrade 
  } = useGamificationStore();

  const { monthExpenses } = useExpenseStore();
  const guiltSavings = user?.total_saved_from_guilt_checks || 0;
  const { balance: emergencyBalance } = useEmergencyStore();
  const { currentNetWorth } = useNetWorthStore();

  const { progress, needed } = useMemo(() => getXPForNextLevel(xp), [xp]);

  const sortedBadges = useMemo(() => {
    const earnedIds = earnedBadges.map(b => b.id);
    return [...BADGE_DEFINITIONS].sort((a, b) => {
      const aEarned = earnedIds.includes(a.id);
      const bEarned = earnedIds.includes(b.id);
      if (aEarned && !bEarned) return -1;
      if (!aEarned && bEarned) return 1;
      return 0; // Keep original order (rarity)
    });
  }, [earnedBadges]);

  const handleResetBudget = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert(
      "Reset Budget",
      "Do you want to re-configure your monthly budget settings?",
      [
        { text: "No", style: "cancel" },
        { 
          text: "Yes, Reset", 
          onPress: () => navigation.navigate('BudgetSplit') 
        }
      ]
    );
  };

  const renderBadge = ({ item }: { item: any }) => {
    const isEarned = earnedBadges.some(b => b.id === item.id);
    const borderColor = getBadgeBorderColor(item.type);

    return (
      <TouchableOpacity 
        style={[styles.badgeItem, { borderColor: isEarned ? borderColor : colors.border, backgroundColor: colors.card }]}
        onPress={() => {
           Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
           // Show badge detail modal or alert
        }}
      >
        <Text style={[styles.badgeEmoji, !isEarned && { opacity: 0.2 }]}>{item.emoji}</Text>
        {!isEarned && <Ionicons name="lock-closed" size={14} color={colors.textTertiary} style={styles.lockIcon} />}
        <Text style={[styles.badgeName, { color: isEarned ? colors.text : colors.textSecondary }]} numberOfLines={1}>
          {isEarned ? item.name : '???'}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Hero Section */}
        <LinearGradient
          colors={isDark ? ['#1A3A25', '#0D0D0D'] : ['#2D8A4E', '#1A5D32']}
          style={styles.hero}
        >
          <SafeAreaView>
            <View style={styles.headerTop}>
              <TouchableOpacity onPress={() => { navigation.navigate('Settings'); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}>
                <Ionicons name="settings-outline" size={24} color="#FFF" />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); }}>
                <Ionicons name="share-outline" size={24} color="#FFF" />
              </TouchableOpacity>
            </View>

            <View style={styles.profileInfo}>
              <View style={styles.avatarContainer}>
                <Image 
                  source={{ uri: 'https://ui-avatars.com/api/?name=' + (user?.name || 'User') }} 
                  style={styles.avatar} 
                />
                <View style={styles.levelBadge}>
                  <Text style={styles.levelBadgeText}>{level}</Text>
                </View>
              </View>
              
              <Text style={styles.userName}>{user?.name || 'Cedi Explorer'}</Text>
              <Text style={styles.userSub}>{user?.university || 'University of Ghana'} • Year {user?.year_of_study || '1'}</Text>
              
              <View style={styles.levelRow}>
                <Text style={styles.levelTitleText}>🌱 Level {level}: {levelTitle}</Text>
              </View>

              <View style={styles.xpContainer}>
                <View style={styles.xpBar}>
                  <View style={[styles.xpFill, { width: `${progress * 100}%` }]} />
                </View>
                <Text style={styles.xpText}>{xp} / {xp + needed} XP</Text>
              </View>

              <View style={styles.streakIndicator}>
                <Text style={styles.streakText}>🔥 {streak} day streak</Text>
              </View>
            </View>
          </SafeAreaView>
        </LinearGradient>

        <View style={styles.content}>
          {/* Stats Grid */}
          <View style={styles.statsGrid}>
            <View style={[styles.statBox, { backgroundColor: colors.card, shadowColor: colors.shadowColor, shadowOpacity: colors.shadowOpacity }]}>
              <Text style={styles.statEmoji}>📊</Text>
              <Text style={[styles.statValue, { color: colors.text }]}>{xp}</Text>
              <Text style={[styles.statLabel, { color: colors.textTertiary }]}>Total XP</Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: colors.card, shadowColor: colors.shadowColor, shadowOpacity: colors.shadowOpacity }]}>
              <Text style={styles.statEmoji}>🔥</Text>
              <Text style={[styles.statValue, { color: colors.text }]}>{streak}</Text>
              <Text style={[styles.statLabel, { color: colors.textTertiary }]}>Days Streak</Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: colors.card, shadowColor: colors.shadowColor, shadowOpacity: colors.shadowOpacity }]}>
              <Text style={styles.statEmoji}>🏅</Text>
              <Text style={[styles.statValue, { color: colors.text }]}>{earnedBadges.length}/{BADGE_DEFINITIONS.length}</Text>
              <Text style={[styles.statLabel, { color: colors.textTertiary }]}>Badges</Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: colors.card, shadowColor: colors.shadowColor, shadowOpacity: colors.shadowOpacity }]}>
              <Text style={styles.statEmoji}>📝</Text>
              <Text style={[styles.statValue, { color: colors.text }]}>{monthlyGrade || 'B+'}</Text>
              <Text style={[styles.statLabel, { color: colors.textTertiary }]}>Latest Grade</Text>
            </View>
          </View>

          {/* Badges Collection */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>🏅 My Badges</Text>
            <TouchableOpacity onPress={() => { navigation.navigate('Badges'); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}>
              <Text style={{ color: colors.primary, fontWeight: '700' }}>View All</Text>
            </TouchableOpacity>
          </View>

          <FlatList
            data={sortedBadges.slice(0, 8)}
            renderItem={renderBadge}
            keyExtractor={item => item.id}
            numColumns={4}
            scrollEnabled={false}
            columnWrapperStyle={styles.badgeRow}
            style={styles.badgeGrid}
          />

          {/* Financial Summary */}
          <Text style={[styles.sectionTitle, { color: colors.text, marginTop: 24, marginBottom: 16 }]}>Financial Summary</Text>
          <View style={[styles.summaryList, { backgroundColor: colors.card }]}>
            <View style={[styles.summaryItem, { borderBottomColor: colors.border }]}>
              <Ionicons name="shield-checkmark" size={20} color="#4CAF50" />
              <Text style={[styles.summaryLabel, { color: colors.text }]}>Saved from Guilt Checks</Text>
              <Text style={[styles.summaryAmount, { color: colors.text }]}>{formatCurrency(guiltSavings || 0)}</Text>
            </View>
            <View style={[styles.summaryItem, { borderBottomColor: colors.border }]}>
              <Ionicons name="medical" size={20} color="#F44336" />
              <Text style={[styles.summaryLabel, { color: colors.text }]}>Emergency Fund</Text>
              <Text style={[styles.summaryAmount, { color: colors.text }]}>{formatCurrency(emergencyBalance || 0)}</Text>
            </View>
            <View style={[styles.summaryItem, { borderBottomColor: colors.border }]}>
              <Ionicons name="wallet" size={20} color="#2196F3" />
              <Text style={[styles.summaryLabel, { color: colors.text }]}>Net Worth</Text>
              <Text style={[styles.summaryAmount, { color: colors.text }]}>{formatCurrency(currentNetWorth?.netWorth || 0)}</Text>
            </View>
          </View>

          {/* Management Section */}
          <View style={[styles.managementList, { backgroundColor: colors.card, borderColor: colors.border, marginTop: 32 }]}>
            <TouchableOpacity 
              style={styles.manageItem}
              onPress={handleResetBudget}
            >
              <View style={[styles.manageIcon, { backgroundColor: '#E3F2FD' }]}>
                <Ionicons name="refresh-outline" size={20} color="#2196F3" />
              </View>
              <Text style={[styles.manageLabel, { color: colors.text }]}>Reset Budget Amount</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingBottom: 40 },
  hero: { paddingBottom: 32, borderBottomLeftRadius: 40, borderBottomRightRadius: 40 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 10 },
  profileInfo: { alignItems: 'center', marginTop: 10 },
  avatarContainer: { position: 'relative', marginBottom: 16 },
  avatar: { width: 100, height: 100, borderRadius: 50, borderWidth: 4, borderColor: 'rgba(255,255,255,0.3)' },
  levelBadge: { position: 'absolute', bottom: 0, right: 0, backgroundColor: '#FFD700', width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#FFF' },
  levelBadgeText: { fontWeight: '900', fontSize: 14, color: '#000' },
  userName: { fontSize: 24, fontWeight: '900', color: '#FFF' },
  userSub: { fontSize: 14, color: 'rgba(255,255,255,0.7)', marginTop: 4 },
  levelRow: { marginTop: 16, backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 16, paddingVertical: 6, borderRadius: 20 },
  levelTitleText: { color: '#FFF', fontWeight: '800', fontSize: 14 },
  xpContainer: { width: '80%', marginTop: 24, alignItems: 'center' },
  xpBar: { width: '100%', height: 10, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 5, overflow: 'hidden' },
  xpFill: { height: '100%', backgroundColor: '#FFF' },
  xpText: { color: '#FFF', fontSize: 12, fontWeight: '700', marginTop: 8 },
  streakIndicator: { marginTop: 16 },
  streakText: { color: '#FFF', fontWeight: '900', fontSize: 16 },
  content: { padding: 20 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: -50 },
  statBox: { width: '48%', height: 110, borderRadius: 24, padding: 16, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 10, elevation: 4 },
  statEmoji: { fontSize: 24, marginBottom: 4 },
  statValue: { fontSize: 20, fontWeight: '900' },
  statLabel: { fontSize: 12, color: '#888', fontWeight: '600' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, marginTop: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '900' },
  badgeGrid: { marginBottom: 16 },
  badgeRow: { justifyContent: 'space-between' },
  badgeItem: { width: (width - 70) / 4, height: (width - 70) / 4 + 20, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 12, borderWidth: 2 },
  badgeEmoji: { fontSize: 28, marginBottom: 4 },
  badgeName: { fontSize: 10, fontWeight: '700', textAlign: 'center' },
  lockIcon: { position: 'absolute', top: 5, right: 5 },
  summaryList: { borderRadius: 24, padding: 20 },
  summaryItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1 },
  summaryLabel: { flex: 1, marginLeft: 12, fontSize: 14, fontWeight: '600' },
  summaryAmount: { fontWeight: '900', fontSize: 16 },
  managementList: { borderRadius: 24, padding: 8, borderWidth: 1, overflow: 'hidden' },
  manageItem: { flexDirection: 'row', alignItems: 'center', padding: 14, borderBottomWidth: 1 },
  manageIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  manageLabel: { flex: 1, fontSize: 15, fontWeight: '600' }
});
