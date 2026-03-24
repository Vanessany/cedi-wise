import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useBudgetStore } from '../../store/budgetStore';
import { formatCurrency } from '../../utils/formatters';
import { useUserStore } from '../../store/userStore';
import { useEmergencyStore } from '../../store/emergencyStore';
import { useDebtStore } from '../../store/debtStore';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';

const { width } = Dimensions.get('window');

const SurvivalScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { monthRemaining, daysRemaining, dailyBudget } = useBudgetStore();
  const user = useUserStore(state => state.user);
  const emergencyBalance = useEmergencyStore(state => state.balance);
  const totalOwedToMe = useDebtStore(state => state.totalOwedToMe);

  const dailySurvival = monthRemaining / daysRemaining;


  const survivalTips = [
    "Cook gob3 (beans) — cheapest protein, ₵5 feeds you twice",
    "Indomie + egg = ₵4 meal",
    "Ask older students for leftover ingredients",
    "Walk to campus (save ₵2-4/day)",
    "Library WiFi is free — study there",
    "Night market prices drop after 7pm"
  ];

  const renderChecklist = () => {
    const days = [];
    for (let i = 0; i < Math.min(daysRemaining, 7); i++) {
       days.push({ day: 30 - daysRemaining + i + 1, budget: dailySurvival });
    }
    return days.map((d, index) => (
      <View key={index} style={[styles.checkItem, { borderBottomColor: colors.border }]}>
        <View style={styles.checkLeft}>
          <TouchableOpacity onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}>
            <Ionicons name="square-outline" size={24} color={colors.textSecondary} />
          </TouchableOpacity>
          <Text style={[styles.checkText, { color: colors.text }]}>Day {d.day}: Budget {formatCurrency(d.budget)}</Text>
        </View>
        <Text style={[styles.checkSpent, { color: colors.textSecondary }]}>Spent: ₵___</Text>
      </View>
    ));
  };

  const aiEncouragement = useMemo(() => {
    const personality = user?.personality || 'ama';
    switch (personality) {
      case 'ama':
        return `Chale, it's tight but we've survived worse! 💪 ${daysRemaining} days is nothing. You've got this. I believe in you! 🥰`;
      case 'auntie_akosua':
        return `This is the consequence of earlier choices. But dwelling on it won't help. Here's the plan. Follow it.`;
      case 'coach_esi':
        return `This is a challenge, not a failure. Every day you survive within budget is a victory. 🌟`;
      default:
        return `Stay focused. You can make it.`;
    }
  }, [user?.personality, daysRemaining]);

  return (
    <ScrollView 
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
    >
      <LinearGradient
        colors={['#FF4B2B', '#E53935']}
        style={[styles.hero, { paddingTop: insets.top + 20 }]}
      >
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => { navigation.goBack(); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
        >
          <Ionicons name="arrow-back" size={28} color="#FFF" />
        </TouchableOpacity>
        
        <View style={styles.heroContent}>
          <Text style={styles.heroTitle}>🚨 SURVIVAL MODE</Text>
          <Text style={styles.heroAmount}>{formatCurrency(monthRemaining)} for {daysRemaining} days</Text>
          <Text style={styles.heroSub}>That's {formatCurrency(dailySurvival)} per day</Text>
        </View>
      </LinearGradient>

      <View style={styles.content}>
        <View style={[styles.card, { backgroundColor: colors.card, shadowColor: colors.shadowColor, shadowOpacity: colors.shadowOpacity }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>THE PLAN 🍳</Text>
          <Text style={[styles.cardSubtitle, { color: colors.textSecondary }]}>Here's how to make it through:</Text>
          
          <View style={styles.planSection}>
             <Text style={[styles.planCategory, { color: '#E53935' }]}>🍳 FOOD ({formatCurrency(Number(dailySurvival) * 0.6)}/day):</Text>
             <Text style={[styles.planItem, { color: colors.textSecondary }]}>• Cook ALL meals (indomie {formatCurrency(3)}, rice & stew {formatCurrency(8)})</Text>
             <Text style={[styles.planItem, { color: colors.textSecondary }]}>• No restaurants, no snacks bought</Text>
             <Text style={[styles.planItem, { color: colors.textSecondary }]}>• Bring water from home (save {formatCurrency(2)}/day)</Text>
          </View>
 
          <View style={styles.planSection}>
             <Text style={[styles.planCategory, { color: '#E53935' }]}>🚌 TRANSPORT ({formatCurrency(Number(dailySurvival) * 0.2)}/day):</Text>
             <Text style={[styles.planItem, { color: colors.textSecondary }]}>• Walk if under 20 minutes</Text>
             <Text style={[styles.planItem, { color: colors.textSecondary }]}>• Trotro only, no Bolt/Uber</Text>
          </View>
 
          <View style={styles.planSection}>
             <Text style={[styles.planCategory, { color: '#E53935' }]}>📱 DATA ({formatCurrency(Number(dailySurvival) * 0.1)}/day):</Text>
             <Text style={[styles.planItem, { color: colors.textSecondary }]}>• Use campus WiFi for everything</Text>
          </View>
 
          <View style={[styles.noSection, { backgroundColor: isDark ? 'rgba(229, 57, 53, 0.15)' : 'rgba(229, 57, 53, 0.05)' }]}>
             <Text style={[styles.noTitle, { color: '#E53935' }]}>❌ ABSOLUTELY NO:</Text>
             <Text style={[styles.planItem, { color: colors.textSecondary }]}>• Eating out, Parties, Shopping</Text>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, shadowColor: colors.shadowColor, shadowOpacity: colors.shadowOpacity }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>DAILY TRACKER ✅</Text>
          {renderChecklist()}
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, shadowColor: colors.shadowColor, shadowOpacity: colors.shadowOpacity }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>EMERGENCY RESOURCES 🚨</Text>
          {emergencyBalance > 0 ? (
            <View style={styles.resourceItem}>
              <Text style={[styles.resourceLabel, { color: colors.textSecondary }]}>Emergency Fund: <Text style={{ color: colors.primary }}>{formatCurrency(emergencyBalance)}</Text></Text>
              <Text style={[styles.resourceSub, { color: colors.textSecondary }]}>This is for REAL emergencies only — not convenience. But if you're truly stuck (no food), this is what it's for.</Text>
            </View>
          ) : null}
          {totalOwedToMe > 0 ? (
            <View style={styles.resourceItem}>
              <Text style={[styles.resourceLabel, { color: colors.textSecondary }]}>People owe you: <Text style={{ color: colors.primary }}>{formatCurrency(totalOwedToMe)}</Text></Text>
              <Text style={[styles.resourceSub, { color: colors.textSecondary }]}>Consider asking for repayment. You need it now.</Text>
            </View>
          ) : null}
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderLeftWidth: 4, borderLeftColor: colors.primary, shadowColor: colors.shadowColor, shadowOpacity: colors.shadowOpacity }]}>
           <Text style={[styles.encouragement, { color: colors.text }]}>"{aiEncouragement}"</Text>
           <Text style={[styles.coachName, { color: colors.textSecondary }]}>— {user?.personality === 'ama' ? 'Ama' : user?.personality === 'auntie_akosua' ? 'Auntie Akosua' : 'Coach Esi'}</Text>
        </View>

        <View style={styles.tipsSection}>
          <Text style={[styles.tipsTitle, { color: colors.text }]}>SURVIVAL TIPS 💡</Text>
          {survivalTips.map((tip, i) => (
            <View key={i} style={[styles.tipBox, { backgroundColor: isDark ? 'rgba(45, 138, 78, 0.15)' : 'rgba(45, 138, 78, 0.05)' }]}>
              <Ionicons name="bulb-outline" size={18} color={colors.primary} />
              <Text style={[styles.tipText, { color: colors.textSecondary }]}>{tip}</Text>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  hero: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  backButton: {
    marginBottom: 20,
  },
  heroContent: {
    alignItems: 'center',
  },
  heroTitle: {
    color: '#FFF',
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  heroAmount: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: '700',
    marginTop: 10,
  },
  heroSub: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 16,
    marginTop: 5,
  },
  content: {
    padding: 20,
    marginTop: -20,
  },
  card: {
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    elevation: 3,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 10,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 15,
  },
  cardSubtitle: {
    fontSize: 14,
    marginBottom: 20,
  },
  planSection: {
    marginBottom: 15,
  },
  planCategory: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 5,
  },
  planItem: {
    fontSize: 14,
    lineHeight: 20,
    marginLeft: 10,
  },
  noSection: {
    marginTop: 10,
    backgroundColor: 'rgba(255, 75, 43, 0.1)',
    padding: 10,
    borderRadius: 10,
  },
  noTitle: {
    fontWeight: '800',
    marginBottom: 5,
  },
  checkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  checkLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkText: {
    fontSize: 14,
    marginLeft: 10,
  },
  checkSpent: {
    fontSize: 12,
  },
  resourceItem: {
    marginBottom: 15,
  },
  resourceLabel: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 5,
  },
  resourceSub: {
    fontSize: 13,
    lineHeight: 18,
  },
  encouragement: {
    fontSize: 16,
    fontStyle: 'italic',
    lineHeight: 24,
  },
  coachName: {
    fontSize: 14,
    marginTop: 10,
    textAlign: 'right',
    fontWeight: '600',
  },
  tipsSection: {
    marginTop: 10,
  },
  tipsTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 15,
  },
  tipBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 15,
    marginBottom: 10,
  },
  tipText: {
    fontSize: 14,
    marginLeft: 10,
    flex: 1,
  }
});

export default SurvivalScreen;
