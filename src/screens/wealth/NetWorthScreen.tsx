import * as React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LineChart } from 'react-native-chart-kit';
import { useTheme } from '../../ThemeContext';
import { useNetWorthStore } from '../../store/netWorthStore';
import { useUserStore } from '../../store/userStore';
import { usePortfolioStore } from '../../store/portfolioStore';
import { useEmergencyStore } from '../../store/emergencyStore';
import { useDebtStore } from '../../store/debtStore';
import { useAssetStore } from '../../store/assetStore';
import { calculateNetWorth, formatCurrency, calculateChange } from '../../utils/netWorthCalculator';

const { width } = Dimensions.get('window');

export default function NetWorthScreen() {
  const { colors, isDark } = useTheme();
  const navigation = useNavigation<any>();
  const { user } = useUserStore();
  
  // Stores
  const { 
    cashBalances, 
    snapshots, 
    loading: netWorthLoading, 
    loadHistory, 
    takeSnapshot, 
    updateCurrentNetWorth 
  } = useNetWorthStore();
  const { summary: portfolioSummary, loadPortfolio } = usePortfolioStore();
  const { balance: emergencyBalance, loadFund } = useEmergencyStore();
  const { totalOwed, loadDebts } = useDebtStore();
  const { assets: physicalAssets, loadAssets } = useAssetStore();

  const [refreshing, setRefreshing] = React.useState(false);

  // Calculate current totals
  const physicalAssetTotal = physicalAssets.reduce((sum, a) => sum + (Number(a.current_value) || 0), 0);
  
  const currentNetWorth = calculateNetWorth({
    cashBalances,
    portfolioTotal: portfolioSummary.currentValue,
    emergencyBalance,
    physicalAssetTotal,
    businessAssetTotal: 0, // TBA: Business store integration
    totalDebt: totalOwed,
  });

  React.useEffect(() => {
    if (user?.id) {
      refreshData();
    }
  }, [user?.id]);

  React.useEffect(() => {
    updateCurrentNetWorth(currentNetWorth);
  }, [currentNetWorth.netWorth]);

  const refreshData = async () => {
    if (!user?.id) return;
    setRefreshing(true);
    await Promise.all([
      loadHistory(user.id),
      loadPortfolio(user.id),
      loadFund(user.id, user.monthly_allowance),
      loadDebts(user.id),
      loadAssets(user.id),
    ]);
    setRefreshing(false);
  };

  const goToSnapshotEntry = () => {
    if (!user?.id) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate('SnapshotEntry', {
      initialData: currentNetWorth,
      userId: user.id
    });
  };

  const renderHeader = () => (
    <View style={styles.header}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <TouchableOpacity 
          onPress={() => navigation.navigate('HomeTab')}
          style={[styles.backBtn, { backgroundColor: colors.card }]}
        >
          <Ionicons name="home" size={20} color={colors.primary} />
        </TouchableOpacity>
        <View style={{ marginLeft: 12 }}>
          <Text style={[styles.greeting, { color: colors.textSecondary }]}>YOUR TOTAL WEALTH</Text>
          <Text style={[styles.mainAmount, { color: colors.text }]}>
            {formatCurrency(currentNetWorth.netWorth)}
          </Text>
        </View>
      </View>
      <View style={styles.headerRight}>
        <TouchableOpacity 
          style={[styles.allowanceBtn, { backgroundColor: colors.primary }]}
          onPress={() => navigation.navigate('ReceivedMoney', { initialSource: 'allowance' })}
        >
          <Ionicons name="add-circle" size={18} color="#FFF" />
          <Text style={styles.allowanceBtnText}>Allowance</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.snapshotBtn, { backgroundColor: colors.primary + '20', marginTop: 8 }]}
          onPress={goToSnapshotEntry}
        >
          <Ionicons name="camera" size={18} color={colors.primary} />
          <Text style={[styles.snapshotBtnText, { color: colors.primary }]}>Snapshot</Text>
        </TouchableOpacity>
        <Text style={[styles.snapshotBtnSub, { color: colors.textSecondary }]}>Records daily stats</Text>
      </View>
    </View>
  );

  const renderHistoryChart = () => {
    if (snapshots.length < 2) {
      return (
        <View style={[styles.chartPlaceholder, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Ionicons name="analytics" size={40} color={colors.primary + '40'} />
          <Text style={[styles.placeholderText, { color: colors.textSecondary }]}>
            Your Wealth Chart is empty. 📉{"\n\n"}
            To see your growth trend, you need at least **two snapshots taken on different days**.{"\n\n"}
            Take your first snapshot now to start tracking!
          </Text>
        </View>
      );
    }

    const renderChartInfo = () => (
      <View style={[styles.infoCard, { backgroundColor: colors.primary + '10' }]}>
        <View style={styles.infoTitleRow}>
          <Ionicons name="information-circle" size={18} color={colors.primary} />
          <Text style={[styles.infoTitle, { color: colors.primary }]}>HOW IT WORKS</Text>
        </View>
        <Text style={[styles.infoText, { color: colors.text }]}>
          Your growth chart is built using snapshots. Take one every time you update your balances to track your progress over time! 📈
        </Text>
      </View>
    );

    const labels = snapshots.slice(-6).map(s => {
      const d = new Date(s.snapshot_date);
      return d.toLocaleDateString('en-GH', { month: 'short' });
    });
    
    const data = snapshots.slice(-6).map(s => Number(s.net_worth));

    return (
      <View style={[styles.chartContainer, { backgroundColor: colors.card }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>Growth Trend</Text>
        <LineChart
          data={{
            labels,
            datasets: [{ data }]
          }}
          width={width - 64}
          height={180}
          chartConfig={{
            backgroundColor: colors.card,
            backgroundGradientFrom: colors.card,
            backgroundGradientTo: colors.card,
            decimalPlaces: 0,
            color: (opacity = 1) => colors.primary.replace(')', `, ${opacity})`).replace('rgb', 'rgba').replace('#2D8A4E', 'rgba(45, 138, 78, 1)'),
            labelColor: (opacity = 1) => colors.textSecondary,
            propsForDots: {
              r: "4",
              strokeWidth: "2",
              stroke: colors.primary
            }
          }}
          bezier
          style={styles.chart}
        />
        {renderChartInfo()}
      </View>
    );
  };

  const renderHistoryList = () => {
    if (snapshots.length === 0) return null;
    
    return (
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Recent Snapshots</Text>
        <View style={[styles.breakdownCard, { backgroundColor: colors.card }]}>
          {snapshots.slice(0, 3).map((s, idx) => (
            <View key={s.id} style={[styles.snapshotItem, idx !== 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}>
              <View>
                <Text style={[styles.snapshotDate, { color: colors.textSecondary }]}>
                  {new Date(s.snapshot_date).toLocaleDateString('en-GH', { day: 'numeric', month: 'short', year: 'numeric' })}
                </Text>
                <Text style={[styles.snapshotValue, { color: colors.text }]}>{formatCurrency(Number(s.net_worth))}</Text>
              </View>
              {s.change_percentage !== null && (
                <View style={[styles.changeBadge, { backgroundColor: (s.change_percentage || 0) >= 0 ? '#E8F5E9' : '#FFEBEE' }]}>
                  <Text style={[styles.changeText, { color: (s.change_percentage || 0) >= 0 ? '#2D8A4E' : '#C62828' }]}>
                    {(s.change_percentage || 0) >= 0 ? '+' : ''}{s.change_percentage?.toFixed(1)}%
                  </Text>
                </View>
              )}
            </View>
          ))}
        </View>
      </View>
    );
  };

  const renderBreakdown = () => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>The Breakdown</Text>
      
      <View style={[styles.breakdownCard, { backgroundColor: colors.card }]}>
        <BreakdownRow 
          label="Liquid Cash" 
          amount={currentNetWorth.totalCash} 
          icon="wallet" 
          color="#3498db" 
          onPress={() => navigation.navigate('CashBreakdown')}
        />
        <BreakdownRow 
          label="Investments" 
          amount={currentNetWorth.totalInvestments} 
          icon="trending-up" 
          color="#2ecc71" 
          onPress={() => navigation.navigate('Portfolio')}
        />
        <BreakdownRow 
          label="Emergency Fund" 
          amount={currentNetWorth.totalEmergencyFund} 
          icon="shield-checkmark" 
          color="#f1c40f" 
          onPress={() => navigation.navigate('Emergency')}
        />
        <BreakdownRow 
          label="Physical Assets" 
          amount={currentNetWorth.totalPhysicalAssets} 
          icon="phone-portrait" 
          color="#9b59b6" 
          onPress={() => navigation.navigate('AssetList')}
        />
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <BreakdownRow 
          label="Total Debt" 
          amount={-currentNetWorth.totalLiabilities} 
          icon="alert-circle" 
          color="#e74c3c" 
          onPress={() => navigation.navigate('Debt')}
        />
      </View>
    </View>
  );

  const renderActionGrid = () => (
    <View style={styles.actionGrid}>
      <ActionCard 
        label="Assets" 
        icon="cube" 
        color="#9b59b6" 
        onPress={() => navigation.navigate('AssetList')}
      />
      <ActionCard 
        label="Wealth Goals" 
        icon="medal" 
        color="#f1c40f" 
        onPress={() => navigation.navigate('WealthGoals')}
      />
      <ActionCard 
        label="Businesses" 
        icon="briefcase" 
        color="#34495e" 
        onPress={() => navigation.navigate('BusinessHub')}
      />
      <ActionCard 
        label="Market Watch" 
        icon="stats-chart" 
        color="#2D8A4E" 
        onPress={() => navigation.navigate('Portfolio')}
      />
    </View>
  );

  return (
    <ScrollView 
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={refreshData} tintColor={colors.primary} />
      }
    >
      {renderHeader()}
      {renderHistoryChart()}
      {renderHistoryList()}
      {renderBreakdown()}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Wealth Hub</Text>
        {renderActionGrid()}
      </View>
      
      {/* AI Insight Placeholder */}
      <View style={[styles.aiCard, { backgroundColor: colors.primary + '10', borderColor: colors.primary + '30' }]}>
        <View style={styles.aiHeader}>
          <Ionicons name="sparkles" size={20} color={colors.primary} />
          <Text style={[styles.aiTitle, { color: colors.primary }]}>AI STRATEGY</Text>
        </View>
        <Text style={[styles.aiText, { color: colors.text }]}>
          {currentNetWorth.totalCash > (user?.monthly_allowance || 500) * 2 
            ? "Your liquid cash is high (GH₵" + currentNetWorth.totalCash.toFixed(0) + "). Chale, move some to your Portfolio to beat inflation! 📈"
            : currentNetWorth.totalEmergencyFund < (user?.monthly_allowance || 500) * 3
              ? "Your Emergency Fund is a bit low. Aim for 3-6 months of allowance to stay safe! 🛡️"
              : "Wealth is growing! Your asset-to-debt ratio is lookin' solid. Keep the discipline, chale! 💎"}
        </Text>
      </View>
    </ScrollView>
  );
}

function BreakdownRow({ label, amount, icon, color, onPress }: any) {
  const { colors } = useTheme();
  return (
    <TouchableOpacity style={styles.row} onPress={onPress}>
      <View style={[styles.iconBox, { backgroundColor: color + '20' }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <View style={styles.rowMain}>
        <Text style={[styles.rowLabel, { color: colors.text }]}>{label}</Text>
        <Text style={[styles.rowAmount, { color: amount < 0 ? '#e74c3c' : colors.text }]}>
          {formatCurrency(amount)}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
    </TouchableOpacity>
  );
}

function ActionCard({ label, icon, color, onPress }: any) {
  const { colors } = useTheme();
  return (
    <TouchableOpacity 
      style={[styles.actionCard, { backgroundColor: colors.card }]}
      onPress={onPress}
    >
      <View style={[styles.actionIconBox, { backgroundColor: color + '15' }]}>
        <Ionicons name={icon} size={24} color={color} />
      </View>
      <Text style={[styles.actionLabel, { color: colors.text }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 24, paddingBottom: 100 },
  header: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center',
    marginBottom: 32,
    marginTop: 40,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  greeting: { fontSize: 13, fontWeight: '700', letterSpacing: 1 },
  mainAmount: { fontSize: 36, fontWeight: '800', marginTop: 4 },
  snapshotBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerRight: { alignItems: 'flex-end' },
  allowanceBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  allowanceBtnText: { color: '#FFF', fontWeight: '800', fontSize: 13, marginLeft: 4 },
  snapshotBtnSub: { fontSize: 9, fontWeight: '700', marginTop: 4, opacity: 0.6 },
  snapshotBtnText: { marginLeft: 6, fontWeight: '700', fontSize: 13 },
  chartPlaceholder: {
    padding: 32,
    borderRadius: 24,
    marginBottom: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  placeholderText: {
    textAlign: 'center',
    marginTop: 12,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  chartContainer: {
    padding: 20,
    borderRadius: 24,
    marginBottom: 24,
  },
  chart: { marginVertical: 8, borderRadius: 16 },
  cardTitle: { fontSize: 16, fontWeight: '700', marginBottom: 16 },
  section: { marginBottom: 32 },
  sectionTitle: { fontSize: 18, fontWeight: '800', marginBottom: 16 },
  snapshotItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  snapshotDate: { fontSize: 12, fontWeight: '700', marginBottom: 4 },
  snapshotValue: { fontSize: 16, fontWeight: '800' },
  changeBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  changeText: { fontSize: 12, fontWeight: '900' },
  breakdownCard: {
    borderRadius: 24,
    padding: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  rowMain: { flex: 1 },
  rowLabel: { fontSize: 15, fontWeight: '600' },
  rowAmount: { fontSize: 14, fontWeight: '500', marginTop: 2 },
  divider: { height: 1, marginHorizontal: 16, marginVertical: 8 },
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  actionCard: {
    width: (width - 64) / 2,
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    alignItems: 'center',
  },
  actionIconBox: {
    width: 56,
    height: 56,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  actionLabel: { fontSize: 14, fontWeight: '700' },
  aiCard: {
    padding: 20,
    borderRadius: 24,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  aiHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  aiTitle: { fontSize: 12, fontWeight: '900', letterSpacing: 1, marginLeft: 8 },
  aiText: { fontSize: 15, lineHeight: 22, fontWeight: '500' },
  infoCard: {
    padding: 16,
    borderRadius: 16,
    marginTop: 16,
  },
  infoTitleRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  infoTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5, marginLeft: 6 },
  infoText: { fontSize: 12, lineHeight: 18, opacity: 0.8 },
});
