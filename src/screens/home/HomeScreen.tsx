import React, { useEffect, useState, useRef } from 'react';
import { 
  View, Text, StyleSheet, ScrollView, TouchableOpacity, StatusBar, 
  RefreshControl, BackHandler, Platform, Alert, AppState, Modal 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import * as Clipboard from 'expo-clipboard';
import { parseMomoSms } from '../../services/momoParser';
import { useToast } from '../../context/ToastContext';
import { useUserStore } from '../../store/userStore';
import { useBudgetStore } from '../../store/budgetStore';
import { useEmergencyStore } from '../../store/emergencyStore';
import { usePortfolioStore } from '../../store/portfolioStore';
import { useQuizStore } from '../../store/quizStore';
import FuelGauge from '../../components/FuelGauge';
import QuickLogModal, { QuickLogCategory } from '../../components/QuickLogModal';
import MomoImportModal from '../../components/MomoImportModal';
import FeatureCard from '../../components/FeatureCard';
import { navigate } from '../../services/navigation';
import { useNetWorthStore } from '../../store/netWorthStore';
import { useBuddyStore } from '../../store/buddyStore';
import { Ionicons } from '@expo/vector-icons';
import { formatCurrency, formatDate, getGreeting } from '../../utils/formatters';
import { SkeletonLoader } from '../../components/SkeletonLoader';
import { useTheme } from '../../context/ThemeContext';
import { 
  registerForPushNotifications, 
  scheduleMorningCheckin, 
  scheduleNightCheckin 
} from '../../services/notifications';

const QUICK_CATEGORIES: QuickLogCategory[] = [
  { id: '1', name: 'Food', emoji: '🍚', color: '#FF9800', commonAmounts: [15, 20, 25, 30, 40, 50] },
  { id: '2', name: 'Transport', emoji: '🚌', color: '#2196F3', commonAmounts: [5, 10, 15, 20] },
  { id: '3', name: 'Data', emoji: '📱', color: '#9C27B0', commonAmounts: [10, 20, 30, 50] },
  { id: '4', name: 'Hair', emoji: '💇', color: '#E91E63', commonAmounts: [30, 50, 80, 100] },
  { id: '5', name: 'Shopping', emoji: '👗', color: '#00BCD4', commonAmounts: [50, 100, 150] },
  { id: '6', name: 'Fun', emoji: '🎉', color: '#FFC107', commonAmounts: [50, 100, 200] },
  { id: '7', name: 'School', emoji: '📚', color: '#3F51B5', commonAmounts: [20, 50, 100] },
  { id: '8', name: 'Health', emoji: '💊', color: '#F44336', commonAmounts: [20, 50] },
  { id: '9', name: 'Other', emoji: '🔧', color: '#607D8B', commonAmounts: [10, 20, 50] },
];

export default function HomeScreen({ navigation }: any) {
  const { colors, isDark } = useTheme();
  const { user } = useUserStore();
  const { showToast } = useToast();
  const { 
    dailyBudget, 
    todaySpent, 
    monthSpent, 
    monthRemaining, 
    daysRemaining, 
    initializeBudget, 
    loading: budgetLoading,
    survivalMode 
  } = useBudgetStore();
  
  const { balance: emergencyBalance, percentage: emergencyPct, loadFund } = useEmergencyStore();
  const { summary, loadPortfolio } = usePortfolioStore();
  const { levels, loadProgress } = useQuizStore();
  const { currentNetWorth, loadHistory } = useNetWorthStore();
  const { connections, loadConnections } = useBuddyStore();
  
  const [refreshing, setRefreshing] = useState(false);
  const [showNotificationPrompt, setShowNotificationPrompt] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<QuickLogCategory | null>(null);
  const [showMomoModal, setShowMomoModal] = useState(false);
  const [showAutoGuide, setShowAutoGuide] = useState(false);
  
  const greeting = getGreeting();
  const firstName = user?.name ? user.name.split(' ')[0] : 'Friend';
  
  const remainingToday = dailyBudget - todaySpent;
  const percentUsed = dailyBudget > 0 ? (todaySpent / dailyBudget) * 100 : 0;

  const lastProcessedClipRef = useRef<string>('');

  const checkClipboardForAlert = async () => {
    try {
      const hasStr = await Clipboard.hasStringAsync();
      if (!hasStr) return;
      const text = await Clipboard.getStringAsync();
      if (!text || text.trim() === lastProcessedClipRef.current) return;

      const parsed = parseMomoSms(text);
      if (parsed.success && parsed.amount > 0) {
        lastProcessedClipRef.current = text.trim();
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setShowMomoModal(true);
      }
    } catch {
      // ignore
    }
  };
  
  const loadData = async () => {
    if (user?.id) {
      // 1. Budget loads first (hydrates in <5ms from local cache)
      await initializeBudget(user.id);

      // 2. Secondary background stores load without blocking UI
      Promise.all([
        loadFund(user.id, user.monthly_allowance || 600),
        loadPortfolio(user.id),
        loadProgress(user.id),
        loadHistory(user.id),
        loadConnections(user.id),
      ]).catch(() => {});
    }
  };

  useEffect(() => {
    console.log('[CediWise] HomeScreen loaded - Version: 1.0.1 (Fast Cache)');
    loadData();
    setShowNotificationPrompt(true);

    // Check clipboard on initial render
    checkClipboardForAlert();

    // Check whenever app returns to foreground (iOS Shortcuts / Android switch)
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active') {
        checkClipboardForAlert();
      }
    });

    return () => subscription.remove();
  }, [user?.id]);

  const onRefresh = async () => {
    setRefreshing(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await loadData();
    setRefreshing(false);
    showToast('Dashboard updated!', 'success');
  };

  const handleEnableNotifications = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const token = await registerForPushNotifications();
    if (token && user) {
      // Schedule basic reminders
      await scheduleMorningCheckin(
        user.name || 'Friend', 
        dailyBudget, 
        daysRemaining, 
        monthRemaining, 
        user.current_streak || 0, 
        user.personality || 'coach_esi'
      );
      await scheduleNightCheckin(todaySpent, dailyBudget);
      
      showToast('Notifications enabled! 🔥', 'success');
      setShowNotificationPrompt(false);
    } else {
      Alert.alert(
        "Permissions Required", 
        "Please enable notifications in your phone settings to get reminders.",
        [{ text: "OK" }]
      );
    }
  };

  const handleExit = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    Alert.alert(
      "Return to Expo",
      "Do you want to leave Cedi Wise and return to the Expo Go home screen?",
      [
        { text: "Stay here", style: "cancel" },
        { 
          text: "Go Home", 
          onPress: () => {
            if (Platform.OS === 'android') {
              BackHandler.exitApp();
            } else {
              // iOS doesn't allow programmatically closing apps
              Alert.alert(
                "Leaving on iPhone", 
                "On iPhone, swipe down with three fingers (or long press with three fingers) to open the Expo Menu, then tap 'Go to Home'.",
                [{ text: "OK" }]
              );
            }
          }
        }
      ]
    );
  };

  const navigateTo = (screen: string, params?: any) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      navigation.navigate(screen, params);
    } catch {
      navigate(screen, params);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      
      {survivalMode && (
        <TouchableOpacity 
          style={styles.survivalBanner} 
          onPress={() => navigateTo('Survival')}
          activeOpacity={0.9}
        >
          <Text style={styles.survivalBannerText}>🚨 SURVIVAL MODE ACTIVE — {formatCurrency(monthRemaining)} for {daysRemaining} days</Text>
          <Ionicons name="chevron-forward" size={16} color="#FFF" />
        </TouchableOpacity>
      )}

      {showNotificationPrompt && (
        <TouchableOpacity 
          style={[styles.notifPrompt, { backgroundColor: colors.primaryLight, borderBottomColor: colors.border }]}
          onPress={handleEnableNotifications}
        >
          <View style={styles.notifPromptContent}>
            <Ionicons name="notifications" size={20} color={colors.primary} />
            <Text style={[styles.notifPromptText, { color: colors.primary }]}>Tap here to enable reminders! 🔥</Text>
          </View>
          <TouchableOpacity onPress={(e) => { 
            e.stopPropagation();
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); 
            setShowNotificationPrompt(false); 
          }}>
            <Ionicons name="close" size={20} color={colors.textSecondary} />
          </TouchableOpacity>
        </TouchableOpacity>
      )}

      <ScrollView 
        contentContainerStyle={styles.scroll} 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      >
        
        {/* HEADER */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.greeting, { color: colors.text }]}>{greeting}, {firstName}! 👋</Text>
            <Text style={[styles.dateText, { color: colors.textSecondary }]}>{formatDate(new Date())}</Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity 
              style={styles.buddyIcon} 
              onPress={() => navigateTo('Buddy')}
            >
              <Ionicons name="people" size={24} color={colors.primary} />
              {connections.some(c => c.status === 'pending' && !c.is_initiator) && (
                <View style={[styles.notifBadge, { borderColor: colors.background }]} />
              )}
            </TouchableOpacity>
            {(user?.current_streak || 0) > 0 && (
              <View style={[styles.streakBadge, { backgroundColor: isDark ? colors.gray100 : '#FFF3E0' }]}>
                <Text style={[styles.streakTxt, { color: isDark ? colors.secondary : '#E65100' }]}>🔥 {user?.current_streak}</Text>
              </View>
            )}
          </View>
        </View>

        {/* HERO BUDGET CARD */}
        {budgetLoading ? (
          <SkeletonLoader variant="card" height={160} style={{ marginBottom: 24 }} />
        ) : (
          <View style={[styles.heroCard, { backgroundColor: colors.primary }]}>
            <Text style={styles.heroLabel}>TODAY'S BUDGET</Text>
            <Text style={styles.heroAmount}>{formatCurrency(dailyBudget)}</Text>
            <View style={styles.heroStats}>
              <Text style={styles.heroStatTxt}>Spent: {formatCurrency(todaySpent)}</Text>
              <Text style={styles.heroStatTxtBold}>Left: {formatCurrency(remainingToday)}</Text>
            </View>
            <View style={{ marginTop: 24 }}>
              <FuelGauge percentage={percentUsed} height={12} />
            </View>
          </View>
        )}

        {/* AI INSIGHT */}
        <TouchableOpacity 
          style={[styles.aiCard, { backgroundColor: colors.card, borderColor: colors.border }]} 
          activeOpacity={0.8} 
          onPress={() => navigateTo('Chat')}
        >
          <View style={styles.aiHeader}>
            <Text style={styles.aiEmoji}>{user?.personality === 'coach_esi' ? '🧑🏾‍🏫' : user?.personality === 'auntie_akosua' ? '👵🏾' : '👩🏾‍🦱'}</Text>
            <Text style={[styles.aiTitle, { color: colors.text }]}>Daily Insight</Text>
          </View>
          <Text style={[styles.aiMsg, { color: colors.textSecondary }]}>
            "You still have {formatCurrency(remainingToday)} left today! {remainingToday > 10 ? 'Keep it up and grab a nice dinner! 🍲' : 'Things are tight, stay strong! 💪'}"
          </Text>
        </TouchableOpacity>

        {/* MOMO SMS QUICK IMPORT BAR */}
        <View style={{ marginBottom: 24 }}>
          <TouchableOpacity 
            style={[styles.momoQuickBar, { backgroundColor: isDark ? colors.card : '#FFF9C4', borderColor: '#FFD54F', marginBottom: 6 }]} 
            activeOpacity={0.85}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              lastProcessedClipRef.current = '';
              setShowMomoModal(true);
            }}
          >
            <View style={styles.momoQuickBarLeft}>
              <View style={styles.momoQuickIcon}>
                <Ionicons name="flash" size={18} color="#000" />
              </View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={[styles.momoQuickTitle, { color: isDark ? '#FFD54F' : '#F57F17' }]}>
                    ✨ Paste MoMo / Bank Alert
                  </Text>
                  <View style={styles.momoNewPill}>
                    <Text style={styles.momoNewPillText}>AUTO-LOG</Text>
                  </View>
                </View>
                <Text style={[styles.momoQuickSub, { color: colors.textSecondary }]}>
                  Auto-reads amount, shop, balance & fees
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={isDark ? '#FFD54F' : '#F57F17'} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.autoSetupPill, { backgroundColor: isDark ? colors.card : '#E3F2FD' }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowAutoGuide(true);
            }}
          >
            <Ionicons name="sparkles" size={13} color="#1E88E5" />
            <Text style={[styles.autoSetupPillText, { color: isDark ? '#90CAF9' : '#1565C0' }]}>
              Want zero effort? Setup 1-Sec Auto-Log (iOS & Android) ⚙️
            </Text>
          </TouchableOpacity>
        </View>

        {/* QUICK LOG GRID */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: colors.text }]}>Log an Expense</Text>
          <View style={styles.grid}>
            {QUICK_CATEGORIES.map(cat => (
              <TouchableOpacity 
                key={cat.id} 
                style={[styles.gridBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
                activeOpacity={0.7}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setSelectedCategory(cat);
                }}
              >
                <View style={[styles.gridIconBox, { backgroundColor: cat.color + '15' }]}>
                  <Text style={styles.gridEmoji}>{cat.emoji}</Text>
                </View>
                <Text style={[styles.gridBtnTxt, { color: colors.text }]} numberOfLines={1}>{cat.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* WINDFALL BUTTON */}
        <TouchableOpacity 
          style={[styles.windfallBtn, { backgroundColor: colors.secondary }]} 
          activeOpacity={0.8}
          onPress={() => navigateTo('ReceivedMoney')}
        >
          <Text style={styles.windfallTxt}>💝 I Received Money!</Text>
        </TouchableOpacity>

        {/* OVERVIEW CARDS */}
        <Text style={[styles.sectionHeader, { color: colors.text }]}>Month Overview</Text>
        <View style={styles.overviewRow}>
          <View style={[styles.overviewCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.ovLabel, { color: colors.textSecondary }]}>This Month (Day {new Date().getDate()})</Text>
            <Text style={[styles.ovAmount, { color: colors.text }]}>{formatCurrency(monthSpent)} <Text style={[styles.ovSubtitle, { color: colors.textTertiary }]}>spent</Text></Text>
            <View style={{ marginTop: 12 }}>
              <FuelGauge percentage={(monthSpent / (monthSpent + monthRemaining)) * 100 || 0} showLabel={false} height={6} />
            </View>
            <Text style={[styles.ovSubtext, { color: colors.textSecondary }]}>{formatCurrency(monthRemaining)} left • {daysRemaining} days in month</Text>
          </View>
        </View>

        {/* FEATURES GRID */}
        <Text style={[styles.sectionHeader, { color: colors.text }]}>Quick Access</Text>
        <View style={styles.featureGrid}>
          <View style={styles.featureItem}>
            <FeatureCard emoji="🚨" title="Emergency" value={formatCurrency(emergencyBalance)} subtitle={emergencyPct > 0 ? `${Math.round(emergencyPct)}% funded` : 'Start building'} color="#F44336" onPress={() => navigateTo('Emergency')} />
          </View>
          <View style={styles.featureItem}>
            <FeatureCard emoji="📈" title="Investments" value={formatCurrency(summary?.currentValue || 0)} color="#3F51B5" onPress={() => navigateTo('Invest')} />
          </View>
          <View style={styles.featureItem}>
            <FeatureCard emoji="💸" title="Debts" subtitle="No active debts" color="#FF9800" onPress={() => navigateTo('Debt')} />
          </View>
          {user?.tithes && (
            <View style={styles.featureItem}>
              <FeatureCard emoji="🙏" title="Tithe & Offs" subtitle={`${user.tithe_percentage || 10}% set aside`} color="#7B1FA2" onPress={() => navigateTo('Tithe')} />
            </View>
          )}
          <View style={styles.featureItem}>
            <FeatureCard emoji="💎" title="Net Worth" value={formatCurrency(currentNetWorth?.netWorth || 0)} color="#2D8A4E" onPress={() => navigateTo('WealthTab')} />
          </View>
          <View style={styles.featureItem}>
            <FeatureCard emoji="🎮" title="Survivor" subtitle="Play game" color="#9C27B0" onPress={() => navigateTo('GameSetup')} />
          </View>
          <View style={styles.featureItem}>
            <FeatureCard emoji="📚" title="Learn" subtitle={`Level ${levels ? Math.max(...levels.filter(l => l.isUnlocked).map(l => l.levelId), 1) : 1}`} color="#00BCD4" onPress={() => navigateTo('Learn')} />
          </View>
          <View style={styles.featureItem}>
            <FeatureCard emoji="🍱" title="Meal Planner" subtitle="Save on food" color="#FF9800" onPress={() => navigateTo('Meals')} />
          </View>
          <View style={styles.featureItem}>
            <FeatureCard emoji="🛡️" title="Pressure" subtitle="Say 'No' scripts" color="#5d4037" onPress={() => navigateTo('Pressure')} />
          </View>
          <View style={styles.featureItem}>
            <FeatureCard emoji="🚀" title="Side Hustle" subtitle="Earn more" color="#6C63FF" onPress={() => navigateTo('Hustle')} />
          </View>
          <View style={styles.featureItem}>
            <FeatureCard emoji="🔮" title="Future Me" subtitle="Visualize growth" color="#FF5722" onPress={() => navigateTo('FutureMe')} />
          </View>
          <View style={styles.featureItem}>
            <FeatureCard emoji="🏆" title="Challenges" subtitle="Win XP" color="#FFC107" onPress={() => navigateTo('Challenges')} />
          </View>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      <QuickLogModal 
        visible={!!selectedCategory}
        category={selectedCategory}
        onClose={() => setSelectedCategory(null)}
      />

      <MomoImportModal 
        visible={showMomoModal}
        onClose={() => {
          setShowMomoModal(false);
          loadData();
        }}
        navigation={navigation}
      />

      {/* HANDS-FREE AUTO-LOG SETUP MODAL */}
      <Modal visible={showAutoGuide} animationType="slide" transparent={true} onRequestClose={() => setShowAutoGuide(false)}>
        <View style={styles.guideOverlay}>
          <View style={[styles.guideCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.guideHeader}>
              <View>
                <Text style={[styles.guideTitle, { color: colors.text }]}>⚡ 1-Sec Auto-Log</Text>
                <Text style={[styles.guideSub, { color: colors.textSecondary }]}>Zero effort. Log expenses without opening the app first.</Text>
              </View>
              <TouchableOpacity onPress={() => setShowAutoGuide(false)} style={styles.guideClose}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 420 }}>
              {/* iOS Shortcuts Card */}
              <View style={[styles.guideSection, { backgroundColor: isDark ? '#102A43' : '#F0F8FF', borderColor: '#4A90E2' }]}>
                <View style={styles.guideBadgeRow}>
                  <Text style={styles.guidePlatformEmoji}>🍏</Text>
                  <Text style={[styles.guidePlatformTitle, { color: isDark ? '#90CAF9' : '#0D47A1' }]}>
                    iPhone Setup (60 seconds)
                  </Text>
                </View>
                <Text style={[styles.guideStep, { color: colors.text }]}>1. Open the built-in <Text style={{ fontWeight: 'bold' }}>Shortcuts</Text> app on your iPhone.</Text>
                <Text style={[styles.guideStep, { color: colors.text }]}>2. Tap <Text style={{ fontWeight: 'bold' }}>Automation</Text> at the bottom $\rightarrow$ Tap <Text style={{ fontWeight: 'bold' }}>New Automation</Text>.</Text>
                <Text style={[styles.guideStep, { color: colors.text }]}>3. Scroll down and choose <Text style={{ fontWeight: 'bold' }}>Message</Text>.</Text>
                <Text style={[styles.guideStep, { color: colors.text }]}>4. Set Message Contains: <Text style={styles.codePill}>Payment for</Text> or <Text style={styles.codePill}>Current Balance</Text>.</Text>
                <Text style={[styles.guideStep, { color: colors.text }]}>5. Sender: Select your MTN MoMo / Bank contact.</Text>
                <Text style={[styles.guideStep, { color: colors.text }]}>6. Choose <Text style={{ fontWeight: 'bold', color: '#2E7D32' }}>Run Immediately</Text> (no confirmation popups!).</Text>
                <Text style={[styles.guideStep, { color: colors.text }]}>7. Add two simple actions:</Text>
                <View style={[styles.guideActionBox, { backgroundColor: isDark ? '#0A192F' : '#E1F0FF' }]}>
                  <Text style={[styles.guideActionText, { color: isDark ? '#E0E0E0' : '#0D47A1' }]}>• Action 1: "Copy [Shortcut Input] to Clipboard"</Text>
                  <Text style={[styles.guideActionText, { color: isDark ? '#E0E0E0' : '#0D47A1' }]}>• Action 2: "Open App: Expo Go" (or "cediwise://home" if standalone)</Text>
                </View>
                <Text style={[styles.guideResult, { color: isDark ? '#A5D6A7' : '#1B5E20' }]}>
                  🎉 Whenever you pay via MoMo, your phone automatically copies the alert & opens Cedi Wise with numbers already filled in!
                </Text>
              </View>

              {/* Android Card */}
              <View style={[styles.guideSection, { backgroundColor: isDark ? '#0F2C1A' : '#F1F8E9', borderColor: '#4CAF50', marginTop: 14 }]}>
                <View style={styles.guideBadgeRow}>
                  <Text style={styles.guidePlatformEmoji}>🤖</Text>
                  <Text style={[styles.guidePlatformTitle, { color: isDark ? '#A5D6A7' : '#1B5E20' }]}>
                    Android Setup (2 Methods)
                  </Text>
                </View>
                <Text style={[styles.guideStep, { color: colors.text }]}>
                  <Text style={{ fontWeight: 'bold' }}>Option A (1-Tap Copy):</Text> When you receive any MoMo/Bank SMS, tap "Copy" on your phone's notification banner. Simply switch to Cedi Wise—the card auto-detects it and pops up!
                </Text>
                <Text style={[styles.guideStep, { color: colors.text, marginTop: 8 }]}>
                  <Text style={{ fontWeight: 'bold' }}>Option B (100% Hands-Free):</Text> Install free <Text style={{ fontWeight: 'bold' }}>MacroDroid</Text> $\rightarrow$ Trigger: SMS received containing "Balance" $\rightarrow$ Action: Open URL <Text style={styles.codePill}>cediwise://home</Text>.
                </Text>
                <Text style={[styles.guideResult, { color: isDark ? '#A5D6A7' : '#1B5E20' }]}>
                  💡 In our standalone APK build, native background SMS detection is activated automatically!
                </Text>
              </View>
            </ScrollView>

            <TouchableOpacity 
              style={styles.guideDoneBtn} 
              onPress={() => setShowAutoGuide(false)}
            >
              <Text style={styles.guideDoneBtnText}>Got it, let's go! 🚀</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 },
  greeting: { fontSize: 22, fontWeight: '800' },
  dateText: { fontSize: 13, marginTop: 4 },
  streakBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
  streakTxt: { fontWeight: '700', fontSize: 12 },
  exitBtn: { 
    width: 44, 
    height: 44, 
    borderRadius: 22, 
    alignItems: 'center', 
    justifyContent: 'center', 
    marginRight: 16,
    borderWidth: 2,
    backgroundColor: '#FFEBEE',
    borderColor: '#F44336'
  },
  heroCard: { borderRadius: 24, padding: 24, marginBottom: 24, shadowColor: '#000', shadowOffset: {width: 0, height: 8}, shadowOpacity: 0.2, shadowRadius: 10, elevation: 8 },
  heroLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 12, fontWeight: '700', letterSpacing: 1.2 },
  heroAmount: { color: '#FFF', fontSize: 44, fontWeight: '900', marginVertical: 8 },
  heroStats: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  heroStatTxt: { color: 'rgba(255,255,255,0.9)', fontSize: 14 },
  heroStatTxtBold: { color: '#FFF', fontSize: 14, fontWeight: '700' },
  aiCard: { borderRadius: 20, padding: 20, marginBottom: 24, borderWidth: 1 },
  aiHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  aiEmoji: { fontSize: 24, marginRight: 10 },
  aiTitle: { fontSize: 16, fontWeight: '700' },
  aiMsg: { fontSize: 14, fontStyle: 'italic', lineHeight: 22 },
  sectionHeader: { fontSize: 18, fontWeight: '800', marginBottom: 16 },
  section: { marginBottom: 24 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  gridBtn: { width: '31%', borderRadius: 18, padding: 15, alignItems: 'center', marginBottom: 12, borderWidth: 1 },
  gridIconBox: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  gridEmoji: { fontSize: 20 },
  gridBtnTxt: { fontSize: 12, fontWeight: '600' },
  windfallBtn: { paddingVertical: 18, borderRadius: 20, alignItems: 'center', marginBottom: 32, shadowColor: '#000', shadowOffset: {width:0, height:4}, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4 },
  windfallTxt: { fontSize: 16, fontWeight: '800', color: '#5D4037' },
  overviewRow: { flexDirection: 'row', gap: 12, marginBottom: 32 },
  overviewCard: { flex: 1, borderRadius: 20, padding: 20, borderWidth: 1 },
  ovLabel: { fontSize: 13, fontWeight: '700', marginBottom: 10 },
  ovAmount: { fontSize: 26, fontWeight: '800' },
  ovSubtitle: { fontSize: 14, fontWeight: '500' },
  ovSubtext: { fontSize: 12, marginTop: 15, fontWeight: '500' },
  featureGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  featureItem: { width: '48.5%', marginBottom: 12 },
  survivalBanner: { backgroundColor: '#FF4B2B', paddingVertical: 12, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  survivalBannerText: { color: '#FFF', fontWeight: '800', fontSize: 13 },
  notifPrompt: { padding: 12, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1 },
  notifPromptContent: { flexDirection: 'row', alignItems: 'center' },
  notifPromptText: { fontSize: 13, fontWeight: '700', marginLeft: 10 },
  headerRight: { flexDirection: 'row', alignItems: 'center' },
  buddyIcon: { marginRight: 15, position: 'relative' },
  notifBadge: { position: 'absolute', top: -2, right: -2, width: 10, height: 10, borderRadius: 5, backgroundColor: '#F44336', borderWidth: 2 },
  momoQuickBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 18,
    borderWidth: 1.5,
    marginBottom: 20,
  },
  momoQuickBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  momoQuickIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFCC00',
    alignItems: 'center',
    justifyContent: 'center',
  },
  momoQuickTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  momoNewPill: {
    backgroundColor: '#FFCC00',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  momoNewPillText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#000',
  },
  momoQuickSub: {
    fontSize: 12,
    marginTop: 2,
  },
  autoSetupPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginTop: 4,
  },
  autoSetupPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  guideOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  guideCard: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    borderWidth: 1,
    maxHeight: '85%',
  },
  guideHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  guideTitle: {
    fontSize: 20,
    fontWeight: '900',
  },
  guideSub: {
    fontSize: 13,
    marginTop: 2,
  },
  guideClose: {
    padding: 4,
  },
  guideSection: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  guideBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  guidePlatformEmoji: {
    fontSize: 20,
  },
  guidePlatformTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  guideStep: {
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 6,
  },
  codePill: {
    fontWeight: '800',
    color: '#D81B60',
  },
  guideActionBox: {
    padding: 10,
    borderRadius: 10,
    marginVertical: 6,
  },
  guideActionText: {
    fontSize: 12,
    fontWeight: '700',
  },
  guideResult: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 8,
  },
  guideDoneBtn: {
    backgroundColor: '#2D8A4E',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 16,
  },
  guideDoneBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '800',
  },
});
