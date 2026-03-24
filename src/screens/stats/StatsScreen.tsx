import React, { useState, useEffect } from 'react';
import { 
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, Share, RefreshControl, StatusBar 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LineChart, BarChart, PieChart } from 'react-native-chart-kit';
import { format, startOfWeek, endOfWeek, eachDayOfInterval, isSameDay, subDays, startOfMonth, endOfMonth } from 'date-fns';
import { useExpenseStore } from '../../store/expenseStore';
import { useBudgetStore } from '../../store/budgetStore';
import { useUserStore } from '../../store/userStore';
import { useTheme } from '../../context/ThemeContext';
import { useGamificationStore } from '../../store/gamificationStore';
import { formatCurrency, formatDateShort } from '../../utils/formatters';
import { SkeletonLoader } from '../../components/SkeletonLoader';
import { EmptyState } from '../../components/EmptyState';
import * as Haptics from 'expo-haptics';

const { width } = Dimensions.get('window');

type TimePeriod = 'Daily' | 'Weekly' | 'Monthly';

export default function StatsScreen({ navigation }: any) {
  const { colors, isDark } = useTheme();
  const { user } = useUserStore();
  const [period, setPeriod] = useState<TimePeriod>('Daily');
  const [selectedDate, setSelectedDate] = useState(new Date());

  const { monthExpenses: expenses, loadExpenses, loading: expensesLoading } = useExpenseStore();
  const { dailyBudget, monthlyBudget, initializeBudget, loading: budgetLoading } = useBudgetStore();
  const [refreshing, setRefreshing] = useState(false);
  const monthlyAllowance = monthlyBudget?.total_allowance || 0;
  const { monthlyGrade, monthlyPoints } = useGamificationStore();

  const chartConfig = {
    backgroundGradientFrom: colors.card,
    backgroundGradientTo: colors.card,
    color: (opacity = 1) => isDark ? `rgba(129, 199, 132, ${opacity})` : `rgba(45, 138, 78, ${opacity})`,
    labelColor: (opacity = 1) => colors.textSecondary,
    strokeWidth: 2,
    barPercentage: 0.6,
    useShadowColorFromDataset: false,
    decimalPlaces: 0,
    propsForLabels: {
      fontSize: 10,
      fontWeight: '600',
    }
  };

  const handleShare = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await Share.share({
        message: `My Financial Report for ${format(selectedDate, 'MMMM yyyy')} on Cedi Wise! 📊 Grade: ${monthlyGrade || 'B+'}`,
      });
    } catch (e) {}
  };

  const loadData = async () => {
    if (!user?.id) return;
    await Promise.all([
      loadExpenses(user.id, selectedDate),
      initializeBudget(user.id)
    ]);
  };

  useEffect(() => {
    loadData();
  }, [user?.id, selectedDate]);

  const onRefresh = async () => {
    setRefreshing(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await loadData();
    setRefreshing(false);
  };

  const handlePeriodChange = (p: TimePeriod) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPeriod(p);
  };

  const renderDailyTab = () => {
    const dailyExpenses = expenses.filter((e: any) => isSameDay(new Date(e.expense_date), selectedDate));
    const totalSpent = dailyExpenses.reduce((sum: number, e: any) => sum + e.amount, 0);
    const remaining = dailyBudget - totalSpent;

    const getRating = () => {
      if (totalSpent === 0) return { emoji: '🎉', text: 'No spending today!', color: colors.primary };
      if (totalSpent <= dailyBudget) return { emoji: '🟢', text: 'Great day!', color: colors.primary };
      if (Math.abs(totalSpent - dailyBudget) <= 5) return { emoji: '🟡', text: 'Right on track', color: '#FFB300' };
      return { emoji: '🔴', text: `Over by ${formatCurrency(totalSpent - dailyBudget)}`, color: '#FF5252' };
    };

    const rating = getRating();

    const pieData = [
      { name: 'Food', amount: dailyExpenses.filter((e: any) => e.category === 'Food').reduce((s: number, e: any) => s + e.amount, 0), color: colors.primary, legendFontColor: colors.text, legendFontSize: 12 },
      { name: 'Transport', amount: dailyExpenses.filter((e: any) => e.category === 'Transport').reduce((s: number, e: any) => s + e.amount, 0), color: '#2196F3', legendFontColor: colors.text, legendFontSize: 12 },
      { name: 'Other', amount: dailyExpenses.filter((e: any) => e.category !== 'Food' && e.category !== 'Transport').reduce((s: number, e: any) => s + e.amount, 0), color: '#9C27B0', legendFontColor: colors.text, legendFontSize: 12 },
    ].filter(d => d.amount > 0);

    return (
      <View style={styles.tabContent}>
        {/* Date Selector */}
        <View style={styles.selector}>
          <TouchableOpacity onPress={() => { setSelectedDate(subDays(selectedDate, 1)); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}>
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.selectorTitle, { color: colors.text }]}>{format(selectedDate, 'EEEE, MMM d')}</Text>
          <TouchableOpacity onPress={() => { 
            const next = new Date(selectedDate.getTime() + 86400000);
            if (next <= new Date()) {
              setSelectedDate(next);
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }
          }}>
            <Ionicons name="chevron-forward" size={24} color={selectedDate >= subDays(new Date(), 0) ? colors.textTertiary : colors.text} />
          </TouchableOpacity>
        </View>

        {/* Summary Card */}
        {budgetLoading || expensesLoading ? (
          <SkeletonLoader variant="card" height={180} style={{ marginBottom: 24 }} />
        ) : (
          <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 }]}>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Budget</Text>
              <Text style={[styles.summaryValue, { color: colors.text }]}>{formatCurrency(dailyBudget)}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Spent</Text>
              <Text style={[styles.summaryValue, { color: colors.text }]}>{formatCurrency(totalSpent)}</Text>
            </View>
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Left</Text>
              <Text style={[styles.summaryValue, { color: rating.color, fontSize: 26, fontWeight: '900' }]}>{formatCurrency(remaining)}</Text>
            </View>
            <View style={[styles.ratingRow, { backgroundColor: rating.color + '15' }]}>
              <Text style={styles.ratingEmoji}>{rating.emoji}</Text>
              <Text style={[styles.ratingText, { color: rating.color }]}>{rating.text}</Text>
            </View>
          </View>
        )}

        {/* Breakdown */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Breakdown</Text>
        {dailyExpenses.length > 0 ? (
          <View>
            <PieChart
              data={pieData}
              width={width - 40}
              height={180}
              chartConfig={chartConfig}
              accessor="amount"
              backgroundColor="transparent"
              paddingLeft="15"
              absolute
            />
            <View style={[styles.listCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              {dailyExpenses.map((exp: any, i: number) => (
                <View key={i} style={[styles.expenseItem, { borderBottomColor: colors.border }, i === dailyExpenses.length - 1 && { borderBottomWidth: 0 }]}>
                  <View style={styles.expenseRow}>
                    <Text style={[styles.expenseName, { color: colors.text }]}>{exp.category} {exp.description ? `• ${exp.description}` : ''}</Text>
                    <Text style={[styles.expenseAmount, { color: colors.text }]}>{formatCurrency(exp.amount)}</Text>
                  </View>
                  <Text style={[styles.expenseTime, { color: colors.textTertiary }]}>{format(new Date(exp.expense_date), 'h:mm a')}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : (
          <EmptyState 
            emoji="📅" 
            title="Safe and sound!" 
            description={`No spending recorded for this day. You've saved ${formatCurrency(dailyBudget)} today.`} 
          />
        )}
      </View>
    );
  };

  const renderWeeklyTab = () => {
    const start = startOfWeek(selectedDate, { weekStartsOn: 1 });
    const end = endOfWeek(selectedDate, { weekStartsOn: 1 });
    const days = eachDayOfInterval({ start, end });
    
    const weeklyExpenses = expenses.filter((e: any) => {
      const d = new Date(e.expense_date);
      return d >= start && d <= end;
    });

    const totalSpent = weeklyExpenses.reduce((sum: number, e: any) => sum + e.amount, 0);
    const weeklyBudgetLimit = dailyBudget * 7;
    const avgDailySpend = totalSpent / 7;

    const dailyData = days.map(d => {
      const dayTotal = weeklyExpenses.filter((e: any) => isSameDay(new Date(e.expense_date), d)).reduce((s: number, e: any) => s + e.amount, 0);
      return dayTotal;
    });

    return (
      <View style={styles.tabContent}>
        {/* Week Selector */}
        <View style={styles.selector}>
          <TouchableOpacity onPress={() => { setSelectedDate(subDays(selectedDate, 7)); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}>
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.selectorTitle, { color: colors.text }]}>{format(start, 'MMM d')} - {format(end, 'MMM d')}</Text>
          <TouchableOpacity onPress={() => { 
            const next = new Date(selectedDate.getTime() + 604800000);
            if (next <= new Date()) {
              setSelectedDate(next);
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }
          }}>
            <Ionicons name="chevron-forward" size={24} color={selectedDate >= subDays(new Date(), 6) ? colors.textTertiary : colors.text} />
          </TouchableOpacity>
        </View>

        <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 }]}>
          <Text style={[styles.summaryLabel, { color: colors.textTertiary, marginBottom: 16, fontSize: 12, letterSpacing: 1 }]}>WEEKLY PERFORMANCE</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Total Spent</Text>
              <Text style={[styles.statValue, { color: colors.text }]}>{formatCurrency(totalSpent)}</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Limit</Text>
              <Text style={[styles.statValue, { color: colors.text }]}>{formatCurrency(weeklyBudgetLimit)}</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Avg / Day</Text>
              <Text style={[styles.statValue, { color: colors.text }]}>{formatCurrency(avgDailySpend)}</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Balance</Text>
              <Text style={[styles.statValue, { color: totalSpent <= weeklyBudgetLimit ? colors.primary : '#FF5252' }]}>
                {formatCurrency(weeklyBudgetLimit - totalSpent)}
              </Text>
            </View>
          </View>
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Spending Trend</Text>
        <BarChart
          data={{
            labels: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
            datasets: [{ data: dailyData }]
          }}
          width={width - 40}
          height={220}
          yAxisLabel="₵"
          yAxisSuffix=""
          chartConfig={{
            ...chartConfig,
            color: (opacity = 1, index) => {
              if (index === undefined) return isDark ? `rgba(129, 199, 132, ${opacity})` : `rgba(45, 138, 78, ${opacity})`;
              return dailyData[index] > dailyBudget ? `rgba(211, 47, 47, ${opacity})` : (isDark ? `rgba(129, 199, 132, ${opacity})` : `rgba(45, 138, 78, ${opacity})`);
            }
          }}
          style={styles.chart}
          fromZero
        />

        <View style={[styles.aiInsight, { backgroundColor: colors.primaryLight + '20', borderColor: colors.primary + '30', borderWidth: 1 }]}>
          <Ionicons name="sparkles" size={24} color={colors.primary} />
          <Text style={[styles.aiText, { color: colors.text }]}>
            "You spent {formatCurrency(totalSpent)} this week. {totalSpent < weeklyBudgetLimit ? 'You are doing great, keep up the discipline!' : 'Try to cut back on small daily expenses next week.'}"
          </Text>
        </View>
      </View>
    );
  };

  const renderMonthlyTab = () => {
    const start = startOfMonth(selectedDate);
    const end = endOfMonth(selectedDate);
    
    const monthlyExpenses = expenses.filter((e: any) => {
      const d = new Date(e.expense_date);
      return d >= start && d <= end;
    });

    const totalSpent = monthlyExpenses.reduce((sum: number, e: any) => sum + e.amount, 0);
    const monthlyRemaining = monthlyAllowance - totalSpent;

    return (
      <View style={styles.tabContent}>
        {/* Month Selector */}
        <View style={styles.selector}>
          <TouchableOpacity onPress={() => { setSelectedDate(subDays(start, 1)); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}>
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.selectorTitle, { color: colors.text }]}>{format(selectedDate, 'MMMM yyyy')}</Text>
          <TouchableOpacity onPress={() => { 
            const next = new Date(end.getTime() + 86400000);
            if (next <= new Date()) {
              setSelectedDate(next);
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }
          }}>
            <Ionicons name="chevron-forward" size={24} color={selectedDate >= startOfMonth(new Date()) ? colors.textTertiary : colors.text} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity 
          style={[styles.gradeCard, { backgroundColor: colors.card, borderColor: colors.primary, borderWidth: 1.5 }]}
          onPress={() => { navigation.navigate('GradeDetail', { month: format(selectedDate, 'yyyy-MM') }); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); }}
        >
          <Text style={[styles.gradeHeader, { color: colors.textTertiary }]}>{format(selectedDate, 'MMMM').toUpperCase()} GRADE</Text>
          <Text style={[styles.gradeValue, { color: colors.primary }]}>{monthlyGrade || 'A'}</Text>
          <Text style={[styles.gradePoints, { color: colors.text }]}>{monthlyPoints || 95}/100 XP</Text>
          <Text style={[styles.gradeMessage, { color: colors.textSecondary }]}>"Excellent financial discipline this month!"</Text>
          <View style={styles.tapBadge}>
            <Text style={[styles.tapTip, { color: '#FFF' }]}>View Breakdown</Text>
          </View>
        </TouchableOpacity>

        <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 }]}>
          <View style={styles.summaryRow}>
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Total Allowance</Text>
            <Text style={[styles.summaryValue, { color: colors.text }]}>{formatCurrency(monthlyAllowance)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Total Spent</Text>
            <Text style={[styles.summaryValue, { color: colors.text }]}>{formatCurrency(totalSpent)}</Text>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.summaryRow}>
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Remaining</Text>
            <Text style={[styles.summaryValue, { color: colors.primary, fontSize: 22 }]}>{formatCurrency(monthlyRemaining)}</Text>
          </View>
        </View>

        <TouchableOpacity 
          style={[styles.shareBtn, { backgroundColor: colors.primary }]} 
          onPress={handleShare}
          activeOpacity={0.8}
        >
          <Ionicons name="share-social" size={20} color="#FFF" />
          <Text style={styles.shareBtnText}>Share Progress</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Reports & Analytics</Text>
      </View>

      <View style={[styles.tabs, { borderBottomColor: colors.border }]}>
        {['Daily', 'Weekly', 'Monthly'].map((t) => (
          <TouchableOpacity 
            key={t}
            style={[styles.tab, period === t && { borderBottomColor: colors.primary }]}
            onPress={() => handlePeriodChange(t as TimePeriod)}
          >
            <Text style={[styles.tabText, { color: period === t ? colors.primary : colors.textSecondary }]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView 
        contentContainerStyle={styles.scroll} 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      >
        {period === 'Daily' && renderDailyTab()}
        {period === 'Weekly' && renderWeeklyTab()}
        {period === 'Monthly' && renderMonthlyTab()}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { padding: 20, paddingTop: 10 },
  title: { fontSize: 26, fontWeight: '900' },
  tabs: { flexDirection: 'row', borderBottomWidth: 1 },
  tab: { flex: 1, paddingVertical: 14, alignItems: 'center', borderBottomWidth: 3, borderBottomColor: 'transparent' },
  tabText: { fontWeight: '800', fontSize: 14 },
  scroll: { paddingBottom: 40 },
  tabContent: { padding: 20, paddingTop: 10 },
  selector: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  selectorTitle: { fontSize: 17, fontWeight: '800' },
  summaryCard: { borderRadius: 24, padding: 24, marginBottom: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 2 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 6 },
  summaryLabel: { fontSize: 14, fontWeight: '700' },
  summaryValue: { fontSize: 18, fontWeight: '800' },
  divider: { height: 1, marginVertical: 14 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 12, marginTop: 10 },
  ratingEmoji: { fontSize: 22, marginRight: 10 },
  ratingText: { fontSize: 15, fontWeight: '800' },
  sectionTitle: { fontSize: 20, fontWeight: '900', marginBottom: 16, marginTop: 16 },
  listCard: { borderRadius: 20, padding: 4, borderWidth: 1 },
  expenseItem: { padding: 16, borderBottomWidth: 1 },
  expenseRow: { flexDirection: 'row', justifyContent: 'space-between' },
  expenseName: { fontSize: 15, fontWeight: '700' },
  expenseAmount: { fontSize: 15, fontWeight: '800' },
  expenseTime: { fontSize: 12, marginTop: 4 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  statItem: { width: '48%', marginBottom: 16 },
  statLabel: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
  statValue: { fontSize: 20, fontWeight: '900' },
  chart: { marginVertical: 16, borderRadius: 24, paddingRight: 0 },
  aiInsight: { padding: 18, borderRadius: 20, flexDirection: 'row', alignItems: 'center' },
  aiText: { flex: 1, marginLeft: 14, fontSize: 14, lineHeight: 22, fontStyle: 'italic', fontWeight: '500' },
  gradeCard: { borderRadius: 32, padding: 32, alignItems: 'center', marginBottom: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 4 },
  gradeHeader: { fontSize: 12, fontWeight: '900', letterSpacing: 1.5, marginBottom: 12 },
  gradeValue: { fontSize: 80, fontWeight: '900', marginBottom: 8 },
  gradePoints: { fontSize: 24, fontWeight: '800', marginBottom: 10 },
  gradeMessage: { fontSize: 15, fontWeight: '600', textAlign: 'center', lineHeight: 22 },
  tapBadge: { backgroundColor: '#1A1A1A', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, marginTop: 16 },
  tapTip: { fontSize: 12, fontWeight: '800' },
  shareBtn: { height: 60, borderRadius: 30, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 5 },
  shareBtnText: { color: '#FFF', fontWeight: '900', fontSize: 16, marginLeft: 10 }
});
