import React, { useState } from 'react';
import { 
  View, Text, StyleSheet, TouchableOpacity, 
  TextInput, ScrollView, Dimensions, KeyboardAvoidingView, Platform, Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { formatCurrency, NetWorthResult } from '../../utils/netWorthCalculator';
import * as Haptics from 'expo-haptics';
import { useNetWorthStore } from '../../store/netWorthStore';

const { width } = Dimensions.get('window');

export default function SnapshotEntryScreen({ route, navigation }: any) {
  const { initialData, userId } = route.params;
  const { takeSnapshot, loading } = useNetWorthStore();

  const [cash, setCash] = useState(initialData.totalCash.toString());
  const [investments, setInvestments] = useState(initialData.totalInvestments.toString());
  const [assets, setAssets] = useState(initialData.totalPhysicalAssets.toString());
  const [debts, setDebts] = useState(initialData.totalLiabilities.toString());

  const parsedCash = parseFloat(cash) || 0;
  const parsedInvest = parseFloat(investments) || 0;
  const parsedAssets = parseFloat(assets) || 0;
  const parsedDebts = parseFloat(debts) || 0;
  const totalAssets = parsedCash + parsedInvest + parsedAssets;
  const netWorth = totalAssets - parsedDebts;

  const handleSave = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const data: NetWorthResult = {
      totalCash: parsedCash,
      totalInvestments: parsedInvest,
      totalPhysicalAssets: parsedAssets,
      totalBusinessAssets: initialData.totalBusinessAssets,
      totalEmergencyFund: initialData.totalEmergencyFund,
      totalAssets: totalAssets,
      totalLiabilities: parsedDebts,
      netWorth: netWorth
    };

    try {
      await takeSnapshot(userId, data);
      const storeError = useNetWorthStore.getState().error;
      if (storeError) {
        Alert.alert('Snapshot Failed', storeError);
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert(
          "Snapshot Saved! 🎉",
          "Your wealth has been recorded. Once you have snapshots from different days, your growth chart will start showing your progress!",
          [{ text: "Awesome", onPress: () => navigation.goBack() }]
        );
      }
    } catch (e: any) {
      Alert.alert('Snapshot Error', e.message);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.closeBtn}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.title}>New Snapshot</Text>
        <View style={{ width: 24 }} />
      </View>

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <Text style={styles.description}>
            Verify or adjust your balances before saving today's financial snapshot.
          </Text>

          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>ESTIMATED NET WORTH</Text>
            <Text style={styles.summaryValue}>{formatCurrency(netWorth)}</Text>
          </View>

          <View style={styles.inputSection}>
            <View>
              <Text style={styles.label}>Liquid Cash</Text>
              <Text style={styles.helperText}>MoMo, Bank account, and cash in hand.</Text>
              <View style={styles.inputWrapper}>
                <Text style={styles.currency}>GH₵</Text>
                <TextInput
                  style={styles.input}
                  value={cash}
                  onChangeText={setCash}
                  keyboardType="numeric"
                  placeholder="0.00"
                />
              </View>
            </View>

            <View>
              <Text style={styles.label}>Investments</Text>
              <Text style={styles.helperText}>Stocks, Crypto, or money in savings apps.</Text>
              <View style={styles.inputWrapper}>
                <Text style={styles.currency}>GH₵</Text>
                <TextInput
                  style={styles.input}
                  value={investments}
                  onChangeText={setInvestments}
                  keyboardType="numeric"
                  placeholder="0.00"
                />
              </View>
            </View>

            <View>
              <Text style={styles.label}>Physical Assets</Text>
              <Text style={styles.helperText}>Value of your laptop, phone, or electronics.</Text>
              <View style={styles.inputWrapper}>
                <Text style={styles.currency}>GH₵</Text>
                <TextInput
                  style={styles.input}
                  value={assets}
                  onChangeText={setAssets}
                  keyboardType="numeric"
                  placeholder="0.00"
                />
              </View>
            </View>

            <View>
              <Text style={styles.label}>Total Debts</Text>
              <Text style={styles.helperText}>Money you owe to friends, family, or shops.</Text>
              <View style={[styles.inputWrapper, { borderColor: '#FFCDD2' }]}>
                <Text style={[styles.currency, { color: '#D32F2F' }]}>GH₵</Text>
                <TextInput
                  style={[styles.input, { color: '#D32F2F' }]}
                  value={debts}
                  onChangeText={setDebts}
                  keyboardType="numeric"
                  placeholder="0.00"
                />
              </View>
            </View>
          </View>

          <View style={{ height: 100 }} />
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity 
            style={[styles.saveBtn, loading && styles.disabledBtn]} 
            onPress={handleSave}
            disabled={loading}
          >
            <Text style={styles.saveBtnText}>
              {loading ? 'Saving Snapshot...' : 'Confirm & Save'}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  title: { fontSize: 18, fontWeight: '800', color: '#1A1A1A' },
  closeBtn: { padding: 4 },
  content: { flex: 1, padding: 24 },
  description: { fontSize: 14, color: '#666', lineHeight: 20, marginBottom: 24 },
  summaryCard: {
    backgroundColor: '#F5F9F6',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    marginBottom: 32,
    borderWidth: 1,
    borderColor: '#E8F5E9',
  },
  summaryLabel: { fontSize: 11, fontWeight: '800', color: '#2D8A4E', letterSpacing: 1, marginBottom: 8 },
  summaryValue: { fontSize: 32, fontWeight: '900', color: '#1A1A1A' },
  inputSection: { gap: 24 },
  label: { fontSize: 14, fontWeight: '700', color: '#444', marginBottom: 4 },
  helperText: { fontSize: 12, color: '#757575', marginBottom: 12, fontWeight: '500' },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAFAFA',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EEE',
    paddingHorizontal: 16,
    height: 56,
    marginBottom: 16,
  },
  currency: { fontSize: 16, fontWeight: '700', color: '#2D8A4E', marginRight: 8 },
  input: { flex: 1, fontSize: 16, fontWeight: '700', color: '#1A1A1A' },
  footer: {
    padding: 24,
    borderTopWidth: 1,
    borderTopColor: '#F5F5F5',
    backgroundColor: '#FFF',
  },
  saveBtn: {
    backgroundColor: '#2D8A4E',
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#2D8A4E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  saveBtnText: { color: '#FFF', fontSize: 16, fontWeight: '800' },
  disabledBtn: { backgroundColor: '#CCC' },
});
