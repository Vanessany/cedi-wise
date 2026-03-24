import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView } from 'react-native';
import * as Haptics from 'expo-haptics';
import { GuiltCheckContent } from '../utils/guiltCheckLogic';

interface Props {
  visible: boolean;
  expense: { amount: number; category: string; description?: string };
  content: GuiltCheckContent | null;
  personalityEmoji: string;
  onProceed: () => void;
  onReduce: (newAmount: number) => void;
  onCancel: () => void;
  onSaveInstead: (amount: number) => void;
}

export default function GuiltCheckModal({ visible, expense, content, personalityEmoji, onProceed, onReduce, onCancel, onSaveInstead }: Props) {
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    if (visible) {
      setCountdown(5);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      
      const timer = setInterval(() => {
        setCountdown(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      
      return () => clearInterval(timer);
    }
  }, [visible]);

  if (!content) return null;

  const suggestedReduction = Math.max(1, Math.round(expense.amount * 0.5));

  return (
    <Modal visible={visible} animationType="slide" transparent={true}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
            
            {/* TOP */}
            <View style={styles.headerBox}>
              <Text style={styles.emoji}>{personalityEmoji}</Text>
              <Text style={styles.headline}>{content.headline}</Text>
            </View>

            {/* MIDDLE */}
            <Text style={styles.message}>{content.message}</Text>
            
            <View style={styles.impactCard}>
              <Text style={styles.impactTitle}>If you spend GH₵{expense.amount}:</Text>
              <Text style={styles.impactLines}>{content.consequence}</Text>
            </View>

            {/* ALTERNATIVE */}
            <View style={styles.altCard}>
              <Text style={styles.altLabel}>💡 A Better Way</Text>
              <Text style={styles.altText}>{content.alternative}</Text>
            </View>

            {/* ACTIONS */}
            <View style={styles.actionsBox}>
              
              <TouchableOpacity style={styles.btnPrimary} onPress={() => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); onCancel(); }}>
                <Text style={styles.btnPrimaryTxt}>❌ Nah, I'll Skip It</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.btnGold} onPress={() => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); onSaveInstead(expense.amount); }}>
                <Text style={styles.btnGoldTxt}>💰 Save ₵{expense.amount} Instead!</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.btnSecondary} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); onReduce(suggestedReduction); }}>
                <Text style={styles.btnSecondaryTxt}>🤔 Reduce to ₵{suggestedReduction}</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.btnOutline, countdown > 0 && styles.btnDisabled]} 
                disabled={countdown > 0} 
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy); onProceed(); }}
              >
                <Text style={[styles.btnOutlineTxt, countdown > 0 && styles.btnDisabledTxt]}>
                  {countdown > 0 ? `Think for ${countdown}...` : `😬 Spend Anyway (₵${expense.amount})`}
                </Text>
              </TouchableOpacity>

            </View>

          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#FAFAFA', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, maxHeight: '90%' },
  
  headerBox: { alignItems: 'center', marginBottom: 20, marginTop: 10 },
  emoji: { fontSize: 64, marginBottom: 12 },
  headline: { fontSize: 24, fontWeight: '900', color: '#1A1A1A', textAlign: 'center' },
  
  message: { fontSize: 16, color: '#424242', lineHeight: 24, textAlign: 'center', marginBottom: 24, paddingHorizontal: 10 },
  
  impactCard: { backgroundColor: '#FFEBEE', borderRadius: 16, padding: 16, marginBottom: 20 },
  impactTitle: { fontSize: 15, fontWeight: '800', color: '#D32F2F', marginBottom: 8 },
  impactLines: { fontSize: 14, color: '#C62828', lineHeight: 22 },
  
  altCard: { backgroundColor: '#E8F5E9', borderRadius: 16, padding: 16, marginBottom: 32, borderWidth: 2, borderColor: '#A5D6A7' },
  altLabel: { fontSize: 15, fontWeight: '800', color: '#2E7D32', marginBottom: 8 },
  altText: { fontSize: 15, color: '#1B5E20', lineHeight: 22 },
  
  actionsBox: { gap: 12 },
  
  btnPrimary: { backgroundColor: '#2D8A4E', paddingVertical: 18, borderRadius: 16, alignItems: 'center', shadowColor: '#2D8A4E', shadowOffset: {width:0, height:4}, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  btnPrimaryTxt: { color: '#FFF', fontSize: 17, fontWeight: '800' },
  
  btnGold: { backgroundColor: '#FFD54F', paddingVertical: 18, borderRadius: 16, alignItems: 'center' },
  btnGoldTxt: { color: '#5D4037', fontSize: 17, fontWeight: '800' },
  
  btnSecondary: { backgroundColor: '#F5F5F5', paddingVertical: 18, borderRadius: 16, alignItems: 'center', borderWidth: 1, borderColor: '#E0E0E0' },
  btnSecondaryTxt: { color: '#424242', fontSize: 16, fontWeight: '700' },
  
  btnOutline: { paddingVertical: 18, borderRadius: 16, alignItems: 'center', borderWidth: 2, borderColor: '#FFCDD2' },
  btnOutlineTxt: { color: '#D32F2F', fontSize: 16, fontWeight: '700' },
  
  btnDisabled: { borderColor: '#EEEEEE', backgroundColor: '#FAFAFA' },
  btnDisabledTxt: { color: '#BDBDBD' }
});
