import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, PanResponder, TouchableOpacity, Dimensions, Alert } from 'react-native';
import * as Haptics from 'expo-haptics';

interface Props {
  expense: {
    id: string;
    amount: number;
    category: string;
    description: string;
    expense_date: string;
  };
  categoryMatch: {
    name: string;
    emoji: string;
    color: string;
  };
  onDelete: (id: string) => void;
}

const SWIPE_THRESHOLD = -80;

export default function ExpenseListItem({ expense, categoryMatch, onDelete }: Props) {
  const pan = useRef(new Animated.Value(0)).current;
  const [isOpen, setIsOpen] = useState(false);

  const confirmDelete = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    Alert.alert(
      "Delete Expense",
      "Are you sure you want to remove this expense? Your budget will be refunded.",
      [
        { text: "Cancel", style: "cancel", onPress: () => closeRow() },
        { text: "Delete", style: "destructive", onPress: () => onDelete(expense.id) }
      ]
    );
  };

  const closeRow = () => {
    Animated.spring(pan, { toValue: 0, useNativeDriver: true, bounciness: 0 }).start();
    setIsOpen(false);
  };

  const openRow = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.spring(pan, { toValue: -100, useNativeDriver: true, bounciness: 0 }).start();
    setIsOpen(true);
  };

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (evt, gestureState) => Math.abs(gestureState.dx) > 10,
      onPanResponderMove: (evt, gestureState) => {
        if (gestureState.dx < 0) {
          pan.setValue(isOpen ? -100 + gestureState.dx : gestureState.dx);
        }
      },
      onPanResponderRelease: (evt, gestureState) => {
        if (gestureState.dx < SWIPE_THRESHOLD) {
          openRow();
        } else {
          closeRow();
        }
      }
    })
  ).current;

  const formatTime = (isoString: string) => {
    const d = new Date(isoString);
    return new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true }).format(d);
  };

  return (
    <View style={styles.container}>
      {/* Background delete button */}
      <TouchableOpacity style={styles.deleteBtn} onPress={confirmDelete} activeOpacity={0.8}>
        <Text style={styles.deleteTxt}>Delete</Text>
      </TouchableOpacity>

      {/* Foreground swiping row */}
      <Animated.View 
        style={[styles.frontRow, { transform: [{ translateX: pan }] }]} 
        {...panResponder.panHandlers}
      >
        <View style={[styles.colorAccent, { backgroundColor: categoryMatch.color }]} />
        <View style={[styles.emojiBox, { backgroundColor: categoryMatch.color + '15' }]}>
          <Text style={styles.emoji}>{categoryMatch.emoji}</Text>
        </View>
        
        <View style={styles.content}>
          <Text style={styles.name} numberOfLines={1}>
            {expense.description || categoryMatch.name}
          </Text>
          <View style={styles.metaRow}>
            <Text style={styles.time}>{formatTime(expense.expense_date)}</Text>
            <View style={[styles.badge, { backgroundColor: categoryMatch.color + '20' }]}>
              <Text style={[styles.badgeTxt, { color: categoryMatch.color }]}>{categoryMatch.name}</Text>
            </View>
          </View>
        </View>

        <Text style={styles.amount}>GH₵ {Number(expense.amount).toFixed(2).replace(/\\B(?=(\\d{3})+(?!\\d))/g, ',')}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#F44336', 
    borderRadius: 16, 
    marginBottom: 12,
    overflow: 'hidden',
    position: 'relative'
  },
  deleteBtn: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 100,
    justifyContent: 'center',
    alignItems: 'center'
  },
  deleteTxt: { color: '#FFF', fontWeight: '800', fontSize: 16 },
  frontRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 16,
    elevation: 2,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3
  },
  colorAccent: {
    position: 'absolute', left: 0, top: 0, bottom: 0, width: 6,
    borderTopLeftRadius: 16, borderBottomLeftRadius: 16
  },
  emojiBox: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginRight: 14, marginLeft: 8 },
  emoji: { fontSize: 24 },
  content: { flex: 1, justifyContent: 'center', marginRight: 12 },
  name: { fontSize: 16, fontWeight: '700', color: '#1A1A1A', marginBottom: 4 },
  time: { fontSize: 13, color: '#9E9E9E', fontWeight: '500' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  badgeTxt: { fontSize: 11, fontWeight: '800', textTransform: 'uppercase' },
  amount: { fontSize: 16, fontWeight: '800', color: '#1A1A1A' }
});
