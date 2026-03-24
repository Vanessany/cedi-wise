import * as React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Dimensions,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../ThemeContext';
import { useBusinessStore } from '../../store/businessStore';
import { useUserStore } from '../../store/userStore';
import { formatCurrency } from '../../utils/netWorthCalculator';
import { BusinessTracker, BusinessTransaction } from '../../types';

const { width } = Dimensions.get('window');

export default function BusinessScreen({ navigation }: any) {
  const { colors } = useTheme();
  const { user } = useUserStore();
  const { businesses, transactions, loadBusinesses, addBusiness, addTransaction, loadTransactions, deleteBusiness } = useBusinessStore();

  const [modalVisible, setModalVisible] = React.useState(false);
  const [txModalVisible, setTxModalVisible] = React.useState(false);
  const [selectedBusiness, setSelectedBusiness] = React.useState<BusinessTracker | null>(null);

  // Business Form
  const [bizName, setBizName] = React.useState('');
  const [bizType, setBizType] = React.useState('');
  
  // Tx Form
  const [txType, setTxType] = React.useState<'sale' | 'expense'>('sale');
  const [txAmount, setTxAmount] = React.useState('');
  const [txNote, setTxNote] = React.useState('');

  React.useEffect(() => {
    if (user?.id) {
      loadBusinesses(user.id);
    }
  }, [user?.id]);

  const handleSaveBusiness = async () => {
    if (!user?.id || !bizName) return;

    const data: any = {
      business_name: bizName,
      type: bizType || 'Service',
      total_invested: 0,
      total_revenue: 0,
      total_expenses: 0,
      status: 'active',
      total_profit: 0,
    };

    await addBusiness(user.id, data);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setModalVisible(false);
    setBizName('');
    setBizType('');
  };

  const handleLogTx = async () => {
    if (!user?.id || !selectedBusiness || !txAmount) return;

    const data: Omit<BusinessTransaction, 'id' | 'user_id' | 'created_at'> = {
      business_id: selectedBusiness.id,
      amount: Number(txAmount),
      type: txType,
      description: txNote,
      transaction_date: new Date().toISOString(),
    };

    await addTransaction(user.id, selectedBusiness.id, data);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setTxModalVisible(false);
    setTxAmount('');
    setTxNote('');
  };

  const handleDeleteBusiness = async (bizId: string) => {
    if (!user?.id) return;
    
    // Add a simple confirmation Alert ideally, but for now just execute
    await deleteBusiness(user.id, bizId);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  };

  const renderBusinessCard = (biz: BusinessTracker) => {
    const profit = Number(biz.total_revenue || 0) - Number(biz.total_expenses || 0);

    return (
      <View key={biz.id} style={[styles.bizCard, { backgroundColor: colors.card }]}>
        <View style={styles.bizHeader}>
          <View>
            <Text style={[styles.bizName, { color: colors.text }]}>{biz.business_name}</Text>
            <Text style={[styles.bizType, { color: colors.textSecondary }]}>{biz.type?.toUpperCase()}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: colors.primary + '15' }]}>
            <Text style={[styles.statusText, { color: colors.primary }]}>ACTIVE</Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Revenue</Text>
            <Text style={[styles.statValue, { color: '#2ecc71' }]}>
              {formatCurrency(Number(biz.total_revenue || 0))}
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Expenses</Text>
            <Text style={[styles.statValue, { color: '#e74c3c' }]}>
              {formatCurrency(Number(biz.total_expenses || 0))}
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Profit</Text>
            <Text style={[styles.statValue, { color: profit >= 0 ? colors.primary : '#e74c3c' }]}>
              {formatCurrency(profit)}
            </Text>
          </View>
        </View>

        <View style={styles.cardActions}>
          <TouchableOpacity 
            style={[styles.txBtn, { backgroundColor: colors.primary + '15' }]}
            onPress={() => {
              setSelectedBusiness(biz);
              setTxModalVisible(true);
            }}
          >
            <Ionicons name="add-circle" size={20} color={colors.primary} />
            <Text style={[styles.txBtnText, { color: colors.primary }]}>Log Tx</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.detailsBtn, { borderColor: colors.border }]}
            onPress={() => loadTransactions(biz.id)}
          >
            <Text style={[styles.detailsBtnText, { color: colors.textSecondary }]}>History</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.deleteBtn, { borderColor: '#e74c3c20' }]}
            onPress={() => handleDeleteBusiness(biz.id)}
          >
            <Ionicons name="trash-outline" size={20} color="#e74c3c" />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* HEADER */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity 
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            navigation.goBack();
          }} 
          style={styles.backBtn}
        >
          <Ionicons name="chevron-back" size={28} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Side Hustle Tracker</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.aiCard, { backgroundColor: '#34495e10', borderColor: '#34495e30' }]}>
            <View style={styles.aiHeader}>
              <Ionicons name="flash" size={20} color="#34495e" />
              <Text style={[styles.aiTitle, { color: '#34495e' }]}>HUSTLE ADVISOR</Text>
            </View>
            <Text style={[styles.aiText, { color: colors.text }]}>
              "Chale, your business is picking up! Have you thought about setting aside 10% for reinvestment?"
            </Text>
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Your Businesses</Text>

        {businesses.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>🏪</Text>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No side hustles tracked yet. Whether it's data resale or hair braiding, start logging!
            </Text>
          </View>
        ) : (
          businesses.map(renderBusinessCard)
        )}
      </ScrollView>

      <TouchableOpacity 
        style={[styles.fab, { backgroundColor: colors.primary }]}
        onPress={() => setModalVisible(true)}
      >
        <Ionicons name="briefcase" size={30} color="#FFF" />
      </TouchableOpacity>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
            style={[styles.modalContent, { backgroundColor: colors.card }]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Register Side Hustle</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>BUSINESS NAME</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border }]}
                placeholder="e.g. Ama's Hair Art"
                placeholderTextColor={colors.textSecondary + '80'}
                value={bizName}
                onChangeText={setBizName}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>HUSTLE TYPE</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border }]}
                placeholder="e.g. Sales, Service, Tech"
                placeholderTextColor={colors.textSecondary + '80'}
                value={bizType}
                onChangeText={setBizType}
              />
            </View>

            <TouchableOpacity 
              style={[styles.saveBtn, { backgroundColor: colors.primary }]}
              onPress={handleSaveBusiness}
            >
              <Text style={styles.saveBtnText}>Launch Business 🚀</Text>
            </TouchableOpacity>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      <Modal visible={txModalVisible} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
            style={[styles.modalContent, { backgroundColor: colors.card }]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Log Transaction</Text>
              <TouchableOpacity onPress={() => setTxModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.typeToggle}>
              <TouchableOpacity 
                style={[styles.typeBtn, txType === 'sale' && { backgroundColor: '#2ecc71' }]}
                onPress={() => setTxType('sale')}
              >
                <Text style={[styles.typeBtnText, { color: txType === 'sale' ? '#FFF' : colors.textSecondary }]}>Income</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.typeBtn, txType === 'expense' && { backgroundColor: '#e74c3c' }]}
                onPress={() => setTxType('expense')}
              >
                <Text style={[styles.typeBtnText, { color: txType === 'expense' ? '#FFF' : colors.textSecondary }]}>Expense</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>AMOUNT (GH₵)</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border }]}
                placeholder="0.00"
                keyboardType="numeric"
                value={txAmount}
                onChangeText={setTxAmount}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>NOTE (Optional)</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border }]}
                placeholder="What was this for?"
                placeholderTextColor={colors.textSecondary + '80'}
                value={txNote}
                onChangeText={setTxNote}
              />
            </View>

            <TouchableOpacity 
              style={[styles.saveBtn, { backgroundColor: colors.primary }]}
              onPress={handleLogTx}
            >
              <Text style={styles.saveBtnText}>Save Transaction</Text>
            </TouchableOpacity>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    paddingHorizontal: 16, 
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 20, fontWeight: '800' },
  content: { padding: 20, paddingBottom: 100 },
  aiCard: {
    padding: 20,
    borderRadius: 24,
    borderWidth: 1,
    borderStyle: 'dashed',
    marginBottom: 32,
  },
  aiHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  aiTitle: { fontSize: 12, fontWeight: '900', letterSpacing: 1, marginLeft: 8 },
  aiText: { fontSize: 14, lineHeight: 22, fontWeight: '500' },
  sectionTitle: { fontSize: 18, fontWeight: '800', marginBottom: 20 },
  bizCard: {
    borderRadius: 24,
    padding: 20,
    marginBottom: 20,
  },
  bizHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  bizName: { fontSize: 18, fontWeight: '700' },
  bizType: { fontSize: 11, fontWeight: '800', marginTop: 4, letterSpacing: 0.5 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  statusText: { fontSize: 10, fontWeight: '900' },
  statsRow: { flexDirection: 'row', marginTop: 24, paddingVertical: 16, borderTopWidth: 1, borderTopColor: '#00000008' },
  statItem: { flex: 1 },
  statLabel: { fontSize: 11, fontWeight: '700', marginBottom: 4 },
  statValue: { fontSize: 14, fontWeight: '800' },
  cardActions: { flexDirection: 'row', gap: 12, marginTop: 12 },
  txBtn: { 
    flex: 1, 
    height: 48, 
    borderRadius: 14, 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center',
    gap: 8,
  },
  txBtnText: { fontSize: 14, fontWeight: '700' },
  detailsBtn: { flex: 1, height: 48, borderRadius: 14, borderWidth: 1, justifyContent: 'center', alignItems: 'center' },
  detailsBtnText: { fontSize: 14, fontWeight: '600' },
  deleteBtn: { width: 48, height: 48, borderRadius: 14, borderWidth: 1, justifyContent: 'center', alignItems: 'center' },
  emptyState: { alignItems: 'center', marginTop: 60 },
  emptyEmoji: { fontSize: 60, marginBottom: 20 },
  emptyText: { textAlign: 'center', fontSize: 15, lineHeight: 22, paddingHorizontal: 40 },
  fab: {
    position: 'absolute',
    bottom: 30,
    right: 30,
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 32, paddingBottom: 60 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  modalTitle: { fontSize: 20, fontWeight: '800' },
  inputGroup: { marginBottom: 20 },
  label: { fontSize: 11, fontWeight: '800', letterSpacing: 1, marginBottom: 10 },
  input: {
    height: 56,
    borderWidth: 1.5,
    borderRadius: 16,
    paddingHorizontal: 16,
    fontSize: 16,
    fontWeight: '600',
  },
  saveBtn: {
    height: 56,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },
  saveBtnText: { color: '#FFF', fontSize: 16, fontWeight: '800' },
  typeToggle: { flexDirection: 'row', backgroundColor: '#00000008', borderRadius: 16, padding: 4, marginBottom: 20 },
  typeBtn: { flex: 1, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  typeBtnText: { fontSize: 14, fontWeight: '700' },
});
