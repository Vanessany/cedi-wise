import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';

interface Props {
  date: Date;
  onChangeDate: (newDate: Date) => void;
}

const isToday = (date: Date) => {
  const today = new Date();
  return date.getDate() === today.getDate() && date.getMonth() === today.getMonth() && date.getFullYear() === today.getFullYear();
};

const isYesterday = (date: Date) => {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return date.getDate() === yesterday.getDate() && date.getMonth() === yesterday.getMonth() && date.getFullYear() === yesterday.getFullYear();
};

export default function DateSelector({ date, onChangeDate }: Props) {
  
  const handlePrev = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const newDate = new Date(date);
    newDate.setDate(newDate.getDate() - 1);
    onChangeDate(newDate);
  };

  const handleNext = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const newDate = new Date(date);
    newDate.setDate(newDate.getDate() + 1);
    onChangeDate(newDate);
  };

  const setToday = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onChangeDate(new Date());
  };

  let displayLabel = '';
  if (isToday(date)) displayLabel = 'Today';
  else if (isYesterday(date)) displayLabel = 'Yesterday';
  else {
    displayLabel = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(date);
  }

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={handlePrev} style={styles.arrowBtn}>
        <Text style={styles.arrowTxt}>←</Text>
      </TouchableOpacity>
      
      <TouchableOpacity onPress={setToday} style={styles.dateBtn}>
        <Text style={styles.dateTxt}>{displayLabel} ▼</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={handleNext} style={styles.arrowBtn} disabled={isToday(date)}>
        <Text style={[styles.arrowTxt, isToday(date) && styles.disabledArrow]}>→</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginVertical: 12 },
  arrowBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5F5F5', borderRadius: 22 },
  arrowTxt: { fontSize: 20, color: '#424242', fontWeight: '800' },
  disabledArrow: { color: '#E0E0E0' },
  dateBtn: { marginHorizontal: 20, paddingHorizontal: 20, paddingVertical: 10, backgroundColor: '#E8F5E9', borderRadius: 12 },
  dateTxt: { fontSize: 16, fontWeight: '700', color: '#2D8A4E' }
});
