import React, { useMemo } from 'react';
import { 
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { calculateMonthGrade } from '../../utils/gradingSystem';
import { formatCurrency } from '../../utils/formatters';
import * as Haptics from 'expo-haptics';
// In a real app, you'd fetch the actual data from stores. 
// For this screen, we'll assume the data is passed via params or fetched.

export default function GradeDetailScreen({ route, navigation }: any) {
  const { colors } = useTheme();
  const { month } = route.params || { month: '2026-03' };

  // Mock data for calculation (this should come from your store logic)
  const mockInput = {
    newDebtsCount: 0,
    titheWeeksCount: 3,
    hasTithesEnabled: true,
    emergencyDepositsCount: 1,
    investmentDepositsCount: 1,
    daysUnderBudget: 18,
    daysLogged: 26,
    challengeCompleted: true,
    cookingRatio: 0.55
  };

  const result = useMemo(() => calculateMonthGrade(mockInput), [mockInput]);

  const renderCategoryCard = (category: any) => {
    const isPerfect = category.points === category.maxPoints;
    const percentage = (category.points / category.maxPoints) * 100;

    return (
      <View key={category.category} style={[styles.categoryCard, { backgroundColor: colors.card }]}>
        <View style={styles.categoryHeader}>
          <View style={styles.categoryTitleRow}>
            <Text style={styles.categoryEmoji}>{category.emoji}</Text>
            <Text style={[styles.categoryName, { color: colors.text }]}>{category.category}</Text>
          </View>
          <Text style={[styles.categoryPoints, { color: isPerfect ? colors.primary : colors.secondary }]}>
            {category.points}/{category.maxPoints}
          </Text>
        </View>
        <Text style={[styles.categoryMessage, { color: colors.textSecondary }]}>{category.message || "Keep tracking to earn more points!"}</Text>
        
        <View style={styles.progressRow}>
          <View style={[styles.progressBar, { backgroundColor: colors.background }]}>
            <View style={[styles.progressFill, { width: `${percentage}%`, backgroundColor: isPerfect ? colors.primary : colors.secondary }]} />
          </View>
          <Text style={[styles.progressPct, { color: colors.textSecondary }]}>{percentage.toFixed(0)}%</Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            navigation.goBack();
          }}
        >
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]}>{month} Breakdown</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Text style={[styles.gradeValue, { color: colors.primary }]}>{result.grade} {result.gradeEmoji}</Text>
          <Text style={[styles.pointsValue, { color: colors.text }]}>{result.totalPoints}/100</Text>
          <Text style={[styles.heroMessage, { color: colors.textSecondary }]}>"{result.message}"</Text>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Point Distribution</Text>
        </View>

        {result.breakdown.map(renderCategoryCard)}

        <View style={[styles.comparisonCard, { backgroundColor: colors.card }]}>
          <Text style={[styles.comparisonTitle, { color: colors.textSecondary }]}>VERSUS LAST MONTH</Text>
          <View style={styles.comparisonRow}>
            <Text style={[styles.comparisonLabel, { color: colors.text }]}>February: B (78)</Text>
            <Ionicons name="arrow-forward" size={16} color={colors.textSecondary} />
            <Text style={[styles.comparisonValue, { color: colors.primary }]}>March: {result.grade} ({result.totalPoints})</Text>
          </View>
          <Text style={[styles.comparisonMessage, { color: colors.primary }]}>↑ +{(result.totalPoints - 78).toFixed(0)} points! You're improving! 📈</Text>
        </View>

        <View style={[styles.aiSection, { backgroundColor: colors.card, shadowColor: colors.shadowColor, shadowOpacity: colors.shadowOpacity }]}>
          <Text style={[styles.aiHeader, { color: colors.primary }]}>AI GRADE COMMENTARY 🤖</Text>
          <Text style={[styles.aiIntro, { color: colors.textSecondary }]}>You earned {result.grade} this month! Here's what went well:</Text>
          
          <View style={styles.winRow}>
            <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
            <Text style={[styles.winText, { color: colors.text }]}>Zero borrowing (20/20) — incredible discipline!</Text>
          </View>
          <View style={styles.winRow}>
            <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
            <Text style={[styles.winText, { color: colors.text }]}>Emergency fund deposit — building that safety net!</Text>
          </View>

          <Text style={[styles.lostHeader, { color: colors.textSecondary }]}>To get an A next month:</Text>
          {result.improvements.map((imp, i) => (
            <View key={i} style={styles.impRow}>
              <Text style={styles.impDot}>•</Text>
              <Text style={[styles.impText, { color: colors.textSecondary }]}>{imp}</Text>
            </View>
          ))}
          
          <TouchableOpacity 
            style={[styles.chatBtn, { backgroundColor: colors.primaryLight }]} 
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              navigation.navigate('AI Chat');
            }}
          >
            <Text style={[styles.chatBtnText, { color: colors.text }]}>💬 Discuss with AI</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity 
          style={[styles.shareBtn, { backgroundColor: colors.primary }]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            // Share logic...
          }}
        >
          <Ionicons name="share-outline" size={20} color="#FFF" />
          <Text style={styles.shareBtnText}>Share My Grade</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', padding: 20 },
  title: { fontSize: 20, fontWeight: '800', marginLeft: 16 },
  scroll: { padding: 20 },
  hero: { alignItems: 'center', marginBottom: 32 },
  gradeValue: { fontSize: 80, fontWeight: '900' },
  pointsValue: { fontSize: 24, fontWeight: '800', marginTop: -10 },
  heroMessage: { fontSize: 16, fontWeight: '600', marginTop: 12, textAlign: 'center' },
  sectionHeader: { marginBottom: 16 },
  sectionTitle: { fontSize: 18, fontWeight: '900' },
  categoryCard: { borderRadius: 20, padding: 20, marginBottom: 16 },
  categoryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  categoryTitleRow: { flexDirection: 'row', alignItems: 'center' },
  categoryEmoji: { fontSize: 20, marginRight: 8 },
  categoryName: { fontSize: 16, fontWeight: '700' },
  categoryPoints: { fontSize: 16, fontWeight: '800' },
  categoryMessage: { fontSize: 13, marginBottom: 16 },
  progressRow: { flexDirection: 'row', alignItems: 'center' },
  progressBar: { flex: 1, height: 8, borderRadius: 4, marginRight: 12, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4 },
  progressPct: { fontSize: 12, fontWeight: '700' },
  comparisonCard: { borderRadius: 24, padding: 24, marginBottom: 32 },
  comparisonTitle: { fontSize: 12, fontWeight: '800', letterSpacing: 1, marginBottom: 16 },
  comparisonRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  comparisonLabel: { fontSize: 16, fontWeight: '600' },
  comparisonValue: { fontSize: 16, fontWeight: '800' },
  comparisonMessage: { fontSize: 14, fontWeight: '700', textAlign: 'center' },
  aiSection: { borderRadius: 28, padding: 24, marginBottom: 24, elevation: 4, shadowOffset: { width: 0, height: 4 }, shadowRadius: 10 },
  aiHeader: { fontSize: 13, fontWeight: '900', marginBottom: 20, letterSpacing: 1.2 },
  aiIntro: { fontSize: 15, marginBottom: 16, fontWeight: '600' },
  winRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  winText: { marginLeft: 10, fontSize: 14, fontWeight: '500' },
  lostHeader: { fontSize: 15, fontWeight: '700', marginTop: 16, marginBottom: 12 },
  impRow: { flexDirection: 'row', marginBottom: 8, paddingLeft: 8 },
  impDot: { color: '#FFD700', fontSize: 18, marginRight: 8 },
  impText: { color: '#CCC', flex: 1, fontSize: 14 },
  chatBtn: { marginTop: 24, height: 50, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  chatBtnText: { fontWeight: '700' },
  shareBtn: { height: 60, borderRadius: 30, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 40 },
  shareBtnText: { color: '#FFF', fontWeight: '800', fontSize: 18, marginLeft: 10 }
});
