import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Switch, Dimensions, ActivityIndicator, Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { PieChart } from 'react-native-chart-kit';
import { useBudgetStore } from '../../store/budgetStore';
import { useUserStore } from '../../store/userStore';
import { calculateMonthlyBudget, getDaysRemainingInMonth } from '../../utils/budgetCalculator';
import { useTheme } from '../../context/ThemeContext';
import { formatCurrency, formatNumber } from '../../utils/formatters';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../types';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'BudgetSplit'>;

interface Props {
  navigation: NavigationProp;
  route: { params?: { allowance?: number } };
}

const screenWidth = Dimensions.get('window').width;
const PRESETS = [500, 800, 1000, 1500, 2000];

export default function BudgetSetupScreen({ navigation, route }: Props) {
  const { colors, isDark } = useTheme();
  const { user } = useUserStore();
  const { createNewMonthBudget } = useBudgetStore();
  
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  
  const [allowance, setAllowance] = useState(route.params?.allowance || 1000);
  const [allowanceDay, setAllowanceDay] = useState(1);
  
  // Deductibles state: Amount-first with recurring vs one-time
  const [tithes, setTithes] = useState(user?.tithes || false);
  const [titheAmount, setTitheAmount] = useState(Math.round((route.params?.allowance || 1000) * ((user?.tithe_percentage || 10) / 100)));
  const [titheRecurring, setTitheRecurring] = useState(true);

  const [emergencyOn, setEmergencyOn] = useState(true);
  const [emergencyAmount, setEmergencyAmount] = useState(Math.round((route.params?.allowance || 1000) * 0.05));
  const [emergencyRecurring, setEmergencyRecurring] = useState(true);

  const [investOn, setInvestOn] = useState(true);
  const [investAmount, setInvestAmount] = useState(Math.round((route.params?.allowance || 1000) * 0.05));
  const [investRecurring, setInvestRecurring] = useState(true);

  const [hasDebt, setHasDebt] = useState(false);
  const [debtAmount, setDebtAmount] = useState(0);
  const [debtRecurring, setDebtRecurring] = useState(false);

  // Custom deductibles added by user (e.g. Hostel Rent, Course Material, Susu)
  const [customDeductibles, setCustomDeductibles] = useState<Array<{
    id: string;
    name: string;
    amount: number;
    isRecurring: boolean;
  }>>([]);

  const [showAddCustomModal, setShowAddCustomModal] = useState(false);
  const [customNameInput, setCustomNameInput] = useState('');
  const [customAmountInput, setCustomAmountInput] = useState('');
  const [customIsRecurring, setCustomIsRecurring] = useState(true);

  const totalCustomDeductions = customDeductibles.reduce((sum, d) => sum + d.amount, 0);

  const [computedSplit, setComputedSplit] = useState(calculateMonthlyBudget({
    totalAllowance: allowance,
    tithes, 
    titheAmount: tithes ? titheAmount : 0, 
    hasDebt, 
    debtAmount: hasDebt ? debtAmount : 0,
    emergencyAmount: emergencyOn ? emergencyAmount : 0,
    investmentAmount: investOn ? investAmount : 0,
    customDeductiblesTotal: totalCustomDeductions,
  }));
  
  const [splits, setSplits] = useState({
    food: computedSplit.food,
    transport: computedSplit.transport,
    data: computedSplit.data,
    academic: computedSplit.academic,
    personal: computedSplit.personal,
    buffer: computedSplit.buffer,
  });

  useEffect(() => {
    const newSplit = calculateMonthlyBudget({
      totalAllowance: allowance,
      tithes, 
      titheAmount: tithes ? titheAmount : 0, 
      hasDebt, 
      debtAmount: hasDebt ? debtAmount : 0,
      emergencyAmount: emergencyOn ? emergencyAmount : 0,
      investmentAmount: investOn ? investAmount : 0,
      customDeductiblesTotal: totalCustomDeductions,
    });
    setComputedSplit(newSplit);
    setSplits({
      food: newSplit.food, transport: newSplit.transport,
      data: newSplit.data, academic: newSplit.academic,
      personal: newSplit.personal, buffer: newSplit.buffer
    });
  }, [allowance, tithes, titheAmount, emergencyOn, emergencyAmount, investOn, investAmount, hasDebt, debtAmount, totalCustomDeductions]);

  const livingMoney = computedSplit.food + computedSplit.transport + computedSplit.data + computedSplit.academic + computedSplit.personal + computedSplit.buffer;
  const currentTotalSplit = splits.food + splits.transport + splits.data + splits.academic + splits.personal + splits.buffer;
  const diff = livingMoney - currentTotalSplit;

  const handleNext = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (step === 3 && Math.abs(diff) > 1) {
      Alert.alert('Hold on!', `Your split doesn't match your living money. You have ${diff > 0 ? formatCurrency(diff) + ' unassigned' : formatCurrency(Math.abs(diff)) + ' over budget'}.`);
      return;
    }
    setStep(s => Math.min(4, s + 1));
  };

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setStep(s => Math.max(1, s - 1));
  };

  const handleAddCustomDeductible = () => {
    const name = customNameInput.trim();
    const amt = parseFloat(customAmountInput) || 0;
    if (!name) {
      Alert.alert('Name Required', 'Please enter a name for this deductible (e.g. Hostel Rent, Course Material).');
      return;
    }
    if (amt <= 0) {
      Alert.alert('Amount Required', 'Please enter a valid amount.');
      return;
    }

    setCustomDeductibles([
      ...customDeductibles,
      {
        id: Date.now().toString(),
        name,
        amount: amt,
        isRecurring: customIsRecurring,
      }
    ]);
    setCustomNameInput('');
    setCustomAmountInput('');
    setCustomIsRecurring(true);
    setShowAddCustomModal(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleRemoveCustomDeductible = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setCustomDeductibles(customDeductibles.filter(d => d.id !== id));
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    try {
      await createNewMonthBudget(user.id, {
        totalAllowance: allowance,
        tithes, 
        titheAmount: tithes ? titheAmount : 0, 
        hasDebt, 
        debtAmount: hasDebt ? debtAmount : 0,
        emergencyAmount: emergencyOn ? emergencyAmount : 0,
        investmentAmount: investOn ? investAmount : 0,
        customDeductiblesTotal: totalCustomDeductions,
      });
      navigation.goBack();
    } catch (e) {
      Alert.alert('Error', 'Failed to save budget');
    } finally {
      setSaving(false);
    }
  };

  const renderStep1 = () => (
    <View style={styles.stepBlock}>
      <Text style={styles.emoji}>💰</Text>
      <Text style={[styles.title, { color: colors.text }]}>Your Monthly Allowance</Text>
      
      <View style={[styles.inputCard, { backgroundColor: isDark ? colors.gray100 : colors.primaryLight }]}>
        <Text style={[styles.currencyPrefix, { color: colors.primary }]}>GH₵</Text>
        <TextInput 
          style={[styles.heroInput, { color: colors.primary }]} 
          value={String(allowance)} 
          onChangeText={v => setAllowance(Number(v) || 0)}
          keyboardType="numeric"
          maxLength={6}
          placeholderTextColor={colors.primary + '80'}
        />
      </View>

      <View style={styles.presets}>
        {PRESETS.map(p => (
          <TouchableOpacity 
            key={p} 
            style={[styles.presetBtn, { backgroundColor: colors.card, borderColor: colors.border }, allowance === p && { backgroundColor: colors.primary, borderColor: colors.primary }]} 
            onPress={() => { setAllowance(p); Haptics.selectionAsync(); }}
          >
            <Text style={[styles.presetText, { color: colors.textSecondary }, allowance === p && { color: '#FFF' }]}>₵{p}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.inputGroup}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>When does your money arrive? (Day of month)</Text>
        <TextInput 
          style={[styles.standardInput, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]} 
          value={String(allowanceDay)} 
          onChangeText={v => setAllowanceDay(Math.min(31, Math.max(1, Number(v) || 1)))}
          keyboardType="numeric"
        />
      </View>
    </View>
  );

  const renderStep2 = () => {
    const totalDeductions = (tithes ? titheAmount : 0) +
      (emergencyOn ? emergencyAmount : 0) +
      (investOn ? investAmount : 0) +
      (hasDebt ? debtAmount : 0) +
      totalCustomDeductions;
    const livingPct = allowance > 0 ? Math.max(0, (livingMoney / allowance) * 100) : 0;

    return (
      <View style={styles.stepBlock}>
        <Text style={styles.emoji}>🛡️</Text>
        <Text style={[styles.title, { color: colors.text }]}>Priority Deductions</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Enter amounts directly — Cedi Wise calculates percentages and protects your living money!
        </Text>

        {/* 1. TITHE / OFFERING */}
        <View style={[styles.deductionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.rowBetween}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={[styles.deductionLabel, { color: colors.text }]}>🙏 Tithe / Offering</Text>
              <View style={[styles.cadencePill, { backgroundColor: titheRecurring ? (isDark ? '#1C3124' : '#E8F5E9') : (isDark ? '#332404' : '#FFF8E1') }]}>
                <Text style={[styles.cadencePillTxt, { color: titheRecurring ? '#2D8A4E' : '#F57F17' }]}>
                  {titheRecurring ? '🔄 Recurring' : '⚡ One-Time'}
                </Text>
              </View>
            </View>
            <Switch 
              value={tithes} 
              onValueChange={v => { setTithes(v); Haptics.selectionAsync(); }}
              trackColor={{ false: colors.border, true: colors.primary }}
            />
          </View>
          {tithes && (
            <View style={{ marginTop: 12 }}>
              <View style={styles.amountInputRow}>
                <Text style={[styles.inputPrefix, { color: colors.textSecondary }]}>Amount: GH₵</Text>
                <TextInput 
                  style={[styles.amountInputBox, { backgroundColor: colors.inputBackground, color: colors.text, borderColor: colors.border }]} 
                  value={String(titheAmount || '')} 
                  onChangeText={v => setTitheAmount(Number(v) || 0)} 
                  keyboardType="numeric" 
                  placeholder="0.00"
                  placeholderTextColor={colors.textTertiary}
                />
                <Text style={[styles.deducedBadge, { color: colors.primary }]}>
                  ({allowance > 0 ? ((titheAmount / allowance) * 100).toFixed(1) : 0}% of total)
                </Text>
              </View>

              <View style={styles.cadenceRow}>
                <TouchableOpacity 
                  style={[styles.cadenceBtn, { borderColor: titheRecurring ? colors.primary : colors.border, backgroundColor: titheRecurring ? (isDark ? '#1C3124' : '#E8F5E9') : 'transparent' }]}
                  onPress={() => { setTitheRecurring(true); Haptics.selectionAsync(); }}
                >
                  <Text style={[styles.cadenceBtnTxt, { color: titheRecurring ? colors.primary : colors.textSecondary }]}>🔄 Recurring (Monthly)</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.cadenceBtn, { borderColor: !titheRecurring ? '#F57F17' : colors.border, backgroundColor: !titheRecurring ? (isDark ? '#332404' : '#FFF8E1') : 'transparent' }]}
                  onPress={() => { setTitheRecurring(false); Haptics.selectionAsync(); }}
                >
                  <Text style={[styles.cadenceBtnTxt, { color: !titheRecurring ? '#F57F17' : colors.textSecondary }]}>⚡ Just One-Time</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>

        {/* 2. EMERGENCY FUND */}
        <View style={[styles.deductionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.rowBetween}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={[styles.deductionLabel, { color: colors.text }]}>🚨 Emergency Fund</Text>
              <View style={[styles.cadencePill, { backgroundColor: emergencyRecurring ? (isDark ? '#1C3124' : '#E8F5E9') : (isDark ? '#332404' : '#FFF8E1') }]}>
                <Text style={[styles.cadencePillTxt, { color: emergencyRecurring ? '#2D8A4E' : '#F57F17' }]}>
                  {emergencyRecurring ? '🔄 Recurring' : '⚡ One-Time'}
                </Text>
              </View>
            </View>
            <Switch 
              value={emergencyOn} 
              onValueChange={v => { setEmergencyOn(v); Haptics.selectionAsync(); }}
              trackColor={{ false: colors.border, true: colors.primary }}
            />
          </View>
          {emergencyOn && (
            <View style={{ marginTop: 12 }}>
              <View style={styles.amountInputRow}>
                <Text style={[styles.inputPrefix, { color: colors.textSecondary }]}>Amount: GH₵</Text>
                <TextInput 
                  style={[styles.amountInputBox, { backgroundColor: colors.inputBackground, color: colors.text, borderColor: colors.border }]} 
                  value={String(emergencyAmount || '')} 
                  onChangeText={v => setEmergencyAmount(Number(v) || 0)} 
                  keyboardType="numeric" 
                  placeholder="0.00"
                  placeholderTextColor={colors.textTertiary}
                />
                <Text style={[styles.deducedBadge, { color: colors.primary }]}>
                  ({allowance > 0 ? ((emergencyAmount / allowance) * 100).toFixed(1) : 0}% of total)
                </Text>
              </View>

              <View style={styles.cadenceRow}>
                <TouchableOpacity 
                  style={[styles.cadenceBtn, { borderColor: emergencyRecurring ? colors.primary : colors.border, backgroundColor: emergencyRecurring ? (isDark ? '#1C3124' : '#E8F5E9') : 'transparent' }]}
                  onPress={() => { setEmergencyRecurring(true); Haptics.selectionAsync(); }}
                >
                  <Text style={[styles.cadenceBtnTxt, { color: emergencyRecurring ? colors.primary : colors.textSecondary }]}>🔄 Recurring (Monthly)</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.cadenceBtn, { borderColor: !emergencyRecurring ? '#F57F17' : colors.border, backgroundColor: !emergencyRecurring ? (isDark ? '#332404' : '#FFF8E1') : 'transparent' }]}
                  onPress={() => { setEmergencyRecurring(false); Haptics.selectionAsync(); }}
                >
                  <Text style={[styles.cadenceBtnTxt, { color: !emergencyRecurring ? '#F57F17' : colors.textSecondary }]}>⚡ Just One-Time</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>

        {/* 3. INVESTMENT / SUSU */}
        <View style={[styles.deductionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.rowBetween}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={[styles.deductionLabel, { color: colors.text }]}>📈 Investment / Susu</Text>
              <View style={[styles.cadencePill, { backgroundColor: investRecurring ? (isDark ? '#1C3124' : '#E8F5E9') : (isDark ? '#332404' : '#FFF8E1') }]}>
                <Text style={[styles.cadencePillTxt, { color: investRecurring ? '#2D8A4E' : '#F57F17' }]}>
                  {investRecurring ? '🔄 Recurring' : '⚡ One-Time'}
                </Text>
              </View>
            </View>
            <Switch 
              value={investOn} 
              onValueChange={v => { setInvestOn(v); Haptics.selectionAsync(); }}
              trackColor={{ false: colors.border, true: colors.primary }}
            />
          </View>
          {investOn && (
            <View style={{ marginTop: 12 }}>
              <View style={styles.amountInputRow}>
                <Text style={[styles.inputPrefix, { color: colors.textSecondary }]}>Amount: GH₵</Text>
                <TextInput 
                  style={[styles.amountInputBox, { backgroundColor: colors.inputBackground, color: colors.text, borderColor: colors.border }]} 
                  value={String(investAmount || '')} 
                  onChangeText={v => setInvestAmount(Number(v) || 0)} 
                  keyboardType="numeric" 
                  placeholder="0.00"
                  placeholderTextColor={colors.textTertiary}
                />
                <Text style={[styles.deducedBadge, { color: colors.primary }]}>
                  ({allowance > 0 ? ((investAmount / allowance) * 100).toFixed(1) : 0}% of total)
                </Text>
              </View>

              <View style={styles.cadenceRow}>
                <TouchableOpacity 
                  style={[styles.cadenceBtn, { borderColor: investRecurring ? colors.primary : colors.border, backgroundColor: investRecurring ? (isDark ? '#1C3124' : '#E8F5E9') : 'transparent' }]}
                  onPress={() => { setInvestRecurring(true); Haptics.selectionAsync(); }}
                >
                  <Text style={[styles.cadenceBtnTxt, { color: investRecurring ? colors.primary : colors.textSecondary }]}>🔄 Recurring (Monthly)</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.cadenceBtn, { borderColor: !investRecurring ? '#F57F17' : colors.border, backgroundColor: !investRecurring ? (isDark ? '#332404' : '#FFF8E1') : 'transparent' }]}
                  onPress={() => { setInvestRecurring(false); Haptics.selectionAsync(); }}
                >
                  <Text style={[styles.cadenceBtnTxt, { color: !investRecurring ? '#F57F17' : colors.textSecondary }]}>⚡ Just One-Time</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>

        {/* 4. DEBT REPAYMENT */}
        <View style={[styles.deductionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.rowBetween}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={[styles.deductionLabel, { color: colors.text }]}>💸 Debt Repayment</Text>
              <View style={[styles.cadencePill, { backgroundColor: debtRecurring ? (isDark ? '#1C3124' : '#E8F5E9') : (isDark ? '#332404' : '#FFF8E1') }]}>
                <Text style={[styles.cadencePillTxt, { color: debtRecurring ? '#2D8A4E' : '#F57F17' }]}>
                  {debtRecurring ? '🔄 Recurring' : '⚡ One-Time'}
                </Text>
              </View>
            </View>
            <Switch 
              value={hasDebt} 
              onValueChange={v => { setHasDebt(v); Haptics.selectionAsync(); }}
              trackColor={{ false: colors.border, true: colors.primary }}
            />
          </View>
          {hasDebt && (
            <View style={{ marginTop: 12 }}>
              <View style={styles.amountInputRow}>
                <Text style={[styles.inputPrefix, { color: colors.textSecondary }]}>Amount: GH₵</Text>
                <TextInput 
                  style={[styles.amountInputBox, { backgroundColor: colors.inputBackground, color: colors.text, borderColor: colors.border }]} 
                  value={String(debtAmount || '')} 
                  onChangeText={v => setDebtAmount(Number(v) || 0)} 
                  keyboardType="numeric" 
                  placeholder="0.00"
                  placeholderTextColor={colors.textTertiary}
                />
                <Text style={[styles.deducedBadge, { color: colors.primary }]}>
                  ({allowance > 0 ? ((debtAmount / allowance) * 100).toFixed(1) : 0}% of total)
                </Text>
              </View>

              <View style={styles.cadenceRow}>
                <TouchableOpacity 
                  style={[styles.cadenceBtn, { borderColor: debtRecurring ? colors.primary : colors.border, backgroundColor: debtRecurring ? (isDark ? '#1C3124' : '#E8F5E9') : 'transparent' }]}
                  onPress={() => { setDebtRecurring(true); Haptics.selectionAsync(); }}
                >
                  <Text style={[styles.cadenceBtnTxt, { color: debtRecurring ? colors.primary : colors.textSecondary }]}>🔄 Recurring (Monthly)</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.cadenceBtn, { borderColor: !debtRecurring ? '#F57F17' : colors.border, backgroundColor: !debtRecurring ? (isDark ? '#332404' : '#FFF8E1') : 'transparent' }]}
                  onPress={() => { setDebtRecurring(false); Haptics.selectionAsync(); }}
                >
                  <Text style={[styles.cadenceBtnTxt, { color: !debtRecurring ? '#F57F17' : colors.textSecondary }]}>⚡ Just One-Time</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>

        {/* 5. CUSTOM USER DEDUCTIBLES (Hostel, Handouts, Course, Susu, etc.) */}
        {customDeductibles.map(item => (
          <View key={item.id} style={[styles.deductionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.rowBetween}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                <Text style={[styles.deductionLabel, { color: colors.text }]} numberOfLines={1}>🏷️ {item.name}</Text>
                <View style={[styles.cadencePill, { backgroundColor: item.isRecurring ? (isDark ? '#1C3124' : '#E8F5E9') : (isDark ? '#332404' : '#FFF8E1') }]}>
                  <Text style={[styles.cadencePillTxt, { color: item.isRecurring ? '#2D8A4E' : '#F57F17' }]}>
                    {item.isRecurring ? '🔄 Recurring' : '⚡ One-Time'}
                  </Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => handleRemoveCustomDeductible(item.id)} style={{ padding: 4 }}>
                <Ionicons name="trash-outline" size={20} color="#F44336" />
              </TouchableOpacity>
            </View>

            <View style={{ marginTop: 12 }}>
              <View style={styles.amountInputRow}>
                <Text style={[styles.inputPrefix, { color: colors.textSecondary }]}>Amount: GH₵</Text>
                <TextInput 
                  style={[styles.amountInputBox, { backgroundColor: colors.inputBackground, color: colors.text, borderColor: colors.border }]} 
                  value={String(item.amount || '')} 
                  onChangeText={v => {
                    const newAmt = Number(v) || 0;
                    setCustomDeductibles(customDeductibles.map(d => d.id === item.id ? { ...d, amount: newAmt } : d));
                  }} 
                  keyboardType="numeric" 
                  placeholder="0.00"
                />
                <Text style={[styles.deducedBadge, { color: colors.primary }]}>
                  ({allowance > 0 ? ((item.amount / allowance) * 100).toFixed(1) : 0}% of total)
                </Text>
              </View>

              <View style={styles.cadenceRow}>
                <TouchableOpacity 
                  style={[styles.cadenceBtn, { borderColor: item.isRecurring ? colors.primary : colors.border, backgroundColor: item.isRecurring ? (isDark ? '#1C3124' : '#E8F5E9') : 'transparent' }]}
                  onPress={() => {
                    setCustomDeductibles(customDeductibles.map(d => d.id === item.id ? { ...d, isRecurring: true } : d));
                    Haptics.selectionAsync();
                  }}
                >
                  <Text style={[styles.cadenceBtnTxt, { color: item.isRecurring ? colors.primary : colors.textSecondary }]}>🔄 Recurring (Monthly)</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.cadenceBtn, { borderColor: !item.isRecurring ? '#F57F17' : colors.border, backgroundColor: !item.isRecurring ? (isDark ? '#332404' : '#FFF8E1') : 'transparent' }]}
                  onPress={() => {
                    setCustomDeductibles(customDeductibles.map(d => d.id === item.id ? { ...d, isRecurring: false } : d));
                    Haptics.selectionAsync();
                  }}
                >
                  <Text style={[styles.cadenceBtnTxt, { color: !item.isRecurring ? '#F57F17' : colors.textSecondary }]}>⚡ Just One-Time</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ))}

        {/* ADD CUSTOM DEDUCTIBLE FORM / BUTTON */}
        {showAddCustomModal ? (
          <View style={[styles.addCustomCard, { backgroundColor: isDark ? colors.card : '#F9F9FB', borderColor: colors.primary }]}>
            <Text style={[styles.addCustomTitle, { color: colors.text }]}>Add Custom Deductible ✍️</Text>
            <TextInput 
              style={[styles.customFieldInput, { backgroundColor: colors.inputBackground, color: colors.text, borderColor: colors.border }]}
              placeholder="e.g. Hostel Rent, Course Material, Susu"
              placeholderTextColor={colors.textTertiary}
              value={customNameInput}
              onChangeText={setCustomNameInput}
            />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 }}>
              <TextInput 
                style={[styles.customFieldInput, { flex: 1, backgroundColor: colors.inputBackground, color: colors.text, borderColor: colors.border }]}
                placeholder="Amount (GH₵)"
                placeholderTextColor={colors.textTertiary}
                keyboardType="numeric"
                value={customAmountInput}
                onChangeText={setCustomAmountInput}
              />
            </View>

            <View style={styles.cadenceRow}>
              <TouchableOpacity 
                style={[styles.cadenceBtn, { borderColor: customIsRecurring ? colors.primary : colors.border, backgroundColor: customIsRecurring ? (isDark ? '#1C3124' : '#E8F5E9') : 'transparent' }]}
                onPress={() => setCustomIsRecurring(true)}
              >
                <Text style={[styles.cadenceBtnTxt, { color: customIsRecurring ? colors.primary : colors.textSecondary }]}>🔄 Recurring (Monthly)</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.cadenceBtn, { borderColor: !customIsRecurring ? '#F57F17' : colors.border, backgroundColor: !customIsRecurring ? (isDark ? '#332404' : '#FFF8E1') : 'transparent' }]}
                onPress={() => setCustomIsRecurring(false)}
              >
                <Text style={[styles.cadenceBtnTxt, { color: !customIsRecurring ? '#F57F17' : colors.textSecondary }]}>⚡ Just One-Time</Text>
              </TouchableOpacity>
            </View>

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
              <TouchableOpacity 
                style={[styles.cancelBtn, { borderColor: colors.border }]}
                onPress={() => setShowAddCustomModal(false)}
              >
                <Text style={{ color: colors.textSecondary, fontWeight: '700' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.confirmAddBtn, { backgroundColor: colors.primary }]}
                onPress={handleAddCustomDeductible}
              >
                <Text style={{ color: '#FFF', fontWeight: '800' }}>Save Deductible</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity 
            style={[styles.addDeductibleBtn, { borderColor: colors.primary, backgroundColor: isDark ? '#1C3124' : '#E8F5E9' }]}
            onPress={() => { setShowAddCustomModal(true); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
          >
            <Ionicons name="add-circle" size={20} color={colors.primary} />
            <Text style={[styles.addDeductibleTxt, { color: colors.primary }]}>+ Add Custom Deductible</Text>
          </TouchableOpacity>
        )}

        {/* DEDUCTIONS & LIVING MONEY SUMMARY */}
        <View style={[styles.remainingBox, { backgroundColor: isDark ? colors.gray100 : '#FFF3E0', borderColor: isDark ? colors.border : '#FFE0B2', borderWidth: 1 }]}>
          <Text style={[styles.remainingText, { color: isDark ? colors.secondary : '#F57C00' }]}>
            Total Deductions: {formatCurrency(totalDeductions)}
          </Text>
          <Text style={[styles.remainingAmount, { color: isDark ? colors.secondary : '#E65100' }]}>
            {formatCurrency(livingMoney)}
          </Text>
          <Text style={{ color: colors.textSecondary, marginTop: 4, fontWeight: '600' }}>
            Remaining for Living ({livingPct.toFixed(1)}% of allowance)
          </Text>
          {livingMoney < 0 && (
            <Text style={{ color: '#F44336', marginTop: 8, fontWeight: '700' }}>
              ⚠️ Your deductions exceed your total allowance by {formatCurrency(Math.abs(livingMoney))}!
            </Text>
          )}
        </View>
      </View>
    );
  };

  const renderSlider = (key: keyof typeof splits, emoji: string, name: string) => (
    <View key={key} style={[styles.sliderBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.rowBetween}>
        <Text style={[styles.sliderLabel, { color: colors.text }]}>{emoji} {name}</Text>
        <Text style={[styles.sliderPercent, { color: colors.textTertiary }]}>{((splits[key] / livingMoney) * 100).toFixed(0)}%</Text>
      </View>
      
      <View style={[styles.stepperControl, { backgroundColor: colors.inputBackground }]}>
        <TouchableOpacity 
          style={[styles.stepperBtn, { backgroundColor: colors.card }]}
          onPress={() => { setSplits({...splits, [key]: Math.max(0, splits[key] - 10)}); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
        >
          <Ionicons name="remove" size={24} color={colors.primary} />
        </TouchableOpacity>
        
        <TextInput 
          style={[styles.sliderValueInput, { color: colors.text }]}
          value={String(Math.round(splits[key]))}
          onChangeText={v => setSplits({...splits, [key]: Number(v) || 0})}
          keyboardType="numeric"
        />

        <TouchableOpacity 
          style={[styles.stepperBtn, { backgroundColor: colors.card }]}
          onPress={() => { setSplits({...splits, [key]: Math.min(livingMoney, splits[key] + 10)}); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
        >
          <Ionicons name="add" size={24} color={colors.primary} />
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepBlock}>
      <Text style={styles.emoji}>⚖️</Text>
      <Text style={[styles.title, { color: colors.text }]}>Living Money Split</Text>
      <View style={[styles.balanceBox, { backgroundColor: Math.abs(diff) < 1 ? (isDark ? 'rgba(76, 175, 80, 0.15)' : '#E8F5E9') : (isDark ? 'rgba(244, 67, 54, 0.15)' : '#FFEBEE') }]}>
        <Text style={[styles.balanceText, { color: Math.abs(diff) < 1 ? colors.primary : '#F44336' }]}>
          {Math.abs(diff) < 1 ? "Perfectly Balanced ⚖️" : `${diff > 0 ? formatCurrency(diff) + ' unassigned' : formatCurrency(Math.abs(diff)) + ' over budget'}`}
        </Text>
      </View>

      {renderSlider('food', '🍚', 'Food')}
      {renderSlider('transport', '🚌', 'Transport')}
      {renderSlider('data', '📱', 'Data')}
      {renderSlider('academic', '📚', 'Academic')}
      {renderSlider('personal', '💇', 'Personal')}
      {renderSlider('buffer', '🛡️', 'Buffer / Misc')}

      <TouchableOpacity 
        style={styles.resetBtn} 
        onPress={() => {
          setSplits({
            food: computedSplit.food, transport: computedSplit.transport,
            data: computedSplit.data, academic: computedSplit.academic,
            personal: computedSplit.personal, buffer: computedSplit.buffer
          });
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        }}>
        <Text style={[styles.resetBtnText, { color: colors.primary }]}>Reset to Recommended</Text>
      </TouchableOpacity>
    </View>
  );

  const renderStep4 = () => {
    const pieData = [
      { name: 'Food', amount: splits.food, color: '#4CAF50', legendFontColor: colors.text },
      { name: 'Transport', amount: splits.transport, color: '#2196F3', legendFontColor: colors.text },
      { name: 'Data', amount: splits.data, color: '#9C27B0', legendFontColor: colors.text },
      { name: 'Academic', amount: splits.academic, color: '#FF9800', legendFontColor: colors.text },
      { name: 'Personal', amount: splits.personal, color: '#E91E63', legendFontColor: colors.text },
      { name: 'Buffer', amount: splits.buffer, color: '#607D8B', legendFontColor: colors.text },
    ].filter(d => d.amount > 0);

    const activeDays = getDaysRemainingInMonth(new Date());

    return (
      <View style={styles.stepBlock}>
        <Text style={styles.emoji}>✅</Text>
        <Text style={[styles.title, { color: colors.text }]}>Your Budget Summary</Text>

        <PieChart
          data={pieData}
          width={screenWidth - 48}
          height={220}
          chartConfig={{ color: () => colors.text }}
          accessor="amount"
          backgroundColor="transparent"
          paddingLeft="15"
          absolute
        />

        <View style={styles.summaryGrid}>
          <View style={[styles.summaryBox, { backgroundColor: colors.inputBackground }]}>
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Daily Budget</Text>
            <Text style={[styles.summaryHero, { color: colors.text }]}>{formatCurrency(livingMoney / activeDays)}</Text>
          </View>
          <View style={[styles.summaryBox, { backgroundColor: colors.inputBackground }]}>
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Weekly Budget</Text>
            <Text style={[styles.summaryHero, { color: colors.text }]}>{formatCurrency(livingMoney / 4)}</Text>
          </View>
        </View>

        <View style={[styles.detailList, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {pieData.map((d, i) => (
            <View key={i} style={[styles.detailRow, { borderBottomColor: colors.border }]}>
              <View style={[styles.colorDot, { backgroundColor: d.color }]} />
              <Text style={[styles.detailName, { color: colors.textSecondary }]}>{d.name}</Text>
              <Text style={[styles.detailAmount, { color: colors.text }]}>{formatCurrency(d.amount)}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={handleBack} style={styles.backBtn} disabled={step === 1}>
          <Ionicons name="arrow-back" size={24} color={step === 1 ? colors.border : colors.text} />
        </TouchableOpacity>
        <Text style={[styles.stepTxt, { color: colors.textSecondary }]}>Step {step} of 4</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
        {step === 4 && renderStep4()}
      </ScrollView>

      <View style={[styles.footer, { borderTopColor: colors.border, backgroundColor: colors.background }]}>
        {step < 4 ? (
          <TouchableOpacity 
            style={[styles.primaryBtn, { backgroundColor: colors.primary }]} 
            onPress={handleNext}
            activeOpacity={0.8}
          >
            <Text style={styles.primaryBtnTxt}>Next Step</Text>
            <Ionicons name="arrow-forward" size={20} color="#FFF" style={{ marginLeft: 8 }} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity 
            style={[styles.primaryBtn, { backgroundColor: colors.primary }, saving && {opacity: 0.7}]} 
            onPress={handleSave} 
            disabled={saving}
            activeOpacity={0.8}
          >
            {saving ? <ActivityIndicator color="#FFF" /> : (
              <>
                <Text style={styles.primaryBtnTxt}>Save Budget</Text>
                <Ionicons name="checkmark-circle" size={20} color="#FFF" style={{ marginLeft: 8 }} />
              </>
            )}
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1 },
  backBtn: { padding: 8 },
  stepTxt: { fontSize: 14, fontWeight: '700', letterSpacing: 0.5 },
  scroll: { padding: 24, paddingBottom: 120 },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 24, borderTopWidth: 1 },
  primaryBtn: { borderRadius: 18, height: 60, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4 },
  primaryBtnTxt: { color: '#FFF', fontSize: 18, fontWeight: '800' },
  
  stepBlock: { alignItems: 'center', width: '100%' },
  emoji: { fontSize: 64, marginBottom: 16 },
  title: { fontSize: 28, fontWeight: '900', marginBottom: 8, textAlign: 'center' },
  subtitle: { fontSize: 15, marginBottom: 32, textAlign: 'center', lineHeight: 22 },
  
  inputCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 24, paddingHorizontal: 24, paddingVertical: 12, width: '100%', marginBottom: 24 },
  currencyPrefix: { fontSize: 32, fontWeight: '900', marginRight: 10 },
  heroInput: { fontSize: 44, fontWeight: '900', flex: 1 },
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 40, justifyContent: 'center' },
  presetBtn: { borderWidth: 2, borderRadius: 16, paddingHorizontal: 20, paddingVertical: 12 },
  presetText: { fontSize: 16, fontWeight: '700' },
  inputGroup: { width: '100%' },
  label: { fontSize: 14, fontWeight: '700', marginBottom: 10, marginLeft: 4 },
  standardInput: { width: '100%', height: 56, borderWidth: 1, borderRadius: 16, paddingHorizontal: 20, fontSize: 18, fontWeight: '600' },
  
  deductionCard: { width: '100%', borderRadius: 20, padding: 20, marginBottom: 16, borderWidth: 1 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  deductionLabel: { fontSize: 16, fontWeight: '800' },
  cadencePill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  cadencePillTxt: { fontSize: 11, fontWeight: '700' },
  amountInputRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  inputPrefix: { fontSize: 14, fontWeight: '700' },
  amountInputBox: { borderWidth: 1, borderRadius: 10, width: 90, height: 42, textAlign: 'center', fontSize: 16, fontWeight: '700', paddingHorizontal: 6 },
  deducedBadge: { fontSize: 13, fontWeight: '700' },
  cadenceRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  cadenceBtn: { flex: 1, paddingVertical: 8, paddingHorizontal: 6, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  cadenceBtnTxt: { fontSize: 11, fontWeight: '700' },
  addDeductibleBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', width: '100%', padding: 14, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', marginTop: 10, gap: 8 },
  addDeductibleTxt: { fontSize: 15, fontWeight: '800' },
  addCustomCard: { width: '100%', borderRadius: 20, padding: 18, borderWidth: 1.5, marginTop: 12 },
  addCustomTitle: { fontSize: 16, fontWeight: '800', marginBottom: 12 },
  customFieldInput: { width: '100%', height: 46, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, fontSize: 15, fontWeight: '600' },
  cancelBtn: { flex: 1, height: 44, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  confirmAddBtn: { flex: 1, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  percentControl: { flexDirection: 'row', alignItems: 'center', marginTop: 16, gap: 10 },
  percentInput: { borderWidth: 1, borderRadius: 10, width: 64, height: 44, textAlign: 'center', fontSize: 16, fontWeight: '700' },
  remainingBox: { marginTop: 24, padding: 24, borderRadius: 24, width: '100%', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  remainingText: { fontSize: 14, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
  remainingAmount: { fontSize: 36, fontWeight: '900', marginTop: 8 },

  sliderBox: { width: '100%', padding: 20, borderRadius: 20, marginBottom: 16, borderWidth: 1 },
  sliderLabel: { fontSize: 17, fontWeight: '800' },
  sliderPercent: { fontSize: 14, fontWeight: '700' },
  stepperControl: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16, borderRadius: 14, padding: 6 },
  stepperBtn: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 },
  sliderValueInput: { flex: 1, textAlign: 'center', fontSize: 20, fontWeight: '900' },
  balanceBox: { width: '100%', padding: 16, borderRadius: 16, marginBottom: 24, alignItems: 'center' },
  balanceText: { fontWeight: '800', fontSize: 16 },
  resetBtn: { marginTop: 8, padding: 16 },
  resetBtnText: { fontWeight: '800', textAlign: 'center', fontSize: 16 },

  summaryGrid: { flexDirection: 'row', gap: 16, width: '100%', marginBottom: 32 },
  summaryBox: { flex: 1, padding: 20, borderRadius: 20, alignItems: 'center' },
  summaryLabel: { fontSize: 12, fontWeight: '700', marginBottom: 8, textTransform: 'uppercase' },
  summaryHero: { fontSize: 24, fontWeight: '900' },
  detailList: { width: '100%', borderRadius: 24, padding: 20, borderWidth: 1 },
  detailRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1 },
  colorDot: { width: 14, height: 14, borderRadius: 7, marginRight: 14 },
  detailName: { flex: 1, fontSize: 16, fontWeight: '600' },
  detailAmount: { fontSize: 18, fontWeight: '800' }
});
