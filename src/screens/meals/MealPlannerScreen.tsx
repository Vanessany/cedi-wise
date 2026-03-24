import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  TouchableWithoutFeedback,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../context/ThemeContext';
import { useMealStore } from '../../store/mealStore';
import { useUserStore } from '../../store/userStore';
import { formatCurrency } from '../../utils/formatters';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../types';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

const MEAL_TYPES = [
  { id: 'breakfast', label: 'Breakfast', emoji: '🍳' },
  { id: 'lunch', label: 'Lunch', emoji: '🍱' },
  { id: 'dinner', label: 'Dinner', emoji: '🥘' },
  { id: 'snack', label: 'Snack', emoji: '🍿' },
];

const BUDGET_MEALS = [
  { name: 'Waakye + Egg', price: 20, emoji: '🍚' },
  { name: 'Indomie + Egg', price: 15, emoji: '🍜' },
  { name: 'Gob3 + Egg', price: 12, emoji: '🫘' },
  { name: 'Rice & Stew', price: 18, emoji: '🍳' },
  { name: 'Koko + Koose', price: 8, emoji: '🥣' },
];

export default function MealPlannerScreen() {
  const { colors, isDark } = useTheme();
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();
  const { user } = useUserStore();
  const { todayMeals, weekMeals, estimatedSavings, cookRatio, loadMeals, logMeal, loading } = useMealStore();

  const [showLogModal, setShowLogModal] = useState(false);
  const [selectedType, setSelectedType] = useState('breakfast');
  const [isCooked, setIsCooked] = useState(true);
  const [cost, setCost] = useState('');
  const [desc, setDesc] = useState('');

  useEffect(() => {
    if (user?.id) loadMeals(user.id);
  }, [user?.id]);

  const handleLogMeal = async () => {
    if (!cost) {
      Alert.alert('Error', 'Please enter a cost');
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await logMeal(user!.id, {
      meal_type: selectedType as any,
      is_cooked: isCooked,
      cost: parseFloat(cost),
      description: desc || MEAL_TYPES.find(t => t.id === selectedType)?.label || '',
      meal_date: new Date().toISOString().split('T')[0]
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setShowLogModal(false);
    setCost('');
    setDesc('');
  };

  const dayStatus = useMemo(() => {
    const logged = todayMeals.map(m => m.meal_type);
    return MEAL_TYPES.map(type => ({
      ...type,
      done: logged.includes(type.id as any),
      item: todayMeals.find(m => m.meal_type === type.id)
    }));
  }, [todayMeals]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={styles.header}>
      {/* HEADER */}
      <View style={styles.navBar}>
        <TouchableOpacity 
          style={styles.backBtn} 
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            navigation.goBack();
          }}
        >
          <Ionicons name="chevron-back" size={28} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.navTitle, { color: colors.text }]}>🍱 Meal Planner</Text>
        <View style={{ width: 60 }} />
      </View>
          <Text style={[styles.headerTitle, { color: colors.text, marginTop: 12 }]}>Meal Planner</Text>
          <Text style={[styles.headerSub, { color: colors.textSecondary }]}>Track cooking vs. buying habits! 🍱💰</Text>
          
          <LinearGradient
            colors={[colors.primary, isDark ? '#1A3A25' : '#2D8A4E']}
            style={styles.savingsCard}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.savingsMain}>
              <Text style={styles.savingsLabel}>WEEKLY SAVINGS</Text>
              <Text style={styles.savingsValue}>{formatCurrency(estimatedSavings)}</Text>
              <Text style={styles.savingsSub}>By cooking {Math.round(cookRatio * 100)}% of meals</Text>
            </View>
            <View style={styles.savingsIconBox}>
              <Ionicons name="restaurant" size={32} color="#FFF" />
            </View>
          </LinearGradient>
        </View>

        {/* Comparison Section */}
        <View style={styles.compareRow}>
          <CompareBox label="Bought All" value={weekMeals.length * 30} color={colors.error} icon="receipt-outline" />
          <CompareBox label="Your Actual" value={weekMeals.reduce((s, m) => s + Number(m.cost), 0)} color={colors.primary} icon="person-outline" />
          <CompareBox label="Cooked All" value={weekMeals.length * 12} color={colors.success} icon="home-outline" />
        </View>

        {/* Daily Logging */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>TODAY'S LOG</Text>
          <View style={styles.mealGrid}>
            {dayStatus.map((meal) => (
              <TouchableOpacity
                key={meal.id}
                style={[
                  styles.mealCard, 
                  { backgroundColor: colors.card, borderColor: colors.border },
                  meal.done && { borderColor: colors.success, borderWidth: 2 }
                ]}
                onPress={() => {
                  if (!meal.done) {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setSelectedType(meal.id);
                    setIsCooked(true);
                    setShowLogModal(true);
                  }
                }}
              >
                <View style={[styles.emojiCircle, { backgroundColor: colors.background }]}>
                  <Text style={styles.mealEmoji}>{meal.emoji}</Text>
                </View>
                <Text style={[styles.mealTypeLabel, { color: colors.text }]}>{meal.label}</Text>
                {meal.done ? (
                  <View style={styles.mealCheck}>
                    <Ionicons name="checkmark-circle" size={18} color={colors.success} />
                    <Text style={[styles.mealCost, { color: colors.textSecondary }]}>{formatCurrency(meal.item?.cost || 0)}</Text>
                  </View>
                ) : (
                  <Text style={[styles.mealAdd, { color: colors.primary }]}>+ Log Meal</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Budget Ideas */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>🥘 STUDENT BUDGET MEALS</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.ideasScroll}>
            {BUDGET_MEALS.map((meal, idx) => (
              <View key={idx} style={[styles.ideaCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={styles.ideaEmoji}>{meal.emoji}</Text>
                <Text style={[styles.ideaName, { color: colors.text }]}>{meal.name}</Text>
                <Text style={[styles.ideaPrice, { color: colors.success }]}>{formatCurrency(meal.price)}</Text>
              </View>
            ))}
          </ScrollView>
        </View>

        {/* AI Insight */}
        <View style={[styles.aiAdvice, { backgroundColor: colors.primary + '10', borderColor: colors.primary + '30' }]}>
          <View style={styles.aiHeader}>
            <Ionicons name="bulb-outline" size={20} color={colors.primary} />
            <Text style={[styles.aiTitle, { color: colors.primary }]}>Smart Cooking Insight</Text>
          </View>
          <Text style={[styles.aiText, { color: colors.text }]}>
            {cookRatio < 0.6 
              ? "Chale, you're buying outside too much! If you cook bulk rice and stew on Sunday, you could save over GH₵100 by Friday. Try it!" 
              : "Excellent! Your cooking consistency is saving you enough for a new investment. Keep leading the way!"}
          </Text>
        </View>
      </ScrollView>

      {/* Log Modal */}
      <Modal visible={showLogModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Log {selectedType}</Text>
              <TouchableOpacity onPress={() => setShowLogModal(false)}>
                <Ionicons name="close-circle" size={28} color={colors.textTertiary} />
              </TouchableOpacity>
            </View>

            <View style={[styles.toggleRow, { backgroundColor: colors.background }]}>
              <TouchableOpacity
                style={[styles.toggleBtn, isCooked && { backgroundColor: colors.success }]}
                onPress={() => { setIsCooked(true); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
              >
                <Text style={[styles.toggleText, isCooked && { color: '#FFF' }]}>🍳 Cooked</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.toggleBtn, !isCooked && { backgroundColor: colors.secondary }]}
                onPress={() => { setIsCooked(false); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
              >
                <Text style={[styles.toggleText, !isCooked && { color: '#FFF' }]}>🍚 Bought</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Estimated Cost (GH₵)</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
                placeholder="0.00"
                placeholderTextColor={colors.textTertiary}
                keyboardType="decimal-pad"
                value={cost}
                onChangeText={setCost}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Notes (Optional)</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.background, color: colors.text, borderColor: colors.border }]}
                placeholder="What did you eat?"
                placeholderTextColor={colors.textTertiary}
                value={desc}
                onChangeText={setDesc}
              />
            </View>

            <TouchableOpacity 
              style={[styles.submitBtn, { backgroundColor: colors.primary }]} 
              onPress={handleLogMeal}
            >
              <Text style={styles.submitBtnText}>Confirm Meal</Text>
            </TouchableOpacity>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function CompareBox({ label, value, color, icon }: { label: string; value: number; color: string; icon: string }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.compareBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Ionicons name={icon as any} size={14} color={colors.textTertiary} style={{ marginBottom: 4 }} />
      <Text style={[styles.compareLabel, { color: colors.textTertiary }]}>{label}</Text>
      <Text style={[styles.compareValue, { color }]}>₵{Math.round(value)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 20 },

  navBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, marginTop: 10 },
  backBtn: { padding: 8, marginLeft: -12 },
  navTitle: { fontSize: 18, fontWeight: '800' },
  header: { padding: 24 },
  exitBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3, alignSelf: 'flex-start' },
  exitTxt: { marginLeft: 4, fontWeight: '800', fontSize: 13 },
  headerTitle: { fontSize: 26, fontWeight: '900' },
  headerSub: { fontSize: 14, marginBottom: 24, fontWeight: '500' },
  savingsCard: { borderRadius: 24, padding: 24, flexDirection: 'row', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.2, shadowRadius: 12, elevation: 6 },
  savingsMain: { flex: 1 },
  savingsLabel: { fontSize: 11, fontWeight: '900', color: 'rgba(255,255,255,0.7)', letterSpacing: 1 },
  savingsValue: { fontSize: 32, fontWeight: '900', color: '#FFF', marginVertical: 4 },
  savingsSub: { fontSize: 12, color: 'rgba(255,255,255,0.7)', fontWeight: '600' },
  savingsIconBox: { width: 56, height: 56, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  compareRow: { flexDirection: 'row', paddingHorizontal: 24, justifyContent: 'space-between', gap: 10 },
  compareBox: { flex: 1, alignItems: 'center', padding: 12, borderRadius: 16, borderWidth: 1 },
  compareLabel: { fontSize: 9, fontWeight: '900', marginBottom: 2, letterSpacing: 0.5 },
  compareValue: { fontSize: 14, fontWeight: '900' },
  section: { padding: 24 },
  sectionTitle: { fontSize: 12, fontWeight: '900', marginBottom: 16, letterSpacing: 1.5 },
  mealGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 16 },
  mealCard: { width: (width - 64) / 2, padding: 20, borderRadius: 20, alignItems: 'center', borderWidth: 1 },
  emojiCircle: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  mealEmoji: { fontSize: 28 },
  mealTypeLabel: { fontSize: 14, fontWeight: '800' },
  mealAdd: { fontSize: 12, marginTop: 10, fontWeight: '900' },
  mealCheck: { alignItems: 'center', marginTop: 10, flexDirection: 'row', gap: 4 },
  mealCost: { fontSize: 12, fontWeight: '700' },
  ideasScroll: { paddingRight: 24, gap: 12 },
  ideaCard: { padding: 16, borderRadius: 20, width: 140, borderWidth: 1 },
  ideaEmoji: { fontSize: 24, marginBottom: 8 },
  ideaName: { fontSize: 13, fontWeight: '800', marginBottom: 4 },
  ideaPrice: { fontSize: 12, fontWeight: '900' },
  aiAdvice: { margin: 24, padding: 20, borderRadius: 24, borderWidth: 1 },
  aiHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 8 },
  aiTitle: { fontSize: 14, fontWeight: '900' },
  aiText: { fontSize: 13, lineHeight: 20, fontWeight: '600', fontStyle: 'italic' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 24 },
  modalContent: { borderRadius: 32, padding: 28, shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.2, shadowRadius: 20, elevation: 10 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  modalTitle: { fontSize: 20, fontWeight: '900' },
  toggleRow: { flexDirection: 'row', borderRadius: 16, padding: 4, marginBottom: 24 },
  toggleBtn: { flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: 12 },
  toggleText: { fontWeight: '800', color: '#8E8E93' },
  inputGroup: { marginBottom: 20 },
  label: { fontSize: 12, fontWeight: '900', marginBottom: 8 },
  input: { paddingHorizontal: 20, height: 56, borderRadius: 16, fontSize: 16, borderWidth: 1, fontWeight: '700' },
  submitBtn: { paddingVertical: 18, borderRadius: 16, alignItems: 'center', marginTop: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4 },
  submitBtnText: { color: 'white', fontSize: 16, fontWeight: '900' },
});

