import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Modal, KeyboardAvoidingView, Platform, Alert, StatusBar
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { projectGrowth } from '../../utils/portfolioAnalyzer';
import { usePortfolioStore } from '../../store/portfolioStore';
import { useTheme } from '../../context/ThemeContext';
import { formatCurrency, formatNumber } from '../../utils/formatters';

const fmt = (n: number | null | undefined) => formatNumber(n || 0);

// Simple custom stepper to replace third-party sliders
function Stepper({ label, value, min, max, step, onValueChange, suffix = '' }: any) {
  const { colors, isDark } = useTheme();
  
  const handleDec = () => { 
    if (value > min) { 
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); 
      onValueChange(Math.max(min, value - step)); 
    } 
  };
  const handleInc = () => { 
    if (value < max) { 
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); 
      onValueChange(Math.min(max, value + step)); 
    } 
  };

  return (
    <View style={styles.stepperWrap}>
      <Text style={[styles.stepperLabel, { color: colors.textSecondary }]}>{label}</Text>
      <View style={[styles.stepperControls, { backgroundColor: isDark ? colors.gray100 : '#FAFAFA', borderColor: colors.border }]}>
        <TouchableOpacity 
          style={[styles.stepBtn, { backgroundColor: colors.card }, value <= min && { opacity: 0.3 }]} 
          onPress={handleDec} 
          disabled={value <= min}
        >
          <Ionicons name="remove" size={24} color={colors.primary} />
        </TouchableOpacity>
        
        <View style={styles.stepValBox}>
          <Text style={[styles.stepValTxt, { color: colors.text }]}>{value}{suffix}</Text>
        </View>

        <TouchableOpacity 
          style={[styles.stepBtn, { backgroundColor: colors.card }, value >= max && { opacity: 0.3 }]} 
          onPress={handleInc} 
          disabled={value >= max}
        >
          <Ionicons name="add" size={24} color={colors.primary} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function InvestmentSimulator({ navigation }: any) {
  const { colors, isDark } = useTheme();
  const { items } = usePortfolioStore();

  const [amount, setAmount] = useState(1000);
  const [months, setMonths] = useState(12);

  const initialVehicles = React.useMemo(() => {
    const userVehicles = items
      .filter(i => i.status === 'active')
      .map((i, idx) => ({
        id: `user_${i.id}`,
        label: `My ${i.name}`,
        rate: i.expectedRate,
        color: ['#00897B', '#8E24AA', '#F4511E', '#3949AB'][idx % 4],
      }));

    return [
      ...userVehicles,
      { id: 'tbill', label: 'T-Bill', rate: 28, color: '#2D8A4E' },
      { id: 'momo', label: 'MoMo', rate: 20, color: '#FFD54F' },
      { id: 'business', label: 'Business', rate: 40, color: '#FF7043' },
      { id: 'gh_stocks', label: 'GH Stocks', rate: 15, color: '#1976D2' },
      { id: 'us_stocks', label: 'US Stocks', rate: 10, color: '#3F51B5' },
      { id: 'mfund', label: 'MFund', rate: 25, color: '#9C27B0' },
      { id: 'epack', label: 'Epack', rate: 22, color: '#E91E63' },
      { id: 'arkfund', label: 'ArkFund', rate: 18, color: '#00BCD4' },
      { id: 'bfund', label: 'BFund', rate: 16, color: '#009688' },
      { id: 'edifund', label: 'EdIFund', rate: 15, color: '#795548' },
    ];
  }, [items]);

  const [vehicles, setVehicles] = useState(initialVehicles);

  useEffect(() => {
    setVehicles(initialVehicles);
  }, [items.length]);

  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRate, setNewRate] = useState('');

  const handleAdd = () => {
    if (!newName || !newRate) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setVehicles([...vehicles, {
      id: `custom_${Date.now()}`,
      label: newName,
      rate: parseFloat(newRate),
      color: colors.primary
    }]);
    setNewName(''); setNewRate(''); setShowAdd(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleRemove = (id: string) => {
    if (vehicles.length <= 1) {
      Alert.alert("Wait!", "You must leave at least one investment option to compare.");
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setVehicles(vehicles.filter(v => v.id !== id));
  };

  const projections = vehicles.map(v => {
    const growthArray = projectGrowth(amount, v.rate, months);
    return { ...v, finalValue: growthArray[growthArray.length - 1] };
  });

  const maxVal = Math.max(...projections.map(p => p.finalValue));

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? colors.background : '#F3E5F5' }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            navigation.goBack();
          }} 
          style={[styles.backCircle, { backgroundColor: colors.card }]}
        >
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>What If?</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        
        <Text style={[styles.subtitle, { color: colors.text }]}>Investment Simulator</Text>
        <Text style={[styles.desc, { color: isDark ? colors.textSecondary : '#6A1B9A' }]}>Adjust the values below to see how compound interest works with current Ghanaian rates over time.</Text>

        {/* CONTROLS */}
        <View style={[styles.controlsCard, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: isDark ? 1 : 0 }]}>
          <Stepper label="Initial Investment (GH₵)" value={amount} min={100} max={10000} step={100} onValueChange={setAmount} />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <Stepper label="Duration (Months)" value={months} min={3} max={60} step={3} onValueChange={setMonths} suffix=" mo" />
        </View>

        {/* RESULTS CHART */}
        <View style={[styles.resultsCard, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: isDark ? 1 : 0 }]}>
          <Text style={[styles.resTitle, { color: colors.text }]}>Projected Value in {months} months</Text>
          
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chartArea}>
            {projections.map(v => (
              <View key={v.id} style={styles.barCol}>
                <TouchableOpacity style={[styles.removeBtn, { backgroundColor: isDark ? colors.gray100 : '#FFEBEE' }]} onPress={() => handleRemove(v.id)}>
                  <Ionicons name="close" size={14} color="#D32F2F" />
                </TouchableOpacity>
                <Text style={[styles.barVal, { color: colors.textSecondary }]} numberOfLines={1}>₵{fmt(v.finalValue)}</Text>
                <View style={[styles.bar, { height: Math.max(10, (v.finalValue / maxVal) * 150), backgroundColor: v.color }]} />
                <Text style={[styles.barLabel, { color: colors.text }]} numberOfLines={1}>{v.label}</Text>
                <Text style={[styles.barRate, { color: colors.textTertiary }]}>{v.rate}%</Text>
              </View>
            ))}
          </ScrollView>
          
          <TouchableOpacity 
            style={[styles.addOptionBtn, { backgroundColor: isDark ? colors.gray100 : '#F3E5F5' }]} 
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowAdd(true);
            }}
          >
            <Text style={[styles.addOptionTxt, { color: colors.primary }]}>+ Add Custom Option</Text>
          </TouchableOpacity>
        </View>

        {/* INSIGHTS */}
        <View style={[styles.insightBox, { backgroundColor: isDark ? 'rgba(156, 39, 176, 0.1)' : '#E1BEE7' }]}>
          <Text style={styles.insightEmoji}>💡</Text>
          <Text style={[styles.insightTxt, { color: isDark ? '#E1BEE7' : '#4A148C' }]}>
            By investing GH₵{fmt(amount)} in T-Bills for {months} months, you earn a purely passive profit of GH₵{fmt(projections.find(p => p.id === 'tbill')?.finalValue! - amount)}. High risk vehicles like Business or Epack have higher ceilings, but no guaranteed returns!
          </Text>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* ADD CUSTOM MODAL */}
      <Modal visible={showAdd} animationType="slide" transparent>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalOverlay}>
          <View style={[styles.addCard, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.addTitle, { color: colors.text }]}>Add Simulator Option</Text>
              <TouchableOpacity onPress={() => setShowAdd(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={24} color={colors.textTertiary} />
              </TouchableOpacity>
            </View>
            
            <Text style={[styles.label, { color: colors.textSecondary }]}>Investment Name</Text>
            <TextInput 
              style={[styles.input, { backgroundColor: isDark ? colors.gray100 : '#FAFAFA', borderColor: colors.border, color: colors.text }]} 
              placeholder="e.g. Real Estate" 
              placeholderTextColor={colors.textTertiary}
              value={newName} 
              onChangeText={setNewName} 
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>Expected Interest Rate (% / year)</Text>
            <TextInput 
              style={[styles.input, { backgroundColor: isDark ? colors.gray100 : '#FAFAFA', borderColor: colors.border, color: colors.text }]} 
              placeholder="e.g. 12" 
              placeholderTextColor={colors.textTertiary}
              keyboardType="numeric" 
              value={newRate} 
              onChangeText={setNewRate} 
            />

            <View style={styles.btnRow}>
              <TouchableOpacity style={[styles.btnCancel, { backgroundColor: isDark ? colors.gray100 : '#F5F5F5' }]} onPress={() => setShowAdd(false)}>
                <Text style={[styles.btnCancelTxt, { color: colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btnSave, { backgroundColor: colors.primary }]} onPress={handleAdd}>
                <Text style={styles.btnSaveTxt}>Add Option</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 10, paddingBottom: 20 },
  backCircle: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2 },
  headerTitle: { fontSize: 18, fontWeight: '800' },

  scroll: { padding: 20 },
  subtitle: { fontSize: 28, fontWeight: '900', marginBottom: 8, letterSpacing: -0.5 },
  desc: { fontSize: 15, lineHeight: 22, marginBottom: 24, fontWeight: '500' },

  controlsCard: { borderRadius: 24, padding: 24, marginBottom: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 4 },
  
  stepperWrap: { marginVertical: 8 },
  stepperLabel: { fontSize: 12, fontWeight: '800', marginBottom: 12, letterSpacing: 0.5, textTransform: 'uppercase' },
  stepperControls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 18, padding: 6, borderWidth: 1 },
  stepBtn: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: {width:0, height:2}, shadowOpacity: 0.05, elevation: 1 },
  stepValBox: { flex: 1, alignItems: 'center' },
  stepValTxt: { fontSize: 20, fontWeight: '800' },
  divider: { height: 1, marginVertical: 20 },

  resultsCard: { borderRadius: 24, paddingVertical: 24, marginBottom: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 4 },
  resTitle: { fontSize: 14, fontWeight: '900', textAlign: 'center', marginBottom: 35, letterSpacing: 0.5, textTransform: 'uppercase' },
  
  chartArea: { flexDirection: 'row', alignItems: 'flex-end', height: 210, paddingHorizontal: 20, gap: 16 },
  barCol: { alignItems: 'center', width: 66 },
  removeBtn: { position: 'absolute', top: -35, right: 10, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: {width:0, height:2}, shadowOpacity: 0.1, elevation: 2 },
  barVal: { fontSize: 10, fontWeight: '800', marginBottom: 8 },
  bar: { width: 44, borderTopLeftRadius: 10, borderTopRightRadius: 10 },
  barLabel: { fontSize: 11, fontWeight: '800', marginTop: 12, width: '100%', textAlign: 'center' },
  barRate: { fontSize: 10, fontWeight: '800', marginTop: 2 },

  addOptionBtn: { marginHorizontal: 24, marginTop: 24, padding: 14, borderRadius: 16, alignItems: 'center' },
  addOptionTxt: { fontWeight: '900', fontSize: 14 },

  insightBox: { flexDirection: 'row', padding: 20, borderRadius: 20, gap: 12, borderWidth: 0 },
  insightEmoji: { fontSize: 24 },
  insightTxt: { flex: 1, fontSize: 13, lineHeight: 22, fontWeight: '600' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  addCard: { borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 24, paddingBottom: 40 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  addTitle: { fontSize: 20, fontWeight: '900' },
  closeBtn: { padding: 4 },
  label: { fontSize: 11, fontWeight: '900', marginBottom: 8, marginTop: 20, textTransform: 'uppercase', letterSpacing: 1 },
  input: { borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14, fontSize: 16, borderWidth: 1, fontWeight: '600' },
  btnRow: { flexDirection: 'row', gap: 12, marginTop: 32 },
  btnCancel: { flex: 1, paddingVertical: 18, borderRadius: 18, alignItems: 'center' },
  btnCancelTxt: { fontWeight: '800', fontSize: 15 },
  btnSave: { flex: 2, paddingVertical: 18, borderRadius: 18, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4 },
  btnSaveTxt: { color: '#FFF', fontWeight: '900', fontSize: 15 },
});
