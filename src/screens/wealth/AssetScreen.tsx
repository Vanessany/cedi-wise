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
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../ThemeContext';
import { useAssetStore } from '../../store/assetStore';
import { useUserStore } from '../../store/userStore';
import { formatCurrency } from '../../utils/netWorthCalculator';
import { calculateDepreciation, getDepreciationCategory } from '../../utils/depreciationCalculator';
import { Asset } from '../../types';

const { width } = Dimensions.get('window');

const ASSET_TYPES = [
  { id: 'financial', label: 'Financial', icon: 'cash', color: '#2D8A4E' },
  { id: 'physical', label: 'Physical', icon: 'cube', color: '#9b59b6' },
  { id: 'business', label: 'Business', icon: 'briefcase', color: '#34495e' },
];

const PHYSICAL_CATEGORIES = [
  { label: 'Electronics', value: 'electronics' },
  { label: 'Furniture', value: 'furniture' },
  { label: 'Vehicle', value: 'vehicle' },
  { label: 'Jewelry', value: 'jewelry' },
  { label: 'Other', value: 'other' },
];

export default function AssetScreen() {
  const { colors } = useTheme();
  const { user } = useUserStore();
  const { assets, loading, addAsset, updateAsset, deleteAsset, loadAssets } = useAssetStore();

  const [activeTab, setActiveTab] = React.useState<'financial' | 'physical' | 'business'>('financial');
  const [modalVisible, setModalVisible] = React.useState(false);

  // Form State
  const [name, setName] = React.useState('');
  const [category, setCategory] = React.useState('electronics');
  const [purchasePrice, setPurchasePrice] = React.useState('');
  const [currentValue, setCurrentValue] = React.useState('');
  const [purchaseDate, setPurchaseDate] = React.useState(new Date().toISOString().split('T')[0]);

  React.useEffect(() => {
    if (user?.id) loadAssets(user.id);
  }, [user?.id]);

  const filteredAssets = assets.filter(a => a.type === activeTab);

  const handleSaveAsset = async () => {
    if (!user?.id || !name || !currentValue) {
      Alert.alert('Chale!', 'Please fill in the name and current value.');
      return;
    }

    const assetData: Omit<Asset, 'id' | 'user_id' | 'created_at' | 'updated_at'> = {
      name,
      type: activeTab,
      category: category as any,
      purchase_price: Number(purchasePrice) || Number(currentValue),
      current_value: Number(currentValue),
      purchase_date: purchaseDate,
      status: 'active',
      condition: 'good',
      is_insured: false,
      insurance_cost: null,
      photo_url: null,
      notes: null,
    };

    await addAsset(user.id, assetData);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setModalVisible(false);
    resetForm();
  };

  const resetForm = () => {
    setName('');
    setCategory('electronics');
    setPurchasePrice('');
    setCurrentValue('');
    setPurchaseDate(new Date().toISOString().split('T')[0]);
  };

  const renderTabs = () => (
    <View style={styles.tabs}>
      {ASSET_TYPES.map(type => (
        <TouchableOpacity
          key={type.id}
          style={[
            styles.tab,
            activeTab === type.id && { backgroundColor: colors.primary + '15', borderColor: colors.primary }
          ]}
          onPress={() => {
            setActiveTab(type.id as any);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }}
        >
          <Ionicons 
            name={type.icon as any} 
            size={18} 
            color={activeTab === type.id ? colors.primary : colors.textSecondary} 
          />
          <Text style={[
            styles.tabLabel, 
            { color: activeTab === type.id ? colors.primary : colors.textSecondary }
          ]}>
            {type.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderAssetItem = (asset: Asset) => {
    const dep = activeTab === 'physical' ? calculateDepreciation(asset) : null;
    const catInfo = activeTab === 'physical' ? getDepreciationCategory(asset.category) : null;

    return (
      <View key={asset.id} style={[styles.assetCard, { backgroundColor: colors.card }]}>
        <View style={styles.assetHeader}>
          <View>
            <Text style={[styles.assetName, { color: colors.text }]}>{asset.name}</Text>
            <Text style={[styles.assetSub, { color: colors.textSecondary }]}>
              {activeTab === 'physical' ? asset.category.toUpperCase() : activeTab.toUpperCase()}
            </Text>
          </View>
          <Text style={[styles.assetValue, { color: colors.primary }]}>
            {formatCurrency(Number(asset.current_value))}
          </Text>
        </View>

        <View style={[styles.depContainer, { backgroundColor: colors.background + '80' }]}>
          <View style={styles.depHeaderRow}>
            <Ionicons name="analytics" size={14} color={colors.primary} />
            <Text style={[styles.depHeaderTitle, { color: colors.primary }]}>VALUE INSIGHTS</Text>
          </View>
          
          {(dep && dep.totalLost > 0) ? (
            <>
              <View style={styles.depRow}>
                <Text style={[styles.depLabel, { color: colors.textSecondary }]}>Value Lost</Text>
                <Text style={[styles.depAmount, { color: '#e74c3c' }]}>-{formatCurrency(dep.totalLost)}</Text>
              </View>
              <View style={styles.depBarBase}>
                <View style={[styles.depBarFill, { width: `${Math.min(100, dep.percentLost)}%`, backgroundColor: '#e74c3c' }]} />
              </View>
              <Text style={[styles.depNote, { color: colors.textSecondary }]}>
                {catInfo?.message}
              </Text>
              {dep.remainingLife !== null && (
                <Text style={[styles.lifeNote, { color: colors.primary }]}>
                  Est. replacement in: {dep.remainingLife} months ⏳
                </Text>
              )}
            </>
          ) : (
            <Text style={[styles.depNote, { color: colors.textSecondary, fontStyle: 'italic' }]}>
              {activeTab === 'physical' 
                ? "No depreciation detected yet. We'll update this weekly based on Ghana market rates for " + asset.category + ". 📈"
                : "Financial assets generally appreciate or stay stable. Keep stacking! 💰"}
            </Text>
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        {renderTabs()}
        
        {filteredAssets.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>📦</Text>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No {activeTab} assets yet, chale. Ready to track your wealth?
            </Text>
          </View>
        ) : (
          filteredAssets.map(renderAssetItem)
        )}
      </ScrollView>

      <TouchableOpacity 
        style={[styles.fab, { backgroundColor: colors.primary }]}
        onPress={() => setModalVisible(true)}
      >
        <Ionicons name="add" size={32} color="#FFF" />
      </TouchableOpacity>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Add {activeTab} Asset</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView>
              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>NAME</Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.border }]}
                  placeholder="e.g. MacBook Pro M1"
                  placeholderTextColor={colors.textSecondary + '80'}
                  value={name}
                  onChangeText={setName}
                />
              </View>

              {activeTab === 'physical' && (
                <>
                  <View style={styles.inputGroup}>
                    <Text style={[styles.label, { color: colors.textSecondary }]}>CATEGORY</Text>
                    <View style={styles.catGrid}>
                      {PHYSICAL_CATEGORIES.map(cat => (
                        <TouchableOpacity
                          key={cat.value}
                          style={[
                            styles.catToggle,
                            { borderColor: colors.border },
                            category === cat.value && { backgroundColor: colors.primary, borderColor: colors.primary }
                          ]}
                          onPress={() => setCategory(cat.value)}
                        >
                          <Text style={[
                            styles.catToggleText,
                            { color: category === cat.value ? '#FFF' : colors.textSecondary }
                          ]}>{cat.label}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={[styles.label, { color: colors.textSecondary }]}>PURCHASE PRICE (GH₵)</Text>
                    <TextInput
                      style={[styles.input, { color: colors.text, borderColor: colors.border }]}
                      placeholder="0.00"
                      keyboardType="numeric"
                      value={purchasePrice}
                      onChangeText={setPurchasePrice}
                    />
                  </View>
                </>
              )}

              <View style={styles.inputGroup}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>CURRENT VALUE (GH₵)</Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.border }]}
                  placeholder="0.00"
                  keyboardType="numeric"
                  value={currentValue}
                  onChangeText={setCurrentValue}
                />
              </View>

              <TouchableOpacity 
                style={[styles.saveBtn, { backgroundColor: colors.primary }]}
                onPress={handleSaveAsset}
              >
                <Text style={styles.saveBtnText}>Record Asset</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, paddingBottom: 100 },
  tabs: { 
    flexDirection: 'row', 
    marginBottom: 24,
    justifyContent: 'space-between',
  },
  tab: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 4,
    justifyContent: 'center',
  },
  tabLabel: { marginLeft: 6, fontSize: 13, fontWeight: '700' },
  assetCard: {
    borderRadius: 24,
    padding: 20,
    marginBottom: 16,
  },
  assetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  assetName: { fontSize: 17, fontWeight: '700' },
  assetSub: { fontSize: 11, fontWeight: '800', marginTop: 4, letterSpacing: 0.5 },
  assetValue: { fontSize: 18, fontWeight: '800' },
  depContainer: {
    marginTop: 16,
    padding: 16,
    borderRadius: 20,
  },
  depHeaderRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  depHeaderTitle: { fontSize: 10, fontWeight: '900', letterSpacing: 1, marginLeft: 6 },
  depRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  depLabel: { fontSize: 12, fontWeight: '600' },
  depAmount: { fontSize: 14, fontWeight: '700' },
  depBarBase: { height: 6, borderRadius: 3, backgroundColor: '#EEEEEE', overflow: 'hidden', marginBottom: 12 },
  depBarFill: { height: '100%' },
  depNote: { fontSize: 12, lineHeight: 18 },
  lifeNote: { fontSize: 12, fontWeight: '700', marginTop: 12 },
  emptyState: { alignItems: 'center', marginTop: 100 },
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
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catToggle: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  catToggleText: { fontSize: 13, fontWeight: '700' },
  saveBtn: {
    height: 56,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },
  saveBtnText: { color: '#FFF', fontSize: 17, fontWeight: '800' },
});
