import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  TextInput,
  Modal,
  Platform,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useUserStore, User } from '../../store/userStore';
import { useBudgetStore } from '../../store/budgetStore';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../hooks/useAuth';
import * as Haptics from 'expo-haptics';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import Slider from '@react-native-community/slider';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { supabase } from '../../services/supabase';
import { useOfflineAware } from '../../hooks/useOfflineAware';

const { width } = Dimensions.get('window');

export const SettingsScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const { colors, isDark, toggleTheme, followSystem, setFollowSystem } = useTheme();
  const { user, updateUserField, clearUser } = useUserStore();
  const { createNewMonthBudget, refreshBudget } = useBudgetStore();
  const { showToast } = useToast();
  const { signOut } = useAuth();
  const { queueCount, syncNow } = useOfflineAware();

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingField, setEditingField] = useState<{ key: keyof User; label: string; value: string; type: 'text' | 'number' | 'date' } | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  // Recalculate budget when allowance or tithe changes
  const handleBudgetRelatedChange = async (field: keyof User, value: any) => {
    if (!user) return;
    
    updateUserField(field, value);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    showToast('✅ Saved!', 'success');

    // Trigger budget recalculation
    const params = {
      totalAllowance: field === 'monthly_allowance' ? value : user.monthly_allowance,
      tithes: field === 'tithes' ? value : user.tithes,
      tithePercentage: field === 'tithe_percentage' ? value : user.tithe_percentage,
      hasDebt: false, // Defaulting or fetching from another store if available
    };
    
    await createNewMonthBudget(user.id, params);
  };

  const handleUpdateField = (field: keyof User, value: any) => {
    updateUserField(field, value);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    showToast('✅ Saved!', 'success');
  };

  const openEditModal = (key: keyof User, label: string, currentValue: any, type: 'text' | 'number' | 'date' = 'text') => {
    setEditingField({ key, label, value: currentValue?.toString() || '', type });
    setEditModalVisible(true);
  };

  const saveField = () => {
    if (!editingField || !user) return;

    let finalValue: any = editingField.value;
    if (editingField.type === 'number') {
      finalValue = parseFloat(editingField.value);
      if (isNaN(finalValue)) {
        showToast('Please enter a valid number', 'error');
        return;
      }
    }

    if (editingField.key === 'monthly_allowance' || editingField.key === 'tithe_percentage') {
      handleBudgetRelatedChange(editingField.key, finalValue);
    } else {
      handleUpdateField(editingField.key, finalValue);
    }
    
    setEditModalVisible(false);
  };

  const exportData = async () => {
    setIsExporting(true);
    try {
      // Gather data from all tables
      const tables = ['expenses', 'monthly_budgets', 'weekly_envelopes', 'emergency_fund', 'wealth_goals', 'bad_habits'];
      const exportBlob: any = { exportDate: new Date().toISOString(), user: user };
      
      for (const table of tables) {
        const { data } = await supabase.from(table).select('*').eq('user_id', user?.id);
        exportBlob[table] = data || [];
      }

      const fileUri = `${FileSystem.cacheDirectory}CediWise_Data_Export.json`;
      await FileSystem.writeAsStringAsync(fileUri, JSON.stringify(exportBlob, null, 2));
      
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri);
      } else {
        Alert.alert('Export Complete', 'Data saved to local cache. Sharing not available.');
      }
    } catch (e) {
      showToast('Export failed', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const deleteAccount = () => {
    Alert.alert(
      'Are you SURE?', 
      'This deletes ALL your data forever. Type "DELETE" to confirm.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Proceed', 
          style: 'destructive',
          onPress: () => {
            Alert.prompt(
              'Confirm Deletion',
              'Type "DELETE" below:',
              [
                { text: 'Cancel', style: 'cancel' },
                { 
                  text: 'DELETE', 
                  style: 'destructive',
                  onPress: async (text: string | undefined) => {
                    if (text === 'DELETE') {
                      showToast('Deleting account...', 'info');
                      // Call RPC or edge function to delete everything
                      await supabase.rpc('delete_user_data'); 
                      await signOut();
                      clearUser();
                    } else {
                      showToast('Confirmation failed', 'error');
                    }
                  }
                }
              ]
            );
          }
        }
      ]
    );
  };

  const renderSectionHeader = (title: string) => (
    <View style={styles.sectionHeader}>
      <Text style={[styles.sectionTitle, { color: colors.primary }]}>{title}</Text>
    </View>
  );

  const renderSettingItem = (
    icon: string,
    label: string,
    value?: string | boolean | React.ReactNode,
    onPress?: () => void,
    type: 'arrow' | 'switch' | 'text' | 'custom' = 'arrow'
  ) => (
    <TouchableOpacity
      style={[styles.item, { backgroundColor: colors.card, borderBottomColor: colors.border }]}
      onPress={onPress}
      disabled={type === 'text' || type === 'custom'}
    >
      <View style={styles.itemLeft}>
        <View style={[styles.iconContainer, { backgroundColor: colors.primary + '10' }]}>
          <Ionicons name={icon as any} size={20} color={colors.primary} />
        </View>
        <Text style={[styles.itemLabel, { color: colors.text }]}>{label}</Text>
      </View>
      <View style={styles.itemRight}>
        {type === 'switch' ? (
          <Switch
            value={value as boolean}
            onValueChange={onPress}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor="#FFF"
          />
        ) : type === 'custom' ? (
          value
        ) : (
          <>
            {typeof value === 'string' && <Text style={[styles.itemValue, { color: colors.textSecondary }]}>{value}</Text>}
            {type === 'arrow' && <Ionicons name="chevron-forward" size={18} color={colors.gray400} />}
          </>
        )}
      </View>
    </TouchableOpacity>
  );

  if (!user) return <ActivityIndicator style={{ flex: 1 }} color={colors.primary} />;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <View style={styles.headerRow}>
          <TouchableOpacity 
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              navigation.goBack();
            }} 
            style={styles.backBtn}
          >
            <Ionicons name="chevron-back" size={28} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>⚙️ Settings</Text>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        {/* SECTION 1: Profile */}
        {renderSectionHeader('Profile')}
        {renderSettingItem('person-outline', 'Name', user.name, () => openEditModal('name', 'Name', user.name))}
        {renderSettingItem('mail-outline', 'Email', user.email || '', undefined, 'text')}
        {renderSettingItem('school-outline', 'University', user.university || 'Not set', () => openEditModal('university', 'University', user.university))}
        {renderSettingItem('calendar-outline', 'Year of Study', user.year_of_study?.toString() || '1', () => openEditModal('year_of_study', 'Year of Study', user.year_of_study, 'number'))}
        {renderSettingItem('timer-outline', 'Graduation Date', user.graduation_date ? formatDate(user.graduation_date) : 'Not set', () => openEditModal('graduation_date', 'Graduation Date', user.graduation_date, 'text'))}

        {/* SECTION 2: Budget Settings */}
        {renderSectionHeader('Budget Settings')}
        {renderSettingItem('cash-outline', 'Monthly Allowance', formatCurrency(user.monthly_allowance), () => openEditModal('monthly_allowance', 'Monthly Allowance', user.monthly_allowance, 'number'))}
        {renderSettingItem('calendar-clear-outline', 'Allowance Day', `${user.allowance_day}${user.allowance_day === 1 ? 'st' : user.allowance_day === 2 ? 'nd' : user.allowance_day === 3 ? 'rd' : 'th'}`, () => openEditModal('allowance_day', 'Allowance Day', user.allowance_day, 'number'))}
        
        <View style={[styles.sliderContainer, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          <View style={styles.sliderHeader}>
            <Text style={[styles.itemLabel, { color: colors.text }]}>Guilt Check Threshold</Text>
            <Text style={[styles.itemValue, { color: colors.primary, fontWeight: 'bold' }]}>₵{user.guilt_check_threshold}</Text>
          </View>
          <Slider
            style={styles.slider}
            minimumValue={10}
            maximumValue={100}
            step={5}
            value={user.guilt_check_threshold}
            onSlidingComplete={(val: number) => handleUpdateField('guilt_check_threshold', val)}
            minimumTrackTintColor={colors.primary}
            maximumTrackTintColor={colors.border}
            thumbTintColor={colors.primary}
          />
          <Text style={[styles.sliderHint, { color: colors.textSecondary }]}>Amounts above this trigger a guilt check</Text>
        </View>

        {/* SECTION 3: Faith Settings */}
        {renderSectionHeader('Faith Settings')}
        {renderSettingItem('heart-outline', 'Tithes Enabled', user.tithes, () => handleBudgetRelatedChange('tithes', !user.tithes), 'switch')}
        {user.tithes && (
          <View style={[styles.sliderContainer, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
            <View style={styles.sliderHeader}>
              <Text style={[styles.itemLabel, { color: colors.text }]}>Tithe Percentage</Text>
              <Text style={[styles.itemValue, { color: colors.primary, fontWeight: 'bold' }]}>{user.tithe_percentage}%</Text>
            </View>
            <Slider
              style={styles.slider}
              minimumValue={5}
              maximumValue={20}
              step={1}
              value={user.tithe_percentage}
              onSlidingComplete={(val: number) => handleBudgetRelatedChange('tithe_percentage', val)}
              minimumTrackTintColor={colors.primary}
              maximumTrackTintColor={colors.border}
              thumbTintColor={colors.primary}
            />
          </View>
        )}

        {/* SECTION 4: AI Personality */}
        {renderSectionHeader('AI Personality')}
        <View style={[styles.personalityContainer, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          {[
            { id: 'ama', name: '👩🏾🦱 Ama', desc: 'Your bestie! Casual, fun, real talk', preview: '"Chale, ₵40 on pizza? That\'s like 4 days of trotro!"' },
            { id: 'auntie_akosua', name: '👩🏾🏫 Auntie Akosua', desc: 'Strict but loves you', preview: '"No. Put that down. You don\'t need it."' },
            { id: 'coach_esi', name: '🧘🏾♀️ Coach Esi', desc: 'Gentle and wise', preview: '"Let\'s think about this together. How would you feel tomorrow?"' }
          ].map((persona) => (
            <TouchableOpacity 
              key={persona.id} 
              style={[styles.personaItem, user.personality === persona.id && { borderColor: colors.primary, backgroundColor: colors.primary + '10' }]}
              onPress={() => handleUpdateField('personality', persona.id)}
            >
              <View style={styles.personaRow}>
                <Ionicons 
                  name={user.personality === persona.id ? 'radio-button-on' : 'radio-button-off'} 
                  size={20} 
                  color={user.personality === persona.id ? colors.primary : colors.gray400} 
                />
                <View style={styles.personaInfo}>
                  <Text style={[styles.personaName, { color: colors.text }]}>{persona.name}</Text>
                  <Text style={[styles.personaDesc, { color: colors.textSecondary }]}>{persona.desc}</Text>
                </View>
              </View>
              <Text style={[styles.personaPreview, { color: colors.primary, fontStyle: 'italic' }]}>{persona.preview}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* SECTION 5: Appearance */}
        {renderSectionHeader('Appearance')}
        {renderSettingItem('moon-outline', 'Dark Mode', isDark, toggleTheme, 'switch')}
        {renderSettingItem('settings-outline', 'Follow System', followSystem, () => setFollowSystem(!followSystem), 'switch')}

        {/* SECTION 6: Notifications */}
        {renderSectionHeader('Notifications')}
        {renderSettingItem('sunny-outline', 'Morning Check-in (8 AM)', true, () => {}, 'switch')}
        {renderSettingItem('moon-outline', 'Night Check-in (9 PM)', true, () => {}, 'switch')}
        {renderSettingItem('alert-circle-outline', 'Spending Alerts', true, () => {}, 'switch')}
        {renderSettingItem('stats-chart-outline', 'Weekly Summary', true, () => {}, 'switch')}
        {renderSettingItem('flash-outline', 'Test Notification', undefined, () => showToast('Testing... Notification incoming!', 'info'))}

        {/* SECTION 7: Data & Privacy */}
        {renderSectionHeader('Data & Privacy')}
        <TouchableOpacity style={[styles.item, { backgroundColor: colors.card, borderBottomColor: colors.border }]} onPress={exportData}>
          <View style={styles.itemLeft}>
            <View style={[styles.iconContainer, { backgroundColor: '#2196F310' }]}>
              <Ionicons name="download-outline" size={20} color="#2196F3" />
            </View>
            <Text style={[styles.itemLabel, { color: colors.text }]}>Export My Data</Text>
          </View>
          {isExporting && <ActivityIndicator size="small" color="#2196F3" />}
        </TouchableOpacity>

        <TouchableOpacity style={[styles.item, { backgroundColor: colors.card, borderBottomColor: colors.border }]} onPress={deleteAccount}>
          <View style={styles.itemLeft}>
            <View style={[styles.iconContainer, { backgroundColor: '#F4433610' }]}>
              <Ionicons name="trash-outline" size={20} color="#F44336" />
            </View>
            <Text style={[styles.itemLabel, { color: '#F44336' }]}>Delete Account</Text>
          </View>
        </TouchableOpacity>

        <View style={[styles.syncBlock, { backgroundColor: colors.card }]}>
          <Text style={[styles.syncText, { color: colors.textSecondary }]}>
            {queueCount} items pending sync
          </Text>
          {queueCount > 0 && (
            <TouchableOpacity style={[styles.syncButton, { backgroundColor: colors.primary }]} onPress={syncNow}>
              <Text style={styles.syncButtonText}>Sync Now</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* SECTION 8: About */}
        {renderSectionHeader('About')}
        {renderSettingItem('information-circle-outline', 'App Version', '1.0.0', undefined, 'text')}
        {renderSettingItem('star-outline', 'Rate App', undefined, () => {})}
        {renderSettingItem('chatbubble-outline', 'Send Feedback', undefined, () => {})}
        {renderSettingItem('shield-checkmark-outline', 'Privacy Policy', undefined, () => {})}

        {/* SECTION 9: Sign Out */}
        <TouchableOpacity 
          style={[styles.logoutBtn, { borderTopColor: colors.border, borderBottomColor: colors.border }]}
          onPress={() => Alert.alert('Sign Out', 'Are you sure?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Sign Out', style: 'destructive', onPress: async () => { await signOut(); clearUser(); } }
          ])}
        >
          <Text style={styles.logoutBtnText}>Sign Out</Text>
        </TouchableOpacity>

        <View style={styles.madeWith}>
          <Text style={[styles.madeWithText, { color: colors.textSecondary }]}>Made with 💛 in Ghana 🇬🇭</Text>
        </View>

      </ScrollView>

      {/* Edit Modal */}
      <Modal visible={editModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Edit {editingField?.label}</Text>
            <TextInput
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
              value={editingField?.value}
              onChangeText={(text) => setEditingField(prev => prev ? { ...prev, value: text } : null)}
              autoFocus
              keyboardType={editingField?.type === 'number' ? 'numeric' : 'default'}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity onPress={() => setEditModalVisible(false)}><Text style={{ color: colors.textSecondary, marginRight: 20 }}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity onPress={saveField} style={[styles.saveBtn, { backgroundColor: colors.primary }]}><Text style={styles.saveBtnText}>Save</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingVertical: 12, paddingHorizontal: 16, borderBottomWidth: 1 },
  headerRow: { flexDirection: 'row', alignItems: 'center' },
  backBtn: { marginRight: 8, padding: 4 },
  headerTitle: { fontSize: 24, fontWeight: 'bold' },
  scrollContent: { paddingBottom: 60 },
  sectionHeader: { paddingHorizontal: 20, paddingTop: 25, paddingBottom: 10 },
  sectionTitle: { fontSize: 13, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1.2 },
  item: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1 },
  itemLeft: { flexDirection: 'row', alignItems: 'center' },
  iconContainer: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  itemLabel: { fontSize: 16, fontWeight: '500' },
  itemRight: { flexDirection: 'row', alignItems: 'center' },
  itemValue: { fontSize: 14, marginRight: 8 },
  sliderContainer: { paddingHorizontal: 20, paddingVertical: 15, borderBottomWidth: 1 },
  sliderHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  slider: { width: '100%', height: 40 },
  sliderHint: { fontSize: 12, marginTop: 4 },
  personalityContainer: { paddingHorizontal: 20, paddingVertical: 10, borderBottomWidth: 1 },
  personaItem: { borderWidth: 1, borderColor: 'transparent', borderRadius: 12, padding: 12, marginBottom: 10 },
  personaRow: { flexDirection: 'row', alignItems: 'center' },
  personaInfo: { marginLeft: 12, flex: 1 },
  personaName: { fontSize: 15, fontWeight: '700' },
  personaDesc: { fontSize: 12 },
  personaPreview: { fontSize: 12, marginTop: 8, paddingLeft: 32 },
  syncBlock: { margin: 20, padding: 15, borderRadius: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  syncText: { fontSize: 14 },
  syncButton: { paddingHorizontal: 15, paddingVertical: 8, borderRadius: 8 },
  syncButtonText: { color: '#FFF', fontWeight: 'bold', fontSize: 12 },
  logoutBtn: { marginTop: 30, paddingVertical: 15, alignItems: 'center', borderTopWidth: 1, borderBottomWidth: 1, backgroundColor: 'transparent' },
  logoutBtnText: { color: '#F44336', fontSize: 16, fontWeight: 'bold' },
  madeWith: { marginTop: 30, alignItems: 'center' },
  madeWithText: { fontSize: 12 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 25 },
  modalContent: { borderRadius: 20, padding: 25, shadowColor: '#000', shadowRadius: 10, elevation: 10 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 20 },
  input: { height: 50, borderWidth: 1, borderRadius: 12, paddingHorizontal: 15, fontSize: 16, marginBottom: 20 },
  modalButtons: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center' },
  saveBtn: { paddingHorizontal: 25, paddingVertical: 10, borderRadius: 10 },
  saveBtnText: { color: '#FFF', fontWeight: 'bold' },
});
