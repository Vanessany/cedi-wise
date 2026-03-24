import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../ThemeContext';
import { useNetWorthStore } from '../../store/netWorthStore';
import { formatCurrency } from '../../utils/netWorthCalculator';

export default function CashBreakdownScreen({ navigation }: any) {
  const { colors } = useTheme();
  const { cashBalances, setCashBalance } = useNetWorthStore();

  const [momo, setMomo] = useState(cashBalances.momo.toString());
  const [bank, setBank] = useState(cashBalances.bank.toString());
  const [cash, setCash] = useState(cashBalances.cash.toString());

  const handleSave = () => {
    setCashBalance('momo', Number(momo) || 0);
    setCashBalance('bank', Number(bank) || 0);
    setCashBalance('cash', Number(cash) || 0);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    navigation.goBack();
  };

  const total = (Number(momo) || 0) + (Number(bank) || 0) + (Number(cash) || 0);

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>Liquid Cash 💧</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Current balances in your pockets and accounts.
          </Text>
        </View>

        <View style={[styles.totalCard, { backgroundColor: colors.primary }]}>
          <Text style={styles.totalLabel}>TOTAL LIQUIDITY</Text>
          <Text style={styles.totalAmount}>{formatCurrency(total)}</Text>
        </View>

        <View style={styles.form}>
          <CashInput 
            label="Mobile Money (MoMo)" 
            value={momo} 
            onChange={setMomo} 
            icon="phone-portrait-outline" 
            color="#2ecc71"
          />
          <CashInput 
            label="Bank Account" 
            value={bank} 
            onChange={setBank} 
            icon="business-outline" 
            color="#3498db"
          />
          <CashInput 
            label="Physical Cash" 
            value={cash} 
            onChange={setCash} 
            icon="wallet-outline" 
            color="#f1c40f"
          />
        </View>

        <TouchableOpacity 
          style={[styles.saveBtn, { backgroundColor: colors.primary }]}
          onPress={handleSave}
        >
          <Text style={styles.saveBtnText}>Update Balances</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function CashInput({ label, value, onChange, icon, color }: any) {
  const { colors } = useTheme();
  return (
    <View style={styles.inputGroup}>
      <View style={styles.labelRow}>
        <View style={[styles.iconBox, { backgroundColor: color + '20' }]}>
          <Ionicons name={icon} size={20} color={color} />
        </View>
        <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      </View>
      <TextInput
        style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.card }]}
        value={value}
        onChangeText={onChange}
        keyboardType="numeric"
        placeholder="0.00"
        placeholderTextColor={colors.textSecondary + '80'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 24 },
  header: { marginBottom: 32 },
  title: { fontSize: 28, fontWeight: '800' },
  subtitle: { fontSize: 16, marginTop: 4 },
  totalCard: {
    padding: 24,
    borderRadius: 24,
    alignItems: 'center',
    marginBottom: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  totalLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 13, fontWeight: '700', letterSpacing: 1 },
  totalAmount: { color: '#FFF', fontSize: 32, fontWeight: '800', marginTop: 8 },
  form: { gap: 24 },
  inputGroup: {},
  labelRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  iconBox: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  label: { fontSize: 16, fontWeight: '600' },
  input: {
    height: 60,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 20,
    fontSize: 20,
    fontWeight: '700',
  },
  saveBtn: {
    height: 60,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 40,
  },
  saveBtnText: { color: '#FFF', fontSize: 18, fontWeight: '800' },
});
