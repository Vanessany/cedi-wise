import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useUserStore } from '../../store/userStore';
import { usePortfolioStore } from '../../store/portfolioStore';
import { useEmergencyStore } from '../../store/emergencyStore';
import { useDebtStore } from '../../store/debtStore';
import { useBudgetStore } from '../../store/budgetStore';

import { useTheme } from '../../context/ThemeContext';
import { formatCurrency } from '../../utils/formatters';
import { SkeletonLoader } from '../../components/SkeletonLoader';
import { RefreshControl } from 'react-native';
import * as Haptics from 'expo-haptics';

export default function WealthScreen({ navigation }: any) {
  const { colors, isDark } = useTheme();
  const { user } = useUserStore();
  const { summary: portfolioSummary, loadPortfolio, loading: portfolioLoading } = usePortfolioStore();
  const { balance: emergencyBalance, loadFund, loading: emergencyLoading } = useEmergencyStore();
  const { debts, loadDebts, loading: debtLoading } = useDebtStore();
  const { monthSpent, monthRemaining, initializeBudget, loading: budgetLoading } = useBudgetStore();
  const [refreshing, setRefreshing] = useState(false);

  const isLoading = portfolioLoading || emergencyLoading || debtLoading || budgetLoading;

  useEffect(() => {
    if (user?.id) {
      loadPortfolio(user.id);
      loadFund(user.id, user.monthly_allowance || 600);
      loadDebts(user.id);
    }
  }, [user?.id]);

  const totalAssets = (portfolioSummary?.currentValue || 0) + emergencyBalance + (monthRemaining || 0);
  const totalLiabilities = debts
    .filter(d => d.type === 'i_owe' && d.status === 'active')
    .reduce((sum, d) => sum + (d.amount - d.amount_paid), 0);
  
  const netWorth = totalAssets - totalLiabilities;

  const onRefresh = async () => {
    if (!user?.id) return;
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await Promise.all([
      loadPortfolio(user.id),
      loadFund(user.id, user.monthly_allowance || 600),
      loadDebts(user.id),
      initializeBudget(user.id)
    ]);
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            navigation.goBack();
          }} 
          style={styles.backBtn}
        >
          <Ionicons name="chevron-back" size={28} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Wealth Center</Text>
        <View style={{ width: 40 }} /> 
      </View>

      <ScrollView 
        contentContainerStyle={styles.scroll} 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      >
        
        {/* NET WORTH HERO */}
        {isLoading ? (
          <SkeletonLoader height={160} borderRadius={24} style={{ marginBottom: 24 }} />
        ) : (
          <View style={[styles.heroCard, { backgroundColor: colors.primary, shadowColor: colors.primary }]}>
            <Text style={styles.heroLabel}>ESTIMATED NET WORTH</Text>
            <Text style={styles.heroAmount}>{formatCurrency(netWorth)}</Text>
            <Text style={styles.heroSubtext}>
              Assets - Liabilities = Your Financial Health
            </Text>
          </View>
        )}

        {/* ASSETS SECTION */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Assets 🟢</Text>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.row}>
              <View style={[styles.iconBox, { backgroundColor: colors.primaryLight }]}>
                <Text style={styles.emoji}>📈</Text>
              </View>
              <View style={styles.details}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Investments</Text>
                <Text style={[styles.amount, { color: colors.text }]}>{formatCurrency(portfolioSummary?.currentValue || 0)}</Text>
              </View>
            </View>
            <View style={styles.row}>
              <View style={[styles.iconBox, { backgroundColor: colors.primaryLight }]}>
                <Text style={styles.emoji}>🚨</Text>
              </View>
              <View style={styles.details}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Emergency Fund</Text>
                <Text style={[styles.amount, { color: colors.text }]}>{formatCurrency(emergencyBalance)}</Text>
              </View>
            </View>
            <View style={styles.row}>
              <View style={[styles.iconBox, { backgroundColor: colors.primaryLight }]}>
                <Text style={styles.emoji}>💰</Text>
              </View>
              <View style={styles.details}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Cash (Month Balance)</Text>
                <Text style={[styles.amount, { color: colors.text }]}>{formatCurrency(monthRemaining)}</Text>
              </View>
            </View>
            <View style={[styles.totalRow, { borderTopColor: colors.border }]}>
              <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>Total Assets</Text>
              <Text style={[styles.totalAmount, { color: colors.primary }]}>{formatCurrency(totalAssets)}</Text>
            </View>
          </View>
        </View>

        {/* LIABILITIES SECTION */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Liabilities 🔴</Text>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.row}>
              <View style={[styles.iconBox, { backgroundColor: isDark ? 'rgba(211, 47, 47, 0.15)' : '#FFEBEE' }]}>
                <Text style={styles.emoji}>💸</Text>
              </View>
              <View style={styles.details}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Debts I Owe</Text>
                <Text style={[styles.amount, { color: '#D32F2F' }]}>{formatCurrency(totalLiabilities)}</Text>
              </View>
            </View>
            <View style={[styles.totalRow, { borderTopColor: colors.border }]}>
              <Text style={[styles.totalLabel, { color: colors.textSecondary }]}>Total Liabilities</Text>
              <Text style={[styles.totalAmount, { color: '#D32F2F' }]}>{formatCurrency(totalLiabilities)}</Text>
            </View>
          </View>
        </View>

        {/* ACTION BUTTONS */}
        <View style={styles.actions}>
          <TouchableOpacity 
            style={[styles.actionBtn, { backgroundColor: colors.card, borderColor: colors.primary }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              navigation.navigate('Invest');
            }}
          >
            <Text style={styles.actionEmoji}>📈</Text>
            <Text style={[styles.actionTxt, { color: colors.primary }]}>Grow Investments</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.actionBtn, { backgroundColor: colors.card, borderColor: '#FF9800' }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              navigation.navigate('Debt');
            }}
          >
            <Text style={styles.actionEmoji}>💸</Text>
            <Text style={[styles.actionTxt, { color: '#FF9800' }]}>Pay Down Debt</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAFAFA' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#1C1C1E' },
  scroll: { padding: 20 },
  
  heroCard: { 
    backgroundColor: '#2D8A4E', 
    borderRadius: 24, 
    padding: 30, 
    marginBottom: 24, 
    alignItems: 'center',
    shadowColor: '#2D8A4E',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 8
  },
  heroLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 12, fontWeight: '700', letterSpacing: 1.5, marginBottom: 8 },
  heroAmount: { color: '#FFF', fontSize: 36, fontWeight: '900' },
  heroSubtext: { color: 'rgba(255,255,255,0.7)', fontSize: 13, marginTop: 12, textAlign: 'center' },
  
  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: '#1A1A1A', marginBottom: 16 },
  card: { backgroundColor: '#FFF', borderRadius: 20, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, elevation: 2 },
  
  row: { flexDirection: 'row', alignItems: 'center' },
  iconBox: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#E8F5E9', alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  emoji: { fontSize: 22 },
  details: { flex: 1 },
  label: { fontSize: 14, color: '#757575', fontWeight: '600' },
  amount: { fontSize: 16, fontWeight: '800', color: '#1A1A1A', marginTop: 2 },
  
  divider: { height: 1, backgroundColor: '#F5F5F5', marginVertical: 16 },
  
  totalRow: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginTop: 20, 
    paddingTop: 16, 
    borderTopWidth: 0, 
    borderTopColor: 'transparent' 
  },
  totalLabel: { fontSize: 15, fontWeight: '700', color: '#424242' },
  totalAmount: { fontSize: 18, fontWeight: '900', color: '#2D8A4E' },
  
  actions: { flexDirection: 'row', gap: 12, marginTop: 12 },
  actionBtn: { 
    flex: 1, 
    backgroundColor: '#FFF', 
    padding: 16, 
    borderRadius: 16, 
    alignItems: 'center', 
    borderWidth: 1.5, 
    borderColor: '#2D8A4E' 
  },
  actionEmoji: { fontSize: 24, marginBottom: 8 },
  actionTxt: { fontSize: 13, fontWeight: '800', color: '#2D8A4E' }
});
