import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  TouchableWithoutFeedback,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useExpenseStore } from '../store/expenseStore';
import { useBudgetStore } from '../store/budgetStore';
import { useUserStore } from '../store/userStore';
import { useTheme } from '../context/ThemeContext';
import GuiltCheckModal from './GuiltCheckModal';

export interface QuickLogCategory {
  id: string;
  name: string;
  emoji: string;
  color: string;
  commonAmounts?: number[];
  isNeed?: boolean;
}

interface Props {
  category: QuickLogCategory | null;
  visible: boolean;
  onClose: () => void;
}

export default function QuickLogModal({ category, visible, onClose }: Props) {
  const { colors, isDark } = useTheme();
  const [amount, setAmount] = useState('');
  const [desc, setDesc] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'momo' | 'bank'>('cash');
  const [showGuiltModal, setShowGuiltModal] = useState(false);

  const { logExpense, confirmExpense, cancelExpense, saveToEmergency, pendingGuiltContent, pendingExpense } = useExpenseStore();
  const { dailyBudget, todaySpent, monthRemaining, daysRemaining } = useBudgetStore();
  const { user } = useUserStore();

  const currentDailyRemaining = dailyBudget - todaySpent;

  if (!category) return null;

  const isOtherCategory =
    category.name.toLowerCase().includes('other') ||
    category.id === 'other' ||
    category.id === '9';

  const handleLog = async () => {
    const num = Number(amount);
    if (!num || num <= 0 || !user) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const methodTag = paymentMethod === 'cash' ? 'Cash' : paymentMethod === 'momo' ? 'MoMo' : 'Bank';
    const finalDesc = desc.trim() ? `${desc.trim()} (${methodTag})` : `(${methodTag})`;

    const { success, shouldTriggerGuiltCheck } = await logExpense(
      user.id,
      { amount: num, category: category.id, description: finalDesc, isNeed: category.isNeed },
      currentDailyRemaining,
      dailyBudget,
      monthRemaining,
      daysRemaining
    );

    if (shouldTriggerGuiltCheck) {
      setShowGuiltModal(true);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Success', `Logged GH₵${num} (${methodTag})!`);
      closeAll();
    }
  };

  const closeAll = () => {
    setAmount('');
    setDesc('');
    setPaymentMethod('cash');
    setShowGuiltModal(false);
    onClose();
  };

  const handleReduce = async (newAmount: number) => {
    if (!user) return;
    cancelExpense(user.id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const methodTag = paymentMethod === 'cash' ? 'Cash' : paymentMethod === 'momo' ? 'MoMo' : 'Bank';
    const finalDesc = desc.trim() ? `${desc.trim()} (${methodTag})` : `(${methodTag})`;

    await logExpense(
      user.id,
      { amount: newAmount, category: category.id, description: finalDesc, isNeed: category.isNeed },
      currentDailyRemaining,
      dailyBudget,
      monthRemaining,
      daysRemaining
    );
    await confirmExpense(user.id);
    Alert.alert('Success', `Reduced to GH₵${newAmount} and logged!`);
    closeAll();
  };

  const remainingAfter = currentDailyRemaining - (Number(amount) || 0);

  return (
    <>
      <Modal visible={visible && !showGuiltModal} animationType="slide" transparent={true} onRequestClose={closeAll}>
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={styles.overlay}>
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              style={[styles.sheet, { backgroundColor: colors.card }]}
            >
              {/* Header */}
              <View style={styles.header}>
                <View style={[styles.iconBox, { backgroundColor: category.color + '20' }]}>
                  <Text style={styles.headerEmoji}>{category.emoji}</Text>
                </View>
                <Text style={[styles.headerTitle, { color: colors.text }]}>Log {category.name}</Text>
                <TouchableOpacity onPress={closeAll} style={styles.closeBtn}>
                  <Text style={[styles.closeTxt, { color: colors.textSecondary }]}>✕</Text>
                </TouchableOpacity>
              </View>

              {/* Payment Method Selector (Cash, MoMo, Bank) */}
              <View style={styles.methodContainer}>
                <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>How did you pay?</Text>
                <View style={styles.methodRow}>
                  {[
                    { id: 'cash', label: '💵 Cash', color: '#2D8A4E' },
                    { id: 'momo', label: '📱 MoMo', color: '#FFB300' },
                    { id: 'bank', label: '🏦 Bank', color: '#1976D2' },
                  ].map((m) => {
                    const isSelected = paymentMethod === m.id;
                    return (
                      <TouchableOpacity
                        key={m.id}
                        style={[
                          styles.methodBtn,
                          {
                            backgroundColor: isSelected ? m.color : colors.inputBackground,
                            borderColor: isSelected ? m.color : colors.border,
                          },
                        ]}
                        onPress={() => {
                          Haptics.selectionAsync();
                          setPaymentMethod(m.id as any);
                        }}
                      >
                        <Text
                          style={[
                            styles.methodBtnTxt,
                            {
                              color: isSelected ? (m.id === 'momo' ? '#000' : '#FFF') : colors.text,
                              fontWeight: isSelected ? '800' : '600',
                            },
                          ]}
                        >
                          {m.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Common Amounts */}
              <View style={styles.amountsGrid}>
                {(category.commonAmounts || [5, 10, 15, 20, 25, 30]).map((val) => (
                  <TouchableOpacity
                    key={val}
                    style={[
                      styles.amountBtn,
                      {
                        backgroundColor: Number(amount) === val ? (isDark ? '#143320' : '#E8F5E9') : colors.inputBackground,
                        borderColor: Number(amount) === val ? '#2D8A4E' : colors.border,
                      },
                    ]}
                    onPress={() => {
                      setAmount(String(val));
                      Haptics.selectionAsync();
                    }}
                  >
                    <Text
                      style={[
                        styles.amountBtnTxt,
                        {
                          color: Number(amount) === val ? '#2D8A4E' : colors.text,
                          fontWeight: Number(amount) === val ? '800' : '600',
                        },
                      ]}
                    >
                      GH₵{val}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Custom Amount */}
              <Text style={[styles.orLabel, { color: colors.textSecondary }]}>Or custom amount:</Text>
              <View style={[styles.inputCard, { backgroundColor: colors.inputBackground, borderColor: colors.border }]}>
                <Text style={[styles.currencyPrefix, { color: colors.textSecondary }]}>GH₵</Text>
                <TextInput
                  style={[styles.heroInput, { color: colors.text }]}
                  value={amount}
                  onChangeText={setAmount}
                  keyboardType="numeric"
                  placeholder="0.00"
                  placeholderTextColor={colors.textTertiary}
                  autoFocus
                />
              </View>

              {/* Description Input (With 'Other' helper) */}
              <View style={styles.descSection}>
                {isOtherCategory && (
                  <Text style={[styles.specifyLabel, { color: colors.primary }]}>
                    Specify what 'Other' is for:
                  </Text>
                )}
                <TextInput
                  style={[
                    styles.descInput,
                    {
                      backgroundColor: colors.inputBackground,
                      color: colors.text,
                      borderColor: isOtherCategory ? colors.primary : colors.border,
                      borderWidth: isOtherCategory ? 1.5 : 1,
                    },
                  ]}
                  value={desc}
                  onChangeText={setDesc}
                  placeholder={
                    isOtherCategory
                      ? 'e.g. Laundry, Printing, Gym, Barbershop'
                      : 'Description (optional, e.g. Waakye)'
                  }
                  placeholderTextColor={colors.textTertiary}
                />
              </View>

              {/* Remaining impact box */}
              <View style={[styles.impactBox, { backgroundColor: isDark ? colors.card : '#FAFAFA' }]}>
                <Text style={[styles.impactTxt, { color: colors.textSecondary }]}>
                  After this:{' '}
                  <Text style={{ fontWeight: '800', color: remainingAfter < 0 ? '#D32F2F' : '#2D8A4E' }}>
                    GH₵{remainingAfter.toFixed(2)}
                  </Text>{' '}
                  left today
                </Text>
              </View>

              {/* Save Button */}
              <TouchableOpacity
                style={[styles.logBtn, { backgroundColor: category.color || '#2D8A4E' }]}
                onPress={handleLog}
              >
                <Text style={styles.logBtnTxt}>
                  Log GH₵{Number(amount) || 0} ({paymentMethod === 'cash' ? 'Cash' : paymentMethod === 'momo' ? 'MoMo' : 'Bank'}) →
                </Text>
              </TouchableOpacity>
            </KeyboardAvoidingView>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {showGuiltModal && pendingExpense && pendingGuiltContent && user && (
        <GuiltCheckModal
          visible={showGuiltModal}
          expense={{ amount: pendingExpense.amount, category: category.name, description: pendingExpense.description }}
          content={pendingGuiltContent}
          personalityEmoji={user.personality === 'coach_esi' ? '🧑🏾‍🏫' : user.personality === 'auntie_akosua' ? '👵🏾' : '👩🏾‍🦱'}
          onProceed={async () => {
            await confirmExpense(user.id);
            Alert.alert('Saved', 'Well, you spent it anyway!');
            closeAll();
          }}
          onCancel={() => {
            cancelExpense(user.id);
            Alert.alert('Awesome!', 'Expense cancelled. Your budget is safe.');
            closeAll();
          }}
          onSaveInstead={async (amt) => {
            await saveToEmergency(user.id, amt);
            Alert.alert('Incredible!', `GH₵${amt} moved to your Emergency Fund!`);
            closeAll();
          }}
          onReduce={(newAmt) => handleReduce(newAmt)}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 22, paddingBottom: Platform.OS === 'ios' ? 40 : 24 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  iconBox: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  headerEmoji: { fontSize: 22 },
  headerTitle: { flex: 1, fontSize: 20, fontWeight: '800' },
  closeBtn: { padding: 6 },
  closeTxt: { fontSize: 18, fontWeight: '800' },
  methodContainer: { marginBottom: 14 },
  fieldLabel: { fontSize: 12, fontWeight: '700', marginBottom: 8 },
  methodRow: { flexDirection: 'row', gap: 8 },
  methodBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center', borderWidth: 1.5 },
  methodBtnTxt: { fontSize: 13 },
  amountsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  amountBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, borderWidth: 1.5 },
  amountBtnTxt: { fontSize: 14 },
  orLabel: { fontSize: 13, marginBottom: 6, fontWeight: '600' },
  inputCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 16, paddingHorizontal: 16, marginBottom: 12, borderWidth: 1 },
  currencyPrefix: { fontSize: 22, fontWeight: '800', marginRight: 8 },
  heroInput: { flex: 1, height: 54, fontSize: 28, fontWeight: '800' },
  descSection: { marginBottom: 14 },
  specifyLabel: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
  descInput: { borderRadius: 12, paddingHorizontal: 14, height: 48, fontSize: 15 },
  impactBox: { padding: 10, borderRadius: 10, marginBottom: 16, alignItems: 'center' },
  impactTxt: { fontSize: 13 },
  logBtn: { height: 54, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  logBtnTxt: { fontSize: 17, fontWeight: '800', color: '#FFF' },
});
