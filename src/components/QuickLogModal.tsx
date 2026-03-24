import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, TextInput, Alert, KeyboardAvoidingView, Platform, Keyboard, TouchableWithoutFeedback } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useExpenseStore } from '../store/expenseStore';
import { useBudgetStore } from '../store/budgetStore';
import { useUserStore } from '../store/userStore';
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
  // onLog is now removed since we handle it internally!
}

export default function QuickLogModal({ category, visible, onClose }: Props) {
  const [amount, setAmount] = useState('');
  const [desc, setDesc] = useState('');
  const [showGuiltModal, setShowGuiltModal] = useState(false);

  const { logExpense, confirmExpense, cancelExpense, saveToEmergency, pendingGuiltContent, pendingExpense } = useExpenseStore();
  const { dailyBudget, todaySpent, monthRemaining, daysRemaining } = useBudgetStore();
  const { user } = useUserStore();

  const currentDailyRemaining = dailyBudget - todaySpent;

  if (!category) return null;

  const handleLog = async () => {
    const num = Number(amount);
    if (!num || num <= 0 || !user) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    const { success, shouldTriggerGuiltCheck } = await logExpense(
      user.id,
      { amount: num, category: category.id, description: desc, isNeed: category.isNeed },
      currentDailyRemaining,
      dailyBudget,
      monthRemaining,
      daysRemaining
    );

    if (shouldTriggerGuiltCheck) {
      setShowGuiltModal(true);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Success', 'Expense logged!');
      closeAll();
    }
  };

  const closeAll = () => {
    setAmount('');
    setDesc('');
    setShowGuiltModal(false);
    onClose();
  };

  const handleReduce = async (newAmount: number) => {
    if (!user) return;
    cancelExpense(user.id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // Auto-re-log with new amount and assume it passes guilt check
    await logExpense(
      user.id,
      { amount: newAmount, category: category.id, description: desc, isNeed: category.isNeed },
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
    <Modal visible={visible && !showGuiltModal} animationType="slide" transparent={true}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={styles.overlay}>
          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.sheet}
          >
            <View style={styles.header}>
              <View style={[styles.iconBox, { backgroundColor: category.color + '20' }]}>
                <Text style={styles.headerEmoji}>{category.emoji}</Text>
              </View>
              <Text style={styles.headerTitle}>Log {category.name}</Text>
              <TouchableOpacity onPress={closeAll} style={styles.closeBtn}>
                <Text style={styles.closeTxt}>✕</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.amountsGrid}>
              {(category.commonAmounts || [5, 10, 15, 20, 25, 30]).map(val => (
                <TouchableOpacity 
                  key={val} 
                  style={[styles.amountBtn, Number(amount) === val && styles.amountBtnActive]}
                  onPress={() => { setAmount(String(val)); Haptics.selectionAsync(); }}
                >
                  <Text style={[styles.amountBtnTxt, Number(amount) === val && styles.amountBtnTxtActive]}>
                    GH₵{val}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.orLabel}>Or custom amount:</Text>
            <View style={styles.inputCard}>
              <Text style={styles.currencyPrefix}>GH₵</Text>
              <TextInput 
                style={styles.heroInput} 
                value={amount} 
                onChangeText={setAmount}
                keyboardType="numeric"
                placeholder="0.00"
                autoFocus
              />
            </View>

            <TextInput 
              style={styles.descInput} 
              value={desc} 
              onChangeText={setDesc}
              placeholder="Description (optional)"
            />

            <View style={styles.impactBox}>
              <Text style={styles.impactTxt}>
                After this: <Text style={{fontWeight: '800', color: remainingAfter < 0 ? '#D32F2F' : '#2D8A4E'}}>GH₵{remainingAfter.toFixed(2)}</Text> left today
              </Text>
            </View>

            <TouchableOpacity style={[styles.logBtn, { backgroundColor: category.color || '#2D8A4E' }]} onPress={handleLog}>
              <Text style={styles.logBtnTxt}>Log GH₵{Number(amount) || 0} →</Text>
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
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#FFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 24 },
  iconBox: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  headerEmoji: { fontSize: 24 },
  headerTitle: { flex: 1, fontSize: 20, fontWeight: '800' },
  closeBtn: { padding: 8 },
  closeTxt: { fontSize: 18, color: '#9E9E9E', fontWeight: '800' },
  amountsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  amountBtn: { backgroundColor: '#F5F5F5', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12, borderWidth: 1.5, borderColor: 'transparent' },
  amountBtnActive: { backgroundColor: '#E8F5E9', borderColor: '#2D8A4E' },
  amountBtnTxt: { fontSize: 16, fontWeight: '600', color: '#424242' },
  amountBtnTxtActive: { color: '#2D8A4E', fontWeight: '800' },
  orLabel: { fontSize: 14, color: '#757575', marginBottom: 8, fontWeight: '600' },
  inputCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F5F5F5', borderRadius: 16, paddingHorizontal: 16, marginBottom: 16 },
  currencyPrefix: { fontSize: 24, fontWeight: '800', color: '#9E9E9E', marginRight: 8 },
  heroInput: { flex: 1, height: 60, fontSize: 32, fontWeight: '800', color: '#1A1A1A' },
  descInput: { backgroundColor: '#F5F5F5', borderRadius: 12, paddingHorizontal: 16, height: 50, fontSize: 16, marginBottom: 20 },
  impactBox: { backgroundColor: '#FAFAFA', padding: 12, borderRadius: 8, marginBottom: 20, alignItems: 'center' },
  impactTxt: { fontSize: 14, color: '#616161' },
  logBtn: { height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  logBtnTxt: { fontSize: 18, fontWeight: '700', color: '#FFF' }
});
