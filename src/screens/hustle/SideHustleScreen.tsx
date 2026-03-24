import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Modal,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../context/ThemeContext';
import { useUserStore } from '../../store/userStore';
import { useEmergencyStore } from '../../store/emergencyStore';
import { formatCurrency } from '../../utils/formatters';

const { width } = Dimensions.get('window');

interface Hustle {
  id: string;
  name: string;
  emoji: string;
  category: string;
  startupCost: number;
  monthlyEarnings: [number, number];
  difficulty: 'Easy' | 'Medium' | 'Hard';
  time: number;
  perfectFor: string;
  skills: string[];
}

const HUSTLES: Hustle[] = [
  {
    id: '1',
    name: 'Graphic Design',
    emoji: '🎨',
    category: 'Digital',
    startupCost: 100,
    monthlyEarnings: [400, 1200],
    difficulty: 'Medium',
    time: 10,
    perfectFor: 'Creative students with laptops',
    skills: ['design', 'creativity']
  },
  {
    id: '2',
    name: 'Social Media Management',
    emoji: '📱',
    category: 'Digital',
    startupCost: 0,
    monthlyEarnings: [300, 1000],
    difficulty: 'Medium',
    time: 8,
    perfectFor: 'Social media enthusiasts',
    skills: ['social media', 'communication']
  },
  {
    id: '3',
    name: 'Thrifting & Resale',
    emoji: '👗',
    category: 'Fashion',
    startupCost: 200,
    monthlyEarnings: [500, 1500],
    difficulty: 'Easy',
    time: 12,
    perfectFor: 'Fashion-forward students',
    skills: ['fashion', 'sales']
  },
  {
    id: '4',
    name: 'Phone Accessories',
    emoji: '🛍️',
    category: 'Resale',
    startupCost: 300,
    monthlyEarnings: [600, 2000],
    difficulty: 'Easy',
    time: 15,
    perfectFor: 'Social connectors on campus',
    skills: ['sales', 'networking']
  },
  {
    id: '5',
    name: 'Laundry Service',
    emoji: '🧺',
    category: 'Services',
    startupCost: 50,
    monthlyEarnings: [300, 800],
    difficulty: 'Easy',
    time: 10,
    perfectFor: 'Organized & hardworking students',
    skills: ['hard work', 'reliability']
  },
  {
    id: '6',
    name: 'Tutoring',
    emoji: '📚',
    category: 'Academic',
    startupCost: 0,
    monthlyEarnings: [400, 1200],
    difficulty: 'Medium',
    time: 6,
    perfectFor: 'High-performing students',
    skills: ['teaching', 'academics']
  },
  {
    id: '7',
    name: 'Web Development',
    emoji: '💻',
    category: 'Tech',
    startupCost: 0,
    monthlyEarnings: [800, 3000],
    difficulty: 'Hard',
    time: 15,
    perfectFor: 'IT/CS students',
    skills: ['programming', 'tech']
  },
];

const CATEGORIES = [
  { name: 'All', icon: 'apps-outline' },
  { name: 'Digital', icon: 'phone-portrait-outline' },
  { name: 'Fashion', icon: 'shirt-outline' },
  { name: 'Academic', icon: 'book-outline' },
  { name: 'Resale', icon: 'cart-outline' },
  { name: 'Services', icon: 'construct-outline' },
  { name: 'Tech', icon: 'laptop-outline' },
];

export default function SideHustleScreen({ navigation }: any) {
  const { colors, isDark } = useTheme();
  const { user } = useUserStore();
  const { balance: emergencyBalance } = useEmergencyStore();
  const [selectedCat, setSelectedCat] = useState('All');
  const [detailedHustle, setDetailedHustle] = useState<Hustle | null>(null);

  const filteredHustles = selectedCat === 'All' 
    ? HUSTLES 
    : HUSTLES.filter(h => h.category === selectedCat);

  const getDifficultyColor = (d: string) => {
    if (d === 'Easy') return '#4CAF50';
    if (d === 'Medium') return '#FF9800';
    return '#F44336';
  };

  const recommended = React.useMemo(() => {
    if (emergencyBalance < 100) return HUSTLES[1]; // Social Media
    if (emergencyBalance > 500) return HUSTLES[6]; // Web Dev
    return HUSTLES[0]; // Graphic Design
  }, [emergencyBalance]);

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.goBack();
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      <View style={styles.navBar}>
        <TouchableOpacity onPress={handleBack} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={28} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.navTitle, { color: colors.text }]}>Side Hustle Hub</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* AI ADVISOR */}
        <View style={[styles.advisorCard, { backgroundColor: isDark ? 'rgba(76, 175, 80, 0.05)' : '#F1F8E9', borderColor: '#C8E6C9' }]}>
          <View style={styles.advisorHeader}>
            <View style={[styles.avatarCircle, { backgroundColor: colors.primary }]}>
              <Ionicons name="sparkles" size={20} color="#FFF" />
            </View>
            <View>
              <Text style={[styles.advisorName, { color: colors.text }]}>AI Hustle Advisor</Text>
              <Text style={[styles.advisorSubtitle, { color: colors.textSecondary }]}>Personalized for {user?.name}</Text>
            </View>
          </View>
          <Text style={[styles.advisorMsg, { color: colors.textSecondary }]}>
            "Based on your <Text style={{fontWeight:'700', color: colors.text}}>{formatCurrency(emergencyBalance)}</Text> savings buffer, I recommend starting with <Text style={{fontWeight:'700', color: colors.primary}}>{recommended.name}</Text>."
          </Text>
          <TouchableOpacity 
            style={[styles.advisorAction, { backgroundColor: colors.primary }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              setDetailedHustle(recommended);
            }}
          >
            <Text style={styles.advisorActionTxt}>View Details</Text>
          </TouchableOpacity>
        </View>

        {/* CATEGORIES */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Categories</Text>
        </View>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false} 
          style={styles.catScroll}
          contentContainerStyle={styles.catContent}
        >
          {CATEGORIES.map(cat => (
            <TouchableOpacity 
              key={cat.name}
              style={[
                styles.catBtn, 
                { backgroundColor: colors.card, borderColor: colors.border },
                selectedCat === cat.name && { backgroundColor: colors.primary, borderColor: colors.primary }
              ]}
              onPress={() => {
                setSelectedCat(cat.name);
                Haptics.selectionAsync();
              }}
            >
              <Ionicons 
                name={cat.icon as any} 
                size={18} 
                color={selectedCat === cat.name ? '#FFF' : colors.textSecondary} 
              />
              <Text style={[styles.catText, { color: colors.textSecondary }, selectedCat === cat.name && { color: '#FFF' }]}>
                {cat.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* LIST */}
        <View style={styles.list}>
          {filteredHustles.map(h => (
            <TouchableOpacity 
              key={h.id} 
              style={[styles.hustleCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              activeOpacity={0.9}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setDetailedHustle(h);
              }}
            >
              <View style={styles.cardHeader}>
                <View style={[styles.emojiCircle, { backgroundColor: isDark ? colors.gray100 : '#F5F5F5' }]}>
                  <Text style={styles.emojiText}>{h.emoji}</Text>
                </View>
                <View style={styles.headerText}>
                  <Text style={[styles.hustleName, { color: colors.text }]}>{h.name}</Text>
                  <Text style={[styles.hustleCat, { color: colors.textTertiary }]}>{h.category}</Text>
                </View>
                <View style={[styles.diffBadge, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : '#FAFAFA', borderColor: getDifficultyColor(h.difficulty) }]}>
                  <Text style={[styles.diffText, { color: getDifficultyColor(h.difficulty) }]}>{h.difficulty}</Text>
                </View>
              </View>

              <View style={[styles.statsRow, { borderTopColor: colors.border }]}>
                <View style={styles.statItem}>
                  <Text style={[styles.statLabel, { color: colors.textTertiary }]}>STARTUP</Text>
                  <Text style={[styles.statVal, { color: colors.text }]}>{formatCurrency(h.startupCost)}</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={[styles.statLabel, { color: colors.textTertiary }]}>MONTHLY EST.</Text>
                  <Text style={[styles.statVal, { color: colors.primary }]}>₵{h.monthlyEarnings[0]}-{h.monthlyEarnings[1]}</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={[styles.statLabel, { color: colors.textTertiary }]}>TIME</Text>
                  <Text style={[styles.statVal, { color: colors.text }]}>{h.time}h/wk</Text>
                </View>
              </View>

              <View style={[styles.cardFooter, { backgroundColor: isDark ? 'rgba(255,255,255,0.02)' : '#FAFAFA' }]}>
                <Ionicons name="sparkles" size={14} color={colors.primary} />
                <Text style={[styles.perfectFor, { color: colors.textSecondary }]} numberOfLines={1}>Perfect for {h.perfectFor}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* TRACKER FOOTER */}
        <TouchableOpacity 
          style={[styles.trackCard, { backgroundColor: colors.primary }]}
          onPress={() => { 
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            navigation.navigate('Wealth', { screen: 'BusinessHub' }); 
          }}
        >
          <View style={styles.trackInfo}>
            <Text style={styles.trackTitle}>Track Your Business</Text>
            <Text style={styles.trackSub}>Log profits and manage growth.</Text>
          </View>
          <View style={styles.trackIconCircle}>
            <Ionicons name="arrow-forward" size={24} color={colors.primary} />
          </View>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Detail Modal */}
      <Modal visible={!!detailedHustle} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            {detailedHustle && (
              <>
                <View style={styles.modalHeader}>
                  <View style={[styles.modalEmojiCircle, { backgroundColor: colors.background }]}>
                    <Text style={styles.modalEmoji}>{detailedHustle.emoji}</Text>
                  </View>
                  <View style={{ flex: 1, marginLeft: 15 }}>
                     <Text style={[styles.modalTitle, { color: colors.text }]}>{detailedHustle.name}</Text>
                     <Text style={[styles.modalCat, { color: colors.textTertiary }]}>{detailedHustle.category.toUpperCase()}</Text>
                  </View>
                  <TouchableOpacity onPress={() => setDetailedHustle(null)}>
                    <Ionicons name="close-circle" size={28} color={colors.textTertiary} />
                  </TouchableOpacity>
                </View>

                <View style={styles.modalBody}>
                  <Text style={[styles.modalDesc, { color: colors.textSecondary }]}>
                    {detailedHustle.perfectFor}
                  </Text>
                  
                  <View style={styles.skillsRow}>
                    {detailedHustle.skills.map(s => (
                      <View key={s} style={[styles.skillBadge, { backgroundColor: colors.primary + '15' }]}>
                        <Text style={[styles.skillText, { color: colors.primary }]}>#{s}</Text>
                      </View>
                    ))}
                  </View>

                  <View style={[styles.modalStats, { backgroundColor: colors.background }]}>
                    <ModalStat label="Startup" value={formatCurrency(detailedHustle.startupCost)} color={colors.text} />
                    <ModalStat label="Monthly" value={`₵${detailedHustle.monthlyEarnings[0]}-${detailedHustle.monthlyEarnings[1]}`} color={colors.primary} />
                    <ModalStat label="Time" value={`${detailedHustle.time}h/wk`} color={colors.text} />
                  </View>

                  <TouchableOpacity 
                    style={[styles.startBtn, { backgroundColor: colors.primary }]}
                    onPress={() => {
                      setDetailedHustle(null);
                      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                      navigation.navigate('Wealth', { screen: 'BusinessHub' });
                    }}
                  >
                    <Text style={styles.startBtnText}>Start This Hustle 🚀</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function ModalStat({ label, value, color }: { label: string, value: string, color: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.mStat}>
      <Text style={[styles.mStatLabel, { color: colors.textTertiary }]}>{label}</Text>
      <Text style={[styles.mStatValue, { color }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  navBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12, marginBottom: 10 },
  backBtn: { padding: 8, marginLeft: -8 },
  navTitle: { fontSize: 18, fontWeight: '800' },
  
  scrollContent: { paddingHorizontal: 20, paddingBottom: 40 },
  
  advisorCard: {
    borderRadius: 24,
    padding: 20,
    marginTop: 10,
    borderWidth: 1,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 2
  },
  advisorHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  advisorName: { fontSize: 16, fontWeight: '800' },
  advisorSubtitle: { fontSize: 12, fontWeight: '600' },
  advisorMsg: { fontSize: 14, lineHeight: 22, fontWeight: '600' },
  advisorAction: { marginTop: 20, paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  advisorActionTxt: { fontWeight: '900', fontSize: 14, color: '#FFF' },
  
  sectionHeader: { marginTop: 32, marginBottom: 16 },
  sectionTitle: { fontSize: 18, fontWeight: '900' },
  
  catScroll: { marginBottom: 20, marginHorizontal: -20 },
  catContent: { paddingHorizontal: 20 },
  catBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
    marginRight: 10,
    borderWidth: 1,
  },
  catText: { marginLeft: 8, fontSize: 14, fontWeight: '700' },
  
  list: { gap: 16 },
  hustleCard: {
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', padding: 20 },
  emojiCircle: {
    width: 54,
    height: 54,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  emojiText: { fontSize: 26 },
  headerText: { flex: 1 },
  hustleName: { fontSize: 17, fontWeight: '800' },
  hustleCat: { fontSize: 12, fontWeight: '700', marginTop: 2, letterSpacing: 0.5 },
  diffBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1 },
  diffText: { fontSize: 10, fontWeight: '900' },
  
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 20,
    borderTopWidth: 1,
  },
  statItem: { alignItems: 'flex-start' },
  statLabel: { fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  statVal: { fontSize: 16, fontWeight: '900', marginTop: 4 },
  
  cardFooter: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12, gap: 8 },
  perfectFor: { fontSize: 12, fontWeight: '700', flex: 1 },
  
  trackCard: {
    borderRadius: 24,
    padding: 24,
    marginTop: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.15, shadowRadius: 16, elevation: 8
  },
  trackInfo: { flex: 1 },
  trackTitle: { fontSize: 20, fontWeight: '900', color: '#FFF' },
  trackSub: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 4, fontWeight: '600' },
  trackIconCircle: { width: 48, height: 48, borderRadius: 16, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center' },

  // Modal Styles
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 24, paddingBottom: 50 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 24 },
  modalEmojiCircle: { width: 60, height: 60, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  modalEmoji: { fontSize: 32 },
  modalTitle: { fontSize: 24, fontWeight: '900' },
  modalCat: { fontSize: 12, fontWeight: '800', marginTop: 4, letterSpacing: 1 },
  modalBody: { marginTop: 10 },
  modalDesc: { fontSize: 16, lineHeight: 24, fontWeight: '600', marginBottom: 20 },
  skillsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 },
  skillBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
  skillText: { fontSize: 12, fontWeight: '800' },
  modalStats: { flexDirection: 'row', padding: 20, borderRadius: 20, justifyContent: 'space-between', marginBottom: 30 },
  mStat: { alignItems: 'center', flex: 1 },
  mStatLabel: { fontSize: 11, fontWeight: '800', marginBottom: 6 },
  mStatValue: { fontSize: 16, fontWeight: '900' },
  startBtn: { height: 60, borderRadius: 20, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4 },
  startBtnText: { color: 'white', fontSize: 18, fontWeight: '900' },
});
