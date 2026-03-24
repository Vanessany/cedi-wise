import React, { useEffect, useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Modal, TextInput, ActivityIndicator, Platform, KeyboardAvoidingView,
  Alert, StatusBar, RefreshControl, Dimensions
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useUserStore } from '../../store/userStore';
import { usePortfolioStore } from '../../store/portfolioStore';
import { InvestmentType, calculateReturns, getRebalancingSuggestions, ReturnInfo, PortfolioItem } from '../../utils/portfolioAnalyzer';
import * as ImagePicker from 'expo-image-picker';
import { extractInvestmentFromImage } from '../../services/aiService';
import { useTheme } from '../../context/ThemeContext';
import { formatCurrency } from '../../utils/formatters';
import { SkeletonLoader } from '../../components/SkeletonLoader';
import { EmptyState } from '../../components/EmptyState';

const { width } = Dimensions.get('window');

const TYPE_CONFIG: Record<InvestmentType, { label: string; emoji: string; estRate: string }> = {
  't-bill': { label: 'T-Bill (91/182 Day)', emoji: '🏦', estRate: '28' },
  'momo': { label: 'MoMo Investment', emoji: '📱', estRate: '20' },
  'fixed_deposit': { label: 'Fixed Deposit', emoji: '🔒', estRate: '22' },
  'susu': { label: 'Susu Group', emoji: '👥', estRate: '0' },
  'business': { label: 'Side Business', emoji: '💼', estRate: '15' },
  'other': { label: 'Other', emoji: '✨', estRate: '10' },
  'bfund': { label: 'Databank BFund', emoji: '📈', estRate: '16' },
  'epack': { label: 'Databank Epack', emoji: '🌍', estRate: '22' },
  'arkfund': { label: 'Databank ArkFund', emoji: '🚢', estRate: '18' },
  'mfund2': { label: 'Databank MFund II', emoji: '🏦', estRate: '25' },
  'edifundt2': { label: 'Databank EdIFund T2', emoji: '🎓', estRate: '15' },
};

function InvestmentCard({ item, returns, onDelete }: { item: PortfolioItem; returns: ReturnInfo; onDelete: (id: string) => void }) {
  const { colors, isDark } = useTheme();
  const cfg = TYPE_CONFIG[item.type as InvestmentType];
  const isMatured = item.status === 'matured' || (item.maturityDate && new Date(item.maturityDate).getTime() < Date.now());

  return (
    <View style={[styles.invCard, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 }, item.status === 'withdrawn' && { opacity: 0.6 }]}>
      <View style={styles.invHeader}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={[styles.invIconBox, { backgroundColor: isDark ? colors.gray100 : '#F5F5F5' }]}>
            <Text style={{ fontSize: 24 }}>{cfg.emoji}</Text>
          </View>
          <View>
            <Text style={[styles.invName, { color: colors.text }]}>{item.name}</Text>
            <Text style={[styles.invType, { color: colors.textSecondary }]}>{cfg.label} • {(item.expectedRate || 0).toFixed(1)}% p.a.</Text>
          </View>
        </View>
        <TouchableOpacity 
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            onDelete(item.id);
          }} 
          style={styles.deleteBtn}
        >
          <Ionicons name="trash-outline" size={18} color={colors.textTertiary} />
        </TouchableOpacity>
      </View>

      <View style={[styles.invRow, { backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : '#F9F9F9' }]}>
        <View>
          <Text style={[styles.invLabel, { color: colors.textTertiary }]}>INVESTED</Text>
          <Text style={[styles.invVal, { color: colors.text }]}>{formatCurrency(item.amountInvested)}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={[styles.invLabel, { color: colors.textTertiary }]}>VALUE</Text>
          <Text style={[styles.invVal, { color: colors.primary }]}>{formatCurrency(returns.currentValue)}</Text>
        </View>
      </View>

      <View style={styles.invFooter}>
        <View style={[styles.statusBadge, { backgroundColor: item.status === 'withdrawn' ? colors.border : isMatured ? (isDark ? 'rgba(76, 175, 80, 0.1)' : '#E8F5E9') : (isDark ? 'rgba(33, 150, 243, 0.1)' : '#E3F2FD') }]}>
          <Text style={[styles.statusTxt, { color: item.status === 'withdrawn' ? colors.textTertiary : isMatured ? '#4CAF50' : '#2196F3' }]}>
            {item.status === 'withdrawn' ? 'Withdrawn' : isMatured ? 'Matured' : 'Active'}
          </Text>
        </View>
        {item.status === 'active' && !isMatured && item.maturityDate && (
          <Text style={[styles.maturityTxt, { color: colors.textTertiary }]}>
            Ends: {new Date(item.maturityDate).toLocaleDateString('en-GB')}
          </Text>
        )}
      </View>
    </View>
  );
}

function MarketCard({ label, subLabel, val, change, currency = '', suffix = '' }: any) {
  const { colors } = useTheme();
  return (
    <View style={[styles.marketCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[styles.marketLabel, { color: colors.textTertiary }]} numberOfLines={1}>{label}</Text>
      <Text style={[styles.marketVal, { color: colors.text }]}>
        {val ? `${currency}${val.toLocaleString(undefined, { maximumFractionDigits: 1 })}${suffix}` : '---'}
      </Text>
      {change !== undefined && (
        <Text style={{ fontSize: 10, color: change >= 0 ? '#4CAF50' : '#F44336', fontWeight: '800' }}>
          {change >= 0 ? '+' : ''}{change.toFixed(2)}%
        </Text>
      )}
    </View>
  );
}

export default function PortfolioScreen({ navigation }: any) {
  const { colors, isDark } = useTheme();
  const { user } = useUserStore();
  const { items, summary, allocation, loading, marketRates, marketWatch, loadPortfolio, addItem, deleteItem, fetchMarketRates } = usePortfolioStore();

  const [refreshing, setRefreshing] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [addType, setAddType] = useState<InvestmentType>('t-bill');
  const [addName, setAddName] = useState('');
  const [addAmount, setAddAmount] = useState('');
  const [addRate, setAddRate] = useState('');
  const [addMonths, setAddMonths] = useState('3');
  const [adding, setAdding] = useState(false);
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    if (user?.id) loadPortfolio(user.id);
  }, [user?.id]);

  const onRefresh = async () => {
    if (!user?.id) return;
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await Promise.all([
      loadPortfolio(user.id),
      fetchMarketRates()
    ]);
    setRefreshing(false);
  };

  const suggestions = useMemo(() => getRebalancingSuggestions(items, 'moderate'), [items]);

  const handleAddTypeChange = (t: InvestmentType) => {
    Haptics.selectionAsync();
    setAddType(t);
    const rate = marketRates[t as keyof typeof marketRates];
    const newRate = t === 'other' ? '' : (rate || 0).toFixed(1);
    setAddRate(newRate);
    
    if (!addName || Object.values(TYPE_CONFIG).some(c => c.label === addName)) {
      setAddName(t === 'other' ? '' : TYPE_CONFIG[t].label);
    }
  };

  const openAddModal = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setAddType('t-bill');
    setAddName('T-Bill (91/182 Day)');
    setAddRate((marketRates['t-bill'] || 0).toFixed(1));
    setAddMonths('3');
    setAddAmount('');
    setShowAdd(true);
  };

  const handleDelete = (id: string) => {
    if (user?.id) deleteItem(user.id, id);
  };

  const handleScanReceipt = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Needed', 'Cedi Wise needs access to your gallery to scan receipts.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.5,
        base64: true,
      });

      if (!result.canceled && result.assets[0].base64) {
        setScanning(true);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        const { data, error } = await extractInvestmentFromImage(result.assets[0].base64);
        setScanning(false);

        if (error) {
          Alert.alert('Scan Failed', error);
        } else if (data) {
          setAddType(data.type || 'other');
          setAddName(data.name || '');
          setAddAmount(data.amountInvested ? data.amountInvested.toString() : '');
          setAddRate(data.expectedRate ? data.expectedRate.toString() : '');
          setAddMonths(data.durationMonths ? data.durationMonths.toString() : '3');
          setShowAdd(true);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
      }
    } catch (e) {
      setScanning(false);
      Alert.alert('Error', 'Something went wrong while scanning.');
    }
  };

  const submitAdd = async () => {
    if (!user?.id || !addAmount || !addName) return;
    setAdding(true);

    const start = new Date();
    const maturity = new Date(start);
    maturity.setMonth(maturity.getMonth() + parseInt(addMonths || '0', 10));

    await addItem(user.id, {
      type: addType,
      name: addName,
      amountInvested: parseFloat(addAmount),
      expectedRate: parseFloat(addRate),
      startDate: start.toISOString(),
      maturityDate: addMonths ? maturity.toISOString() : undefined,
      isAutoReinvest: false,
    });

    setAdding(false);
    setShowAdd(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      <ScrollView 
        contentContainerStyle={styles.scroll} 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      >
        {/* HEADER */}
        <View style={styles.navBar}>
          <TouchableOpacity 
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              navigation.goBack();
            }} 
            style={styles.backBtn}
          >
            <Ionicons name="chevron-back" size={28} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.navTitle, { color: colors.text }]}>Portfolio</Text>
          <TouchableOpacity 
            onPress={onRefresh}
            style={styles.syncBtn}
          >
            <Ionicons name="sync" size={24} color={colors.text} />
          </TouchableOpacity>
        </View>

        {/* HERO */}
        {loading && !items.length ? (
          <SkeletonLoader height={220} borderRadius={24} style={{ marginBottom: 24 }} />
        ) : (
          <View style={[styles.hero, { backgroundColor: colors.primary }]}>
            <View style={styles.heroMain}>
              <Text style={styles.heroLabel}>NET WORTH ESTIMATE</Text>
              <Text style={styles.heroValue}>{formatCurrency(summary.currentValue)}</Text>
              <View style={styles.heroTrend}>
                <Ionicons name="trending-up" size={16} color="#C8E6C9" />
                <Text style={styles.heroTrendTxt}>
                  +{formatCurrency(summary.totalReturns)} ({(summary?.percentageReturn || 0).toFixed(1)}%)
                </Text>
              </View>
            </View>
            <View style={styles.heroStats}>
              <View style={styles.heroStatItem}>
                <Text style={styles.heroStatLabel}>Invested</Text>
                <Text style={styles.heroStatValue}>{formatCurrency(summary.totalInvested)}</Text>
              </View>
              <View style={[styles.heroStatDivider, { backgroundColor: 'rgba(255,255,255,0.2)' }]} />
              <View style={styles.heroStatItem}>
                <Text style={styles.heroStatLabel}>Monthly</Text>
                <Text style={styles.heroStatValue}>+{formatCurrency(summary.monthlyGrowthAmount)}</Text>
              </View>
            </View>
          </View>
        )}

        {/* ACTIONS */}
        <View style={styles.actionGrid}>
          <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={openAddModal}>
            <View style={[styles.actionIconBox, { backgroundColor: isDark ? colors.gray100 : '#F5F5F5' }]}>
              <Ionicons name="add" size={24} color={colors.primary} />
            </View>
            <Text style={[styles.actionText, { color: colors.text }]}>Add</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={handleScanReceipt}>
            <View style={[styles.actionIconBox, { backgroundColor: isDark ? colors.gray100 : '#F5F5F5' }]}>
              <Ionicons name="camera" size={24} color="#4CAF50" />
            </View>
            <Text style={[styles.actionText, { color: colors.text }]}>{scanning ? 'Busy' : 'Scan'}</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.actionBtn, { backgroundColor: colors.card, borderColor: colors.border }]} 
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              navigation.navigate('Simulator');
            }}
          >
            <View style={[styles.actionIconBox, { backgroundColor: isDark ? colors.gray100 : '#F5F5F5' }]}>
              <Ionicons name="flask" size={24} color="#9C27B0" />
            </View>
            <Text style={[styles.actionText, { color: colors.text }]}>Sim</Text>
          </TouchableOpacity>
        </View>

        {/* AI ADVISOR */}
        <View style={[styles.aiAdvisor, { backgroundColor: isDark ? 'rgba(255, 193, 7, 0.05)' : '#FFFDE7', borderColor: '#FFECB3' }]}>
          <View style={styles.aiHeader}>
            <Ionicons name="sparkles" size={18} color="#FFA000" />
            <Text style={styles.aiTitle}>SMART ADVISOR</Text>
          </View>
          {suggestions.slice(0, 2).map((s, i) => (
            <Text key={i} style={[styles.aiMessage, { color: isDark ? '#FFE082' : '#795548' }]}>• {s}</Text>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Market Snapshot</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.marketScroll}>
            {/* US STOCKS */}
            <MarketCard label="S&P 500 (VOO)" subLabel="VOO" val={marketWatch?.voo?.price} change={marketWatch?.voo?.change} currency="$" />
            <MarketCard label="J&J (JNJ)" subLabel="JNJ" val={marketWatch?.jnj?.price} change={marketWatch?.jnj?.change} currency="$" />
            
            {/* GH FUNDS */}
            {Object.entries(marketRates)
              .filter(([name]) => name.startsWith('Databank') || ['epack', 'arkfund', 'bfund', 'edifundt2', 'mfund2'].includes(name))
              .map(([name, rate]) => (
                <MarketCard 
                  key={name} 
                  label={name.startsWith('Databank') ? name : `Databank ${name.toUpperCase()}`} 
                  subLabel="Rate p.a." 
                  val={rate} 
                  change={1.2} 
                  currency="" 
                  suffix="%" 
                />
              ))
            }

            {/* GH INDICES */}
            <MarketCard label="GSE INDEX" subLabel="Ghana Stocks" val={marketWatch?.gseIndex} currency="" />
            <MarketCard label="T-BILL RATE" subLabel="91-Day" val={marketRates['t-bill']} currency="" suffix="%" />
          </ScrollView>
        </View>

        {/* ALLOCATION */}
        {allocation.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Asset Mix</Text>
            <View style={[styles.allocCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.allocBar}>
                {allocation.map((a, i) => (
                  <View key={i} style={[styles.allocSegment, { width: `${a.percentage}%`, backgroundColor: a.color }]} />
                ))}
              </View>
              <View style={styles.legendGrid}>
                {allocation.map((a, i) => (
                  <View key={i} style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: a.color }]} />
                    <Text style={[styles.legendTxt, { color: colors.textSecondary }]} numberOfLines={1}>{a.label}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        )}

        {/* INVESTMENTS */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>My Investments</Text>
          {loading && !items.length ? (
            <SkeletonLoader height={100} borderRadius={20} style={{ marginBottom: 12 }} />
          ) : items.length === 0 ? (
            <EmptyState 
              emoji="🌱" 
              title="Time to plant!" 
              description="Your money could be working for you. Start with a 91-Day T-Bill or MoMo investment." 
            />
          ) : (
            items.map(item => <InvestmentCard key={item.id} item={item} returns={calculateReturns(item)} onDelete={handleDelete} />)
          )}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* MODAL */}
      <Modal visible={showAdd} animationType="slide" transparent>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Add Investment</Text>
              <TouchableOpacity onPress={() => setShowAdd(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={24} color={colors.textTertiary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>CHOOSE TYPE</Text>
              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>DATABANK FUNDS</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeScroll}>
                {['epack', 'bfund', 'arkfund', 'mfund2', 'edifundt2'].map(t => (
                  <TypeChip 
                    key={t} t={t as any} 
                    isActive={addType === t} 
                    onPress={() => handleAddTypeChange(t as any)} 
                  />
                ))}
              </ScrollView>

              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>TRADITIONAL & OTHERS</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeScroll}>
                {['t-bill', 'momo', 'fixed_deposit', 'susu', 'business', 'other'].map(t => (
                  <TypeChip 
                    key={t} t={t as any} 
                    isActive={addType === t} 
                    onPress={() => handleAddTypeChange(t as any)} 
                  />
                ))}
              </ScrollView>

              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>NAME / PROVIDER</Text>
              <TextInput 
                style={[styles.inputField, { backgroundColor: isDark ? colors.gray100 : '#F5F5F5', color: colors.text }]} 
                placeholder="e.g. T-Bill via Ecobank" 
                placeholderTextColor={colors.textTertiary}
                value={addName} 
                onChangeText={setAddName} 
              />

              <View style={styles.inputRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>AMOUNT (₵)</Text>
                  <TextInput 
                    style={[styles.inputField, { backgroundColor: isDark ? colors.gray100 : '#F5F5F5', color: colors.text }]} 
                    keyboardType="numeric" 
                    value={addAmount} 
                    onChangeText={setAddAmount} 
                  />
                </View>
                <View style={{ width: 12 }} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>RATE (% p.a.)</Text>
                  <TextInput 
                    style={[styles.inputField, { backgroundColor: isDark ? colors.gray100 : '#F5F5F5', color: colors.text }]} 
                    keyboardType="numeric" 
                    value={addRate} 
                    onChangeText={setAddRate} 
                  />
                </View>
              </View>

              <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>DURATION (MONTHS)</Text>
              <TextInput 
                style={[styles.inputField, { backgroundColor: isDark ? colors.gray100 : '#F5F5F5', color: colors.text }]} 
                keyboardType="numeric" 
                value={addMonths} 
                onChangeText={setAddMonths} 
              />

              <TouchableOpacity style={[styles.submitBtn, { backgroundColor: colors.primary }]} onPress={submitAdd} disabled={adding}>
                {adding ? <ActivityIndicator color="#FFF" /> : <Text style={styles.submitBtnTxt}>Save Investment</Text>}
              </TouchableOpacity>
              <View style={{ height: 20 }} />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

function TypeChip({ t, isActive, onPress }: { t: InvestmentType, isActive: boolean, onPress: () => void }) {
  const { colors, isDark } = useTheme();
  const cfg = TYPE_CONFIG[t];
  return (
    <TouchableOpacity
      style={[
        styles.typeChip, 
        { backgroundColor: isDark ? colors.gray100 : '#F5F5F5', borderColor: 'transparent' },
        isActive && { backgroundColor: isDark ? 'rgba(33, 150, 243, 0.2)' : '#E3F2FD', borderColor: colors.primary, borderWidth: 1.5 }
      ]}
      onPress={onPress}
    >
      <Text style={{ fontSize: 18 }}>{cfg.emoji}</Text>
      <Text style={[styles.typeChipTxt, { color: colors.textSecondary }, isActive && { color: colors.primary }]}>
        {cfg.label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingBottom: 40 },
  navBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12, marginBottom: 10 },
  backBtn: { padding: 8, marginLeft: -8 },
  navTitle: { fontSize: 18, fontWeight: '800' },
  syncBtn: { padding: 8, marginRight: -8 },

  hero: { margin: 20, borderRadius: 28, padding: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.15, shadowRadius: 16, elevation: 8 },
  heroMain: { marginBottom: 24 },
  heroLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 12, fontWeight: '700', letterSpacing: 1, marginBottom: 4 },
  heroValue: { color: '#FFF', fontSize: 40, fontWeight: '900' },
  heroTrend: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  heroTrendTxt: { color: '#C8E6C9', fontSize: 14, fontWeight: '700' },
  heroStats: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)', paddingTop: 20 },
  heroStatItem: { flex: 1 },
  heroStatLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 11, fontWeight: '600', marginBottom: 4 },
  heroStatValue: { color: '#FFF', fontSize: 16, fontWeight: '800' },
  heroStatDivider: { width: 1, height: 30, marginHorizontal: 16 },

  actionGrid: { flexDirection: 'row', paddingHorizontal: 20, gap: 12, marginBottom: 24 },
  actionBtn: { flex: 1, borderRadius: 20, padding: 12, alignItems: 'center', borderWidth: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  actionIconBox: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  actionText: { fontSize: 13, fontWeight: '800' },

  aiAdvisor: { marginHorizontal: 20, padding: 16, borderRadius: 20, borderWidth: 1, marginBottom: 32 },
  aiHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  aiTitle: { fontSize: 12, fontWeight: '900', letterSpacing: 1 },
  aiMessage: { fontSize: 13, fontWeight: '600', lineHeight: 20, marginBottom: 4 },

  section: { marginBottom: 32 },
  sectionTitle: { fontSize: 18, fontWeight: '900', marginHorizontal: 20, marginBottom: 16 },
  
  marketScroll: { paddingHorizontal: 20, gap: 12 },
  marketCard: { width: 130, padding: 16, borderRadius: 20, borderWidth: 1 },
  marketLabel: { fontSize: 10, fontWeight: '800', marginBottom: 6 },
  marketVal: { fontSize: 16, fontWeight: '900' },

  allocCard: { marginHorizontal: 20, padding: 20, borderRadius: 24, borderWidth: 1 },
  allocBar: { height: 16, borderRadius: 8, flexDirection: 'row', overflow: 'hidden', marginBottom: 20 },
  allocSegment: { height: '100%' },
  legendGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6, width: '30%' },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendTxt: { fontSize: 11, fontWeight: '600' },

  invCard: { marginHorizontal: 20, padding: 20, borderRadius: 24, marginBottom: 12 },
  invHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  invIconBox: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  invName: { fontSize: 16, fontWeight: '800', marginBottom: 2 },
  invType: { fontSize: 12, fontWeight: '600' },
  deleteBtn: { padding: 8 },
  invRow: { flexDirection: 'row', justifyContent: 'space-between', padding: 16, borderRadius: 16, marginBottom: 16 },
  invLabel: { fontSize: 10, fontWeight: '800', letterSpacing: 1, marginBottom: 4 },
  invVal: { fontSize: 16, fontWeight: '900' },
  invFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
  statusTxt: { fontSize: 11, fontWeight: '800' },
  maturityTxt: { fontSize: 12, fontWeight: '600' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalCard: { borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 24, maxHeight: '90%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  modalTitle: { fontSize: 22, fontWeight: '900' },
  closeBtn: { padding: 4 },
  inputLabel: { fontSize: 11, fontWeight: '900', letterSpacing: 1, marginTop: 16, marginBottom: 8 },
  typeScroll: { marginBottom: 8 },
  typeChip: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, marginRight: 10 },
  typeChipTxt: { fontSize: 14, fontWeight: '700' },
  inputField: { borderRadius: 16, padding: 16, fontSize: 16, fontWeight: '600' },
  inputRow: { flexDirection: 'row' },
  submitBtn: { marginTop: 32, paddingVertical: 18, borderRadius: 20, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4 },
  submitBtnTxt: { color: '#FFF', fontSize: 16, fontWeight: '900' }
});



