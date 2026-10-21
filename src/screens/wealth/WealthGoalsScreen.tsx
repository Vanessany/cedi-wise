import * as React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Dimensions,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../ThemeContext';
import { useWealthGoalStore } from '../../store/wealthGoalStore';
import { useUserStore } from '../../store/userStore';
import { useNetWorthStore } from '../../store/netWorthStore';
import { formatCurrency } from '../../utils/netWorthCalculator';
import { projectGoalCompletion } from '../../utils/wealthProjection';
import { WealthGoal } from '../../types';

const { width } = Dimensions.get('window');

const GOAL_ICONS = ['💰', '🏠', '🚗', '🎓', '💍', '🚀', '🏖️', '📱'];

export default function WealthGoalsScreen() {
  const { colors } = useTheme();
  const { user } = useUserStore();
  const { goals, loading, loadGoals, addGoal, addFunds } = useWealthGoalStore();
  const { snapshots } = useNetWorthStore();

  const [modalVisible, setModalVisible] = React.useState(false);
  const [addFundsVisible, setAddFundsVisible] = React.useState(false);
  const [selectedGoal, setSelectedGoal] = React.useState<WealthGoal | null>(null);

  // Form State
  const [name, setName] = React.useState('');
  const [targetAmount, setTargetAmount] = React.useState('');
  const [selectedIcon, setSelectedIcon] = React.useState('💰');
  const [fundAmount, setFundAmount] = React.useState('');

  React.useEffect(() => {
    if (user?.id) loadGoals(user.id);
  }, [user?.id]);

  // Calculate avg monthly net worth growth for projection
  const monthlyGrowth = React.useMemo(() => {
    if (snapshots.length < 2) return 50; // Default fallback growth
    const latest = snapshots[snapshots.length - 1].net_worth;
    const previous = snapshots[snapshots.length - 2].net_worth;
    return Math.max(0, Number(latest) - Number(previous));
  }, [snapshots]);

  const handleSaveGoal = async () => {
    if (!user?.id || !name || !targetAmount) return;

    const goalData: Omit<WealthGoal, 'id' | 'user_id' | 'created_at'> = {
      name,
      target_amount: Number(targetAmount),
      current_amount: 0,
      icon: selectedIcon,
      target_date: null,
      deadline: null,
      strategy: null,
      category: 'general',
      status: 'active',
      priority: 1,
      completed_at: null,
    };

    await addGoal(user.id, goalData);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setModalVisible(false);
    resetForm();
  };

  const handleAddFunds = async () => {
    if (!selectedGoal || !fundAmount) return;
    await addFunds(selectedGoal.id, Number(fundAmount));
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setAddFundsVisible(false);
    setFundAmount('');
  };

  const resetForm = () => {
    setName('');
    setTargetAmount('');
    setSelectedIcon('💰');
  };

  const renderGoalItem = (goal: WealthGoal) => {
    const progress = Math.min(1, Number(goal.current_amount || 0) / Number(goal.target_amount || 1));
    const projection = projectGoalCompletion(goal, monthlyGrowth);

    return (
      <View key={goal.id} style={[styles.goalCard, { backgroundColor: colors.card }]}>
        <View style={styles.goalTop}>
          <View style={[styles.iconBox, { backgroundColor: colors.primary + '15' }]}>
            <Text style={styles.iconText}>{goal.icon || '💰'}</Text>
          </View>
          <View style={styles.goalMain}>
            <Text style={[styles.goalName, { color: colors.text }]}>{goal.name}</Text>
            <Text style={[styles.goalStatus, { color: colors.textSecondary }]}>
              {formatCurrency(Number(goal.current_amount))} of {formatCurrency(Number(goal.target_amount))}
            </Text>
          </View>
          <TouchableOpacity 
            style={[styles.addBtn, { backgroundColor: colors.primary }]}
            onPress={() => {
              setSelectedGoal(goal);
              setAddFundsVisible(true);
            }}
          >
            <Ionicons name="add" size={20} color="#FFF" />
          </TouchableOpacity>
        </View>

        <View style={styles.progressContainer}>
          <View style={styles.barBase}>
            <View style={[styles.barFill, { width: `${progress * 100}%`, backgroundColor: colors.primary }]} />
          </View>
          <Text style={[styles.percentText, { color: colors.primary }]}>{Math.round(progress * 100)}%</Text>
        </View>

        <View style={[styles.projectionBox, { borderColor: colors.border }]}>
          <Ionicons name="time-outline" size={16} color={colors.textSecondary} />
          <Text style={[styles.projectionText, { color: colors.textSecondary }]}>
            {projection.message}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.summaryCard}>
          <Text style={[styles.summaryLabel, { color: colors.primary }]}>MONTHLY GROWTH RATE</Text>
          <Text style={[styles.summaryValue, { color: colors.text }]}>~ {formatCurrency(monthlyGrowth)}</Text>
          <Text style={[styles.summarySub, { color: colors.textSecondary }]}>
            Based on your last 2 snapshots. Let's keep going! 🚀
          </Text>
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>Active Goals</Text>
        
        {goals.filter(g => g.status === 'active').length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>🎯</Text>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              What are we building for, chale? Set your first wealth goal!
            </Text>
          </View>
        ) : (
          goals.filter(g => g.status === 'active').map(renderGoalItem)
        )}
      </ScrollView>

      <TouchableOpacity 
        style={[styles.fab, { backgroundColor: colors.primary }]}
        onPress={() => setModalVisible(true)}
      >
        <Ionicons name="star" size={32} color="#FFF" />
      </TouchableOpacity>

      {/* New Goal Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>New Wealth Goal</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView>
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>GOAL NAME</Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.border }]}
                  placeholder="e.g. Master's Degree Fund"
                  placeholderTextColor={colors.textSecondary + '80'}
                  value={name}
                  onChangeText={setName}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>TARGET AMOUNT (GH₵)</Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.border }]}
                  placeholder="0.00"
                  keyboardType="numeric"
                  value={targetAmount}
                  onChangeText={setTargetAmount}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>CHOOSE AN ICON</Text>
                <View style={styles.iconGrid}>
                  {GOAL_ICONS.map(icon => (
                    <TouchableOpacity
                      key={icon}
                      style={[
                        styles.iconOption,
                        { borderColor: colors.border },
                        selectedIcon === icon && { backgroundColor: colors.primary, borderColor: colors.primary }
                      ]}
                      onPress={() => setSelectedIcon(icon)}
                    >
                      <Text style={styles.iconOptionText}>{icon}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <TouchableOpacity 
                style={[styles.saveBtn, { backgroundColor: colors.primary }]}
                onPress={handleSaveGoal}
              >
                <Text style={styles.saveBtnText}>Activate Goal</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Add Funds Modal */}
      <Modal visible={addFundsVisible} animationType="fade" transparent>
        <View style={styles.centerModalBg}>
          <View style={[styles.fundsContent, { backgroundColor: colors.card }]}>
            <Text style={[styles.modalTitle, { color: colors.text, marginBottom: 8 }]}>Add Funds</Text>
            <Text style={[styles.modalSub, { color: colors.textSecondary }]}>
              Investing in {selectedGoal?.name}...
            </Text>

            <TextInput
              style={[styles.fundInput, { color: colors.text, borderBottomColor: colors.primary }]}
              placeholder="0.00"
              keyboardType="numeric"
              autoFocus
              value={fundAmount}
              onChangeText={setFundAmount}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity 
                style={[styles.cancelBtn, { borderColor: colors.border }]}
                onPress={() => setAddFundsVisible(false)}
              >
                <Text style={[styles.cancelBtnText, { color: colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.confirmBtn, { backgroundColor: colors.primary }]}
                onPress={handleAddFunds}
              >
                <Text style={styles.confirmBtnText}>Add</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, paddingBottom: 100 },
  summaryCard: {
    padding: 24,
    borderRadius: 24,
    backgroundColor: '#2D8A4E10',
    marginBottom: 32,
    borderWidth: 1,
    borderColor: '#2D8A4E20',
  },
  summaryLabel: { fontSize: 11, fontWeight: '900', letterSpacing: 1.5, marginBottom: 8 },
  summaryValue: { fontSize: 24, fontWeight: '800', marginBottom: 6 },
  summarySub: { fontSize: 13, fontWeight: '500' },
  sectionTitle: { fontSize: 18, fontWeight: '800', marginBottom: 20 },
  goalCard: {
    borderRadius: 24,
    padding: 20,
    marginBottom: 16,
  },
  goalTop: { flexDirection: 'row', alignItems: 'center' },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  iconText: { fontSize: 24 },
  goalMain: { flex: 1 },
  goalName: { fontSize: 17, fontWeight: '700' },
  goalStatus: { fontSize: 13, fontWeight: '500', marginTop: 2 },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
  },
  barBase: { flex: 1, height: 8, borderRadius: 4, backgroundColor: '#EEEEEE', overflow: 'hidden' },
  barFill: { height: '100%' },
  percentText: { marginLeft: 12, fontSize: 13, fontWeight: '800', width: 40, textAlign: 'right' },
  projectionBox: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderStyle: 'dashed',
  },
  projectionText: { fontSize: 13, fontWeight: '600', marginLeft: 8 },
  emptyState: { alignItems: 'center', marginTop: 80 },
  emptyEmoji: { fontSize: 60, marginBottom: 20 },
  emptyText: { textAlign: 'center', fontSize: 16, lineHeight: 24, paddingHorizontal: 40 },
  fab: {
    position: 'absolute',
    bottom: 30,
    right: 30,
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 32, height: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  modalTitle: { fontSize: 20, fontWeight: '800' },
  inputGroup: { marginBottom: 24 },
  label: { fontSize: 11, fontWeight: '800', letterSpacing: 1, marginBottom: 10 },
  input: {
    height: 56,
    borderWidth: 1.5,
    borderRadius: 16,
    paddingHorizontal: 16,
    fontSize: 16,
    fontWeight: '600',
  },
  iconGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  iconOption: {
    width: 50,
    height: 50,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  iconOptionText: { fontSize: 24 },
  saveBtn: {
    height: 56,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },
  saveBtnText: { color: '#FFF', fontSize: 17, fontWeight: '800' },
  centerModalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: 32 },
  fundsContent: { width: '100%', borderRadius: 24, padding: 24 },
  modalSub: { fontSize: 14, fontWeight: '500' },
  fundInput: {
    fontSize: 32,
    fontWeight: '800',
    textAlign: 'center',
    marginVertical: 32,
    borderBottomWidth: 2,
    paddingBottom: 8,
  },
  modalActions: { flexDirection: 'row', gap: 12 },
  cancelBtn: { flex: 1, height: 50, borderRadius: 15, borderWidth: 1, justifyContent: 'center', alignItems: 'center' },
  cancelBtnText: { fontWeight: '700' },
  confirmBtn: { flex: 1, height: 50, borderRadius: 15, justifyContent: 'center', alignItems: 'center' },
  confirmBtnText: { color: '#FFF', fontWeight: '800' },
});
