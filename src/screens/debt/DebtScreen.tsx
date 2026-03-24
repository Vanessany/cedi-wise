import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  Dimensions,
  Share,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  TouchableWithoutFeedback,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';
import { useDebtStore } from '../../store/debtStore';
import { useUserStore } from '../../store/userStore';
import { useEmergencyStore } from '../../store/emergencyStore';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../types';
import { LineChart } from 'react-native-chart-kit';
import { format } from 'date-fns';
import { useTheme } from '../../context/ThemeContext';
import { formatCurrency } from '../../utils/formatters';
import { EmptyState } from '../../components/EmptyState';

const { width } = Dimensions.get('window');

type Tab = 'i_owe' | 'owed_to_me';

export default function DebtScreen() {
  const { colors, isDark } = useTheme();
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();
  const { user } = useUserStore();
  const { 
    debts, totalOwed, totalOwedToMe, netBalance, 
    loadDebts, addDebt, markPaid, writeOff, loading 
  } = useDebtStore();
  const { balance: emergencyBalance, loadFund } = useEmergencyStore();

  const [activeTab, setActiveTab] = useState<Tab>('i_owe');
  const [showAddModal, setShowAddModal] = useState(false);

  // Form State
  const [newDebtType, setNewDebtType] = useState<Tab>('i_owe');
  const [amount, setAmount] = useState('');
  const [person, setPerson] = useState('');
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (user?.id) {
      loadDebts(user.id);
      loadFund(user.id, 1000); 
    }
  }, [user?.id]);

  const activeList = useMemo(() => {
    return debts.filter(d => d.type === activeTab && d.status === 'active')
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [debts, activeTab]);

  const paidList = useMemo(() => {
    return debts.filter(d => d.type === activeTab && d.status === 'paid')
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [debts, activeTab]);

  const handleAddDebt = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (!amount || !person || !reason) {
      Alert.alert('Missing Info', 'Please fill in all fields to track this debt properly.');
      return;
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount.');
      return;
    }

    // AI Risk Assessment for lending
    if (newDebtType === 'owed_to_me') {
      if (numAmount > emergencyBalance * 0.5) {
        Alert.alert(
          '⚠️ Auntie Akosua Warns',
          `Ei! You want to lend ${formatCurrency(numAmount)}? That is more than 50% of your emergency fund. If something happens to you, will ${person} pay you back immediately?`,
          [{ text: 'Lend Anyway', onPress: () => submitDebt() }, { text: 'Wait, You\'re Right', style: 'cancel' }]
        );
        return;
      }
    }

    submitDebt();
  };

  const submitDebt = async () => {
    if (!user?.id) return;
    await addDebt(user.id, {
      type: newDebtType,
      amount: parseFloat(amount),
      person_name: person,
      reason: reason,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setShowAddModal(false);
    resetForm();
  };

  const resetForm = () => {
    setAmount('');
    setPerson('');
    setReason('');
  };

  const handleMarkPaid = async (debtId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const isIOwe = activeTab === 'i_owe';
    Alert.alert(
      isIOwe ? 'Confirm Payment' : 'Confirm Receipt',
      isIOwe ? 'Did you fully pay back this debt?' : 'Did you receive the full amount back?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Yes, Done', 
          onPress: async () => {
            await markPaid(debtId);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          } 
        }
      ]
    );
  };

  const handleReminder = (debt: any) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const msg = `Chale ${debt.person_name}, hope you're good? Just a friendly reminder about the ${formatCurrency(debt.amount)} for ${debt.reason}. No rush, just wanted to check in! 😊 - Cedi Wise`;
    Share.share({ message: msg });
  };

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.goBack();
  };

  const handleTabChange = (tab: Tab) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setActiveTab(tab);
  };

  const openAddModal = (type: Tab) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setNewDebtType(type);
    setShowAddModal(true);
  };

  const chartColor = activeTab === 'i_owe' ? colors.error : colors.success;

  const chartData = {
    labels: ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4'],
    datasets: [{
      data: activeTab === 'i_owe' 
        ? [totalOwed + 200, totalOwed + 150, totalOwed + 80, totalOwed]
        : [totalOwedToMe - 300, totalOwedToMe - 200, totalOwedToMe - 100, totalOwedToMe],
      color: (opacity = 1) => chartColor,
      strokeWidth: 3
    }]
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        {/* HEADER */}
        <View style={styles.navBar}>
          <TouchableOpacity 
            style={styles.backBtn} 
            onPress={handleBack}
          >
            <Ionicons name="chevron-back" size={28} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.navTitle, { color: colors.text }]}>Debt Dashboard</Text>
          <View style={{ width: 60 }} />
        </View>

        {/* Summary Header */}
        <View style={[styles.headerSummary, { backgroundColor: colors.card, borderColor: colors.border }]}>
          
          <View style={styles.summaryRow}>
            <SummaryCard title="I OWE" value={totalOwed} color={colors.error} backgroundColor={isDark ? 'rgba(255, 69, 58, 0.1)' : '#FFF5F5'} />
            <SummaryCard title="OWED TO ME" value={totalOwedToMe} color={colors.success} backgroundColor={isDark ? 'rgba(52, 199, 89, 0.1)' : '#F5FFF5'} />
          </View>

          <View style={[styles.netContainer, { backgroundColor: netBalance >= 0 ? 'rgba(52, 199, 89, 0.08)' : 'rgba(255, 69, 58, 0.08)' }]}>
            <Text style={[styles.netLabel, { color: colors.textTertiary }]}>NET STANDING</Text>
            <Text style={[styles.netValue, { color: netBalance >= 0 ? colors.success : colors.error }]}>
              {netBalance >= 0 ? '+' : '-'}{formatCurrency(Math.abs(netBalance))}
            </Text>
            <Text style={[styles.netSub, { color: colors.textSecondary }]}>
              {netBalance >= 0 ? "Chale, you're in the green! 🤑" : "Focus on clearing what you owe. 🎯"}
            </Text>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionRow}>
          <TouchableOpacity 
            style={[styles.actionBtn, { backgroundColor: colors.error }]} 
            onPress={() => openAddModal('i_owe')}
          >
            <Ionicons name="remove-circle-outline" size={20} color="white" />
            <Text style={styles.actionBtnText}>Borrowed</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.actionBtn, { backgroundColor: colors.success }]} 
            onPress={() => openAddModal('owed_to_me')}
          >
            <Ionicons name="add-circle-outline" size={20} color="white" />
            <Text style={styles.actionBtnText}>Lent Money</Text>
          </TouchableOpacity>
        </View>

        {/* Tabs */}
        <View style={[styles.tabContainer, { backgroundColor: colors.border }]}>
          <TouchableOpacity 
            style={[styles.tab, activeTab === 'i_owe' && { backgroundColor: colors.error }]} 
            onPress={() => handleTabChange('i_owe')}
          >
            <Text style={[styles.tabText, activeTab === 'i_owe' ? { color: 'white' } : { color: colors.textTertiary }]}>Owe 💸</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.tab, activeTab === 'owed_to_me' && { backgroundColor: colors.success }]} 
            onPress={() => handleTabChange('owed_to_me')}
          >
            <Text style={[styles.tabText, activeTab === 'owed_to_me' ? { color: 'white' } : { color: colors.textTertiary }]}>Lent 🤝</Text>
          </TouchableOpacity>
        </View>

        {/* Debt List */}
        <View style={styles.listSection}>
          {activeList.length === 0 && paidList.length === 0 ? (
            <EmptyState 
              title="All Clear!"
              description="No active debts in this category. You're doing great with your money management! 🥳"
              emoji="✅"
            />
          ) : (
            <>
              {activeList.map(item => (
                <DebtCard 
                  key={item.id} 
                  item={item} 
                  onAction={() => handleMarkPaid(item.id)}
                  onReminder={() => handleReminder(item)}
                  type={activeTab}
                  colors={colors}
                />
              ))}
              {paidList.length > 0 && (
                <View style={styles.historySection}>
                  <Text style={[styles.historyTitle, { color: colors.textTertiary }]}>RECENTLY CLEARED</Text>
                  {paidList.slice(0, 3).map(item => (
                    <DebtCard key={item.id} item={item} type={activeTab} isHistory colors={colors} />
                  ))}
                </View>
              )}
            </>
          )}
        </View>

        {/* Repayment Chart */}
        {(totalOwed > 0 || totalOwedToMe > 0) && (
          <View style={[styles.chartCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.chartTitle, { color: colors.text }]}>Monthly Progress</Text>
            <LineChart
              data={chartData}
              width={width - 56}
              height={180}
              chartConfig={{
                backgroundColor: colors.card,
                backgroundGradientFrom: colors.card,
                backgroundGradientTo: colors.card,
                decimalPlaces: 0,
                color: (opacity = 1) => chartColor,
                labelColor: (opacity = 1) => colors.textTertiary,
                propsForDots: { r: '4', strokeWidth: '2', stroke: chartColor },
                propsForBackgroundLines: { stroke: colors.border, strokeDasharray: '0' }
              }}
              bezier
              style={{ marginVertical: 8, borderRadius: 16 }}
            />
          </View>
        )}

        {/* AI Insight */}
        <View style={[styles.aiInsight, { backgroundColor: isDark ? colors.card : '#F0F0FF', borderColor: colors.border }]}>
          <View style={styles.aiHeader}>
            <Text style={styles.aiEmoji}>🧠</Text>
            <Text style={[styles.aiTitle, { color: colors.primary }]}>Smart Insight</Text>
          </View>
          <Text style={[styles.aiText, { color: colors.textSecondary }]}>
            {totalOwed > 500 
              ? "Your debt is over GH₵500. Chale, use the Windfall Split feature next time you get money to clear this fast!" 
              : "Keep it up! Small consistent payments are better than waiting for a big lump sum."}
          </Text>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Add Modal */}
      <Modal visible={showAddModal} animationType="fade" transparent>
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={styles.modalOverlay}>
            <KeyboardAvoidingView 
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              style={[styles.modalContent, { backgroundColor: colors.card }]}
            >
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: colors.text }]}>
                  {newDebtType === 'i_owe' ? 'Track Borrowed Money' : 'Track Lent Money'}
                </Text>
                <TouchableOpacity onPress={() => setShowAddModal(false)} style={styles.closeBtn}>
                  <Ionicons name="close" size={24} color={colors.textTertiary} />
                </TouchableOpacity>
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Amount (GH₵)</Text>
                <TextInput 
                  style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]} 
                  placeholder="0.00" 
                  placeholderTextColor={colors.textTertiary}
                  keyboardType="decimal-pad"
                  value={amount}
                  onChangeText={setAmount}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>{newDebtType === 'i_owe' ? 'Borrowed From' : 'Lent To'}</Text>
                <TextInput 
                  style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]} 
                  placeholder="e.g. Ama, Kofi, etc."
                  placeholderTextColor={colors.textTertiary}
                  value={person}
                  onChangeText={setPerson}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Reason</Text>
                <TextInput 
                  style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]} 
                  placeholder="e.g. Hostel fees, Lunch, etc."
                  placeholderTextColor={colors.textTertiary}
                  value={reason}
                  onChangeText={setReason}
                />
              </View>

              <TouchableOpacity 
                style={[styles.submitBtn, { backgroundColor: newDebtType === 'i_owe' ? colors.error : colors.success }]} 
                onPress={handleAddDebt}
              >
                <Text style={styles.submitBtnText}>Confirm Entry</Text>
              </TouchableOpacity>
            </KeyboardAvoidingView>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </SafeAreaView>
  );
}

function SummaryCard({ title, value, color, backgroundColor }: { title: string, value: number, color: string, backgroundColor: string }) {
  return (
    <View style={[styles.summaryCard, { backgroundColor }]}>
      <Text style={[styles.summaryLabel, { color }]}>{title}</Text>
      <Text style={[styles.summaryValue, { color }]}>{formatCurrency(value)}</Text>
    </View>
  );
}

function DebtCard({ item, onAction, onReminder, type, isHistory, colors }: { item: any, onAction?: () => void, onReminder?: () => void, type: Tab, isHistory?: boolean, colors: any }) {
  const isIOwe = type === 'i_owe';
  const color = isIOwe ? colors.error : colors.success;

  return (
    <View style={[styles.debtCard, { backgroundColor: colors.card, borderColor: colors.border }, isHistory && { opacity: 0.6 }]}>
      <View style={styles.cardMain}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.cardPerson, { color: colors.text }]}>{item.person_name}</Text>
          <Text style={[styles.cardReason, { color: colors.textSecondary }]}>{item.reason}</Text>
          <Text style={[styles.cardDate, { color: colors.textTertiary }]}>{format(new Date(item.created_at), 'MMM d, yyyy')}</Text>
        </View>
        <View style={styles.cardRight}>
          <Text style={[styles.cardAmount, { color: isHistory ? colors.textTertiary : color }]}>
            {formatCurrency(item.amount)}
          </Text>
          {item.amount_paid > 0 && !isHistory && (
            <Text style={[styles.cardPaidInfo, { color: colors.textTertiary }]}>Paid: {formatCurrency(item.amount_paid)}</Text>
          )}
        </View>
      </View>
      
      {!isHistory && (
        <View style={[styles.cardActions, { borderTopColor: colors.border }]}>
          <TouchableOpacity 
            style={[styles.miniBtn, { backgroundColor: color + '15', borderColor: color }]} 
            onPress={onAction}
          >
            <Text style={[styles.miniBtnText, { color }]}>{isIOwe ? 'Mark Paid' : 'Received'}</Text>
          </TouchableOpacity>
          {!isIOwe && (
            <TouchableOpacity 
              style={[styles.miniBtn, { backgroundColor: colors.primary + '15', borderColor: colors.primary }]} 
              onPress={onReminder}
            >
              <Ionicons name="notifications-outline" size={14} color={colors.primary} style={{ marginRight: 4 }} />
              <Text style={[styles.miniBtnText, { color: colors.primary }]}>Remind</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingBottom: 40 },
  navBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12, marginBottom: 10, marginTop: 10 },
  backBtn: { padding: 8, marginLeft: -12 },
  navTitle: { fontSize: 18, fontWeight: '800' },
  headerSummary: { 
    padding: 24, 
    marginHorizontal: 20,
    borderRadius: 32, 
    borderWidth: 1,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 4 
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  summaryCard: { flex: 0.48, padding: 16, borderRadius: 20 },
  summaryLabel: { fontSize: 10, fontWeight: '900', letterSpacing: 1, marginBottom: 6 },
  summaryValue: { fontSize: 18, fontWeight: '900' },
  netContainer: { padding: 18, borderRadius: 24, alignItems: 'center' },
  netLabel: { fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  netValue: { fontSize: 32, fontWeight: '900', marginVertical: 8 },
  netSub: { fontSize: 12, fontWeight: '600', fontStyle: 'italic' },
  
  actionRow: { flexDirection: 'row', padding: 20, justifyContent: 'space-between', gap: 12 },
  actionBtn: { flex: 1, flexDirection: 'row', paddingVertical: 14, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  actionBtnText: { color: 'white', fontWeight: '800', marginLeft: 8 },
  
  tabContainer: { flexDirection: 'row', marginHorizontal: 24, marginBottom: 16, borderRadius: 12, padding: 4 },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  tabText: { fontWeight: '800', fontSize: 14 },
  
  listSection: { paddingHorizontal: 24 },
  debtCard: { padding: 16, borderRadius: 24, marginBottom: 12, borderWidth: 1 },
  cardMain: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  cardPerson: { fontSize: 18, fontWeight: '800' },
  cardReason: { fontSize: 14, marginTop: 2, fontWeight: '500' },
  cardDate: { fontSize: 11, marginTop: 4, fontWeight: '600' },
  cardRight: { alignItems: 'flex-end' },
  cardAmount: { fontSize: 18, fontWeight: '900' },
  cardPaidInfo: { fontSize: 11, marginTop: 4, fontWeight: '600' },
  cardActions: { flexDirection: 'row', borderTopWidth: 1, paddingTop: 16, gap: 10 },
  miniBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, borderWidth: 1, alignItems: 'center', flexDirection: 'row', justifyContent: 'center' },
  miniBtnText: { fontSize: 13, fontWeight: '800' },
  
  historySection: { marginTop: 24 },
  historyTitle: { fontSize: 11, fontWeight: '900', letterSpacing: 1, marginBottom: 12 },
  
  chartCard: { margin: 24, padding: 20, borderRadius: 24, borderWidth: 1 },
  chartTitle: { fontSize: 16, fontWeight: '900', marginBottom: 16 },
  
  aiInsight: { margin: 24, padding: 20, borderRadius: 24, borderWidth: 1 },
  aiHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  aiEmoji: { fontSize: 20, marginRight: 8 },
  aiTitle: { fontSize: 14, fontWeight: '900' },
  aiText: { fontSize: 14, lineHeight: 22, fontWeight: '500' },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 24 },
  modalContent: { borderRadius: 32, padding: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20, elevation: 10 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  modalTitle: { fontSize: 20, fontWeight: '900' },
  closeBtn: { padding: 4 },
  inputGroup: { marginBottom: 20 },
  label: { fontSize: 12, fontWeight: '800', marginBottom: 8, letterSpacing: 0.5 },
  input: { padding: 16, borderRadius: 16, fontSize: 16, fontWeight: '600', borderWidth: 1 },
  submitBtn: { padding: 18, borderRadius: 16, alignItems: 'center', marginTop: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4 },
  submitBtnText: { color: 'white', fontSize: 16, fontWeight: '900' },
});
