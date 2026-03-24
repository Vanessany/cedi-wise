import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useUserStore } from '../../store/userStore';
import { useBudgetStore } from '../../store/budgetStore';
import { useEmergencyStore } from '../../store/emergencyStore';
import { usePortfolioStore } from '../../store/portfolioStore';
import { calculateProjection } from '../../utils/futureProjection';
import { useTheme } from '../../context/ThemeContext';
import { formatCurrency } from '../../utils/formatters';

const { width } = Dimensions.get('window');

export default function FutureMeScreen({ navigation }: any) {
  const { colors, isDark } = useTheme();
  const { user } = useUserStore();
  const { monthSpent, monthlyBudget } = useBudgetStore();
  const { balance: emergencyBalance } = useEmergencyStore();
  const { summary: portfolioSummary } = usePortfolioStore();

  // 1. Calculate realistic rates
  const allowance = monthlyBudget?.total_allowance || 1000;
  const currentSavingsRate = Math.max(0, allowance - monthSpent);
  const plannedSavingsRate = (monthlyBudget?.emergency_amount || 0) + (monthlyBudget?.investment_amount || 0);

  const projections = useMemo(() => {
    return calculateProjection({
      currentBalance: 0, 
      currentEmergency: emergencyBalance,
      currentInvestment: portfolioSummary.currentValue,
      monthlyAllowance: allowance,
      currentSavingsRate: currentSavingsRate * 0.4, 
      plannedSavingsRate,
      investmentReturnRate: 25, 
      months: 24 
    });
  }, [allowance, emergencyBalance, portfolioSummary.currentValue, currentSavingsRate, plannedSavingsRate]);

  const latest = projections[projections.length - 1];
  const graduationValue = latest.optimalPathValue;
  const currentPathGradValue = latest.currentPathValue;

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.goBack();
  };

  const renderBar = (item: any, maxVal: number) => {
    const curH = (item.currentPathValue / maxVal) * 150;
    const optH = (item.optimalPathValue / maxVal) * 150;

    return (
      <View key={item.month} style={styles.chartCol}>
        <View style={styles.barGroup}>
          <View style={[styles.bar, { height: optH, backgroundColor: colors.primary }]} />
          <View style={[styles.bar, { height: curH, backgroundColor: isDark ? colors.border : '#FFCCBC', marginLeft: 4 }]} />
        </View>
        <Text style={[styles.chartLabel, { color: colors.textTertiary }]}>{item.date}</Text>
      </View>
    );
  };

  const maxVal = latest.optimalPathValue * 1.1;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={[styles.backCircle, { backgroundColor: colors.card }]}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.text }]}>Future Me</Text>
        <TouchableOpacity 
          style={[styles.infoCircle, { backgroundColor: colors.card }]}
          onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
        >
          <Ionicons name="mail-outline" size={22} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        {/* THE LETTER */}
        <View style={[styles.letterContainer, { backgroundColor: isDark ? colors.card : '#FFFBE6', borderColor: isDark ? colors.border : '#FFF1B8' }]}>
          <Text style={[styles.letterStamp, { color: isDark ? colors.primary : '#D4B106' }]}>Graduation Day 🎓</Text>
          <Text style={[styles.letterText, { color: colors.textSecondary }]}>
            Dear <Text style={{fontWeight:'800', color: colors.text}}>{user?.name}</Text>,{"\n\n"}
            It's me — you, but from graduation day.{"\n\n"}
            If you stick to your Cedi Wise budget, you'll have <Text style={[styles.boldText, { color: colors.primary }]}>{formatCurrency(graduationValue)}</Text> waiting for you when you step out into the world. That's enough for a car down payment or starting your own business!{"\n\n"}
            If things stay like they are now, you'll only have {formatCurrency(currentPathGradValue)}. {"\n\n"}
            Trust me, every GH₵5 you save today builds the person you want to be. Start now.{"\n\n"}
            - Future {user?.name} 👑
          </Text>
        </View>

        {/* PROJECTION CHART */}
        <View style={[styles.chartSection, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.chartHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Financial Growth Path</Text>
            <View style={styles.legend}>
              <View style={styles.legendItem}>
                <View style={[styles.dot, { backgroundColor: colors.primary }]} />
                <Text style={[styles.legendText, { color: colors.textTertiary }]}>Optimal</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.dot, { backgroundColor: isDark ? colors.border : '#FFCCBC' }]} />
                <Text style={[styles.legendText, { color: colors.textTertiary }]}>Current</Text>
              </View>
            </View>
          </View>
          
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chartScroll}>
            <View style={styles.chartInner}>
              {projections.filter((_, idx) => idx % 3 === 0).map(item => renderBar(item, maxVal))}
            </View>
          </ScrollView>
        </View>

        {/* COMPARISON CARDS */}
        <View style={styles.compareRow}>
          <View style={[styles.compareCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.compareTitle, { color: colors.textTertiary }]}>CURRENT PATH</Text>
            <Text style={[styles.compareVal, { color: colors.text }]}>{formatCurrency(currentPathGradValue)}</Text>
            <Text style={[styles.compareSub, { color: colors.textTertiary }]}>Est. at Grad</Text>
            <View style={[styles.pathLine, { backgroundColor: isDark ? colors.border : '#FFCCBC' }]} />
          </View>
          
          <View style={[styles.compareCard, { backgroundColor: colors.primary, borderColor: colors.primary }]}>
            <Text style={[styles.compareTitle, { color: 'rgba(255,255,255,0.7)' }]}>OPTIMAL PATH</Text>
            <Text style={[styles.compareVal, { color: '#FFF' }]}>{formatCurrency(graduationValue)}</Text>
            <Text style={[styles.compareSub, { color: 'rgba(255,255,255,0.6)' }]}>Est. at Grad</Text>
            <View style={[styles.pathLine, { backgroundColor: '#FFF' }]} />
          </View>
        </View>

        {/* BREAKDOWN */}
        <View style={[styles.breakdownCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Strategy Details</Text>
          <View style={[styles.breakdownItem, { borderBottomColor: colors.border }]}>
            <Text style={[styles.breakdownLabel, { color: colors.textSecondary }]}>Emergency Fund</Text>
            <Text style={[styles.breakdownVal, { color: colors.text }]}>{formatCurrency(latest.optimalEmergency)}</Text>
          </View>
          <View style={[styles.breakdownItem, { borderBottomColor: colors.border }]}>
            <Text style={[styles.breakdownLabel, { color: colors.textSecondary }]}>Invested Assets</Text>
            <Text style={[styles.breakdownVal, { color: colors.text }]}>{formatCurrency(latest.optimalInvestment)}</Text>
          </View>
          <View style={[styles.breakdownItem, { borderBottomWidth: 0 }]}>
            <Text style={[styles.breakdownLabel, { fontWeight: '900', color: colors.text }]}>Total Net Worth</Text>
            <Text style={[styles.breakdownVal, { fontWeight: '900', color: colors.primary }]}>{formatCurrency(graduationValue)}</Text>
          </View>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  backCircle: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  title: { fontSize: 22, fontWeight: '900' },
  infoCircle: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  
  scrollContent: { paddingHorizontal: 20, paddingBottom: 40 },
  
  letterContainer: {
    padding: 24,
    borderRadius: 24,
    borderWidth: 1,
    marginTop: 10,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.03, shadowRadius: 10, elevation: 2
  },
  letterStamp: { alignSelf: 'flex-end', fontSize: 12, fontWeight: '900', letterSpacing: 1, marginBottom: 15, textTransform: 'uppercase' },
  letterText: { fontSize: 16, lineHeight: 28, fontStyle: 'italic', fontWeight: '500' },
  boldText: { fontWeight: '900' },
  
  chartSection: { marginTop: 24, borderRadius: 24, padding: 20, borderWidth: 1 },
  chartHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  sectionTitle: { fontSize: 16, fontWeight: '900' },
  legend: { flexDirection: 'row', gap: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 11, fontWeight: '700' },
  
  chartScroll: { marginHorizontal: -10 },
  chartInner: { flexDirection: 'row', alignItems: 'flex-end', paddingBottom: 10, paddingHorizontal: 10 },
  chartCol: { alignItems: 'center', marginHorizontal: 12 },
  barGroup: { flexDirection: 'row', alignItems: 'flex-end' },
  bar: { width: 14, borderRadius: 4 },
  chartLabel: { fontSize: 9, marginTop: 10, fontWeight: '800' },
  
  compareRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 20, gap: 12 },
  compareCard: { flex: 1, borderRadius: 20, padding: 16, borderWidth: 1 },
  compareTitle: { fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  compareVal: { fontSize: 18, fontWeight: '900', marginTop: 6 },
  compareSub: { fontSize: 11, marginTop: 4, fontWeight: '600' },
  pathLine: { height: 4, width: 32, borderRadius: 2, marginTop: 12 },
  
  breakdownCard: { borderRadius: 24, padding: 20, marginTop: 20, borderWidth: 1 },
  breakdownItem: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 16, borderBottomWidth: 1 },
  breakdownLabel: { fontSize: 14, fontWeight: '600' },
  breakdownVal: { fontSize: 15, fontWeight: '800' },
});
