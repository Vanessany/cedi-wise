import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Switch, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useExpenseStore } from '../../store/expenseStore';
import { useBudgetStore } from '../../store/budgetStore';
import { useUserStore } from '../../store/userStore';
import DateSelector from '../../components/DateSelector';
import ExpenseListItem from '../../components/ExpenseListItem';
import QuickLogModal, { QuickLogCategory } from '../../components/QuickLogModal';
import { parseExpenseText } from '../../utils/expenseParser';
import FuelGauge from '../../components/FuelGauge';
import { useTheme } from '../../context/ThemeContext';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { EmptyState } from '../../components/EmptyState';
import { SkeletonLoader } from '../../components/SkeletonLoader';
import { RefreshControl } from 'react-native';

const ALL_CATEGORIES: QuickLogCategory[] = [
  { id: 'food_out', name: 'Dining Out', emoji: '🍚', color: '#FF9800', isNeed: false, commonAmounts: [10, 20, 30, 50] },
  { id: 'food_cook', name: 'Groceries', emoji: '🍳', color: '#F57C00', isNeed: true, commonAmounts: [50, 100, 200] },
  { id: 'transport', name: 'Transport', emoji: '🚌', color: '#2196F3', isNeed: true, commonAmounts: [5, 10, 15, 20] },
  { id: 'data', name: 'Data / Airtime', emoji: '📱', color: '#9C27B0', isNeed: true, commonAmounts: [5, 10, 20] },
  { id: 'hair_beauty', name: 'Hair & Beauty', emoji: '💇', color: '#E91E63', isNeed: false, commonAmounts: [50, 100, 150] },
  { id: 'shopping', name: 'Shopping', emoji: '👗', color: '#00BCD4', isNeed: false, commonAmounts: [100, 200, 500] },
  { id: 'fun', name: 'Fun & Outings', emoji: '🎉', color: '#FFC107', isNeed: false, commonAmounts: [50, 100, 200] },
  { id: 'school', name: 'School', emoji: '📚', color: '#3F51B5', isNeed: true, commonAmounts: [10, 20, 50] },
  { id: 'health', name: 'Health', emoji: '💊', color: '#F44336', isNeed: true, commonAmounts: [20, 50, 100] },
  { id: 'tithe', name: 'Tithe', emoji: '🙏', color: '#673AB7', isNeed: true, commonAmounts: [50, 100] },
  { id: 'debt', name: 'Debt Payoff', emoji: '💸', color: '#795548', isNeed: true, commonAmounts: [50, 100, 500] },
  { id: 'gifts', name: 'Gifts', emoji: '🎁', color: '#8BC34A', isNeed: false, commonAmounts: [50, 100] },
];

const TABS = [
  { id: 'quick', icon: '⚡', label: 'Quick' },
  { id: 'voice', icon: '🎤', label: 'Voice' },
  { id: 'custom', icon: '✏️', label: 'Custom' },
  { id: 'ai', icon: '🤖', label: 'AI Chat' }
];

export default function TrackScreen() {
  const { colors, isDark } = useTheme();
  const { user } = useUserStore();
  const { dailyBudget, weekSpent, monthSpent, monthRemaining, daysRemaining, addExpenseToBudget, loading: budgetLoading } = useBudgetStore();
  const { selectedDate, setSelectedDate, loadExpenses, getExpensesByDate, logExpense, deleteExpense, loading: expensesLoading } = useExpenseStore();

  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('quick');
  const [selectedQuickCat, setSelectedQuickCat] = useState<QuickLogCategory | null>(null);

  // Custom Form State
  const [customAmount, setCustomAmount] = useState('');
  const [customDesc, setCustomDesc] = useState('');
  const [customCatId, setCustomCatId] = useState('food_out');
  const [customNeed, setCustomNeed] = useState(false);
  const [customFeeling, setCustomFeeling] = useState<'worth_it' | 'neutral' | 'regret' | 'necessary'>('neutral');

  // AI Chat State
  const [aiText, setAiText] = useState('');
  const [parsedPreview, setParsedPreview] = useState<any>(null);

  useEffect(() => {
    if (user) {
      loadExpenses(user.id, selectedDate);
    }
  }, [user, selectedDate]);

  const expenses = getExpensesByDate(selectedDate);
  const todaySpentTotal = expenses.reduce((sum, e) => sum + Number(e.amount), 0);

  const onRefresh = async () => {
    if (!user) return;
    setRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await loadExpenses(user.id, selectedDate);
    setRefreshing(false);
  };

  const handleQuickLog = async (amount: number, description: string) => {
    if (!user || !selectedQuickCat) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await logExpense(
      user.id, 
      { amount, category: selectedQuickCat.id, description, isNeed: selectedQuickCat.isNeed, date: selectedDate },
      dailyBudget - todaySpentTotal,
      dailyBudget,
      monthRemaining,
      daysRemaining
    );
    setSelectedQuickCat(null);
  };

  const handleCustomLog = async () => {
    if (!user || !customAmount) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await logExpense(user.id, {
      amount: Number(customAmount),
      category: customCatId,
      description: customDesc,
      isNeed: customNeed,
      feeling: customFeeling,
      date: selectedDate
    }, dailyBudget - todaySpentTotal, dailyBudget, monthRemaining, daysRemaining);
    
    setCustomAmount('');
    setCustomDesc('');
    setActiveTab('quick');
  };

  const handleAiParse = () => {
    const parsed = parseExpenseText(aiText);
    setParsedPreview(parsed);
  };

  const handleAiConfirm = async () => {
    if (!user || !parsedPreview?.amount || !parsedPreview?.category) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    
    await logExpense(user.id, {
      amount: parsedPreview.amount,
      category: parsedPreview.category,
      description: parsedPreview.description || aiText,
      date: selectedDate
    }, dailyBudget - todaySpentTotal, dailyBudget, monthRemaining, daysRemaining);
    
    setAiText('');
    setParsedPreview(null);
    setActiveTab('quick');
  };

  const handleDelete = (id: string) => {
    const expense = expenses.find(e => e.id === id);
    if (expense) deleteExpense(expense);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView 
          contentContainerStyle={styles.scroll} 
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
          }
        >
          
          <Text style={[styles.headerTitle, { color: colors.text }]}>📊 Tracking Area</Text>
          
          <DateSelector date={selectedDate} onChangeDate={setSelectedDate} />

          {/* SUMMARY CARDS (Horizontal Scroll) */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.summaryHScroll} contentContainerStyle={{ gap: 12 }}>
            {budgetLoading ? (
               <View style={{ flexDirection: 'row', gap: 12 }}>
                 <SkeletonLoader width={160} height={100} borderRadius={20} />
                 <SkeletonLoader width={160} height={100} borderRadius={20} />
                 <SkeletonLoader width={160} height={100} borderRadius={20} />
               </View>
            ) : (
              <>
                <View style={[styles.summaryCard, { backgroundColor: isDark ? 'rgba(76, 175, 80, 0.15)' : '#E8F5E9', shadowColor: colors.primary }]}>
                  <Text style={[styles.summaryTitle, { color: isDark ? colors.primary : '#2E7D32' }]}>Today</Text>
                  <Text style={[styles.summaryAmount, { color: colors.text }]}>{formatCurrency(todaySpentTotal)} <Text style={[styles.summaryMax, { color: colors.textTertiary }]}>/ {formatCurrency(dailyBudget)}</Text></Text>
                  <View style={{ marginTop: 12 }}><FuelGauge percentage={(todaySpentTotal/dailyBudget)*100 || 0} height={6} showLabel={false} /></View>
                </View>
                <View style={[styles.summaryCard, { backgroundColor: isDark ? 'rgba(255, 152, 0, 0.15)' : '#FFF3E0', shadowColor: '#EF6C00' }]}>
                  <Text style={[styles.summaryTitle, { color: isDark ? '#FFB74D' : '#E65100' }]}>This Week</Text>
                  <Text style={[styles.summaryAmount, { color: colors.text }]}>{formatCurrency(weekSpent)}</Text>
                  <View style={{ marginTop: 12 }}><FuelGauge percentage={(weekSpent/(dailyBudget*7))*100 || 0} height={6} showLabel={false} /></View>
                </View>
                <View style={[styles.summaryCard, { backgroundColor: isDark ? 'rgba(33, 150, 243, 0.15)' : '#E3F2FD', shadowColor: colors.secondary }]}>
                  <Text style={[styles.summaryTitle, { color: isDark ? colors.secondary : '#1565C0' }]}>This Month</Text>
                  <Text style={[styles.summaryAmount, { color: colors.text }]}>{formatCurrency(monthSpent)} <Text style={[styles.summaryMax, { color: colors.textTertiary }]}>/ {formatCurrency(monthSpent+monthRemaining)}</Text></Text>
                  <View style={{ marginTop: 12 }}><FuelGauge percentage={(monthSpent/(monthSpent+monthRemaining))*100 || 0} height={6} showLabel={false} /></View>
                </View>
              </>
            )}
          </ScrollView>

          {/* TABS HEADER */}
          <View style={[styles.tabHeader, { backgroundColor: colors.inputBackground }]}>
            {TABS.map(t => (
              <TouchableOpacity 
                key={t.id} 
                style={[styles.tabBtn, activeTab === t.id && [styles.tabBtnActive, { backgroundColor: colors.card, shadowColor: colors.primary }]]} 
                onPress={() => { setActiveTab(t.id); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
              >
                <Text style={styles.tabIcon}>{t.icon}</Text>
                <Text style={[styles.tabLabel, { color: activeTab === t.id ? colors.primary : colors.textTertiary }]}>{t.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* TAB CONTENT: QUICK TAP */}
          {activeTab === 'quick' && (
            <View style={styles.grid}>
              {ALL_CATEGORIES.map(cat => (
                <TouchableOpacity 
                  key={cat.id} 
                  style={[styles.gridBtn, { backgroundColor: colors.card, borderColor: colors.border }]} 
                  activeOpacity={0.7} 
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setSelectedQuickCat(cat);
                  }}
                >
                  <View style={[styles.gridIconBox, { backgroundColor: cat.color + '15' }]}><Text style={styles.gridEmoji}>{cat.emoji}</Text></View>
                  <Text style={[styles.gridBtnTxt, { color: colors.text }]} numberOfLines={1}>{cat.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* TAB CONTENT: VOICE LOG */}
          {activeTab === 'voice' && (
            <View style={[styles.voiceLayer, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <TouchableOpacity 
                style={[styles.micBtn, { backgroundColor: colors.primaryLight }]} 
                activeOpacity={0.8} 
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  Alert.alert('Voice Log', 'Audio recording logic arriving in AI Agent phase! Try the AI Chat tab.');
                }}
              >
                <Text style={styles.micIcon}>🎙️</Text>
              </TouchableOpacity>
              <Text style={[styles.voiceInst, { color: colors.text }]}>Tap to say what you spent</Text>
              <Text style={[styles.voiceHint, { color: colors.textTertiary }]}>"I spent 15 cedis on waakye for lunch"</Text>
            </View>
          )}

          {/* TAB CONTENT: CUSTOM ENTRY */}
          {activeTab === 'custom' && (
            <View style={[styles.customLayer, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.fieldLabel, { color: colors.text }]}>Amount (GH₵)</Text>
              <TextInput 
                style={[styles.inputLg, { backgroundColor: colors.inputBackground, color: colors.text, borderColor: colors.border, borderWidth: 1 }]} 
                value={customAmount} 
                onChangeText={setCustomAmount} 
                keyboardType="numeric" 
                placeholder="0.00" 
                placeholderTextColor={colors.textTertiary}
              />
              
              <Text style={[styles.fieldLabel, { color: colors.text }]}>Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
                {ALL_CATEGORIES.map(cat => (
                  <TouchableOpacity 
                    key={cat.id} 
                    style={[
                      styles.catChip, 
                      { borderColor: colors.border },
                      customCatId === cat.id && { backgroundColor: cat.color, borderColor: cat.color }
                    ]} 
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setCustomCatId(cat.id);
                    }}
                  >
                    <Text style={[styles.catChipTxt, { color: colors.textSecondary }, customCatId === cat.id && { color: '#FFF' }]}>{cat.emoji} {cat.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={[styles.fieldLabel, { color: colors.text }]}>Description (Optional)</Text>
              <TextInput 
                style={[styles.inputMd, { backgroundColor: colors.inputBackground, color: colors.text, borderColor: colors.border, borderWidth: 1 }]} 
                value={customDesc} 
                onChangeText={setCustomDesc} 
                placeholder="What was it for?" 
                placeholderTextColor={colors.textTertiary}
              />

              <View style={styles.rowBetween}>
                <Text style={[styles.fieldLabel, { color: colors.text }]}>Was this a NEED?</Text>
                <Switch 
                  value={customNeed} 
                  onValueChange={setCustomNeed}
                  trackColor={{ false: colors.border, true: colors.primary }}
                />
              </View>

              <Text style={[styles.fieldLabel, { color: colors.text }]}>How do you feel about it?</Text>
              <View style={styles.feelingsRow}>
                {['worth_it', 'neutral', 'necessary', 'regret'].map(f => (
                  <TouchableOpacity 
                    key={f} 
                    style={[styles.feelBtn, { backgroundColor: colors.inputBackground }, customFeeling === f && { backgroundColor: colors.primary }]} 
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setCustomFeeling(f as any);
                    }}
                  >
                    <Text style={[styles.feelTxt, { color: colors.textSecondary }, customFeeling === f && { color: '#FFF' }]}>
                      {f === 'worth_it' ? '🤩 Worth it' : f === 'neutral' ? '😶 Neutral' : f === 'necessary' ? '🥱 Necessary' : '😭 Regret'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.primary }]} onPress={handleCustomLog}>
                <Text style={styles.saveBtnTxt}>Log Expense</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* TAB CONTENT: AI CHAT */}
          {activeTab === 'ai' && (
            <View style={[styles.aiLayer, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.fieldLabel, { color: colors.text }]}>Tell me what you bought:</Text>
              <View style={styles.aiRow}>
                <TextInput 
                  style={[styles.aiInput, { backgroundColor: colors.inputBackground, color: colors.text, borderColor: colors.border, borderWidth: 1 }]} 
                  value={aiText} 
                  onChangeText={t => { setAiText(t); setParsedPreview(null); }} 
                  placeholder="e.g. Bought transport for 20gh" 
                  placeholderTextColor={colors.textTertiary}
                />
                <TouchableOpacity style={[styles.aiParseBtn, { backgroundColor: colors.secondary }]} onPress={handleAiParse}>
                  <Text style={styles.aiParseTxt}>Parse</Text>
                </TouchableOpacity>
              </View>

              {parsedPreview && (
                <View style={[styles.aiPreviewBox, { backgroundColor: colors.inputBackground }]}>
                  {parsedPreview.amount && parsedPreview.category ? (
                    <>
                      <Text style={[styles.previewSuccess, { color: colors.primary }]}>✅ Looks like {formatCurrency(parsedPreview.amount)} for {ALL_CATEGORIES.find(c => c.id === parsedPreview.category)?.name}!</Text>
                      <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.primary }]} onPress={handleAiConfirm}>
                        <Text style={styles.saveBtnTxt}>Confirm & Log</Text>
                      </TouchableOpacity>
                    </>
                  ) : (
                    <Text style={[styles.previewError, { color: '#F44336' }]}>🤖 Oops, I couldn't clearly understand the amount and category from that. Try being more specific!</Text>
                  )}
                </View>
              )}
            </View>
          )}


          {/* EXPENSE LIST */}
          <Text style={[styles.listHeader, { color: colors.text }]}>Logged Expenses</Text>
          {expensesLoading ? (
            <View>
              <SkeletonLoader height={70} borderRadius={16} style={{ marginBottom: 12 }} />
              <SkeletonLoader height={70} borderRadius={16} style={{ marginBottom: 12 }} />
            </View>
          ) : expenses.length === 0 ? (
            <EmptyState 
              icon="cash-outline" 
              title="No expenses yet" 
              message="Log your first expense for today to start tracking!" 
            />
          ) : (
            expenses.map(exp => {
              const catMatch = ALL_CATEGORIES.find(c => c.id === exp.category) || ALL_CATEGORIES[0];
              return (
                <ExpenseListItem 
                  key={exp.id} 
                  expense={exp} 
                  categoryMatch={{ name: catMatch.name, emoji: catMatch.emoji, color: catMatch.color }} 
                  onDelete={handleDelete} 
                />
              );
            })
          )}
          
          <View style={{ height: 80 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      <QuickLogModal 
        visible={!!selectedQuickCat} 
        category={selectedQuickCat} 
        onClose={() => setSelectedQuickCat(null)} 
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16 },
  headerTitle: { fontSize: 24, fontWeight: '800', marginTop: 8 },
  
  summaryHScroll: { marginVertical: 16 },
  summaryCard: { width: 160, padding: 16, borderRadius: 20, marginRight: 12, elevation: 2, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 8 },
  summaryTitle: { fontSize: 13, fontWeight: '700', marginBottom: 8 },
  summaryAmount: { fontSize: 20, fontWeight: '800' },
  summaryMax: { fontSize: 12, fontWeight: '600' },

  tabHeader: { flexDirection: 'row', borderRadius: 16, padding: 4, marginBottom: 20 },
  tabBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  tabBtnActive: { elevation: 2, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
  tabIcon: { fontSize: 20, marginBottom: 2 },
  tabLabel: { fontSize: 11, fontWeight: '600' },
  tabLabelActive: { fontWeight: '800' },

  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  gridBtn: { width: '31%', borderRadius: 16, padding: 12, alignItems: 'center', marginBottom: 12, borderWidth: 1 },
  gridIconBox: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  gridEmoji: { fontSize: 20 },
  gridBtnTxt: { fontSize: 12, fontWeight: '600', textAlign: 'center' },

  voiceLayer: { alignItems: 'center', paddingVertical: 40, borderRadius: 24, borderWidth: 1 },
  micBtn: { width: 100, height: 100, borderRadius: 50, alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  micIcon: { fontSize: 48 },
  voiceInst: { fontSize: 18, fontWeight: '700', marginBottom: 8 },
  voiceHint: { fontSize: 14, fontStyle: 'italic' },

  customLayer: { padding: 20, borderRadius: 24, borderWidth: 1 },
  fieldLabel: { fontSize: 14, fontWeight: '700', marginBottom: 8, marginTop: 12 },
  inputLg: { borderRadius: 12, fontSize: 28, fontWeight: '800', padding: 16 },
  catChip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, borderWidth: 1, marginRight: 8 },
  catChipTxt: { fontSize: 14, fontWeight: '600' },
  inputMd: { borderRadius: 12, fontSize: 16, padding: 16 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 },
  feelingsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  feelBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12 },
  feelTxt: { fontSize: 13, fontWeight: '600' },
  saveBtn: { paddingVertical: 16, borderRadius: 16, alignItems: 'center', marginTop: 32 },
  saveBtnTxt: { color: '#FFF', fontSize: 18, fontWeight: '800' },

  aiLayer: { padding: 20, borderRadius: 24, borderWidth: 1 },
  aiRow: { flexDirection: 'row', gap: 12 },
  aiInput: { flex: 1, borderRadius: 12, paddingHorizontal: 16, fontSize: 16 },
  aiParseBtn: { borderRadius: 12, paddingHorizontal: 20, justifyContent: 'center' },
  aiParseTxt: { color: '#FFF', fontWeight: '800', fontSize: 16 },
  aiPreviewBox: { marginTop: 24, padding: 16, borderRadius: 12 },
  previewSuccess: { fontSize: 15, fontWeight: '600', marginBottom: 16 },
  previewError: { fontSize: 14 },

  listHeader: { fontSize: 20, fontWeight: '800', marginVertical: 20 },
});
