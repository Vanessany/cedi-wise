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
  
  const [tithes, setTithes] = useState(user?.tithes || false);
  const [tithePercent, setTithePercent] = useState(user?.tithe_percentage || 10);
  const [emergencyOn, setEmergencyOn] = useState(true);
  const [emergencyPercent, setEmergencyPercent] = useState(5);
  const [investOn, setInvestOn] = useState(true);
  const [investPercent, setInvestPercent] = useState(5);
  const [hasDebt, setHasDebt] = useState(false);
  const [debtAmount, setDebtAmount] = useState(0);

  const [computedSplit, setComputedSplit] = useState(calculateMonthlyBudget({
    totalAllowance: allowance,
    tithes, tithePercentage: tithePercent, 
    hasDebt, debtAmount,
    emergencyPercentage: emergencyOn ? emergencyPercent : 0,
    investmentPercentage: investOn ? investPercent : 0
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
      tithes, tithePercentage: tithePercent, 
      hasDebt, debtAmount,
      emergencyPercentage: emergencyOn ? emergencyPercent : 0,
      investmentPercentage: investOn ? investPercent : 0
    });
    setComputedSplit(newSplit);
    setSplits({
      food: newSplit.food, transport: newSplit.transport,
      data: newSplit.data, academic: newSplit.academic,
      personal: newSplit.personal, buffer: newSplit.buffer
    });
  }, [allowance, tithes, tithePercent, emergencyOn, emergencyPercent, investOn, investPercent, hasDebt, debtAmount]);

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

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    try {
      await createNewMonthBudget(user.id, {
        totalAllowance: allowance,
        tithes, tithePercentage: tithePercent, hasDebt, debtAmount,
        emergencyPercentage: emergencyOn ? emergencyPercent : 0,
        investmentPercentage: investOn ? investPercent : 0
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

  const renderStep2 = () => (
    <View style={styles.stepBlock}>
      <Text style={styles.emoji}>🛡️</Text>
      <Text style={[styles.title, { color: colors.text }]}>Priority Deductions</Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Pay yourself (and God) first before living!</Text>

      <View style={[styles.deductionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.rowBetween}>
          <Text style={[styles.deductionLabel, { color: colors.text }]}>🙏 Tithe / Offering</Text>
          <Switch 
            value={tithes} 
            onValueChange={v => { setTithes(v); Haptics.selectionAsync(); }}
            trackColor={{ false: colors.border, true: colors.primary }}
          />
        </View>
        {tithes && (
          <View style={styles.percentControl}>
            <Text style={{ color: colors.textSecondary }}>Percentage:</Text>
            <TextInput 
              style={[styles.percentInput, { backgroundColor: colors.inputBackground, color: colors.text, borderColor: colors.border }]} 
              value={String(tithePercent)} 
              onChangeText={v => setTithePercent(Number(v) || 0)} 
              keyboardType="numeric" 
            />
            <Text style={{ color: colors.textSecondary }}>% = {formatCurrency(allowance * (tithePercent/100))}</Text>
          </View>
        )}
      </View>

      <View style={[styles.deductionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.rowBetween}>
          <Text style={[styles.deductionLabel, { color: colors.text }]}>🚨 Emergency Fund</Text>
          <Switch 
            value={emergencyOn} 
            onValueChange={v => { setEmergencyOn(v); Haptics.selectionAsync(); }}
            trackColor={{ false: colors.border, true: colors.primary }}
          />
        </View>
        {emergencyOn && (
          <View style={styles.percentControl}>
            <Text style={{ color: colors.textSecondary }}>Percentage:</Text>
            <TextInput 
              style={[styles.percentInput, { backgroundColor: colors.inputBackground, color: colors.text, borderColor: colors.border }]} 
              value={String(emergencyPercent)} 
              onChangeText={v => setEmergencyPercent(Number(v) || 0)} 
              keyboardType="numeric" 
            />
            <Text style={{ color: colors.textSecondary }}>% = {formatCurrency((allowance - computedSplit.tithe) * (emergencyPercent/100))}</Text>
          </View>
        )}
      </View>

      <View style={[styles.deductionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.rowBetween}>
          <Text style={[styles.deductionLabel, { color: colors.text }]}>📈 Investment</Text>
          <Switch 
            value={investOn} 
            onValueChange={v => { setInvestOn(v); Haptics.selectionAsync(); }}
            trackColor={{ false: colors.border, true: colors.primary }}
          />
        </View>
        {investOn && (
          <View style={styles.percentControl}>
            <Text style={{ color: colors.textSecondary }}>Percentage:</Text>
            <TextInput 
              style={[styles.percentInput, { backgroundColor: colors.inputBackground, color: colors.text, borderColor: colors.border }]} 
              value={String(investPercent)} 
              onChangeText={v => setInvestPercent(Number(v) || 0)} 
              keyboardType="numeric" 
            />
            <Text style={{ color: colors.textSecondary }}>% = {formatCurrency((allowance - computedSplit.tithe) * (investPercent/100))}</Text>
          </View>
        )}
      </View>

      <View style={[styles.remainingBox, { backgroundColor: isDark ? colors.gray100 : '#FFF3E0' }]}>
        <Text style={[styles.remainingText, { color: isDark ? colors.secondary : '#F57C00' }]}>Remaining Living Money</Text>
        <Text style={[styles.remainingAmount, { color: isDark ? colors.secondary : '#E65100' }]}>{formatCurrency(livingMoney)}</Text>
      </View>
    </View>
  );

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
